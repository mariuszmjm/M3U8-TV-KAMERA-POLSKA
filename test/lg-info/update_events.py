"""Municipal-only local news, with conservative source and date checks."""
import datetime as dt, json, re, sys, html, collections, math, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zoneinfo import ZoneInfo
from enrich_places import expand,enrich,REG,norm
HERE=Path(__file__).resolve().parent
SOURCES={
'pl-plock':['https://nowy.plock.eu/feed/','https://nowy.plock.eu/'],
'pl-szczecin':['https://wiadomosci.szczecin.eu/'],
'pl-kolobrzeg':['https://www.i-kolobrzeg.pl/aktualnosci.xml','https://www.i-kolobrzeg.pl/aktualnosci-lista.html'],
'pl-rzeszow':['https://erzeszow.pl/'],
'pl-sopot':['https://www.sopot.pl/','https://new.miasto.sopot.pl/'],
'warszawa':['https://go2warsaw.pl/events/','https://cam.warszawa.pl/wydarzenia-w-warszawie/','https://go2warsaw.pl/co-gdzie-kiedy/','https://um.warszawa.pl/aktualnosci','https://kultura.um.warszawa.pl/','https://warszawa19115.pl/-/ciekawe-wydarzenia-kulturalne-sportowe-pikniki'],
'pl-malbork':['https://urzad.malbork.pl/','https://urzad.malbork.pl/rss/aktualnosci_pl.xml?all=true','https://urzad.malbork.pl/aktualnosci/','https://urzad.malbork.pl/kalendarz-wydarzen/'],
'pl-gniew':['https://www.gniew.pl/446,aktualnosci'],
'pl-gdansk':['https://www.gdansk.pl/subpages/rss/'+x+'_rss.xml' for x in ('wiadomosci','komunikaty','kultura','sport')],
'opole':['https://www.opole.pl/rss-aktualnosci.xml'],
'krakow':['https://www.krakow.pl/feeds/rss/komunikaty/26'],
'suprasl':['https://suprasl.pl/index-php/'],
'glucholazy':['https://glucholazy.pl/1192/aktualnosci.html'],
'karpacz':['https://www.karpacz.pl/'],
'zakopane':['https://www.zakopane.pl/strefa-miejska/aktualnosci'],
}
FALLBACKS={
    "karpacz": {"https://www.karpacz.pl/kalendarz-imprez":"Kalendarz Karpacza","https://www.karpacz.pl/kalendarz-imprez?get=ical":"Kalendarz Karpacza iCal"},
    "pl-wisla": {"https://kultura.wisla.pl/kalendarz-wydarzen/":"Wiślańskie Centrum Kultury","https://kultura.wisla.pl/":"Wiślańskie Centrum Kultury"},
    "pl-lublin": {"https://zoom.lublin.pl/wydarzenia/":"Lubelski Informator Kulturalny ZOOM","https://zoom.lublin.pl/":"ZOOM"},
    "pl-szczyrk": {"https://szczyrk.pl/wydarzenia-1":"Kalendarz Szczyrku","https://www.szczyrkowski.pl/atrakcje/eventy":"Szczyrk Mountain Resort"},
    "pl-miedzyzdroje": {"https://mdkmiedzyzdroje.com/":"Międzynarodowy Dom Kultury"},
    "pl-rzeszow": {"https://estrada.rzeszow.pl/":"Estrada Rzeszowska"},
    "pl-koszalin": {"https://kochamkoszalin.pl/wydarzenia":"Kalendarz Karty Mieszkańca","https://www.halokoszalin.pl/kalendarz":"Halo Koszalin"},
    "pl-wloclawek": {"https://www.wloclawek.pl/wydarzenia.html":"Kalendarz Włocławka","https://visit.wloclawek.eu/wydarzenia.html":"Visit Włocławek","https://ckbrowarb.pl/":"Centrum Kultury Browar B"},
    "pl-szczecin": {"https://pikszczecin.pl/kalendarz-wydarzen/":"PIK Szczecin","https://www.kierunek.szczecin.pl/wydarzenia/":"Kierunek Szczecin"},
    "pl-swinoujscie": {"https://mdk.swinoujscie.pl/":"Miejski Dom Kultury","https://mdk.swinoujscie.pl/component/djevents/events?cid=1":"Kalendarz MDK"},
    "pl-klodzko": {"https://kok-klodzko.pl/category/wydarzenia/":"Kłodzki Ośrodek Kultury","https://kok-klodzko.pl/category/wydarzenia/feed/":"Kłodzki Ośrodek Kultury","https://www.muzeum.klodzko.pl/n/":"Muzeum Ziemi Kłodzkiej","https://liczysieklodzko.pl/wydarzenia":"Liczy się Kłodzko"},
    "pl-barlinek": {"https://bok.barlinek.pl/":"Barlinecki Ośrodek Kultury","https://bok.barlinek.pl/feed/":"Barlinecki Ośrodek Kultury","https://barlinek24.pl/":"Barlinek24","https://liczysiebarlinek.pl/wydarzenia":"Liczy się Barlinek"},
    "opole": {"https://www.opole.pl/dla-mieszkanca/wydarzenia":"Kalendarz miasta Opole"},
    "suprasl": {"https://ckirsuprasl.com/":"Centrum Kultury i Rekreacji w Supraślu"},
    "glucholazy": {"https://ck-glucholazy.pl/":"Centrum Kultury w Głuchołazach"},
    "zakopane": {"https://www.zakopane.pl/baza-wydarzen":"Kalendarz Zakopanego","https://reporter.zakopane.pl/wydarzenie/":"Reporter Zakopane","https://www.zakopane.pl/totem/":"Informator miejski"},
    "pl-serock": {"https://serock.pl/wydarzenia-":"Kalendarz Serocka","https://www.kultura.serock.pl/537%2Ckalendarz-imprez":"Centrum Kultury i Czytelnictwa w Serocku","https://www.kultura.serock.pl/":"Centrum Kultury i Czytelnictwa w Serocku"},
    "pl-lowicz": {"https://liczysielowicz.pl/wydarzenia":"Liczy się Łowicz","https://lok.art.pl/":"Łowicki Ośrodek Kultury","https://lowiczon.pl/kalendarz/":"Łowicz ON"},
    "warszawa": {
        "https://warszawainformator.pl/": "Warszawa Informator",
        "https://warszawa.in/": "Warszawa.IN",
        "https://warsawcity.info/": "WarsawCity.info"
    },
    "pl-gniew": {
        "https://ckibp.gniew.pl/": "Centrum Kultury i Biblioteka Publiczna w Gniewie"
    },
    "pl-plock": {
        "https://plockarta.eu/pl/aktualnosci": "PłocKArta",
        "https://kwplock.pl/wiadomosci": "KW Płock"
    },
    "pl-sopot": {
        "https://kalendarz.sopot.pl/event-type/kultura-i-sztuka/": "Kalendarz Sopotu",
        "https://sopocki.pl/wiadomosci": "Sopocki.pl"
    }
}

