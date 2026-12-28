import importlib.util
import json
import socket
import ssl
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("check_forums", Path(__file__).parents[1] / "scripts" / "check-forums.py")
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

URL = "https://www.example.org/"
FORUM_HTML = b"""<html><head><title>Forum test</title><link rel="stylesheet" href="/238-ltr.css">
<script>var _userdata = {}; _userdata["session_logged_in"] = 0;</script></head>
<body><a href="/memberlist">Membres</a><a href="/f15-base">Forum</a><a href="/t56-sujet">Sujet</a></body></html>"""
def response(code=200, location=None, content="text/html; charset=utf-8", body=FORUM_HTML):
    return code, location, content, body
def mocked(*responses):
    calls = iter(responses)
    def send(url):
        next_item = next(calls)
        if isinstance(next_item, Exception):
            raise next_item
        return next_item
    return send
def result(reason):
    status = {"ok":"accessible","address_changed":"redirect","http_5xx":"unreachable","blocked":"review"}[reason]
    return {**m.outcome(reason, 200 if reason=="ok" else 503, "https://example.org/", True), "status":status,"attempts":1,"initialReason":None}
def catalogue():
    return {"schemaVersion":1,"forums":[{"id":"f1","title":"Forum 1","status":"published","links":[{"kind":"forum-link","href":URL}]},{"id":"f 2","title":"Forum 2","status":"published","links":[{"kind":"forum-link","href":"https://forum.example.net/"}]},{"id":"f3","title":"Forum 3","status":"suspended","links":[{"kind":"forum-link","href":"https://example.com/"}]}]}
