#!/usr/bin/env python3
"""Small experimental international bulletin, with bounded RSS and offline translation."""
import datetime as dt
import email.utils
import hashlib
import html
import json
import re
import urllib.request
from urllib.parse import urlsplit, urljoin, urlencode
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
RIGHTS=json.loads(next(line[len('var SOURCE_RULES='):-1] for line in (ROOT/'source-rights.js').read_text(encoding='utf-8').splitlines() if line.startswith('var SOURCE_RULES=')))
def rights(url):
    try:
        p=urlsplit(url)
        host=(p.hostname or '').removeprefix('www.')
        if p.scheme!='https' or p.port or p.username or p.password:return None
    except ValueError:return None
    return next((r for r in RIGHTS if r['host']==host and ((p.path or '/')==r['path'] if r.get('exact') else (p.path or '/').startswith(r['path'])) and r['mode']=='public'),None)

def rights_item(item):
    if item.get('rights')=='B':return None
    r=rights(item.get('link',''))
    if not r:return None
    if r["host"]=="ine.pt" and item.get("source")!="INE Portugal":return None
    for key in ('description','detail','originalDesc'):item.pop(key,None)
    item['description']=''
    item['translations']={lang:{'title':t['title'],'description':''} for lang,t in item.get('translations',{}).items() if r['translate'] and isinstance(t,dict) and t.get('title')}
    item['credit']=item['source']+' · '+r['license']+' · '+r['terms']+' · Tytuł; tłumaczenie nieoficjalne, jeśli zastosowano.'
    item['rights']='A'
    return item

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
        url="https://www.destatis.de/SiteGlobals/Functions/RSSFeed/DE/RSSNewsfeed/Aktuell.xml?nn=241288",domain="destatis.de",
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
# Official public-information listings, with factual headline and direct source link.
# No article scraping; do not copy photographs, bylines or full articles.
def pl_listing(name,section,slug,category,region=""):
    return dict(country="PL",lang="pl",source=name,category=category,region=region,
        url="https://www.gov.pl/web/"+section+("/"+slug if slug else ""),domain="gov.pl",
        format="listing",path_prefix="/web/"+section+"/",title_only=True,
        credit="Źródło: "+name+" (gov.pl). Nagłówek informacji publicznej, ewentualnie tłumaczenie automatyczne; nie jest tłumaczeniem urzędowym.")
SOURCES.extend([
    pl_listing("Kancelaria Premiera","premier","wydarzenia","Polska"),
    pl_listing("Ministerstwo Cyfryzacji","cyfryzacja","wiadomosci","Technologie"),
    pl_listing("Ministerstwo Kultury","kultura","aktualnosci","Kultura"),
    pl_listing("Ministerstwo Sportu i Turystyki","sport","wiadomosci","Sport"),
    pl_listing("Ministerstwo Klimatu i Środowiska","klimat","wiadomosci","Natura"),
    pl_listing("Ministerstwo Finansów","finanse","wiadomosci","Podatki"),
    pl_listing("Ministerstwo Nauki","nauka","komunikaty-mnisw","Ciekawostki"),
    pl_listing("MSZ","dyplomacja","aktualnosci","Świat"),
    pl_listing("GDDKiA","gddkia","aktualnosci-"+str(NOW.year),"Moto"),
    pl_listing("Mazowiecki Urząd Wojewódzki","uw-mazowiecki","aktualnosci","Regionalne","mz"),
    pl_listing("Warmińsko-Mazurski Urząd Wojewódzki","uw-warminsko-mazurski","aktualnosci","Regionalne","wn"),
    pl_listing("Małopolski Urząd Wojewódzki","uw-malopolski","aktualnosci","Regionalne","ma"),
    dict(country="DE",lang="de",source="Bundesregierung – Pressemitteilungen",category="Polska",
         url="https://www.bundesregierung.de/service/rss/breg-de/1151244/feed.xml",domain="bundesregierung.de",title_only=True,auto_category=True,
         credit="Quelle: Bundesregierung / Bundespresseamt. Amtliche Pressemitteilung, Titel, ggf. automatisch übersetzt."),
    dict(country="PT",lang="pt",source="Governo de Portugal",category="Świat",
         url="https://portugal.gov.pt/pt/gc25/comunicacao/noticias",domain="portugal.gov.pt",
         format="listing",path_prefix="/gc25/comunicacao/noticias/",title_only=True,auto_category=True,
         credit="Fonte: Governo de Portugal. Informação oficial, título e ligação; tradução automática não oficial."),
])
def uk_org(name,slug,category,region=""):
    return dict(country="GB",lang="en",source=name,category=category,region=region,
        url="https://www.gov.uk/search/news-and-communications.atom?"+urlencode({"organisations[]":slug}),domain="gov.uk",
        credit="Contains public sector information licensed under the Open Government Licence v3.0. https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/")
