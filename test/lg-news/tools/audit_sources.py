#!/usr/bin/env python3
"""Read LG-NEWS's real catalogue and audit public feed endpoints; no article text stored."""
import argparse
import collections
import concurrent.futures
import datetime as dt
import email.utils
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import statistics
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "reports"
ORIGIN = "https://mariuszmjm.github.io"
MAX_BYTES = 2_500_000
UTC = dt.timezone.utc

CATALOGUE_JS = r"""
const fs=require('fs'),vm=require('vm');
const n=fs.readFileSync(process.argv[1]+'/news.js','utf8');
const r=fs.readFileSync(process.argv[1]+'/regions.js','utf8');
function section(s,a,b){
  const i=a?s.indexOf(a):0, j=s.indexOf(b,i);
  if(i<0||j<=i)throw Error('Catalogue structure changed: '+b);
  return s.slice(i,j);
}
const regional=section(r,'    var feeds=p.cities.map(cityFeed);','    var start=(cache[p.id]');
const src=section(r,'','// Skip a headline')+'\n'+section(n,'','function plain')+
  '\nfunction auditRegional(p){\n'+regional+'\nreturn feeds;}\n'+
  'JSON.stringify(categories.reduce(function(out,c){return out.concat(c.feeds.map(function(f){return Object.assign({category:c.name},f);}));},[]).concat(provinces.reduce(function(out,p){return out.concat(auditRegional(p).map(function(f){return Object.assign({category:"Regionalne / "+p.name,region:p.id},f);}));},[])))';
process.stdout.write(vm.runInNewContext(src,{}, {timeout:3000}));
"""

def catalogue():
    data = json.loads(subprocess.check_output(
        ["node", "-e", CATALOGUE_JS, str(ROOT)], text=True, timeout=15))
    if not data:
        raise ValueError("Pusty katalog")
    return data

class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.skip = 0
    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript"):
            self.skip += 1
        elif tag in ("p", "br", "div", "li"):
            self.parts.append(" ")
    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript"):
            self.skip = max(0, self.skip - 1)
        elif tag in ("p", "div", "li"):
            self.parts.append(" ")
    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)

def plain(value):
    p = Text()
    p.feed(str(value or "")[:8000])
    return re.sub(r"\s+", " ", html.unescape(" ".join(p.parts))).strip()

def parse_date(value):
    v = str(value or "").strip()
    if not v:
        return None
    try:
        d = dt.datetime.fromisoformat(v.replace("Z", "+00:00"))
    except ValueError:
        try:
            d = email.utils.parsedate_to_datetime(v)
        except (ValueError, TypeError, OverflowError):
            return None
    return (d if d.tzinfo else d.replace(tzinfo=UTC)).astimezone(UTC)

def xml_items(raw):
    root = ET.fromstring(raw)
    def tag(e):
        return e.tag.rsplit("}", 1)[-1]
    result = []
    for node in root.iter():
        if tag(node) != "item":
            continue
        def field(*names):
            for name in names:
                for e in node:
                    if tag(e) == name:
                        return "".join(e.itertext()).strip()
            return ""
        result.append(dict(title=field("title"), link=field("link"),
                           description=field("description"), content=field("encoded", "content"),
                           pubDate=field("pubDate", "date")))
    if not result and any(tag(x) == "entry" for x in root.iter()):
        raise ValueError("Atom: aplikacja oczekuje RSS item")
    return result

def items(raw, mode):
    if mode == "rss":
        return xml_items(raw)
    obj = json.loads(raw)
    if mode == "wp":
        if not isinstance(obj, list):
            raise ValueError("WordPress: odpowiedź nie jest listą")
        result = []
        for x in obj:
            excerpt = x.get("excerpt") or {}
            if excerpt.get("protected"):
                continue
            result.append(dict(title=(x.get("title") or {}).get("rendered"),
                link=x.get("link"), description=excerpt.get("rendered"),
                pubDate=x.get("date_gmt")))
        return result
    if not isinstance(obj, dict) or obj.get("status") != "ok" or not isinstance(obj.get("items"), list):
        raise ValueError("Konwerter RSS: " + str(obj.get("message", "nieprawidłowa odpowiedź") if isinstance(obj, dict) else "nieprawidłowa odpowiedź")[:180])
    return obj["items"]