class Control(unittest.TestCase):
    def test_repurposed_dixily(self):
        html = b'<html><head><title>Sleeves Pokemon - quels protege-cartes choisir</title></head><body><h1>Cartes Pokemon</h1><a href="/contact/">Contact</a></body></html>'
        send = mocked(response(301, "https://dixily.com/"), response(body=html))
        result = m.check("https://www.dixily.com/", lambda u: m.probe(u, send), lambda _: None)
        self.assertEqual((result["status"], result["reason"], result["httpStatus"]), ("review", "forum_unconfirmed", 200))
    def test_domain_parked(self):
        for html in (b"<title>Domain for sale</title>",
                     b"<title>Welcome</title><p>This domain is for sale</p>",
                     b'<script src="https://ads.parkingcrew.net/park.js"></script>',
                     "<h1>Nom de domaine à vendre</h1>".encode()):
            with self.subTest(html=html):
                r=m.check(URL,lambda u:m.probe(u,mocked(response(body=html))),lambda _:None)
                self.assertEqual((r["reason"],r["status"]),("domain_parked","review"))
    def test_parked_redirect(self):
        r=m.probe(URL,mocked(response(302,"https://other.example.org/"),response(body=b"<title>Domain for sale</title>")))
        self.assertEqual(r["reason"],"domain_parked")
    def test_html_empty_or_non_forum(self):
        for html in (b"", b"<html><h1>Welcome</h1></html>", b'<a href="https://forum.forumactif.com/">Forumactif</a>', b'<link rel="stylesheet" href="/123-ltr.css"><a href="/f1-test">Link</a><a href="/t1-test">Link</a>'):
            r=m.check(URL,lambda u:m.probe(u,mocked(response(body=html))),lambda _:None)
            self.assertEqual((r["status"],r["reason"]),("review","forum_unconfirmed"))
    def test_internal_redirect_to_other_content(self):
        r=m.probe(URL,mocked(response(302,"/new-site"),response(body=b"<title>New Site</title>")))
        self.assertEqual(r["reason"],"forum_unconfirmed")
    def test_native_custom_domain_and_parking_mention(self):
        body=FORUM_HTML.replace(b"</body>",b"<p>Domain for sale</p></body>")
        self.assertEqual(m.probe("https://custom.example.net/",mocked(response(body=body)))["reason"],"ok")
    def test_absolute_same_domain_forum_links(self):
        body=FORUM_HTML.replace(b'href="/f15', b'href="https://example.org/f15').replace(b'href="/t56',b'href="https://www.example.org/t56')
        self.assertEqual(m.probe(URL,mocked(response(body=body)))["reason"],"ok")
    def test_meta_refresh_cannot_be_ok(self):
        body=FORUM_HTML.replace(b"</head>",b'<meta http-equiv="refresh" content="0;url=https://other.example.net/"></head>')
        self.assertEqual(m.probe(URL,mocked(response(body=body)))["reason"],"forum_unconfirmed")
    def test_external_forum_links_are_not_evidence(self):
        body=FORUM_HTML.replace(b'href="/', b'href="https://other.example.net/')
        self.assertEqual(m.probe(URL,mocked(response(body=body)))["reason"],"forum_unconfirmed")
    def test_dual_check_deduplicates_public_domain(self):
        c=catalogue();c["forums"][0].update(nativeUrl="https://native.example.net/",customDomain="www.example.org")
        calls=[]
        def checker(url):
            calls.append(url)
            return result("ok") if "native" in url else {**result("blocked"),"reason":"domain_parked","httpStatus":200}
        h,e=m.build(c,{},{}, "hash","commit",checker,lambda:"date",selected="f1")
        self.assertEqual(calls,[URL,"https://native.example.net/"])
        f=h["forums"]["f1"]
        self.assertEqual(f["status"],"review")
        self.assertEqual(f["addresses"]["native"]["status"],"accessible")
        self.assertEqual(f["addresses"]["custom"]["reason"],"domain_parked")
        self.assertEqual(len(e["events"]),1)
    def test_dual_distinct_public_and_secondary_history(self):
        c=catalogue();c["forums"][0].update(nativeUrl="https://native.example.net/",customDomain="custom.example.net")
        calls=[]
        def checker(url):
            calls.append(url)
            return result("blocked") if "custom" in url else result("ok")
        h,e=m.build(c,{},{}, "hash","commit",checker,lambda:"date",selected="f1")
        self.assertEqual(len(calls),3)
        f=h["forums"]["f1"]
        self.assertEqual(f["status"],"accessible")
        self.assertEqual(f["addresses"]["custom"]["status"],"review")
        self.assertEqual(e["events"][0]["addressRole"],"custom")
        h2,e2=m.build(c,h,e,"hash","commit",lambda u:result("ok"),lambda:"date2",selected="f1")
        self.assertEqual(e2["events"][-1]["addressRole"],"custom")
        self.assertEqual(e2["events"][-1]["to"],"accessible")
    def test_known_alias_requires_recognized_forum_and_known_peer(self):
        redir=m.probe("https://native.example.net/",mocked(response(302,URL),response()))
        rr={**redir,"status":"redirect","attempts":1}
        self.assertEqual(m.known_alias(rr,URL)["reason"],"known_address_redirect")
        self.assertEqual(m.known_alias(rr,"https://other.example.net/")["status"],"redirect")
        self.assertEqual(m.known_alias({**rr,"forumRecognized":False},URL)["status"],"redirect")
        self.assertEqual(m.known_alias({**rr,"effectiveUrl":URL+"login"},URL)["status"],"redirect")
    def test_no_invented_address_or_unsafe_optional(self):
        c=catalogue();c["forums"][0].update(nativeUrl="https://user:pass@example.org",customDomain="https://example.net:9100/")
        calls=[]
        h,_=m.build(c,{},{}, "hash","commit",lambda u:(calls.append(u) or result("ok")),lambda:"date",selected="f1")
        self.assertEqual(calls,[URL]); self.assertEqual(h["forums"]["f1"]["addresses"],{})
    def test_https_ok(self):
        self.assertEqual(m.probe(URL,mocked(response()))["reason"],"ok")
    def test_redirect_canonical(self):
        self.assertEqual(m.probe(URL,mocked(response(301,"https://example.org"),response()))["reason"],"ok")
    def test_http_upgrade(self):
        self.assertEqual(m.probe("http://www.example.org/",mocked(response(301,URL),response()))["reason"],"ok")
    def test_domain_change(self):
        self.assertEqual(m.probe(URL,mocked(response(302,"https://new.example.org/"),response()))["reason"],"address_changed")
    def test_path_change(self):
        self.assertEqual(m.probe(URL,mocked(response(302,"/forum"),response()))["reason"],"internal_redirect")
    def test_internal_login(self):
        send=mocked(response(302,"/login?redirect=%2F"),response())
        r=m.check(URL,lambda u:m.probe(u,send),lambda _:None)
        self.assertEqual((r["status"],r["reason"],r["attempts"],r["effectiveUrl"]),("review","login_required",1,"https://www.example.org/login"))
    def test_external_login_still_redirect(self):
        self.assertEqual(m.probe(URL,mocked(response(302,"https://other.example.org/login"),response()))["reason"],"address_changed")
    def test_internal_redirect_accessible(self):
        send=mocked(response(302,"/forum"),response())
        r=m.check(URL,lambda u:m.probe(u,send),lambda _:None)
        self.assertEqual(r["status"],"accessible")
    def test_http_downgrade(self):
        self.assertEqual(m.probe(URL,mocked(response(302,"http://example.org/"),response()))["reason"],"insecure_http")
    def test_redirect_loop(self):
        self.assertEqual(m.probe(URL,mocked(response(302,URL)))["reason"],"redirect_limit")
    def test_non_html(self):
        self.assertEqual(m.probe(URL,mocked(response(content="application/json")))["reason"],"unexpected_response")
    def test_blocked(self):
        for status in (401,403,429,451):
            self.assertEqual(m.probe(URL,mocked(response(status)))["reason"],"blocked")
    def test_tls(self):
        self.assertEqual(m.probe(URL,mocked(ssl.SSLError()))["reason"],"tls")
    def test_timeout(self):
        self.assertEqual(m.probe(URL,mocked(TimeoutError()))["reason"],"timeout")
    def test_dns(self):
        self.assertEqual(m.probe(URL,mocked(socket.gaierror()))["reason"],"dns")
    def test_retry_recovery(self):
        send=mocked(response(503),response())
        r=m.check(URL,lambda u:m.probe(u,send),lambda _:None)
        self.assertEqual((r["status"],r["attempts"],r["initialReason"]),("accessible",2,"http_5xx"))
    def test_retry_hard(self):
        send=mocked(response(404),response(503))
        r=m.check(URL,lambda u:m.probe(u,send),lambda _:None)
        self.assertEqual((r["status"],r["attempts"]),("unreachable",2))
    def test_retry_block_not_unreachable(self):
        send=mocked(response(503),response(403))
        r=m.check(URL,lambda u:m.probe(u,send),lambda _:None)
        self.assertEqual(r["status"],"review")
    def test_block_intranet_ip(self):
        for ip in ("127.0.0.1","169.254.169.254","10.0.0.1","224.0.0.1","::1","fc00::1"):
            with patch.object(socket,"getaddrinfo",return_value=[(None,None,None,None,(ip,80))]):
                with self.assertRaises(m.UnsafeURL):
                    m.public_addresses("example.org",80)
    def test_block_ports_and_credentials(self):
        for url in ("file:///etc/passwd","https://user:pass@example.org","http://example.org:8080","https://example.org\\@evil.org","https://example.org\n/"):
            with self.assertRaises(m.UnsafeURL):
                m.parsed_url(url)
    def test_sanitize_query(self):
        self.assertEqual(m.safe_display("https://example.org/?secret=foo#private"),"https://example.org/")
    def test_history(self):
        h,e=m.build(catalogue(),{},{},"hash","commit",lambda u:result("http_5xx"),lambda:"date")
        self.assertEqual(len(h["forums"]),2)
        self.assertEqual(len(e["events"]),2)
        h2,e2=m.build(catalogue(),h,e,"hash","commit",lambda u:result("http_5xx"),lambda:"date2")
        self.assertEqual(len(e2["events"]),2)
        _,e3=m.build(catalogue(),h2,e2,"hash","commit",lambda u:result("ok"),lambda:"date3")
        self.assertEqual(len(e3["events"]),4)
        self.assertEqual(e3["events"][-1]["to"],"accessible")
    def test_individual(self):
        h,e=m.build(catalogue(),{},{},"hash","commit",lambda u:result("ok"),lambda:"date")
        new,new_events=m.build(catalogue(),h,e,"hash2","commit",lambda u:result("blocked"),lambda:"date2",selected="f1")
        self.assertEqual(new["forums"]["f1"]["status"],"review")
        self.assertEqual(new["forums"]["f 2"]["checkedAt"],"date")
        self.assertEqual(len(new_events["events"]),1)
    def test_duplicate_invalid(self):
        c=catalogue();c["forums"].append(c["forums"][0])
        with self.assertRaises(ValueError): m.catalogue_rows(c)

if __name__=="__main__":
    unittest.main()