SOURCES.extend([
    uk_org("Environment Agency","environment-agency","Natura"),
    uk_org("Department for Culture, Media and Sport","department-for-culture-media-and-sport","Kultura"),
    uk_org("Department for Science, Innovation and Technology","department-for-science-innovation-and-technology","Technologie"),
    uk_org("HM Revenue & Customs","hm-revenue-customs","Podatki"),
    uk_org("Department for Transport","department-for-transport","Moto"),
    uk_org("Department for Business and Trade","department-for-business-and-trade","Biznes"),
    uk_org("Scotland Office","office-of-the-secretary-of-state-for-scotland","Regionalne","SCT"),
    uk_org("Wales Office","office-of-the-secretary-of-state-for-wales","Regionalne","WLS"),
    uk_org("Northern Ireland Office","northern-ireland-office","Regionalne","NIR"),
])
# Additional public-information and regional feeds. Only factual headlines for newly added sources.
def public_rss(country,lang,source,category,url,domain,region=""):
    return dict(country=country,lang=lang,source=source,category=category,url=url,domain=domain,
        region=region,title_only=True,credit="Source / źródło: "+source+". Public information headline; automatic translation, not official.")
SOURCES.extend([
    public_rss("PL","pl","Urząd Regulacji Energetyki","Biznes","https://www.ure.gov.pl/dokumenty/rss/9-rss-424.rss","ure.gov.pl"),
    public_rss("DE","de","Bawaria – Ministerstwo Spraw Wewnętrznych","Regionalne","https://www.stmi.bayern.de/news/rss/pressemitteilungen?type=9818","bayern.de","BY"),
    public_rss("DE","de","Bawaria – Landesamt für Umwelt","Natura","https://www.lfu.bayern.de/pressemitteilungen/rss/rss.xml","bayern.de","BY"),
    public_rss("ES","es","BOE – przepisy podatkowe","Podatki","https://www.boe.es/rss/canal_leg.php?c=128&l=l","boe.es"),
    public_rss("ES","es","BOE – środowisko","Natura","https://www.boe.es/rss/canal_leg.php?c=119&l=l","boe.es"),
    public_rss("ES","es","BOE – nauka i technologia","Technologie","https://www.boe.es/rss/canal_leg.php?c=129&l=l","boe.es"),
    public_rss("ES","es","BOE – kultura","Kultura","https://www.boe.es/rss/canal_leg.php?c=107&l=l","boe.es"),
    public_rss("ES","es","BOE – turystyka","Podróże","https://www.boe.es/rss/canal_leg.php?c=133&l=l","boe.es"),
    pl_listing("Ministerstwo Rolnictwa","rolnictwo","wiadomosci","Natura"),
    pl_listing("Ministerstwo Infrastruktury","infrastruktura","aktualnosci","Moto"),
    pl_listing("Ministerstwo Nauki – aktualności","nauka","wiadomosci","Ciekawostki"),
    pl_listing("Ministerstwo Funduszy i Polityki Regionalnej","fundusze-regiony","aktualnosci1","Biznes"),
    pl_listing("Ministerstwo Rozwoju i Technologii","rozwoj-technologia","wiadomosci","Technologie"),
    pl_listing("Ministerstwo Edukacji","edukacja","wiadomosci","Ciekawostki"),
    pl_listing("Ministerstwo Rodziny i Pracy","rodzina","aktualnosci-wiadomosci","Podatki"),
    dict(country="GB",lang="en",source="Scottish Government",category="Regionalne",region="SCT",
         url="https://www.gov.scot/news/",domain="gov.scot",format="listing",path_prefix="/news/",title_only=True,
         credit="Scottish Government. Public information headline. Contains public sector information licensed under the Open Government Licence v3.0."),
    dict(country="PT",lang="pt",source="Governo Regional dos Açores",category="Regionalne",region="AC",
         url="https://portal.azores.gov.pt/web/comunicacao/rss",domain="azores.gov.pt",format="discover",title_only=True,
         credit="Fonte: Governo Regional dos Açores. Título de informação pública, tradução não oficial."),
])
# New themes: public-sector headline feeds, with subject-specific filters.
SOURCES.extend([
    pl_listing("Ministerstwo Zdrowia","zdrowie","aktualnosci","Zdrowie i życie"),
    pl_listing("Ministerstwo Sprawiedliwości","sprawiedliwosc","aktualnosci","Prawo i społeczeństwo"),
    pl_listing("Komitet do Spraw Pożytku Publicznego","pozytek","aktualnosci","Dobre wiadomości"),
    pl_listing("Ministerstwo Cyfryzacji – społeczeństwo cyfrowe","cyfryzacja","wiadomosci","Media społecznościowe"),
    pl_listing("Ministerstwo Kultury – dziedzictwo","kultura","aktualnosci","Historia i tajemnice"),
    pl_listing("Ministerstwo Nauki – odkrycia","nauka","wiadomosci","Nauka i kosmos"),
    dict(public_rss("PL","pl","POLSA","Nauka i kosmos","https://polsa.gov.pl/feed/","polsa.gov.pl"),auto_category=True),
    uk_org("UK Space Agency","uk-space-agency","Nauka i kosmos"),
    uk_org("Department of Health and Social Care","department-of-health-and-social-care","Zdrowie i życie"),
    uk_org("Ministry of Justice","ministry-of-justice","Prawo i społeczeństwo"),
    uk_org("UK Research and Innovation","uk-research-and-innovation","Nauka i kosmos"),
    uk_org("Charity Commission","charity-commission","Dobre wiadomości"),
    uk_org("Ofcom","ofcom","Media i IPTV"),
    dict(public_rss("DE","de","Robert Koch-Institut","Zdrowie i życie","https://www.rki.de/DE/Aktuelles/Neuigkeiten-und-Presse/Newsletter-und-RSS-Feeds/newsletter-und-rss-feeds-node.html","rki.de"),format="discover"),
    dict(public_rss("DE","de","Research in Germany","Nauka i kosmos","https://www.research-in-germany.org/Footer/rss-newsfeed.html","research-in-germany.org"),format="discover",auto_category=True),
    dict(public_rss("PT","pt","Direção-Geral da Saúde","Zdrowie i życie","https://www.dgs.pt/paginas-de-sistema/rss.aspx","dgs.pt"),format="discover"),
])
# Shared-source variants must be classified from actual headlines, not from arbitrary labels.
for src in SOURCES:
    if src["source"] in ("Ministerstwo Cyfryzacji – społeczeństwo cyfrowe","Ministerstwo Kultury – dziedzictwo","Komitet do Spraw Pożytku Publicznego","Charity Commission","Ofcom"):
        src["auto_category"]=True
        src["only_category"]=src["category"]
    if src["source"] in ("UK Research and Innovation","UK Space Agency","Ministerstwo Nauki – odkrycia"):
        src["auto_category"]=True

