#!/usr/bin/env python3
"""Public URL availability checks for Olympe; never edit the catalogue."""
import argparse
import hashlib
import http.client
import ipaddress
import json
import os
import re
import socket
import ssl
import time
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit

SCHEMA = 1
TIMEOUT = 8
MAX_REDIRECTS = 5
MAX_HTML_BYTES = 1024 * 1024
TLS = ssl.create_default_context()
STATUS = {"accessible", "redirect", "review", "unreachable"}
RETRYABLE = {"dns", "timeout", "connection", "http_4xx", "http_5xx", "tls", "blocked", "unexpected_response", "redirect_limit"}
HARD = {"dns", "timeout", "connection", "http_4xx", "http_5xx"}

class UnsafeURL(ValueError):
    pass

def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")

def parsed_url(value):
    if not isinstance(value, str) or not value or len(value) > 2048 or any(ord(c) < 33 or ord(c) == 127 for c in value) or "\\" in value:
        raise UnsafeURL("invalid_url")
    try:
        p = urlsplit(value)
        if p.scheme not in ("http", "https") or not p.hostname or p.username is not None or p.password is not None:
            raise UnsafeURL("invalid_url")
        host = p.hostname.encode("idna").decode("ascii").lower().rstrip(".")
        port = p.port or (443 if p.scheme == "https" else 80)
        if port != (443 if p.scheme == "https" else 80) or "." not in host:
            raise UnsafeURL("invalid_url")
        return p, host, port
    except (ValueError, UnicodeError) as exc:
        raise UnsafeURL("invalid_url") from exc

def public_addresses(host, port):
    # Resolve each redirect separately; connect to a vetted address, not the
    # hostname again, to prevent DNS-rebinding to internal networks.
    result = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    addresses = []
    for _, _, _, _, sockaddr in result:
        address = sockaddr[0]
        ip = ipaddress.ip_address(address)
        if not ip.is_global or ip.is_multicast or ip.is_reserved or ip.is_loopback or (ip.version == 6 and ip.ipv4_mapped is not None):
            raise UnsafeURL("unsafe_destination")
        if address not in addresses:
            addresses.append(address)
    if not addresses:
        raise socket.gaierror("No address")
    return addresses

def safe_display(value):
    # Do not publish redirect query strings, login tokens or URL fragments.
    p, host, _ = parsed_url(value)
    return urlunsplit((p.scheme, host, p.path or "/", "", ""))

def destination_key(value):
    p, host, _ = parsed_url(value)
    return (p.scheme, host.removeprefix("www."), p.path.rstrip("/") or "/")

class PinnedHTTP(http.client.HTTPConnection):
    def __init__(self, host, port, address, https):
        super().__init__(host, port, timeout=TIMEOUT)
        self.address, self.https = address, https
    def connect(self):
        raw = socket.create_connection((self.address, self.port), timeout=TIMEOUT)
        if self.https:
            try:
                self.sock = TLS.wrap_socket(raw, server_hostname=self.host)
            except Exception:
                raw.close()
                raise
        else:
            self.sock = raw

def request(url):
    p, host, port = parsed_url(url)
    addresses = public_addresses(host, port)
    last = None
    for address in addresses[:2]:
        conn = PinnedHTTP(host, port, address, p.scheme == "https")
        try:
            target = (p.path or "/") + (("?" + p.query) if p.query else "")
            conn.request("GET", target, headers={"User-Agent": "Forumactif-Vitrine-Health/1.0", "Accept": "text/html,application/xhtml+xml", "Accept-Encoding": "identity", "Connection": "close"})
            response = conn.getresponse()
            content_type = response.getheader("Content-Type", "")
            body = b""
            if 200 <= response.status < 300 and "html" in content_type.lower() and response.getheader("Content-Encoding", "identity").lower() == "identity":
                # Bound both bytes and reading time; do not download assets.
                deadline = time.monotonic() + TIMEOUT
                chunks, remaining = [], MAX_HTML_BYTES
                while remaining and time.monotonic() < deadline:
                    chunk = response.read1(min(65536, remaining))
                    if not chunk:
                        break
                    chunks.append(chunk)
                    remaining -= len(chunk)
                body = b"".join(chunks)
            return response.status, response.getheader("Location"), content_type, body
        except (OSError, http.client.HTTPException) as exc:
            last = exc
        finally:
            conn.close()
    raise last or OSError("No reachable address")

