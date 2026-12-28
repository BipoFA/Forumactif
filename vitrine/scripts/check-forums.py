#!/usr/bin/env python3
"""Public URL availability checks for Olympe; never edit the catalogue."""
import argparse
import hashlib
import http.client
import ipaddress
import json
import os
import socket
import ssl
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit

SCHEMA = 1
TIMEOUT = 8
MAX_REDIRECTS = 5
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
            conn.request("GET", target, headers={"User-Agent": "Forumactif-Vitrine-Health/1.0", "Accept": "text/html,application/xhtml+xml", "Connection": "close"})
            response = conn.getresponse()
            return response.status, response.getheader("Location"), response.getheader("Content-Type", "")
        except (OSError, http.client.HTTPException) as exc:
            last = exc
        finally:
            conn.close()
    raise last or OSError("No reachable address")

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
            status, location, content_type = send(url)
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
            # HTTPS upgrades and www/slash canonicalization are not warnings.
            if a[1] != b[1]:
                return outcome("address_changed", status, final, secure, redirected)
            if redirected and b[2].lower() in ("/login", "/connexion", "/signin", "/sign-in"):
                return outcome("login_required", status, final, secure, redirected)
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
        rows.append((fid, title, visit[0]))
    return rows

def load_report(path, key):
    if not path.exists():
        return {key: {} if key == "forums" else []}
    value = json.loads(path.read_text(encoding="utf-8"))
    if value.get("schemaVersion") != SCHEMA or not isinstance(value.get(key), dict if key == "forums" else list):
        raise ValueError("Invalid previous report: " + path.name)
    return value

def build(dataset, previous, history, digest, source_commit, checker=check, clock=now, selected=None):
    rows = catalogue_rows(dataset)
    if selected and selected not in {row[0] for row in rows}:
        raise ValueError("Forum not in current published catalogue")
    previous = previous.get("forums", {})
    results = {}
    events = list(history.get("events", []))
    for fid, title, url in rows:
        old = previous.get(fid)
        public_url = safe_display(url)
        if selected and fid != selected:
            if old and old.get("catalogueUrl") == public_url:
                results[fid] = {**old, "title": title}
            continue
        current = {"title": title, "catalogueUrl": public_url, "checkedAt": clock(), **checker(url)}
        if current["status"] not in STATUS:
            raise ValueError("Unknown result")
        results[fid] = current
        comparable = old if old and old.get("catalogueUrl") == public_url else None
        before = comparable.get("status") if comparable else None
        if before != current["status"] and (current["status"] != "accessible" or before is not None):
            events.append({"forumId": fid, "title": title, "at": current["checkedAt"], "from": before, "to": current["status"], "reason": current["reason"], "httpStatus": current["httpStatus"]})
        elif comparable and current["status"] != "accessible" and (comparable.get("reason"), comparable.get("effectiveUrl")) != (current["reason"], current["effectiveUrl"]):
            events.append({"forumId": fid, "title": title, "at": current["checkedAt"], "from": before, "to": current["status"], "reason": current["reason"], "httpStatus": current["httpStatus"]})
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