# New country rollout: small, reviewed public-information feeds first.
# No general-purpose redistribution of Russian/Chinese commercial press.
def reviewed(country,lang,source,category,url,domain,credit,publisher_type,**extra):
    return dict(country=country,lang=lang,source=source,category=category,url=url,domain=domain,
                title_only=True,credit=credit,publisher_type=publisher_type,**extra)
SOURCES.extend([
    reviewed("US","en","NASA","Nauka i kosmos","https://www.nasa.gov/news-release/feed/","nasa.gov",
        "NASA – official news release headline; automatic translation. No NASA imagery. https://www.nasa.gov/nasa-brand-center/images-and-media/","Instytucja publiczna"),
    reviewed("US","en","NSF","Nauka i kosmos","https://www.nsf.gov/rss","nsf.gov",
        "U.S. National Science Foundation – official headline; automatic translation. https://www.nsf.gov/rss","Instytucja publiczna",format="discover",auto_category=True),
    reviewed("US","en","SEC","Biznes","https://www.sec.gov/newsroom/press-releases","sec.gov",
        "U.S. Securities and Exchange Commission – official release headline; automatic translation. https://www.sec.gov/about/rss-feeds","Informacja urzędowa",format="discover"),
    reviewed("FR","fr","Service Public / DILA","Prawo i społeczeństwo","https://www.service-public.gouv.fr/abonnements/rss/actu-actualites-particuliers.rss","service-public.gouv.fr",
        "Service Public / DILA – Licence Ouverte 2.0; titre, traduction automatique non officielle. https://www.service-public.gouv.fr/P10008","Informacja urzędowa",auto_category=True),
    reviewed("FR","fr","Entreprendre Service Public / DILA","Biznes","https://www.service-public.gouv.fr/abonnements/rss/actu-actu-pro.rss","service-public.gouv.fr",
        "Entreprendre Service Public / DILA – Licence Ouverte 2.0; titre, traduction automatique non officielle. https://www.service-public.gouv.fr/P10008","Informacja urzędowa",auto_category=True),
])
# 2026-12-17: supplement regional coverage with official listings.
# Headlines and links only, with source and unofficial-translation attribution.
SOURCES.extend([
    pl_listing("Dolnośląski Urząd Wojewódzki","dolnoslaski-uw","aktualnosci2","Regionalne","ds"),
    pl_listing("Świętokrzyski Urząd Wojewódzki","uw-swietokrzyski","aktualnosci","Regionalne","sk"),
    pl_listing("Podlaski Urząd Wojewódzki","uw-podlaski","wiadomosci","Regionalne","pd"),
    pl_listing("Lubelski Urząd Wojewódzki","uw-lubelski","wiadomosci","Regionalne","lu"),
    pl_listing("Pomorski Urząd Wojewódzki","uw-pomorski","wiadomosci","Regionalne","pm"),
    pl_listing("Zachodniopomorski Urząd Wojewódzki","uw-zachodniopomorski","wiadomosci","Regionalne","zp"),
    dict(uk_org("Department for Work and Pensions","department-for-work-pensions","Prawo i społeczeństwo"),title_only=True),
    dict(uk_org("Department for Education","department-for-education","Prawo i społeczeństwo"),title_only=True),
    dict(uk_org("Natural England","natural-england","Natura"),title_only=True),
    dict(uk_org("Food Standards Agency","food-standards-agency","Zdrowie i życie"),title_only=True),
    reviewed("US","en","U.S. Bureau of Labor Statistics","Biznes","https://www.bls.gov/feed/bls_latest.rss","bls.gov",
        "U.S. Bureau of Labor Statistics (BLS), public domain except third-party material. Headline, automatic translation; https://www.bls.gov/opub/copyright-information.htm","Instytucja publiczna"),
])
# Local authorities, factual title/link only. Attribution and terms are source-specific.
def municipal_pl(name,section,slug,region,terms):
    prefix="/web/"+section
    return dict(country="PL",lang="pl",source=name,category="Regionalne",region=region,
        url="https://samorzad.gov.pl"+prefix+("/"+slug if slug else ""),
        domain="samorzad.gov.pl",format="listing",path_prefix=prefix+"/",title_only=True,
        credit="Źródło: "+name+". Data publikacji przy wiadomości. Informacja przetworzona przez LIBRA NEWS, ewentualnie tłumaczenie nieoficjalne. Organ nie odpowiada za dalsze wykorzystanie. "+terms,
        publisher_type="Informacja samorządowa")