class ForumEvidence(HTMLParser):
    """Recognize independent platform and same-site navigation evidence."""
    def __init__(self, url):
        super().__init__(convert_charrefs=True)
        self.url = url
        self.host = destination_key(url)[1]
        self.native_css = self.native_script = self.generator = False
        self.parking_asset = self.refresh = False
        self.routes = set()
        self.numbered = set()
        self.headings = []
        self.snippets = []
        self.text_length = 0
        self.in_heading = self.in_script = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("title", "h1"):
            self.in_heading = True
        if tag == "script":
            self.in_script = True
        if tag == "meta":
            if (a.get("name") or "").lower() == "generator" and re.search(r"\b(?:forumactif|forumotion)\b", a.get("content") or "", re.I):
                self.generator = True
            if (a.get("http-equiv") or "").lower() == "refresh":
                self.refresh = True
        value = a.get("href") if tag in ("a", "link") else a.get("src") if tag in ("script", "iframe") else a.get("action") if tag == "form" else None
        if not value:
            return
        try:
            u = urlsplit(urljoin(self.url, value))
            host = (u.hostname or "").lower().rstrip(".").removeprefix("www.")
        except ValueError:
            return
        if u.scheme not in ("http", "https"):
            return
        path = u.path.lower()
        same = host == self.host
        if tag == "link" and same and re.fullmatch(r"/\d+-(?:ltr|rtl)\.css", path):
            self.native_css = True
        if tag == "script" and (host == "illiweb.com" or host.endswith(".illiweb.com")) and re.match(r"/(?:rs\d+|fa|forum)/", path):
            self.native_script = True
        if tag in ("script", "iframe") and any(host == h or host.endswith("." + h) for h in ("sedoparking.com", "parkingcrew.net", "bodis.com", "afternic.com", "dan.com", "domainmarket.com")):
            self.parking_asset = True
        if same and tag in ("a", "form"):
            route = path.rstrip("/")
            numbered = re.match(r"^/([ft])([0-9]+)(?:[-p/]|$)", route)
            if numbered:
                self.routes.add(numbered.group(1))
                self.numbered.add(numbered.group(0))
            elif route in ("/forum", "/login", "/register", "/memberlist", "/profile", "/search", "/groups", "/privmsg", "/post", "/faq"):
                self.routes.add(route)

    def handle_endtag(self, tag):
        if tag in ("title", "h1"):
            self.in_heading = False
        if tag == "script":
            self.in_script = False

    def handle_data(self, data):
        if self.in_heading and len(self.headings) < 30:
            self.headings.append(data[:500])
        if not self.in_script and self.text_length < 8000:
            part = data[:8000-self.text_length]
            self.snippets.append(part)
            self.text_length += len(part)
        if self.in_script and re.search(r"\b_userdata\s*(?:[.=]|\[)", data):
            self.native_script = True

    def classify(self):
        heading = " ".join(self.headings).lower()
        page_text = heading + " " + " ".join(self.snippets).lower()
        # A domain sale mention inside an actual forum is not parking evidence.
        platform = self.native_script or self.generator or (self.native_css and len(self.numbered) >= 3 and "/memberlist" in self.routes)
        structure = bool(self.numbered) and (len(self.routes) >= 2 or len(self.numbered) >= 3)
        navigation = len(self.routes) >= 3 and self.native_script and self.native_css
        if not self.refresh and platform and (structure or navigation):
            return "forum"
        if self.parking_asset or re.search(r"\b(?:domain (?:name )?(?:for sale|is for sale|has expired|is parked)|(?:buy|purchase) this domain|this domain (?:is for sale|has expired|is parked)|nom de domaine (?:est )?(?:à vendre|expiré|en vente)|domaine (?:à vendre|en vente|expiré|parqué)|parked domain)\b", page_text):
            return "domain_parked"
        return "forum_unconfirmed"


def page_identity(url, body):
    if not body:
        return "forum_unconfirmed"
    try:
        try:
            html = body.decode("utf-8-sig")
        except UnicodeDecodeError:
            html = body.decode("windows-1252", errors="replace")
        parser = ForumEvidence(url)
        parser.feed(html)
        parser.close()
        return parser.classify()
    except (ValueError, AssertionError, UnicodeError):
        return "forum_unconfirmed"


def outcome(code, http=None, final=None, https=None, redirected=False):
    return {"reason": code, "httpStatus": http, "effectiveUrl": final, "https": https, "redirected": redirected}