def get(url):
    if urllib.parse.urlsplit(url).scheme != "https":
        raise ValueError("Wymagany HTTPS")
    req = urllib.request.Request(url, headers={
        "Origin": ORIGIN, "User-Agent": "LG-NEWS-SourceAudit/1.0 (public RSS availability check)",
        "Accept": "application/rss+xml, application/xml, application/json, text/xml, */*"})
    start = time.monotonic()
    with urllib.request.urlopen(req, timeout=12) as res:
        if urllib.parse.urlsplit(res.geturl()).scheme != "https":
            raise ValueError("Przekierowanie poza HTTPS")
        raw = res.read(MAX_BYTES + 1)
        if len(raw) >= MAX_BYTES:
            raise ValueError("Odpowiedź przekracza limit aplikacji")
        cors = res.headers.get("Access-Control-Allow-Origin", "").strip()
        return raw, res.status, cors in ("*", ORIGIN), round((time.monotonic()-start)*1000)

def allowed_link(link, src):
    try:
        u = urllib.parse.urlsplit(link)
        host = u.hostname or ""
        domain = src["domain"]
        return (u.scheme == "https" and not u.username and not u.password and
            (host in (domain, "www."+domain) or
             src.get("allowSubdomains") and host.endswith("."+domain)))
    except (ValueError, TypeError):
        return False

def title_key(title):
    return re.sub(r"\s+", " ", title.casefold()).strip()

def metrics(rows, src, now):
    dates, lengths, detailed, keys = [], [], [], []
    matched = 0
    for row in rows:
        title = plain(row.get("title"))
        link = row.get("link") or ""
        date = parse_date(row.get("pubDate"))
        if not title or not date or not allowed_link(link, src):
            continue
        if re.search(r"materiał (sponsorowany|partnera)|lokowanie produktu|kupon bukmacherski", title, re.I):
            continue
        desc = plain(row.get("description"))
        if src.get("taxOnly") and not re.search(r"podat|fiskus|skarb[oó]|ksi[eę]g|rachunk|sk[łl]adk|zasi[łl]|emerytur|wynagrodze|kodeks pracy|prawo pracy|urlop|ksef|\b(vat|pit|cit|pcc|zus|ppk|kadr)\b", title+" "+desc, re.I):
            continue
        if date > now+dt.timedelta(minutes=5):
            continue
        matched += 1
        dates.append(date)
        if date <= now-dt.timedelta(days=7):
            continue
        rich = plain(row.get("content") or row.get("content:encoded"))
        if src["source"] == "Nauka w Polsce":
            desc = rich = ""
        if desc == title:
            desc = ""
        lengths.append(min(1000, len(desc)))
        detailed.append(min(1200, max(len(desc), len(rich))))
        keys.append((title_key(title), link))
    return dict(raw_items=len(rows), eligible_items=matched, fresh_items=len(keys),
        newest=max(dates).isoformat() if dates else None,
        median_description=round(statistics.median(lengths)) if lengths else 0,
        median_detail=round(statistics.median(detailed)) if detailed else 0,
        no_description=sum(n == 0 for n in lengths), short_description=sum(n < 150 for n in lengths),
        _keys=keys)

def audit(src, now):
    url = src["url"]
    result = dict(category=src["category"], source=src["source"], url=url,
        mode="wp" if src.get("wordpress") else "json" if src.get("json") else "rss")
    try:
        raw, status, cors, elapsed = get(url)
        result.update(http=status, cors=cors, milliseconds=elapsed)
        m = metrics(items(raw, result["mode"]), src, now)
        result.update(m)
        if not cors:
            result.update(status="CORS", reason="Brak nagłówka zezwalającego na odczyt z GitHub Pages")
        elif not m["fresh_items"]:
            result.update(status="STALE" if m["eligible_items"] else "EMPTY",
                          reason="Brak kwalifikujących się wiadomości z ostatnich 7 dni")
        elif m["median_description"] < 100:
            result.update(status="SHORT", reason="Mediana opisu poniżej 100 znaków")
        else:
            result.update(status="OK", reason="")
    except urllib.error.HTTPError as e:
        result.update(status="HTTP", http=e.code, reason="HTTP "+str(e.code))
    except Exception as e:
        result.update(status="ERROR", reason=str(e)[:200])
    if result["mode"] == "json" and result["status"] in ("HTTP", "ERROR", "CORS", "EMPTY"):
        direct = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query).get("rss_url", [])
        if direct:
            try:
                raw, status, cors, _ = get(direct[0])
                count = len(xml_items(raw))
                result["direct_check"] = dict(http=status, cors=cors, raw_items=count)
            except Exception as e:
                result["direct_check"] = dict(error=str(e)[:160])
    return result