AREA_SOURCES={'pl-jeruzal': {'https://kulturalnemrozy.pl/':'Gmina Mrozy','https://mrozy.pl/':'Gmina Mrozy','https://powiatminski.pl/wydarzenia-organizator-5.html':'Gmina Mrozy'}}
# The county publishes a month-specific calendar; use both months when the window crosses a boundary.
# Candidate official sources for small localities, labelled by area, not as the camera village.
AREA_SOURCES.update({
  "pl-sienna-czarna-gora": {
    "https://stronie.pl/": "Gmina Stronie Śląskie"
  },
  "pl-kasina-wielka": {
    "https://www.gmina.mszana.pl/": "Gmina Mszana Dolna"
  },
  "pl-pulawy-gorne": {
    "https://www.rymanow.pl/": "Gmina Rymanów"
  },
  "pl-spytkowice-powiat-nowotarski": {
    "https://www.spytkowice.pl/": "Gmina Spytkowice (nowotarska)"
  },
  "pl-szymbark-kaszuby": {
    "https://gminastezyca.pl/": "Gmina Stężyca"
  },
  "pl-rzeczka": {
    "https://walim.pl/": "Gmina Walim"
  },
  "pl-rybno-kolo-lomzy": {
    "https://www.gminalomza.pl/": "Gmina Łomża"
  },
  "pl-szyndzielnia": {
    "https://www.bielsko-biala.pl/": "Bielsko-Biała"
  },
  "pl-wiezyca": {
    "https://gminastezyca.pl/": "Gmina Stężyca"
  },
  "pl-zieleniec": {
    "https://duszniki.pl/": "Duszniki-Zdrój"
  },
  "pl-debowiec-powiat-cieszynski": {
    "https://www.debowiec.cieszyn.pl/": "Gmina Dębowiec (cieszyński)"
  },
  "pl-arlamow": {
    "https://www.ustrzyki-dolne.pl/": "Gmina Ustrzyki Dolne"
  },
  "pl-jaskowo-nad-jeziorem-nidzkim": {
    "https://www.pisz.pl/": "Okolice Jeziora Nidzkiego – Pisz",
    "https://www.ruciane-nida.pl/": "Okolice Jeziora Nidzkiego – Ruciane-Nida"
  },
  "pl-wilkasy": {
    "https://ugg.pl/": "Gmina Giżycko"
  },
  "pl-jezioro-roznowskie": {
    "https://gminagrodek.pl/": "Gmina Gródek nad Dunajcem",
    "https://www.lososina.pl/": "Gmina Łososina Dolna"
  },
  "pl-wdzydze": {
    "https://koscierzyna.pl/": "Gmina Kościerzyna"
  },
  "pl-jezioro-zegrzynskie": {
    "https://www.kultura.serock.pl/": "Serock",
    "https://www.nieporet.pl/": "Gmina Nieporęt"
  },
  "pl-polanczyk": {
    "https://www.esolina.pl/": "Gmina Solina"
  },
  "pl-wolkowyja": {
    "https://www.esolina.pl/": "Gmina Solina"
  },
  "pl-trzebiez": {
    "https://www.police.pl/": "Gmina Police"
  },
  "pl-melsztyn": {
    "https://www.zakliczyn.pl/": "Gmina Zakliczyn"
  },
  "pl-mikuszowice": {
    "https://www.bielsko-biala.pl/": "Bielsko-Biała"
  },
  "pl-osiek-powiat-oswiecimski": {
    "https://www.osiek.pl/": "Gmina Osiek (oświęcimska)"
  },
  "pl-emilcin": {
    "https://opolelubelskie.pl/": "Gmina Opole Lubelskie"
  },
  "pl-jezioro-wigry-okolice-bryzgla": {
    "https://gminanowinka.pl/": "Gmina Nowinka"
  },
  "pl-srebrna-gora-powiat-zabkowicki": {
    "https://stoszowice.pl/": "Gmina Stoszowice"
  },
  "pl-kozubszczyzna": {
    "https://www.konopnica.eu/": "Gmina Konopnica (lubelska)"
  },
  "pl-wisztyniec-trojstyk": {
    "https://wizajny.pl/": "Okolice trójstyku – Wiżajny",
    "https://dubeninki.pl/": "Okolice trójstyku – Dubeninki"
  },
  "pl-latoszyn": {
    "https://ugdebica.pl/": "Gmina Dębica"
  },
  "pl-krusznik-nad-wigrami": {
    "https://gminanowinka.pl/": "Gmina Nowinka"
  },
  "pl-czaszyn": {
    "https://www.zagorz.pl/": "Gmina Zagórz"
  },
  "pl-popowo-kolo-grajewa": {
    "https://gminagrajewo.pl/": "Gmina Grajewo"
  },
  "pl-zubry": {
    "https://www.grodek.pl/": "Gmina Gródek (podlaska)"
  },
  "pl-kaplica": {
    "https://somonino.pl/": "Gmina Somonino"
  },
  "pl-wola-piskulinska": {
    "https://www.lacko.pl/": "Gmina Łącko"
  },
  "pl-nowe-chechlo": {
    "https://www.swierklaniec.pl/": "Gmina Świerklaniec"
  },
  "pl-kazimierza-mala": {
    "https://www.kazimierzawielka.pl/": "Gmina Kazimierza Wielka"
  },
  "pl-radlin-biertultowy": {
    "https://www.radlin.pl/": "Radlin"
  },
  "pl-sobolow": {
    "https://www.lapanow.pl/": "Gmina Łapanów"
  },
  "pl-strzebielino": {
    "https://www.leczyce.pl/": "Gmina Łęczyce"
  },
  "pl-rozniszew": {
    "https://magnuszew.pl/": "Gmina Magnuszew"
  },
  "pl-skroniow": {
    "https://www.umjedrzejow.pl/": "Gmina Jędrzejów"
  },
  "pl-wolka-podlesna": {
    "https://www.trzebownisko.pl/": "Gmina Trzebownisko"
  },
  "pl-gniewczyna-lancucka": {
    "https://www.tryncza.eu/": "Gmina Tryńcza"
  },
  "pl-wiele": {
    "https://www.karsin.pl/": "Gmina Karsin"
  },
  "pl-przyszowa": {
    "https://nowa.lukowica.pl/": "Gmina Łukowica"
  },
  "pl-szyk": {
    "https://www.jodlownik.pl/": "Gmina Jodłownik"
  },
  "pl-cieniawa": {
    "https://www.gminagrybow.pl/": "Gmina Grybów"
  },
  "pl-zalasowa": {
    "https://www.ryglice.pl/": "Gmina Ryglice"
  },
  "pl-witanowice": {
    "https://tomice.pl/": "Gmina Tomice"
  },
  "pl-odporyszow": {
    "https://www.zabno.pl/": "Gmina Żabno"
  },
  "pl-pasierbiec": {
    "https://www.gminalimanowa.pl/": "Gmina Limanowa"
  },
  "pl-wysokie-kolo": {
    "https://www.gniewoszow.pl/": "Gmina Gniewoszów"
  },
  "pl-debowiec-powiat-jasielski": {
    "https://www.debowiec.pl/": "Gmina Dębowiec (jasielski)"
  },
  "pl-muczne": {
    "https://www.lutowiska.pl/": "Gmina Lutowiska"
  },
  "pl-ustrzyki-gorne": {
    "https://www.lutowiska.pl/": "Gmina Lutowiska"
  },
  "pl-dzwirzyno": {
    "https://gmina.kolobrzeg.pl/aktualnosci-lista.html": "Gmina Kołobrzeg"
  },
  "pl-grzybowo": {
    "https://gmina.kolobrzeg.pl/aktualnosci-lista.html": "Gmina Kołobrzeg"
  },
  "pl-lubiatowo": {
    "https://www.choczewo.com.pl/": "Gmina Choczewo"
  },
  "pl-rowy": {
    "https://www.ustka.ug.gov.pl/": "Gmina Ustka"
  }
})
FALLBACKS.update({
  "pl-kurzetnik": {
    "https://kurzetnik.pl/": "Gmina Kurzętnik"
  },
  "pl-grodek-nad-dunajcem": {
    "https://gminagrodek.pl/": "Gmina Gródek nad Dunajcem"
  },
  "pl-mikolajki": {
    "https://mikolajki.eu/": "Miasto i Gmina Mikołajki",
    "https://ckklobuk.pl/": "Centrum Kultury Kłobuk"
  },
  "pl-olsztyn": {
    "https://ceik.eu/": "CEiIK Olsztyn",
    "https://www.olsztyn.eu/": "Miasto Olsztyn"
  },
  "pl-osieczna": {
    "https://www.osieczna.pl/": "Gmina Osieczna"
  },
  "pl-czarna-bieszczady": {
    "https://www.czarna.pl/": "Gmina Czarna (Bieszczady)"
  },
  "pl-krynica-morska": {
    "https://www.krynicamorska.pl/": "Miasto Krynica Morska"
  },
  "pl-olesno": {
    "https://olesno.pl/": "Gmina Olesno"
  },
  "pl-slubice": {
    "https://www.slubice.pl/": "Miasto Słubice"
  },
  "pl-tomaszow-lubelski": {
    "https://www.tomaszow-lubelski.pl/": "Miasto Tomaszów Lubelski"
  },
  "pl-olesnica": {
    "https://www.olesnica.pl/dla-mieszkanca/wydarzenia": "Kalendarz Oleśnicy",
    "https://www.olesnica.pl/": "Miasto Oleśnica"
  },
  "pl-zlotoryja": {
    "https://www.zlotoryja.pl/": "Miasto Złotoryja"
  }
})
FALLBACKS.update({
  "pl-ustron": {
    "https://kartamieszkanca.ustron.pl/pl/wydarzenia": "Karta Mieszkańca Ustroń"
  },
  "pl-zawoja": {
    "https://ug.zawoja.pl/wydarzenia/": "Gmina Zawoja",
    "https://www.zawoja.pl/kalendarz-imprez/": "Kalendarz Zawoi"
  },
  "pl-boleslawiec": {
    "https://www.bok.boleslawiec.pl/": "Bolesławiecki Ośrodek Kultury",
    "https://wboleslawcu.pl/kalendarz-wydarzen/": "W Bolesławcu"
  },
  "pl-lanckorona": {
    "https://samorzad.gov.pl/web/gmina-lanckorona": "Gmina Lanckorona"
  },
  "pl-rumia": {
    "https://www.mdk.rumia.pl/kalendarz-wydarzen": "MDK Rumia",
    "https://rumia.eu/Kalendarz-wydarzen": "Kalendarz Rumi"
  },
  "pl-starachowice": {
    "https://e-starachowice.pl/wydarzenie/": "E-Starachowice"
  },
  "pl-stary-sacz": {
    "https://www.starysacz.um.gov.pl/wydarzenia": "Kalendarz Starego Sącza",
    "https://www.starysacz.um.gov.pl/": "Gmina Stary Sącz"
  },
  "pl-lubawka": {
    "https://lubawka.eu/wydarzenia/": "Gmina Lubawka",
    "https://kierunekkultura.pl/": "MGOK Lubawka"
  },
  "pl-mragowo": {
    "https://www.mck.mragowo.pl/": "Centrum Kultury i Turystyki"
  },
  "pl-bytom": {
    "https://bck.systembiletowy.pl/": "Repertuar Bytomskiego Centrum Kultury"
  },
  "pl-zagorz": {
    "https://mgokis.zagorz.pl/": "MGOKiS Zagórz"
  },
  "pl-brzeg": {
    "https://kalendarz.brzeg.pl/wydarzenia/": "Kalendarz Brzegu"
  },
  "pl-bedzin": {
    "https://cyfrowybedzin.pl/wydarzenia": "Będzińska Karta Mieszkańca",
    "https://ok.bedzin.pl/wydarzenia.html": "Ośrodek Kultury w Będzinie"
  },
  "pl-gniezno": {
    "https://mok.gniezno.pl/": "MOK Gniezno"
  },
  "pl-zamosc": {
    "https://poloniazamosc.pl/wydarzenia": "Polonia Zamość",
    "https://tuzamosc.pl/wydarzenie/": "Tu Zamość"
  },
  "pl-kutno": {
    "https://kdk.net.pl/events/miesiac/": "Kutnowski Dom Kultury",
    "https://kdk.net.pl/aktualnosci/": "Kutnowski Dom Kultury"
  },
  "pl-legnica": {
    "https://portal.legnica.eu/kalendarz-wydarzen/": "Kalendarz Legnicy",
    "https://www.lck.art.pl/": "Legnickie Centrum Kultury"
  },
  "pl-lubin": {
    "https://cdt.lubin.pl/wydarzenia/": "Centrum Działań Twórczych"
  },
  "pl-olawa": {
    "https://kultura.olawa.pl/centrum/": "Centrum Sztuki Oława"
  },
  "pl-oswiecim": {
    "https://ock.org.pl/": "Oświęcimskie Centrum Kultury"
  },
  "pl-stargard": {
    "https://sck.stargard.pl/kalendarz-wydarzen/": "Stargardzkie Centrum Kultury"
  },
  "pl-reda": {
    "https://fabrykakultury.pl/repertuar/": "Fabryka Kultury Reda"
  }
})
AREA_SOURCES.update({
    'pl-zwardon': {'https://rajcza.pl/':'Gmina Rajcza'},
    'pl-swinna-poreba': {'https://samorzad.gov.pl/web/gmina-mucharz':'Gmina Mucharz'}
})
def area_urls(key,today):
    area=dict(AREA_SOURCES.get(key,{}))
    if key=='pl-jeruzal':
        for day in (today,today+dt.timedelta(days=14)):
            area['https://powiatminski.pl/wydarzenia-'+day.strftime('%Y-%m')+'.html']='Gmina Mrozy'
    return area