def probe(url, send=request):
    original = url
    seen = set()
    final = None
    secure = None
    redirected = False
    try:
        parsed_url(url)
        for _ in range(MAX_REDIRECTS + 1):
            if url in seen:
                return outcome("redirect_limit", final=final, https=secure, redirected=True)
            seen.add(url)
            p, _, _ = parsed_url(url)
            status, location, content_type, body = send(url)
            final, secure = safe_display(url), p.scheme == "https"
            if status in (301, 302, 303, 307, 308):
                if not location:
                    return outcome("unexpected_response", status, final, secure, True)
                nxt = urljoin(url, location)
                parsed_url(nxt)
                url, redirected = nxt, True
                continue
            if status in (401, 403, 407, 429, 451):
                return outcome("blocked", status, final, secure, redirected)
            if 400 <= status < 500:
                return outcome("http_4xx", status, final, secure, redirected)
            if status >= 500:
                return outcome("http_5xx", status, final, secure, redirected)
            if not (200 <= status < 300) or status == 204 or not ("text/html" in content_type.lower() or "application/xhtml+xml" in content_type.lower()):
                return outcome("unexpected_response", status, final, secure, redirected)
            if not secure:
                return outcome("insecure_http", status, final, secure, redirected)
            a, b = destination_key(original), destination_key(url)
            # HTTPS upgrades and www/slash canonicalization are not warnings,
            # but a 200 HTML response alone is never proof of a forum.
            identity = page_identity(url, body)
            if identity == "domain_parked":
                return outcome(identity, status, final, secure, redirected)
            if a[1] == b[1] and b[2].lower() in ("/login", "/connexion", "/signin", "/sign-in"):
                return outcome("login_required", status, final, secure, redirected)
            if a[1] != b[1]:
                # A cross-domain redirect is still a change to investigate,
                # regardless of whether its destination can be identified.
                return {**outcome("address_changed", status, final, secure, redirected), "forumRecognized": identity == "forum"}
            if identity != "forum":
                return outcome(identity, status, final, secure, redirected)
            if a[2] != b[2]:
                return outcome("internal_redirect", status, final, secure, redirected)
            return outcome("ok", status, final, secure, redirected)
        return outcome("redirect_limit", final=final, https=secure, redirected=True)
    except UnsafeURL:
        return outcome("unsafe_destination", final=final, https=secure, redirected=redirected)
    except ssl.SSLError:
        return outcome("tls", final=final, https=False, redirected=redirected)
    except socket.gaierror:
        return outcome("dns", final=final, https=secure, redirected=redirected)
    except (TimeoutError, socket.timeout):
        return outcome("timeout", final=final, https=secure, redirected=redirected)
    except (OSError, http.client.HTTPException, UnicodeError, ValueError):
        return outcome("connection", final=final, https=secure, redirected=redirected)

def check(url, check_once=probe, pause=time.sleep):
    first = check_once(url)
    attempts = [first]
    if first["reason"] in RETRYABLE:
        pause(12)
        attempts.append(check_once(url))
    last = attempts[-1]
    reason = last["reason"]
    status = "accessible" if reason in ("ok", "internal_redirect") else "redirect" if reason == "address_changed" else "unreachable" if len(attempts) == 2 and all(a["reason"] in HARD for a in attempts) else "review"
    return {**last, "status": status, "attempts": len(attempts), "initialReason": first["reason"] if len(attempts) == 2 else None}

def optional_address(value, domain=False):
    if not value or not isinstance(value, str):
        return None
    if domain and "://" not in value:
        value = "https://" + value
    try:
        p, host, port = parsed_url(value)
        if domain:
            # The catalogue stores the custom domain as a host, not a path.
            if p.path not in ("", "/") or p.query or p.fragment:
                return None
            return urlunsplit(("https", host, "/", "", ""))
        return value
    except UnsafeURL:
        return None

def catalogue_rows(dataset):
    if dataset.get("schemaVersion") != 1 or not isinstance(dataset.get("forums"), list) or not dataset["forums"]:
        raise ValueError("Invalid catalogue")
    seen = set()
    rows = []
    for row in dataset["forums"]:
        fid, title = row["id"], row["title"]
        links = row["links"]
        if not isinstance(fid, str) or not fid.strip() or fid in seen or not isinstance(title, str) or not title.strip() or not isinstance(links, list):
            raise ValueError("Invalid or duplicate catalogue ID")
        seen.add(fid)
        if row.get("status", "published") != "published":
            continue
        visit = [x["href"] for x in links if x.get("kind") == "forum-link"]
        if len(visit) != 1:
            raise ValueError("Invalid primary link for " + fid)
        parsed_url(visit[0])
        rows.append((fid, title, visit[0], optional_address(row.get("nativeUrl")), optional_address(row.get("customDomain"), domain=True)))
    return rows

