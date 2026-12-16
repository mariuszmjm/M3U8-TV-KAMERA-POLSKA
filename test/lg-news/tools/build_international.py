#!/usr/bin/env python3
"""Small experimental international bulletin, with bounded RSS and offline translation."""
import datetime as dt
import email.utils
import hashlib
import html
import json
import re
import urllib.request
from urllib.parse import urlsplit
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
UTC=dt.timezone.utc
NOW=dt.datetime.now(UTC)
# Only sources with documented re-use conditions are enabled in the public trial.
SOURCES=[
    dict(country="GB",lang="en",source="GOV.UK",category="Świat",
        url="https://www.gov.uk/search/news-and-communications.atom",domain="gov.uk",
        credit="Contains public sector information licensed under the Open Government Licence v3.0. https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"),
    dict(country="ES",lang="es",source="La Moncloa",category="Świat",
        url="https://www.lamoncloa.gob.es/paginas/rss.aspx?tipo=2",domain="lamoncloa.gob.es",
        credit="Origen de los datos: sitio web de lamoncloa.gob.es. Ministerio de la Presidencia. https://www.lamoncloa.gob.es/paginas/es_avisolegal.aspx"),
    dict(country="DE",lang="de",source="Destatis",category="Biznes",
        url="https://www.destatis.de/SiteGlobals/Functions/RSSFeed/DE/RSSNewsfeed/Aktuell.xml",domain="destatis.de",
        credit="Statistisches Bundesamt (Destatis), Datenlizenz Deutschland – Namensnennung – Version 2.0. Auszug, ggf. automatisch übersetzt. https://www.destatis.de/DE/Service/Impressum/_inhalt.html"),
    dict(country="PT",lang="pt",source="INE Portugal",category="Biznes",
        url="https://www.ine.pt/ine/rssfeed_dst.jsp?",domain="ine.pt",title_only=True,
        credit="Fonte: Instituto Nacional de Estatística, I.P. – Portugal. Informação estatística, CC BY 4.0. Título, eventualmente traduzido. https://creativecommons.org/licenses/by/4.0/"),
    dict(country="ES",lang="es",source="Open Data Euskadi",category="Regionalne",region="PV",
        url="https://www.euskadi.eus/r01hSearchResultWar/r01hPresentationRSS.jsp?r01kLang=es&r01kPageContents=%2Finformacion%2F&r01kQry=tC%3Aeuskadi%3BtT%3Anota_prensa%2Cnoticia%3Bm%3AdocumentLanguage.EQ.es%2CdocumentAuthor.NEQ.Kulturklik-Administrator%3Bp%3AInter_portal%2CInter",domain="euskadi.eus",
        credit="Fuente: Open Data Euskadi / Gobierno Vasco. Extracto y traducción automática, sin carácter oficial. https://opendata.euskadi.eus/catalogo/-/noticias-y-notas-de-prensa-que-se-publican-en-la-red-de-portales-de-euskadieus/"),
    dict(country="PL",lang="pl",source="Główny Urząd Statystyczny",category="Biznes",
        url="https://stat.gov.pl/rss/pl/5438/8.xml",domain="stat.gov.pl",
        credit="Źródło: GUS. Informacja przetworzona przez LG-NEWS. https://bip.stat.gov.pl/kontakt/ponowne-wykorzystywanie-informacji-sektora-publicznego/"),
]
# Pending permission review, no copying or translation from these feeds yet.
CANDIDATES=[
    {"country":"DE","source":"Tagesschau","url":"https://www.tagesschau.de/xml/rss2"},
    {"country":"PT","source":"RTP Notícias","url":"https://www.rtp.pt/noticias/rss"},
]
TARGETS=("pl","en","de","es","pt")
MAX_ITEMS=5

def clean(value,limit):
    s=re.sub(r"<[^>]*>"," ",str(value or ""))
    s=re.sub(r"\s+"," ",html.unescape(s)).strip()
    if len(s)>limit:
        s=s[:limit].rsplit(" ",1)[0]+"…"
    return s

def date(value):
    try:
        d=dt.datetime.fromisoformat(value.replace("Z","+00:00"))
    except ValueError:
        try:
            d=email.utils.parsedate_to_datetime(value)
        except (ValueError,TypeError):
            return None
    if not d:
        return None
    return (d if d.tzinfo else d.replace(tzinfo=UTC)).astimezone(UTC)

def safe_link(url,domain):
    try:
        u=urlsplit(url)
        return u.scheme=="https" and not u.username and not u.password and (u.hostname==domain or (u.hostname or "").endswith("."+domain))
    except ValueError:
        return False