CULTURE=re.compile(r'koncert|festiwal|jarmark|wystaw|spektakl|teatr|kino|piknik|warsztat|spotkanie autorsk|mikołaj|sylwestr|kolęd|dożyn|jubileusz|uroczysto|święt|obchod|wernisa|recital|musical|balet|kabaret|stand.up|abba|koncertow|seans|kino|concert|festival|exhibition|theatre|market|christmas|konzert|ausstellung|weihnacht|concierto|exposición|výstav|vánoč',re.I)
EXCLUDE=re.compile(r'wypadek|zabój|kradzie|policja zatrzyma|areszt|oszustw|reklama|artykuł sponsorowan|promocja cenowa|pożar|tragicz|przetarg|nabór ofert|utrudnienia drogowe',re.I)
def priority(row):
    return 0 if row.get('kind')=='culture_event' else 1 if CULTURE.search(row.get('title','')) else 2
def event_row(x,key,origin,today):
    title=' '.join(html.unescape(str(x.get('name') or '')).split())[:220]
    start=parse_date(str(x.get('startDate') or ''))
    end=parse_date(str(x.get('endDate') or '')) or start
    link=x.get('url') or ''
    if not isinstance(link,str):return None
    link=urllib.parse.urljoin(origin,link) if link else ''
    status=str(x.get('eventStatus') or '').lower()
    if not title or EXCLUDE.search(title) or not start or not end or end<start or end<today or start>today+dt.timedelta(days=14):return None
    if 'cancelled' in status or 'postponed' in status or 'rescheduled' in status:return None
    if not link.startswith('https://') or not same(link,origin):return None
    location=x.get('location') or {}
    address=location.get('address',{}) if isinstance(location,dict) else {}
    locality=address.get('addressLocality','') if isinstance(address,dict) else ''
    return dict(city=key,title=title,start=start.isoformat(),end=end.isoformat(),kind='culture_event',source=urllib.parse.urlsplit(origin).hostname,municipal=True,url=link,venue_city=str(locality or ''))