SOURCES.extend([
    municipal_pl("Starostwo Powiatowe w Lipsku","powiat-lipski","", "mz",
        "https://samorzad.gov.pl/web/powiat-lipski/ponowne-wykorzystywanie-informacji-sektora-publicznego"),
    municipal_pl("Urząd Gminy Fałków","gmina-falkow","", "sk",
        "https://samorzad.gov.pl/web/gmina-falkow/otwarte-dane-i-ponowne-wykorzystywanie-informacji-sektora-publicznego"),
    municipal_pl("Gmina Konstantynów Łódzki","gmina-konstantynow-lodzki","", "ld",
        "https://samorzad.gov.pl/web/gmina-konstantynow-lodzki/ponowne-wykorzystywanie-informacji-sektora-publicznego"),
    municipal_pl("Urząd Gminy Dobroń","gmina-dobron","", "ld",
        "https://samorzad.gov.pl/web/gmina-dobron/ponowne-wykorzystywanie-informacji-sektora-publicznego"),
    municipal_pl("Gmina Augustów","gmina-augustow","", "pd",
        "https://samorzad.gov.pl/web/gmina-augustow/ponowne-wykorzystanie"),
    municipal_pl("Gmina Olszanka","gmina-olszanka","", "op",
        "https://samorzad.gov.pl/web/gmina-olszanka/ponowne-wykorzystywanie-informacji-sektora-publicznego"),
    municipal_pl("Starostwo Powiatowe w Zambrowie","powiat-zambrowski","", "pd",
        "https://samorzad.gov.pl/web/powiat-zambrowski/ponowne-wykorzystanie-informacji-sektora-publicznego"),
    pl_listing("Kujawsko-Pomorski Urząd Wojewódzki","uw-kujawsko-pomorski","","Regionalne","kp"),
    pl_listing("Lubuski Urząd Wojewódzki","uw-lubuski","","Regionalne","lb"),
    pl_listing("Łódzki Urząd Wojewódzki","uw-lodzki","","Regionalne","ld"),
    pl_listing("Opolski Urząd Wojewódzki","uw-opolski","","Regionalne","op"),
    pl_listing("Podkarpacki Urząd Wojewódzki","uw-podkarpacki","","Regionalne","pk"),
    reviewed("GB","en","Wandsworth Borough Council","Regionalne","https://www.wandsworth.gov.uk/rss/news","wandsworth.gov.uk",
        "Wandsworth Borough Council; factual headline, automatic translation; Open Government Licence where applicable. https://www.wandsworth.gov.uk/the-council/open-data-and-transparency/using-our-data/","Informacja samorządowa",region="ENG"),
])

# Russia and China are archived; unreviewed sources cannot
# enter the published corpus. The country rollout is intentionally staged.

# 2026-12-31: practical, current public information and individually reviewed Seoul notices.
SOURCES.extend([
    pl_listing("Główny Inspektorat Sanitarny","gis","wiadomosci","Zdrowie i życie"),
    pl_listing("Narodowe Centrum Badań i Rozwoju","ncbr","aktualnosci","Technologie"),
    pl_listing("Komenda Główna PSP","kgpsp","aktualnosci","Polska"),
    uk_org("Department for Environment, Food & Rural Affairs","department-for-environment-food-rural-affairs","Natura"),
    dict(country="KR",lang="en",source="Seoul Metropolitan Government (SMG)",category="Kultura",
        url="https://english.seoul.go.kr/five-new-seoul-exemplary-hanoks-selected-including-baekujae/",domain="english.seoul.go.kr",
        credit="Seoul Metropolitan Government (SMG), 2026, KOGL Type 1; reviewed City News items only.",
        format="manual",title_only=True,publisher_type="Informacja samorządowa"),
])
# General government bulletins are classified by subject rather than country alone.
for src in SOURCES:
    if src["source"] in ("La Moncloa","GOV.UK"):
        src["auto_category"]=True