def load_report(path, key):
    if not path.exists():
        return {key: {} if key == "forums" else []}
    value = json.loads(path.read_text(encoding="utf-8"))
    if value.get("schemaVersion") != SCHEMA or not isinstance(value.get(key), dict if key == "forums" else list):
        raise ValueError("Invalid previous report: " + path.name)
    return value

def known_alias(result, peer):
    # Only the configured alternate host and a positively recognized forum
    # qualify. A parking site or an arbitrary external redirect never does.
    if not peer or result.get("reason") != "address_changed" or result.get("forumRecognized") is not True:
        return result
    try:
        _, target, path = destination_key(result["effectiveUrl"])
        _, expected, _ = destination_key(peer)
        if target == expected and path.lower() not in ("/login", "/connexion", "/signin", "/sign-in"):
            return {**result, "reason": "known_address_redirect", "status": "accessible"}
    except (UnsafeURL, KeyError, TypeError):
        pass
    return result

def log_change(events, fid, title, current, previous, role=None):
    comparable = previous if previous and previous.get("catalogueUrl") == current["catalogueUrl"] else None
    before = comparable.get("status") if comparable else None
    changed = before != current["status"] and (current["status"] != "accessible" or before is not None)
    changed = changed or (comparable and current["status"] != "accessible" and (comparable.get("reason"), comparable.get("effectiveUrl")) != (current["reason"], current["effectiveUrl"]))
    if changed:
        e = {"forumId": fid, "title": title, "at": current["checkedAt"], "from": before, "to": current["status"], "reason": current["reason"], "httpStatus": current["httpStatus"]}
        if role:
            e["addressRole"] = role
        events.append(e)

def build(dataset, previous, history, digest, source_commit, checker=check, clock=now, selected=None):
    rows = catalogue_rows(dataset)
    if selected and selected not in {row[0] for row in rows}:
        raise ValueError("Forum not in current published catalogue")
    previous = previous.get("forums", {})
    results = {}
    events = list(history.get("events", []))
    for fid, title, url, native, custom in rows:
        old = previous.get(fid)
        public_url = safe_display(url)
        if selected and fid != selected:
            if old and old.get("catalogueUrl") == public_url:
                results[fid] = {**old, "title": title}
            continue
        cache = {}
        def get(address):
            # Preserve the actual public URL and cache only equivalent requests
            # within this forum. Never infer an unconfigured native address.
            p, host, _ = parsed_url(address)
            key = (p.scheme, host, p.path or "/", p.query)
            if key not in cache:
                stamp = clock()
                check_result = checker(address)
                if check_result["status"] not in STATUS:
                    raise ValueError("Unknown result")
                cache[key] = {"catalogueUrl": safe_display(address), "checkedAt": stamp, **check_result}
            return dict(cache[key])
        current = {"title": title, **get(url)}
        log_change(events, fid, title, current, old)
        addresses = {}
        for role, address, peer in (("native", native, custom), ("custom", custom, native)):
            if not address:
                continue
            result = known_alias(get(address), peer)
            addresses[role] = result
            # Public events already track the identical URL; avoid double history.
            if result["catalogueUrl"] != public_url:
                prior = (old or {}).get("addresses", {}).get(role)
                log_change(events, fid, title, result, prior, role)
        current["addresses"] = addresses
        results[fid] = current
    health = {"schemaVersion": SCHEMA, "generatedAt": clock(), "catalogueSha256": digest, "sourceCommit": source_commit, "scope": "single" if selected else "all", "forumCount": len(rows), "forums": results}
    return health, {"schemaVersion": SCHEMA, "events": events}

def write_atomic(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, path)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalogue", type=Path, required=True)
    parser.add_argument("--reports", type=Path, required=True)
    parser.add_argument("--source-commit", required=True)
    parser.add_argument("--forum-id", default="")
    args = parser.parse_args()
    raw = args.catalogue.read_bytes()
    health_path, history_path = args.reports / "health.json", args.reports / "history.json"
    previous, history = load_report(health_path, "forums"), load_report(history_path, "events")
    health, events = build(json.loads(raw), previous, history, hashlib.sha256(raw).hexdigest(), args.source_commit, selected=args.forum_id or None)
    if args.catalogue.read_bytes() != raw:
        raise RuntimeError("Catalogue changed during check")
    write_atomic(health_path, health)
    write_atomic(history_path, events)
    print(f"Checked report for {len(health['forums'])}/{health['forumCount']} current forums.")

if __name__ == "__main__":
    main()