def normalized_host(url):
    return (urllib.parse.urlsplit(url).hostname or '').encode('idna').decode('ascii').lower().removeprefix('www.')
def same(a,b):
    if normalized_host(a)!=normalized_host(b):return False
    # Government platform hosts multiple distinct municipalities.
    if normalized_host(a)=='samorzad.gov.pl':
        def scope(u):return tuple(urllib.parse.urlsplit(u).path.strip('/').split('/')[:2])
        return scope(a)==scope(b)
    return True
def ascii_url(url):
    p=urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit((p.scheme,p.netloc.encode('idna').decode('ascii'),urllib.parse.quote(p.path,safe="/%:@!$&'()*+,;=-._~"),urllib.parse.quote(p.query,safe="%=&/?+:,;@-._~"),''))
class SourceRedirect(urllib.request.HTTPRedirectHandler):
    def __init__(self,origin):self.origin=origin
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not newurl.startswith('https://') or not same(newurl,self.origin):raise ValueError('redirect outside source')
        return super().redirect_request(req,fp,code,msg,headers,ascii_url(newurl))
def fetch(url,origin):
    if not same(url,origin) or not url.startswith('https://'):raise ValueError('outside source')
    req=urllib.request.Request(ascii_url(url),headers={'User-Agent':'LG-local-info/4.0','Accept':'application/rss+xml, application/atom+xml, text/html, */*'})
    with urllib.request.build_opener(SourceRedirect(origin)).open(req,timeout=10) as r:
        if not same(r.geturl(),origin):raise ValueError('redirect outside source')
        raw=r.read(8_000_001)
        if len(raw)>8_000_000:raise ValueError('too large')
        return raw
class FeedLinks(HTMLParser):
    def __init__(self):super().__init__();self.links=[];self.sections=[];self.ld=[];self.in_ld=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='link' and a.get('type') in ('application/rss+xml','application/atom+xml') and a.get('href'):self.links.append(a['href'])
        if tag=='a' and a.get('href'):
            p=urllib.parse.urlsplit(a['href']).path.rstrip('/')
            if re.search(r'/(aktualnosci|aktualności|wydarzenia|wiadomosci|wiadomości|news|events|actualites|aktuelles|nachrichten|noticias|novinky|aktuality|kalendarz)(?:\.html)?$',p,re.I):self.sections.append(a['href'])
        if tag=='script' and a.get('type')=='application/ld+json':self.in_ld=True;self.ld.append('')
    def handle_data(self,data):
        if self.in_ld:self.ld[-1]+=data
    def handle_endtag(self,tag):
        if tag=='script':self.in_ld=False
def structured_news(parser,key,origin,today):
    out=[]
    def walk(x):
        if isinstance(x,list):
            for y in x:walk(y)
        elif isinstance(x,dict):
            types=x.get('@type',[])
            if isinstance(types,str):types=[types]
            if any(t in ('MusicEvent','TheaterEvent','Festival','ExhibitionEvent','DanceEvent','LiteraryEvent','ComedyEvent','ScreeningEvent','VisualArtsEvent','EducationEvent') or (t=='Event' and CULTURE.search(str(x.get('name','')))) for t in types):
                event=event_row(x,key,origin,today)
                if event:out.append(event)
            if any(t in ('NewsArticle','Article','BlogPosting','ReportageNewsArticle') for t in types):
                title=' '.join(html.unescape(str(x.get('headline') or x.get('name') or '')).split())[:220]
                link=x.get('url') or x.get('mainEntityOfPage') or ''
                if isinstance(link,dict):link=link.get('@id','')
                link=urllib.parse.urljoin(origin,link) if isinstance(link,str) and link else ''
                published=parse_date(str(x.get('datePublished','')))
                event=title_event(title,published,link,key,today) if link.startswith('https://') and same(link,origin) else None
                if event:out.append(event)
                elif title and link and same(link,origin) and link.startswith('https://') and published and today-dt.timedelta(days=7)<=published<=today:
                    out.append(dict(city=key,title=title,published=published.isoformat(),kind='local_news',source='Urząd miasta/gminy',url=link,municipal=True))
            for y in x.values():
                if isinstance(y,(dict,list)):walk(y)
    for raw in parser.ld:
        try:walk(json.loads(raw))
        except (ValueError,TypeError,RecursionError):continue
    return out