# Pending permission review, no copying or translation from these feeds yet.
CANDIDATES=[
    {"country":"ES","source":"Ayuntamiento de Bilbao – Open Data Euskadi","url":"https://opendata.euskadi.eus/catalogo/-/noticias-bilbao/","region":"PV","reason":"Official municipal RSS; verify licence and actual feed response before enabling."},
    {"country":"DE","source":"Berlin – Bezirksämter / Presseportal","url":"https://www.berlin.de/presse/hilfe/","region":"BE","reason":"Official local press releases; verify source-specific reuse and translation terms."},
    {"country":"GB","source":"Salford City Council","url":"https://www.salford.gov.uk/contacts/rss-feeds/","region":"ENG","reason":"Official local RSS; verify licence for redistribution and translation."},
    {"country":"PL","source":"Powiat Hajnowski","url":"https://samorzad.gov.pl/web/powiat-hajnowski/","region":"pd","reason":"Verify exact reuse conditions."},
    {"country":"PL","source":"Powiat Wołomiński","url":"https://samorzad.gov.pl/web/powiat-wolominski/strona-glowna","region":"mz","reason":"Verify exact reuse conditions."},
    {"country":"DE","source":"Tagesschau","url":"https://www.tagesschau.de/xml/rss2"},
    {"country":"PT","source":"RTP Notícias","url":"https://www.rtp.pt/noticias/rss"},
]
NEW_CATEGORIES={"Media społecznościowe","Media i IPTV","Nie z tej ziemi","Nauka i kosmos","Świat jutra","Zdrowie i życie","Historia i tajemnice","Dobre wiadomości","Prawo i społeczeństwo","Inspiracje"}
TARGETS=("pl","en","de","es","pt","fr","ru","zh")
COUNTRIES=tuple(dict.fromkeys(src["country"] for src in SOURCES))
REVIEWED_ONLY={"RU","CN","IR","CU","KP"}
REVIEWED_TOPICS={"Biznes","Sport","Technologie","Kultura","Podróże","Moto","Podatki","Ciekawostki","Regionalne","Natura","Media społecznościowe","Media i IPTV","Nie z tej ziemi","Nauka i kosmos","Świat jutra","Zdrowie i życie","Historia i tajemnice","Dobre wiadomości","Prawo i społeczeństwo","Inspiracje"}

def editorial_allowed(src, title, desc, link, cat):
    if src["country"] not in REVIEWED_ONLY:return True
    # An explicit, documented, item-level editorial review; a general feed or keyword alone is not approval.
    checked=src.get("reviewed_articles",{}).get(link,{})
    return (cat in REVIEWED_TOPICS and checked.get("title")==title and checked.get("description")==desc and checked.get("category")==cat and bool(checked.get("reviewed_on")) and bool(checked.get("evidence")) and checked.get("rights_verified") is True and checked.get("sanctions_verified") is True and checked.get("nonpolitical_verified") is True)
MAX_ITEMS=5
MAX_PER_GROUP=8
MAX_TOTAL=260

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

def classify(title,description,default):
    text=(title+" "+description).casefold()
    rules=[
        ("Podatki",r"podat|fiskus|taxation|\btax\b|hmrc|impuest|tribut|steuer|fiscal|imposto"),
        ("Media społecznościowe",r"social media|social network|media społecznościow|facebook|instagram|tiktok|reddit|bluesky|soziale medien|soziale netzwerk|redes sociales|redes sociais"),
        ("Media i IPTV",r"\biptv\b|streaming|telewiz|television|televisión|televisão|fernsehen|broadcast|rundfunk|audiovisual|audiovisuell|vod\b"),
        ("Nie z tej ziemi",r"\bufo\b|\buap\b|niewyjaśnion|unexplained phenomen|unidentified aerial|unbekannte flug|fenómeno inexplic|fenómenos inexplic|anomalous phenomen"),
        ("Historia i tajemnice",r"archeolog|archaeolog|archäolog|arqueolog|starożyt|ancient civilisation|ancient civilization|wykopalisk"),
        ("Nauka i kosmos",r"kosmos|kosmicz|astronom|telescope|teleskop|telescop|space agency|raumfahrt|satellit|satelit|exploración espacial|exploração espacial|wissenschaft|science|ciencia|ciência|research|nauk"),
        ("Zdrowie i życie",r"zdrow|medyc|chorob|pacjent|health|medical|disease|patient|gesundheit|medizin|krankheit|salud|saúde|enfermedad|doença"),
        ("Świat jutra",r"sztuczn[ae] inteligenc|artificial intelligence|inteligencia artificial|künstliche intelligenz|inteligência artificial|robot|quantum comput|komputer kwant|quantencomput|fusion energy|fuzja jądrow"),
        ("Dobre wiadomości",r"wolontariusz roku|volunteer of the year|uratowan|rescued|saved lives|award winner|nagrodzon|laureat|prémio|premiado|ausgezeichnet"),
        ("Prawo i społeczeństwo",r"prawo pracy|kodeks pracy|labour law|employment law|labor law|arbeitsrecht|derecho laboral|direito do trabalho|ministerstwo sprawiedliwości|court ruling|orzeczeni|gerichtsurteil|sentencia judicial"),
        ("Inspiracje",r"wynalaz|invention|erfindung|invenção|invención|prototype|prototyp|prototipo|innovative solution|innowacyjne rozwiązan"),
        ("Sport",r"sport|olimp|olympic|fútbol|football|futebol|fußball|mistrzost|campeonat|campeon"),
        ("Natura",r"przyrod|lasów|leśn|ogr[oó]d|forest|wildlife|nature|biodivers|naturaleza|bosque|wald|naturschutz|natureza|florest|ambiente|environment|climate|klimat"),
        ("Kultura",r"kultur|cultur|museum|muze|museo|bibliot|library|heritage|património|patrimonio|film|teatr|theatre"),
        ("Technologie",r"technolog|digital|cyber|digitális|cyfryzac|inteligencia artificial|künstliche intelligenz|artificial intelligence|inteligência artificial"),
        ("Podróże",r"turyst|touris|turismo|travel|reis[e]|viaje|viagem"),
        ("Moto",r"autostrad|samoch[oó]d|motorway|road safety|vehicle|carretera|tráfico|verkehr|autobahn|rodoviár|estrada"),
        ("Biznes",r"gospodar|ekonom|econom|wirtschaft|business|invest|inwest|empres|unternehmen|inflation|inflacja|precios|preise"),
        ("Ciekawostki",r"nauk|science|wissenschaft|ciencia|ciência|research|investigaci|forschung|badania"),
    ]
    for category,pattern in rules:
        if re.search(pattern,text,re.I):return category
    return default