def parse(raw,src):
    root=ET.fromstring(raw)
    def tag(e):return e.tag.rsplit("}",1)[-1]
    result=[]
    for node in root.iter():
        if tag(node) not in ("item","entry"):continue
        def field(*names):
            for name in names:
                for e in node:
                    if tag(e)==name:
                        return "".join(e.itertext()).strip()
            return ""
        link=field("link")
        if not link:
            link=next((x.get("href","") for x in node if tag(x)=="link" and x.get("rel","alternate")=="alternate"),"")
        title=clean(field("title"),220)
        desc="" if src.get("title_only") else clean(field("description","summary"),360)
        d=date(field("pubDate","published","updated","date"))
        if not title or not safe_link(link,src["domain"]) or not d:continue
        if d<NOW-dt.timedelta(days=7) or d>NOW+dt.timedelta(minutes=5):continue
        # Avoid third-party copyrighted material explicitly marked as such.
        if re.search(r"third.party copyright|all rights reserved|derechos reservados|copyright.*(?:Reuters|AFP|AP)",desc,re.I):continue
        ident=hashlib.sha256(link.encode()).hexdigest()[:20]
        result.append(dict(id=ident,country=src["country"],lang=src["lang"],source=src["source"],category=src["category"],region=src.get("region",""),title=title,description=desc,link=link,date=d.isoformat(),credit=src["credit"],translations={}))
    unique={x["id"]:x for x in result}
    return sorted(unique.values(),key=lambda x:x["date"],reverse=True)[:MAX_ITEMS]

def fetch(src):
    req=urllib.request.Request(src["url"],headers={"User-Agent":"LG-NEWS-International/0.1 (public feed reader)"})
    with urllib.request.urlopen(req,timeout=18) as res:
        if not safe_link(res.geturl(),src["domain"]):raise ValueError("Unexpected redirect")
        raw=res.read(2_000_001)
        if len(raw)>2_000_000:raise ValueError("Feed too large")
    return parse(raw,src)

def models():
    try:
        import argostranslate.package as pkg
        import argostranslate.translate as tr
        pkg.update_package_index()
        available=pkg.get_available_packages()
        installed={(p.from_code,p.to_code) for p in pkg.get_installed_packages()}
        # English as bridge, with a direct route if available and already installed.
        for pair in [("en","pl"),("pl","en"),("es","en"),("en","es"),("en","de"),("de","en"),("en","pt"),("pt","en")]:
            if pair in installed:continue
            p=next((p for p in available if (p.from_code,p.to_code)==pair),None)
            if p is None:
                print("Missing model",pair);continue
            try:
                pkg.install_from_path(p.download())
            except Exception as e:
                print("Model unavailable",pair,type(e).__name__)
        return tr
    except Exception as e:
        print("Translation engine unavailable",type(e).__name__,str(e)[:160])
        return None

def main():
    out=ROOT/"international-data.json"
    try:old=json.loads(out.read_text(encoding="utf-8"))
    except (OSError,ValueError):old={}
    old_items={x["id"]:x for x in old.get("items",[])}
    rows=[];report=[]
    for src in SOURCES:
        try:
            items=fetch(src)
            report.append({"source":src["source"],"country":src["country"],"region":src.get("region",""),"count":len(items)})
        except Exception as e:
            items=[]
            report.append({"source":src["source"],"country":src["country"],"region":src.get("region",""),"error":str(e)[:180]})
        if not items:
            items=[x for x in old_items.values() if x["source"]==src["source"] and (date(x["date"]) or dt.datetime.min.replace(tzinfo=UTC))>=NOW-dt.timedelta(days=7)][:MAX_ITEMS]
        rows.extend(items)
    unique={}
    for item in rows:
        if item["id"] not in unique or item.get("region"):
            unique[item["id"]]=item
    rows=list(unique.values())
    tr=models() if rows else None
    errors=0
    missing_engine=tr is None and bool(rows)
    for item in rows:
        prev=old_items.get(item["id"],{})
        if prev.get("title")==item["title"] and prev.get("description")==item["description"]:
            item["translations"]=prev.get("translations",{})
        for target in TARGETS:
            if target==item["lang"] or target in item["translations"] or not tr:continue
            try:
                title=tr.translate(item["title"],item["lang"],target)
                desc=tr.translate(item["description"],item["lang"],target) if item["description"] else ""
                if title.strip():item["translations"][target]={"title":title,"description":desc}
            except Exception as e:
                errors+=1
                print("Translation failed",item["lang"],target,type(e).__name__)
    # Round-robin countries, then chronological within each source.
    grouped=[[x for x in rows if x["country"]==c] for c in ("PL","DE","ES","PT","GB")]
    ordered=[]
    for i in range(max((len(g) for g in grouped),default=0)):
        for g in grouped:
            if i<len(g):ordered.append(g[i])
    data={"generated_at":NOW.isoformat(),"items":ordered,"sources":report,"pending_sources":CANDIDATES,"translation_errors":errors,"translation_engine_available":not missing_engine,"translated":sum(len(x["translations"]) for x in ordered)}
    # Never replace a working bulletin by an empty or untranslated one after a temporary failure.
    if not ordered or (old.get("translated",0)>0 and not data["translated"]):
        raise RuntimeError("No usable international bulletin; preserve previous data")
    out.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in data.items() if k!="items"},ensure_ascii=False))
    if rows and not data["translated"] and any(x["lang"] != "pl" for x in rows):
        print("::warning::No translations generated; original-only bulletin")
if __name__=="__main__":
    main()