class DatedCards(HTMLParser):
    """Use only heading, link and explicit date inside the same article/list card."""
    def __init__(self):
        super().__init__(convert_charrefs=True);self.stack=[];self.cards=[];self.capture=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs);cls=a.get('class','').lower()
        if tag=='article' or (tag in ('li','div','section') and re.search(r'(?:^|[\s_-])(news-item|news-box|article-item|actuality-item|newsitem|news_item|list-item|article-card|post-item|post-card|post|news-card|aktualnosc|aktualnosc-item)(?:$|[\s_-])',cls)):
            self.cards.append(dict(depth=len(self.stack),title='',link='',date='',parts=[]))
        if tag not in ('img','br','hr','input','meta','link','source','wbr','area','embed','param','col','base'):self.stack.append(tag)
        if not self.cards:return
        c=self.cards[-1]
        if tag in ('h2','h3','h4'):self.capture=len(self.stack)
        if tag=='a' and (self.capture or not c['link']):c['link']=a.get('href','')
        if tag=='time' and a.get('datetime'):c['date']=a['datetime']
    def handle_data(self,data):
        if not self.cards:return
        c=self.cards[-1];t=' '.join(data.split())
        if self.capture and t:c['title']=(c['title']+' '+t).strip()
        if len(t)<=40 and parse_date(t):c['date']=t
    def handle_endtag(self,tag):
        if tag not in self.stack:return
        i=len(self.stack)-1-self.stack[::-1].index(tag)
        self.stack=self.stack[:i]
        if self.capture and len(self.stack)<self.capture:self.capture=None
        while self.cards and len(self.stack)<=self.cards[-1]['depth']:
            c=self.cards.pop()
            if c['title'] and c['link'] and c['date']:self.results.append(c)
    results=None
def dated_news(raw,key,origin,today):
    p=DatedCards();p.results=[];p.feed(raw.decode('utf-8','replace'));out=[]
    for c in p.results:
        url=urllib.parse.urljoin(origin,c['link']);day=parse_date(c['date'])
        event=title_event(c['title'],day,url,key,today) if same(url,origin) and url.startswith('https://') else None
        if event:out.append(event)
        elif day and today-dt.timedelta(days=7)<=day<=today and same(url,origin) and url.startswith('https://'):
            out.append(dict(city=key,title=c['title'][:220],published=day.isoformat(),kind='local_news',source='Urząd miasta/gminy',url=url,municipal=True))
    return out
def parse_date(s):
    s=(s or '').strip()
    months={'stycznia':1,'lutego':2,'marca':3,'kwietnia':4,'maja':5,'czerwca':6,'lipca':7,'sierpnia':8,'września':9,'października':10,'listopada':11,'grudnia':12}
    m=re.fullmatch(r'(\d{1,2})\s+([a-ząćęłńóśźż]+)\s+(\d{4})(?:\s*r\.?)?',s.lower())
    if m and m[2] in months:
        try:return dt.date(int(m[3]),months[m[2]],int(m[1]))
        except ValueError:return None
    s=re.sub(r'\s*([./-])\s*',r'\1',s)
    for fmt in ('%Y.%m.%d','%d.%m.%Y','%d-%m-%Y','%Y/%m/%d','%d/%m/%Y'):
        try:return dt.datetime.strptime(re.sub(r'\s+','',s),fmt).date()
        except ValueError:pass
    try:return dt.datetime.fromisoformat(s.replace('Z','+00:00')).date()
    except (ValueError,TypeError):
        try:return parsedate_to_datetime(s).date()
        except (ValueError,TypeError,OverflowError):return None
def title_event(title,published,url,key,today):
    # A leading D.M in a cultural programme is an event date, not the posting date.
    if not published or not today-dt.timedelta(days=120)<=published<=today:return None
    m=re.match(r'^\s*(\d{1,2})[.](\d{1,2})(?:[.](\d{4}))?[.]?\s+(.+)$',title)
    if not m or not CULTURE.search(m[4]) or EXCLUDE.search(title):return None
    year=int(m[3]) if m[3] else published.year
    if not m[3] and published.month>=11 and int(m[2])<=2:year+=1
    try:start=dt.date(year,int(m[2]),int(m[1]))
    except ValueError:return None
    if not today<=start<=today+dt.timedelta(days=14):return None
    if start<published:return None
    return dict(city=key,title=m[4],start=start.isoformat(),end=start.isoformat(),published=published.isoformat(),kind='culture_event',source=urllib.parse.urlsplit(url).hostname,municipal=True,url=url)

def parse_feed(raw,key,origin,today):
    root=ET.fromstring(raw);out=[]
    for item in root.iter():
        if item.tag.split('}')[-1] not in ('item','entry'):continue
        fields={x.tag.split('}')[-1]:x for x in item}
        def val(*names):
            for n in names:
                if n in fields:return ''.join(fields[n].itertext()).strip()
            return ''
        title=' '.join(val('title').split())[:220]
        link=val('link')
        if not link and 'link' in fields:link=fields['link'].get('href','')
        link=urllib.parse.urljoin(origin,link) if link else ''
        date=parse_date(val('pubDate','published','updated','date'))
        if not title or not date or not link.startswith('https://') or not same(link,origin):continue
        event=title_event(title,date,link,key,today)
        if event:out.append(event);continue
        if not today-dt.timedelta(days=7)<=date<=today:continue
        out.append(dict(city=key,title=title,published=date.isoformat(),kind='local_news',source='Urząd miasta/gminy',url=link,municipal=True))
    return out