def make_item(src,title,desc,link,d):
    if not title or not safe_link(link,src["domain"]) or not d or not rights(link):return None
    if d<NOW-dt.timedelta(days=7) or d>NOW+dt.timedelta(minutes=5):return None
    if re.search(r"third.party copyright|all rights reserved|derechos reservados|copyright.*(?:Reuters|AFP|AP)",desc,re.I):return None
    if re.search(r"nabór na stanowisko|zamówienie publiczne|przetarg|oferta pracy|concurso público|job vacancy",title,re.I):return None
    cat=classify(title,desc,"" if src.get("only_category") else src["category"]) if src.get("auto_category") else src["category"]
    if src.get("only_category") and cat!=src["only_category"]:return None
    if cat=="Polska" and src["country"]!="PL":cat="Świat"
    if not editorial_allowed(src,title,desc,link,cat):return None
    if src["country"] in REVIEWED_ONLY and not src.get("publisher_country"):return None
    return dict(id=hashlib.sha256(link.encode()).hexdigest()[:20],country=src["country"],publisher_country=src.get("publisher_country",src["country"]),editorial_reviewed=src["country"] in REVIEWED_ONLY,
        lang=src["lang"],source=src["source"],category=cat,region=src.get("region",""),
        title=title,description=desc,link=link,date=d.isoformat(),credit=src["credit"],publisher_type=src.get("publisher_type","Informacja publiczna"),translations={})

def parse_listing(raw,src):
    from bs4 import BeautifulSoup
    soup=BeautifulSoup(raw,"html.parser")
    result=[]
    months={"january":1,"february":2,"march":3,"april":4,"may":5,"june":6,"july":7,"august":8,"september":9,"october":10,"november":11,"december":12,
            "janeiro":1,"fevereiro":2,"março":3,"abril":4,"maio":5,"junho":6,"julho":7,"agosto":8,"setembro":9,"outubro":10,"novembro":11,"dezembro":12}
    date_re=re.compile(r"\b(?:\d{1,2}\.\d{1,2}\.\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}(?:\s+de)?\s+(?:"+"|".join(months)+r")(?:\s+de)?\s+\d{4})\b",re.I)
    prefix=src["path_prefix"]
    def listing_date(value):
        m=date_re.search(value or "")
        if not m:return None
        rawdate=m.group().lower()
        try:
            if "." in rawdate:return dt.datetime.strptime(rawdate,"%d.%m.%Y").replace(tzinfo=UTC)
            if "-" in rawdate:return dt.datetime.strptime(rawdate,"%Y-%m-%d").replace(tzinfo=UTC)
            parts=rawdate.replace(" de "," ").split()
            return dt.datetime(int(parts[2]),months[parts[1]],int(parts[0]),tzinfo=UTC)
        except (ValueError,KeyError,IndexError):return None
    def article_url(a):
        u=urljoin(src["url"],a.get("href",""))
        p=urlsplit(u)
        if not safe_link(u,src["domain"]) or p.query or p.fragment:return ""
        if not (p.path.startswith(prefix) or p.path.startswith("/pt"+prefix)):return ""
        if p.path.rstrip("/")==urlsplit(src["url"]).path.rstrip("/"):return ""
        return u
    for a in soup.select("a[href]"):
        link=article_url(a)
        if not link:continue
        title_node=a.select_one(".title,.article-title,.news-title,.art-title,h2,h3,h4")
        title=title_node.get_text(" ",strip=True) if title_node else a.get_text(" ",strip=True)
        if not title:continue
        # A date may be a sibling of the title or inside a separate time node.
        # Walk only a small, unambiguous card containing the same article URL.
        d=None;block=a
        for depth in range(5):
            if not block or block.name in ("body","html","main","nav","section"):break
            links={article_url(x) for x in block.select("a[href]") if article_url(x)}
            if links-{link}:break
            time_node=block.select_one("time[datetime], [itemprop=datePublished], .date, .published, .article-date, .news-date")
            if time_node:
                d=listing_date(time_node.get("datetime") or time_node.get("content") or time_node.get_text(" ",strip=True))
            if not d:
                text=block.get_text(" ",strip=True)
                if len(text)<850:
                    hits={m.group() for m in date_re.finditer(text)}
                    if len(hits)==1:d=listing_date(next(iter(hits)))
            if d:break
            block=block.parent
        if not d:continue
        title=clean(date_re.sub("",title).strip(" -–—|"),220)
        title=re.sub(r"\b(?:às\s*)?\d{1,2}[h:]\d{2}\b","",title).strip()
        if len(title)<12 or title.lower() in ("zobacz wszystkie","aktualności"):continue
        item=make_item(src,title,"",link,d)
        if item:result.append(item)
    unique={x["id"]:x for x in result}
    return sorted(unique.values(),key=lambda x:x["date"],reverse=True)[:MAX_ITEMS]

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
        item=make_item(src,title,desc,link,d)
        if item:result.append(item)
    unique={x["id"]:x for x in result}
    return sorted(unique.values(),key=lambda x:x["date"],reverse=True)[:MAX_ITEMS]

