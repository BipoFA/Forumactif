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
def response(code=200, location=None, content="text/html; charset=utf-8"):
    return code, location, content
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