class CalendarLinks(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.href='';self.parts=[];self.links=[];self.text=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a':
            self.href=dict(attrs).get('href','');self.parts=[]
    def handle_data(self,data):
        t=' '.join(data.split())
        if t:self.text.append(t)
        if self.href and t:self.parts.append(t)
    def handle_endtag(self,tag):
        if tag=='a' and self.href:
            self.links.append((self.href,' '.join(self.parts)));self.href='';self.parts=[]

def county_events(raw,key,origin,today):
    # Only Mrozy/Jeruzal, never events in unrelated parts of the county.
    if key!='pl-jeruzal' or not same(origin,'https://powiatminski.pl/'):return []
    p=CalendarLinks();p.feed(raw.decode('utf-8','replace'));out=[];seen=set()
    for href,label in p.links:
        link=urllib.parse.urljoin(origin,href)
        if not same(link,origin) or not re.search(r'/wydarzenie-\d+-',link):continue
        if not re.search(r'\b(mrozach|mrozy|jeruzal\w*)\b',label,re.I):continue
        if link in seen:continue
        seen.add(link)
        if len(seen)>12:break
        try:
            q=CalendarLinks();q.feed(fetch(link,origin).decode('utf-8','replace'));body=' '.join(q.text)
            m=re.search(r'(?:Termin|Od)\s*:\s*(?:[A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ]+,\s*)?(\d{2}-\d{2}-\d{4})',body,re.I)
            day=parse_date(m[1]) if m else None
            if not day or not today<=day<=today+dt.timedelta(days=14):continue
            title=re.split(r'\s+(?:Od:|godz[.]|Wydarzenia kulturalne|więcej)',label,maxsplit=1,flags=re.I)[0].strip()[:180]
            if not title or not CULTURE.search(title) or EXCLUDE.search(title):continue
            venue='Jeruzal' if re.search(r'jeruzal',title,re.I) else 'Mrozy'
            out.append(dict(city=key,title=title,start=day.isoformat(),end=day.isoformat(),kind='culture_event',source=urllib.parse.urlsplit(origin).hostname,municipal=True,url=link,venue_city=venue))
        except Exception:continue
    return out

def calendar_item(key,title,start,end,url,today):
    title=' '.join(html.unescape(title).split())[:220]
    if not title or not CULTURE.search(title) or EXCLUDE.search(title):return None
    if not start or not end or end<start or end<today or start>today+dt.timedelta(days=14):return None
    if re.search(r'odwołan|przeniesion|cancelled',title,re.I):return None
    return dict(city=key,title=title,start=start.isoformat(),end=end.isoformat(),kind='culture_event',source=urllib.parse.urlsplit(url).hostname,municipal=True,url=url)

def ical_events(raw,key,origin,today):
    data=re.sub(r'\r?\n[ \t]','',raw.decode('utf-8-sig','replace'))
    if not data.lstrip().startswith('BEGIN:VCALENDAR'):return []
    out=[]
    for block in re.findall(r'BEGIN:VEVENT\r?\n(.*?)\r?\nEND:VEVENT',data,re.S):
        props={}
        for line in block.splitlines():
            if ':' not in line:continue
            k,v=line.split(':',1);props[k.split(';',1)[0]]=(k,v)
        def value(k):return props.get(k,('',''))[1]
        def day(k):
            m=re.match(r'^\d{8}',value(k))
            try:return dt.datetime.strptime(m[0],'%Y%m%d').date() if m else None
            except ValueError:return None
        if value('STATUS').upper()=='CANCELLED' or value('RRULE'):continue
        start=day('DTSTART');end=day('DTEND') or start
        if day('DTEND') and 'VALUE=DATE' in props['DTEND'][0] and end>start:end-=dt.timedelta(days=1)
        title=value('SUMMARY').replace(r'\,',',').replace(r'\;',';').replace(r'\n',' ')
        url=urllib.parse.urljoin(origin,value('URL')) if value('URL') else origin
        if not same(url,origin) or not url.startswith('https://'):url=origin
        row=calendar_item(key,title,start,end,url,today)
        if row:out.append(row)
    return out

def explicit_calendar(raw,key,origin,today):
    host=(urllib.parse.urlsplit(origin).hostname or '').removeprefix('www.')
    if host not in ('kochamkoszalin.pl','wloclawek.pl','visit.wloclawek.eu','cyfrowybedzin.pl'):return []
    if 'wydarzenia' not in urllib.parse.urlsplit(origin).path:return []
    p=CalendarLinks();p.feed(raw.decode('utf-8','replace'));out=[]
    for href,label in p.links:
        url=urllib.parse.urljoin(origin,href)
        if not same(url,origin) or url==origin or not url.startswith('https://'):continue
        m=re.search(r'\s+od\s*:?\s*(\d{2}[.-]\d{2}[.-]\d{4})(?!\d)',label,re.I)
        if not m:continue
        title=label[:m.start()].strip()
        if host in ('kochamkoszalin.pl','cyfrowybedzin.pl'):
            title=re.sub(r'^(?:Sty|Lut|Mar|Kwi|Maj|Cze|Lip|Sie|Wrz|Paź|Lis|Gru)\s*\d{1,2}\s*','',title,flags=re.I)
        start=parse_date(m[1])
        endmatch=re.search(r'\bdo\s*:?\s*(\d{2}[.-]\d{2}[.-]\d{4})(?!\d)',label[m.end():],re.I)
        end=parse_date(endmatch[1]) if endmatch else start
        row=calendar_item(key,title,start,end,url,today)
        if row:out.append(row)
    return out

def scan_news(key,urls,today):
    out=[];errors=[];checked=0;methods=set();successful=[]
    for origin in urls:
        queue=[origin];seen=set()
        while queue and len(seen)<6:
            u=queue.pop(0)
            if u in seen or not same(u,origin):continue
            seen.add(u)
            try:
                raw=fetch(u,origin);checked+=1
                if raw.lstrip().startswith(b'BEGIN:VCALENDAR'):
                    rows=ical_events(raw,key,u,today);out.extend(rows)
                    if rows:methods.add('iCal');successful.append(u)
                    continue
                rows=explicit_calendar(raw,key,u,today);out.extend(rows)
                if rows:methods.add('Explicit calendar dates');successful.append(u)
                try:
                    root=ET.fromstring(raw)
                    if root.tag.split('}')[-1] in ('rss','feed','RDF'):
                        rows=parse_feed(raw,key,origin,today);out.extend(rows)
                        if rows:methods.add('RSS');successful.append(u)
                        continue
                except ET.ParseError:pass
                county=county_events(raw,key,u,today);out.extend(county)
                if county:methods.add('County calendar');successful.append(u)
                parser=FeedLinks();parser.feed(raw.decode('utf-8','replace'))
                rows=structured_news(parser,key,u,today);out.extend(rows)
                cards=dated_news(raw,key,u,today);out.extend(cards)
                if cards:methods.add('HTML dated cards');successful.append(u)
                if rows:methods.add('HTML JSON-LD');successful.append(u)
                for href in parser.links[:3]+parser.sections[:3]:
                    target=urllib.parse.urljoin(u,href)
                    if target.startswith('https://') and same(target,origin) and target not in seen and target not in queue:queue.append(target)
            except Exception as e:errors.append(type(e).__name__+': '+str(e)[:100])
    unique={(r['title'],r.get('start','')):r for r in out if not EXCLUDE.search(r['title'])}
    limit=35 if key in ('pl-gdansk','warszawa','krakow','pl-wroclaw','pl-poznan','pl-lodz') else 15
    rows=sorted(unique.values(),key=lambda x:(priority(x),x.get('start','9999-12-31'),-dt.date.fromisoformat(x.get('published',today.isoformat())).toordinal()))[:limit]
    for row in rows:
        row['source']=urllib.parse.urlsplit(row['url']).hostname or row['source']
        if row.get('kind')=='local_news' and priority(row)==1:row['kind']='culture_news'
    return rows,dict(checked=checked,methods=sorted(methods),errors=errors[:8],sources=urls,events=len(rows),successful=list(dict.fromkeys(successful)))
def local_news(key,urls,today):
    rows,diag=scan_news(key,urls,today)
    if not any(r.get('kind')=='culture_event' for r in rows) and key in AREA_SOURCES:
        area=area_urls(key,today)
        extra,other=scan_news(key,list(area),today)
        extra=[r for r in extra if r.get('kind') in ('culture_event','culture_news')]
        for r in extra:
            label=r.get('venue_city') or next((v for u,v in area.items() if same(u,r['url'])),'Okolica')
            if key!='pl-jeruzal' or norm(label)!=norm('Jeruzal'):
                r['title']=label+' – '+r['title'];r['area_scope']=True;r['area_name']=label
        rows.extend(extra)
        diag['events']=len(rows);diag['checked']+=other['checked'];diag['fallback_sources']=list(area)
        diag['methods']=sorted(set(diag['methods']+other['methods']))
        diag['successful']=list(dict.fromkeys(diag['successful']+other['successful']))
        diag['errors']=(diag['errors']+other['errors'])[:8]
    if sum(r.get('kind')=='culture_event' for r in rows)>=3 or key not in FALLBACKS:return rows,diag
    alternatives=FALLBACKS[key]
    extra,other=scan_news(key,list(alternatives),today)
    for row in extra:
        row['source']=next((label for url,label in alternatives.items() if same(row['url'],url)),'Lokalny portal')
        row['source_type']='local_fallback'
    diag['checked']+=other['checked']
    diag['errors']=(diag['errors']+other['errors'])[:8]
    diag['methods']=sorted(set(diag['methods']+other['methods']))
    diag['successful']=list(dict.fromkeys(diag['successful']+other['successful']))
    diag['fallback_sources']=list(dict.fromkeys(diag.get('fallback_sources',[])+list(alternatives)))
    merged={}
    for row in rows+extra:merged.setdefault((row['title'],row.get('start','')),row)
    result=sorted(merged.values(),key=priority)[:35 if key=='warszawa' else 15]
    diag['events']=len(result)
    return result,diag
def distance(a,b):
    lat1,lat2=map(math.radians,(a['lat'],b['lat']))
    dl=math.radians(b['lon']-a['lon'])
    h=math.sin((lat2-lat1)/2)**2+math.cos(lat1)*math.cos(lat2)*math.sin(dl/2)**2
    return 6371*2*math.asin(min(1,math.sqrt(h)))
def nearby_events(base,today):
    # Only borrow genuinely dated cultural events from a locality with known coordinates.
    cities=base['cities']; own=collections.defaultdict(list)
    for row in base['events']:
        if row.get('kind')=='culture_event' and not row.get('area_scope') and not row.get('nearby'):
            c=cities.get(row['city'],{})
            if row.get('venue_city') and norm(row['venue_city'])==norm(c.get('name','')):
                own[row['city']].append(row)
    for key,c in cities.items():
        if key in own or 'lat' not in c or 'lon' not in c:continue
        if key in ('warszawa','krakow','pl-gdansk','pl-wroclaw','pl-poznan','pl-lodz'):continue
        candidates=[]
        for other,rows in own.items():
            dest=cities[other]
            if c.get('country')!=dest.get('country') or 'lat' not in dest or 'lon' not in dest:continue
            km=distance(c,dest)
            if km<=30:candidates.append((km,other,rows))
        close=[x for x in candidates if x[0]<=15] or candidates
        for km,other,rows in sorted(close)[:3]:
            for row in rows[:5]:
                base['events'].append(dict(row,city=key,nearby=True,distance_km=round(km,1),title=cities[other]['name']+' (ok. '+str(round(km))+' km) – '+row['title']))
def catalog_sources(base):
    result={k:list(v) for k,v in SOURCES.items() if k in base['cities']}
    for filename,country in [('municipal-pl.json','PL'),('municipal-world.json',None)]:
        path=HERE/filename
        if not path.exists():continue
        catalog=json.loads(path.read_text(encoding='utf-8'))
        normalized={norm(k):v for k,v in catalog.items()}
        for key,city in base['cities'].items():
            cc=city.get('country','')
            if (country and cc!=country) or (not country and cc=='PL'):continue
            label=norm(city['name'] if country else cc+'|'+city['name'])
            url=normalized.get(label)
            if isinstance(url,str) and url.startswith('https://'):
                result.setdefault(key,[])
                if url not in result[key]:result[key].append(url)
    for key in set(FALLBACKS)|set(AREA_SOURCES):
        if key in base['cities']:result.setdefault(key,[])
    return result
def build():
    today=dt.datetime.now(ZoneInfo('Europe/Warsaw')).date()
    base=json.loads((HERE/'content.json').read_text(encoding='utf-8'))
    if REG.exists():expand(base,json.loads(REG.read_text(encoding='utf-8')))
    try:enrich(base)
    except Exception as e:print('Tourism:',type(e).__name__)
    sources=catalog_sources(base)
    oldpath=HERE/'data.json'
    try:old=json.loads(oldpath.read_text(encoding='utf-8'))
    except (OSError,ValueError):old={}
    for entry in old.get('municipalAudit',[]):
        k=entry.get('city')
        if k not in sources:continue
        known=[u for u in entry.get('successful',[]) if isinstance(u,str) and u.startswith('https://') and any(same(u,v) for v in sources[k])]
        sources[k]=list(dict.fromkeys(known[:3]+sources[k]))
    with ThreadPoolExecutor(max_workers=12) as pool:
        batches=list(pool.map(lambda p:local_news(p[0],p[1],today),sources.items()))
    base['events']=[r for rows,diag in batches for r in rows]
    diagnostics=dict(zip(sources,(diag for rows,diag in batches)))
    # Retain only still-current official items when a known source temporarily fails.
    current={(x['city'],x['title']) for x in base['events']}
    for row in old.get('events',[]):
        k=row.get('city');day=parse_date(row.get('published',''))
        if k not in sources or not row.get('municipal') or not day or not today-dt.timedelta(days=7)<=day<=today:continue
        if not any(same(row.get('url',''),u) for u in sources[k]+list(FALLBACKS.get(k,{}))):continue
        if diagnostics[k]['events'] or (k,row.get('title')) in current:continue
        base['events'].append(row);current.add((k,row.get('title')))
    nearby_events(base,today)
    retained=collections.Counter(x['city'] for x in base['events'])
    nearby_counts=collections.Counter(x['city'] for x in base['events'] if x.get('nearby'))
    for k,d in diagnostics.items():d['retained']=max(0,retained[k]-d['events']-nearby_counts[k])
    counts=collections.Counter(base.get('cameras',{}).values())
    audit=[]
    for key,c in base['cities'].items():
        if not counts[key]:continue
        d=diagnostics.get(key,dict(checked=0,methods=[],errors=[],sources=[],events=0))
        d['nearby_events']=nearby_counts[key]
        audit.append(dict(city=key,name=c['name'],country=c['country'],cameras=counts[key],status='ok' if d['events'] else 'nearby' if d.get('nearby_events') else 'cached' if d.get('retained') else 'no_source' if not (d['sources'] or d.get('fallback_sources')) else 'no_recent_items' if d['checked'] else 'unreachable',**d))
    # Separate actual cultural events from recent announcements in coverage diagnostics.
    cultural=collections.Counter(r['city'] for r in base['events'] if r.get('kind')=='culture_event')
    news=collections.Counter(r['city'] for r in base['events'] if r.get('kind')!='culture_event')
    area_counts=collections.Counter(r['city'] for r in base['events'] if r.get('area_scope'))
    own_counts=collections.Counter(r['city'] for r in base['events'] if not r.get('area_scope') and not r.get('nearby'))
    for entry in audit:
        entry['dated_events']=cultural[entry['city']]
        entry['news_items']=news[entry['city']]
        entry['area_events']=area_counts[entry['city']]
        entry['own_items']=own_counts[entry['city']]
        entry['coverage_detail']='area_only' if entry['area_events'] and not entry['own_items'] else 'dated_events' if entry['dated_events'] else 'news_only' if entry['news_items'] else entry['status']
    base['municipalAudit']=audit
    print('Coverage:',sum(x['status']=='ok' for x in audit),'/',len(audit),'localities;',sum(x['cameras'] for x in audit if x['status']=='ok'),'/',sum(x['cameras'] for x in audit),'cameras')
    print('Status:',dict(collections.Counter(x['status'] for x in audit)))
    base['fetched']=dt.datetime.now(dt.timezone.utc).isoformat()
    path=HERE/'data.json';tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(base,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8');tmp.replace(path)
    print('Municipal news:',len(base['events']),'configured municipalities:',len(sources))
def test():
    raw=b'<rss><channel><item><title>Test</title><link>https://www.opole.pl/news</link><pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate></item><item><title>Other</title><link>https://example.com/news</link><pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate></item></channel></rss>'
    assert len(parse_feed(raw,'opole','https://opole.pl/',dt.date(2026,12,1)))==1
    assert not parse_feed(raw,'opole','https://opole.pl/',dt.date(2026,12,20))
    assert 'opole' in catalog_sources({'cities':{'opole':{'name':'Opole','country':'PL'}}})
    assert len(catalog_sources({'cities':{'pl-gdansk':{'name':'Gdańsk','country':'PL'}}})['pl-gdansk'])>=4
    p=FeedLinks();p.feed('<script type="application/ld+json">{"@type":"NewsArticle","headline":"Test HTML","url":"https://opole.pl/a","datePublished":"2026-11-30"}</script><a href="/aktualnosci">News</a>')
    assert len(structured_news(p,'opole','https://opole.pl/',dt.date(2026,12,1)))==1
    assert p.sections==['/aktualnosci']
    sample=b'<article><h2><a href="/news">Local headline</a></h2><time datetime="2026-11-30">30.11.2026</time></article>'
    assert len(dated_news(sample,'opole','https://opole.pl/',dt.date(2026,12,1)))==1
    assert parse_date('27 listopada 2026')==dt.date(2026,11,27)
    assert parse_date('26 / 11 / 2026')==dt.date(2026,11,26)
    assert 'pl-gniew' in FALLBACKS
    assert FALLBACKS['pl-gniew']['https://ckibp.gniew.pl/'].startswith('Centrum Kultury')
    sample=FeedLinks();sample.feed('<script type="application/ld+json">{"@type":"MusicEvent","name":"Koncert","startDate":"2026-12-07","url":"https://opole.pl/koncert"}</script>')
    ev=structured_news(sample,'opole','https://opole.pl/',dt.date(2026,12,1))
    assert len(ev)==1 and ev[0]['start']=='2026-12-07' and priority(ev[0])==0
    assert not structured_news(sample,'opole','https://opole.pl/',dt.date(2026,12,20))
    assert 10<distance({'lat':52,'lon':21},{'lat':52.1,'lon':21})<12
    fixture={'cities':{'a':{'name':'A','country':'PL','lat':52,'lon':21},'b':{'name':'B','country':'PL','lat':52.1,'lon':21}},'events':[dict(city='b',title='Koncert',kind='culture_event',venue_city='B',start='2026-12-07')]}
    nearby_events(fixture,dt.date(2026,12,1))
    assert len(fixture['events'])==2 and fixture['events'][1]['nearby'] and fixture['events'][1]['city']=='a'
    assert title_event('5.12 GRUPA MOCARTA – BOMBKOWY KONCERT',dt.date(2026,11,5),'https://kok-klodzko.pl/a','pl-klodzko',dt.date(2026,12,1))['start']=='2026-12-05'
    assert title_event('12.12 MAMMA MIA – TRIBUTE TO ABBA',dt.date(2026,11,5),'https://kok-klodzko.pl/b','pl-klodzko',dt.date(2026,12,1))['start']=='2026-12-12'
    assert not title_event('5.12 Koncert',dt.date(2025,11,5),'https://kok-klodzko.pl/a','pl-klodzko',dt.date(2026,12,1))
    assert not title_event('5.11 Koncert',dt.date(2026,11,1),'https://kok-klodzko.pl/a','pl-klodzko',dt.date(2026,12,1))
    ics=b'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20261205\r\nDTEND;VALUE=DATE:20261206\r\nSUMMARY:Koncert swiateczny\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'
    ev=ical_events(ics,'karpacz','https://www.karpacz.pl/kalendarz-imprez?get=ical',dt.date(2026,12,1))
    assert len(ev)==1 and ev[0]['start']==ev[0]['end']=='2026-12-05'
    assert not ical_events(ics,'karpacz','https://www.karpacz.pl/kalendarz-imprez?get=ical',dt.date(2026,12,20))
    sample=b'<a href="/wydarzenie/123">Gru 05 Koncert swiateczny od 05.12.2026 (17:00)do 05.12.2026</a>'
    ev=explicit_calendar(sample,'pl-koszalin','https://kochamkoszalin.pl/wydarzenia',dt.date(2026,12,1))
    assert len(ev)==1 and ev[0]['title']=='Koncert swiateczny' and ev[0]['start']=='2026-12-05'
    assert not explicit_calendar(sample,'pl-koszalin','https://kochamkoszalin.pl/wydarzenia',dt.date(2026,12,20))
    assert 'pl-spytkowice-powiat-nowotarski' in AREA_SOURCES
    assert 'https://www.spytkowice.pl/' in AREA_SOURCES['pl-spytkowice-powiat-nowotarski']
    assert 'https://gminanowinka.pl/' in AREA_SOURCES['pl-krusznik-nad-wigrami']
    assert 'pl-czaszyn' in AREA_SOURCES
    assert 'pl-mikolajki' in FALLBACKS
    assert len(AREA_SOURCES)>=61
    assert same('https://www.bolesławiec.pl/','https://www.'+'bolesławiec.pl'.encode('idna').decode('ascii')+'/')
    assert ascii_url('https://bolesławiec.pl/aktualności').isascii()
    assert same('https://samorzad.gov.pl/web/gmina-mucharz','https://samorzad.gov.pl/web/gmina-mucharz/aktualnosci')
    assert not same('https://samorzad.gov.pl/web/gmina-mucharz','https://samorzad.gov.pl/web/gmina-lanckorona')
    sample=b'<a href="/wydarzenia/123">Gru 05 Koncert swiateczny od 05.12.2026do 05.12.2026</a>'
    assert len(explicit_calendar(sample,'pl-bedzin','https://cyfrowybedzin.pl/wydarzenia',dt.date(2026,12,1)))==1
    print('Municipal feed tests OK')
if __name__=='__main__':test() if '--test' in sys.argv else build()