def fetch(src):
    req=urllib.request.Request(src["url"],headers={"User-Agent":"LG-NEWS-International/0.1 (public feed reader)"})
    with urllib.request.urlopen(req,timeout=18) as res:
        if not safe_link(res.geturl(),src["domain"]):raise ValueError("Unexpected redirect")
        raw=res.read(2_000_001)
        if len(raw)>2_000_000:raise ValueError("Feed too large")
    if src.get("format")=="discover":
        from bs4 import BeautifulSoup
        soup=BeautifulSoup(raw,"html.parser")
        links=[]
        for a in soup.select("link[type='application/rss+xml'],link[type='application/atom+xml'],a[href*='rss'],a[href*='RSS']"):
            target=urljoin(src["url"],a.get("href",""))
            if target!=src["url"] and safe_link(target,src["domain"]) and target not in links:links.append(target)
        for target in links[:6]:
            try:
                result=fetch(dict(src,url=target,format="rss"))
                if result:return result
            except Exception:continue
        raise ValueError("No current feed discovered on official RSS page")
    return parse_listing(raw,src) if src.get('format')=='listing' else parse(raw,src)

def models():
    try:
        import argostranslate.package as pkg
        import argostranslate.translate as tr
        pkg.update_package_index()
        available=pkg.get_available_packages()
        installed={(p.from_code,p.to_code) for p in pkg.get_installed_packages()}
        # English as bridge, with a direct route if available and already installed.
        for pair in [("en","pl"),("pl","en"),("es","en"),("en","es"),("en","de"),("de","en"),("en","pt"),("pt","en"),("en","fr"),("fr","en"),("en","ru"),("ru","en"),("en","zh"),("zh","en")]:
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

def load_fact_news():
    """Editorial notes are separate from feed collection and must never be auto-paraphrased."""
    path=ROOT/"fact-news.json"
    if not path.exists():return []
    raw=json.loads(path.read_text(encoding="utf-8"))
    today=NOW.date().isoformat()
    def url(u):
        return isinstance(u,str) and bool(re.fullmatch(r"https://[a-zA-Z0-9.-]+/\S*",u))
    def short(s,n):
        return isinstance(s,str) and 0<len(s.strip())<=n and len(s)<=n and '<' not in s and '>' not in s
    def valid(i):
        if not isinstance(i,dict) or i.get('rights')!='B' or i.get('editorial_reviewed') is not True or i.get('lang')!='pl':return False
        if not re.fullmatch(r"fact-[0-9a-f]{20}",i.get('id','')) or i.get('country') in REVIEWED_ONLY:return False
        if not re.fullmatch(r"[A-Z]{2}",i.get('country','')):return False
        if not re.fullmatch(r"[A-Z]{2}|INT",i.get('publisher_country','')):return False
        try:
            reviewed=dt.date.fromisoformat(i.get('reviewed_on',''))
            expires=dt.date.fromisoformat(i.get('expires_on',''))
            published=date(i.get('date',''))
        except (ValueError,TypeError):return False
        if not published or published<NOW-dt.timedelta(days=7) or published>NOW+dt.timedelta(minutes=5) or reviewed>NOW.date() or expires<=NOW.date():return False
        if not short(i.get('title'),160) or not short(i.get('description'),280) or not short(i.get('source'),100) or not url(i.get('link')):return False
        evidence=i.get('evidence')
        if not isinstance(evidence,list) or not 1<=len(evidence)<=3 or i['link'] not in evidence or not all(url(u) for u in evidence):return False
        tr=i.get('translations',{})
        return isinstance(tr,dict) and all(re.fullmatch(r"[a-z]{2}",k) and isinstance(t,dict) and short(t.get('title'),200) and short(t.get('description'),320) for k,t in tr.items())
    seen=set()
    result=[]
    for i in raw.get('items',[]):
        if valid(i) and i['link'] not in seen:
            result.append(i);seen.add(i['link'])
    return result