def escape(s):
    return str(s or "").replace("|", r"\|").replace("\n", " ").replace("\r", " ")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        sample = b'<rss><channel><item><title>A</title><link>https://example.com/a</link><description>Text</description><pubDate>Wed, 16 Dec 2026 08:00:00 GMT</pubDate></item></channel></rss>'
        rows = xml_items(sample)
        assert len(rows) == 1 and rows[0]["title"] == "A"
        assert plain("<p>Test &amp; tekst</p><script>hidden</script>") == "Test & tekst"
        assert parse_date("2026-12-16 08:00:00").tzinfo == UTC
        assert metrics(rows, {"domain":"example.com","source":"Test"}, dt.datetime(2026,12,16,9,tzinfo=UTC))["fresh_items"] == 1
        print("Self-test OK; catalogue entries:", len(catalogue()))
        return
    now = dt.datetime.now(UTC)
    feeds = catalogue()
    OUT.mkdir(exist_ok=True)
    latest = OUT / "sources-latest.json"
    try:
        previous = json.loads(latest.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        previous = {}
    old = {(r["category"],r["url"]):r for r in previous.get("sources",[])}
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(lambda f:audit(f,now), feeds))
    seen = collections.defaultdict(set)
    good = {"OK", "SHORT"}
    for r in results:
        keys = r.pop("_keys", [])
        cat = r["category"]
        duplicates = 0
        for title, link in keys:
            k1,k2 = ("title",title),("link",link)
            duplicates += int(k1 in seen[cat] or k2 in seen[cat])
            seen[cat].update((k1,k2))
        r["duplicates"] = duplicates
        r["failure_streak"] = 0 if r["status"] in good else old.get((cat,r["url"]),{}).get("failure_streak",0)+1
        r["review"] = r["failure_streak"] >= 3
    counts = dict(collections.Counter(r["status"] for r in results))
    report = dict(checked_at=now.isoformat(), total=len(results), status_counts=counts, sources=results)
    latest.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    md = ["# LG-NEWS – kontrola źródeł", "", "Kontrola UTC: "+now.isoformat(timespec="seconds"),
          "", "Liczba wpisów: "+str(len(results))+". Dostępne (OK/SHORT): "+str(sum(r["status"] in good for r in results))+".",
          "", "Statusy: "+", ".join(f"{k}: {v}" for k,v in sorted(counts.items()))+".",
          "", "OK = aktualny kanał z CORS; SHORT = działa, ale krótkie opisy; CORS = brak dostępu z przeglądarki; STALE = stare; EMPTY = brak pasujących; HTTP/ERROR = błąd.",
          "", "Duplikaty: identyczny znormalizowany nagłówek lub link w obrębie kategorii, przypisany kolejnemu kanałowi. Po 3 kolejnych nieudanych raportach: DO SPRAWDZENIA. Nie usuwamy automatycznie źródeł.",
          "", "Kontrola HTTP/CORS z serwera GitHub i przybliżone metryki RSS – nie test fizycznego LG ani wszystkich filtrów regionalnych/tematycznych aplikacji. Nie zapisujemy treści artykułów.",
          "", "| Kategoria | Źródło | Status | Świeże | Mediana opisu / szczegółu (znaki) | Duplikaty | Seria błędów | Uwagi |",
          "|---|---|---|---:|---:|---:|---:|---|"]
    for r in results:
        note=r.get("reason","")
        if "direct_check" in r:
            note += "; bezpośredni RSS: "+json.dumps(r["direct_check"],ensure_ascii=False)
        if r["review"]:
            note += "; DO SPRAWDZENIA"
        md.append("| "+" | ".join(map(escape,[r["category"],r["source"],r["status"],r.get("fresh_items",0),
            str(r.get("median_description",0))+" / "+str(r.get("median_detail",0)),r["duplicates"],r["failure_streak"],note]))+" |")
    (OUT/"sources-latest.md").write_text("\n".join(md)+"\n",encoding="utf-8")
    print(json.dumps({"total":len(results),"statuses":counts},ensure_ascii=False))

if __name__ == "__main__":
    main()