def main():
    out=ROOT/"international-data.json"
    try:old=json.loads(out.read_text(encoding="utf-8"))
    except (OSError,ValueError):old={}
    old_items={x["id"]:x for x in old.get("items",[])}
    rows=[];report=[]
    def collect(src):
        status={"source":src["source"],"country":src["country"],"category":src["category"],"region":src.get("region","")}
        if not rights(src["url"]):
            status["rights"]="C – tylko odnośnik; bez pobierania"
            status["count"]=0
            return status,[]
        src=dict(src,title_only=True)
        try:
            items=[] if src.get("format")=="manual" else fetch(src)
            status["count"]=len(items)
            if src.get("format")=="manual":status["rights"]="A – indywidualnie sprawdzone komunikaty, bez automatycznego pobierania"
        except Exception as e:
            items=[]
            status["error"]=str(e)[:180]
        # Preserve still-current entries and translations when an endpoint temporarily fails.
        existing=[x for x in old_items.values() if x["source"]==src["source"] and (date(x["date"]) or dt.datetime.min.replace(tzinfo=UTC))>=NOW-dt.timedelta(days=7)]
        if src.get("format")=="manual":
            existing=[x for x in existing if x.get("reviewed_on") and x.get("country")==src["country"] and x.get("publisher_country")==src["country"]]
        if src.get("auto_category"):
            existing=[dict(x,category=classify(x["title"],x.get("description",""),"" if src.get("only_category") else src["category"])) for x in existing]
            if src.get("only_category"):existing=[x for x in existing if x["category"]==src["only_category"]]
        if src["country"] in REVIEWED_ONLY:
            existing=[x for x in existing if x.get("country")==src["country"] and x.get("publisher_country")==src.get("publisher_country") and x.get("editorial_reviewed") is True and editorial_allowed(src,x["title"],x.get("description",""),x["link"],x["category"])]
        combined={x["id"]:x for x in existing if rights_item(x)}
        combined.update({x["id"]:x for x in items if rights_item(x)})
        if src.get("format")=="manual":status["count"]=len(combined)
        status["retained_count"]=len(combined)
        return status,sorted(combined.values(),key=lambda x:x["date"],reverse=True)[:MAX_ITEMS]
    with ThreadPoolExecutor(max_workers=5) as pool:
        for status,items in pool.map(collect,SOURCES):
            report.append(status)
            rows.extend(items)
    unique={}
    for item in rows:
        if item["id"] not in unique or item.get("region") or (item["category"] in NEW_CATEGORIES and unique[item["id"]]["category"] not in NEW_CATEGORIES):
            unique[item["id"]]=item
    # Allocate the translation budget across country/category groups, not just the largest feed.
    groups={}
    for x in sorted(unique.values(),key=lambda x:x["date"],reverse=True):
        group=groups.setdefault((x["country"],x["category"],x.get("region","") if x["category"]=="Regionalne" else ""),[])
        limit=3 if x["category"]=="Regionalne" and x.get("region") else MAX_PER_GROUP
        if len(group)<limit:group.append(x)
    rows=[]
    for pos in range(MAX_PER_GROUP):
        for group in groups.values():
            if pos<len(group) and len(rows)<MAX_TOTAL:rows.append(group[pos])
    tr=models() if rows else None
    errors=0
    missing_engine=tr is None and bool(rows)
    for item in rows:
        prev=old_items.get(item["id"],{})
        if not rights(item["link"])["translate"]:
            item["translations"]={}
            continue
        if prev.get("title")==item["title"] and prev.get("description")==item["description"]:
            item["translations"]=prev.get("translations",{})
        rights_item(item)
        for target in TARGETS:
            if target==item["lang"] or target in item["translations"] or not tr:continue
            try:
                title=tr.translate(item["title"],item["lang"],target)
                desc=tr.translate(item["description"],item["lang"],target) if item["description"] else ""
                if title.strip():item["translations"][target]={"title":title,"description":desc}
            except Exception as e:
                errors+=1
                # Record diagnostic context once, without printing entire article text.
                if errors == 1: print("First translation error:",str(e)[:400])
                print("Translation failed",item["lang"],target,type(e).__name__)
    # Round-robin countries, then chronological within each source.
    grouped=[[x for x in rows if x["country"]==c] for c in COUNTRIES]
    ordered=[]
    for i in range(max((len(g) for g in grouped),default=0)):
        for g in grouped:
            if i<len(g):ordered.append(g[i])
    facts=load_fact_news()
    fact_links={x["link"] for x in facts}
    ordered=facts+[x for x in ordered if x["link"] not in fact_links]
    report.append({"source":"LIBRA NEWS – własne notatki faktograficzne","count":len(facts),"rights":"B – indywidualnie sprawdzone; bez pobierania RSS"})
    coverage={}
    for item in ordered:
        bucket=coverage.setdefault(item["country"],{}).setdefault(item["category"],{"items":0,"languages":{}})
        bucket["items"]+=1
        for lang in set([item["lang"]]+list(item["translations"])):
            bucket["languages"][lang]=bucket["languages"].get(lang,0)+1
    data={"coverage":coverage,"generated_at":NOW.isoformat(),"items":ordered,"sources":report,"pending_sources":CANDIDATES,"translation_errors":errors,"translation_engine_available":not missing_engine,"translated":sum(len(x["translations"]) for x in ordered)}
    # Never replace a working bulletin by an empty or untranslated one after a temporary failure.
    if not ordered or (old.get("translated",0)>0 and not data["translated"]):
        raise RuntimeError("No usable international bulletin; preserve previous data")
    out.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in data.items() if k!="items"},ensure_ascii=False))
    if rows and not data["translated"] and any(x["lang"] != "pl" for x in rows):
        print("::warning::No translations generated; original-only bulletin")
if __name__=="__main__":
    main()
