"""Short non-recording probes of public MP3 streams for the LG Web Audio player."""
import concurrent.futures, datetime, json, pathlib, re, urllib.request, urllib.parse, hashlib, ipaddress, socket
HERE=pathlib.Path(__file__).resolve().parent
ORIGIN="https://mariuszmjm.github.io"
NDR="https://www.ndr.de/service/Die-Radio-Livestream-Links,livestreams101.html"
SR="https://www.sr.de/sr/home/radio/radiolivestreams100.html"
CANDIDATES=[]
def add(id,name,genre,url,source):
    CANDIDATES.append(dict(id=id,name=name,genre=genre,url=url,source=source))
for id,name,genre in [
    ("ndr1niedersachsen","NDR 1 Niedersachsen","Pop i lokalne audycje"),
    ("ndr1radiomv","NDR 1 Radio MV","Przeboje i audycje"),
    ("ndr903","NDR 90,3","Przeboje"),
    ("ndr1wellenord","NDR 1 Welle Nord","Pop"),
    ("ndr2","NDR 2","Pop i rock"),
    ("ndrkultur-lq","NDR Kultur","Klasyka"),
    ("ndrinfo","NDR Info","Informacje"),
    ("n-joy","N-JOY","Pop i muzyka współczesna"),
    ("ndrblue","NDR Blue","Jazz, muzyka alternatywna"),
    ("ndrschlager","NDR Schlager","Przeboje niemieckie")]:
    add("de-"+id,name,"DE • "+genre,"https://www.ndr.de/resources/metadaten/audio/m3u/"+id+".m3u",NDR)
for id,name,genre in [
    ("sr1_2","SR 1","Pop"),
    ("sr1lounge","SR 1 Lounge","Relaks"),
    ("sr2_2","SR kultur","Klasyka i kultura"),
    ("sr2offbeat","SR 2 Off-Beat","Jazz"),
    ("sr3_2","SR 3 Saarlandwelle","Przeboje"),
    ("sr3schlagerwelt","SR 3 Schlagerwelt","Schlager"),
    ("sr3oldiewelt","SR 3 Oldiewelt","Starsze przeboje"),
    ("antennesaar_2","Antenne Saar","Informacje"),
    ("unserding_2","UNSERDING","Pop"),
    ("unserding-schwarz","UNSERDING Schwarz","Hip-hop"),
    ("unserding-zukunft","UNSERDING Zukunft","Nowości")]:
    add("de-"+id,name,"DE • "+genre,"https://streaming.sr.de/https/"+id+".m3u",SR)
add("dlf-debatten","Deutschlandfunk Dokumente & Debatten","DE • publicystyka","https://st04.sslstream.dlf.de/dlf/04/128/mp3/stream.mp3?aggregator=web","https://www.deutschlandradio.de/dokumente-und-debatten-102.html")
add("cz-jazz","ČRo Jazz","CZ • jazz","https://api.play.cz/radio/crojazz128.mp3.m3u","https://jazz.rozhlas.cz/about-us-5176836")
# Music-first expansion; every candidate must pass the same MP3 and CORS probe.
RF="https://developers.radiofrance.fr/doc/en/tutorial-by-example/list-locals-and-webradios"
for slug,name,genre in [["fipreggae","FIP Reggae","Reggae"],["fipelectro","FIP Electro","Elektronika"],["fipmetal","FIP Metal","Metal"],["fippop","FIP Pop","Pop"],["fipcultes","FIP Cultes","Kultowe przeboje"],["fipsacrefrancais","FIP Sacré français","Francuskie przeboje"],["fiphiphop","FIP Hip-Hop","Hip-hop"],["francemusique","France Musique","Klasyka"],["francemusiqueeasyclassique","France Musique Classique Easy","Lekka klasyka"],["francemusiqueclassiqueplus","France Musique Classique Plus","Klasyka"],["francemusiquebaroque","France Musique Baroque","Barok"],["francemusiquelacontemporaine","France Musique La Contemporaine","Muzyka współczesna"],["francemusiquelajazz","France Musique La Jazz","Jazz"],["francemusiquelabo","France Musique Musique de Films","Muzyka filmowa"],["francemusiqueocoramonde","France Musique Ocora","Muzyka świata"],["francemusiqueopera","France Musique Opéra","Opera"],["francemusiquepianozen","France Musique Piano Zen","Fortepian relaksacyjny"],["francemusiqueconcertsradiofrance","France Musique Concerts","Koncerty"],["mouv","Mouv’","Hip-hop i R&B"],["mouvdancehall","Mouv’ Dancehall","Dancehall"],["mouvrapfr","Mouv’ Rap français","Rap francuski"],["mouvrapus","Mouv’ Rap US","Rap amerykański"],["mouvrnb","Mouv’ RnB & Soul","Soul i R&B"],["mouvsansblabla","Mouv’ Sans Blabla","Muzyka bez rozmów"],["franceinter","France Inter","Muzyka i audycje"],["franceinfo","France Info","Informacje"],["franceculture","France Culture","Kultura"]]:
    add("fr-"+slug,name,"FR • "+genre,"https://icecast.radiofrance.fr/"+slug+"-midfi.mp3?id=openapi",RF)
# A limited regional selection, not dozens of near-identical stations.
for slug,region in [["fb1071","Paris"],["fbazur","Azur"],["fbgironde","Gironde"],["fbprovence","Provence"],["fbtoulouse","Occitanie"],["fbpaysbasque","Pays Basque"],["fbpaysdesavoie","Pays de Savoie"],["fbbreizizel","Breizh Izel"],["fbherault","Hérault"],["fbloireocean","Loire Océan"],["fblarochelle","La Rochelle"],["fbbassenormandie","Normandie (Caen)"],["fbdromeardeche","Drôme Ardèche"],["fbalsace","Alsace"],["fbnord","Nord"],["fbroussillon","Roussillon"]]:
    add("fr-"+slug,"ici "+region,"FR • regionalna, muzyka i audycje","https://icecast.radiofrance.fr/"+slug+"-midfi.mp3?id=openapi",RF)
for row in [["us-jazz24","Jazz24","US • jazz","https://knkx-live-a.edge.audiocdn.com/6285_128k","https://www.jazz24.org/streaming-links/"],["us-wrti-jazz","WRTI Jazz","US • jazz","https://wrti-live.streamguys1.com/jazz-mp3","https://www.wrti.org/frequently-asked-questions"],["us-wrti-classical","WRTI Classical","US • klasyka","https://wrti-live.streamguys1.com/classical-mp3","https://www.wrti.org/frequently-asked-questions"],["lc-relaxing-jazz","RelaxingJazz.com","LC • smooth jazz","https://443-1.autopo.st/171/stream/3/","https://relaxingjazz.com/"],["us-wfmu","WFMU","US • muzyka alternatywna","https://stream0.wfmu.org/freeform-128k.mp3","https://www.wfmu.org/audiostream.shtml"],["us-rp-main","Radio Paradise","US • muzyka różnorodna","https://stream.radioparadise.com/mp3-128","https://www8.radioparadise.com/rp3.php?file=links&name=Listen"]]:
    add(*row)
# Polish candidates: direct public URLs and broadcaster-published M3U links.
for id,name,genre,url,source in [["pl-party-main","RadioParty","Dance i muzyka klubowa","https://radioparty.pl/play/glowny.m3u","https://radioparty.pl/jaksluchac"],["pl-party-house","RadioParty House","House","https://radioparty.pl/play/house.m3u","https://radioparty.pl/jaksluchac"],["pl-party-trance","RadioParty Trance","Trance","https://radioparty.pl/play/trance.m3u","https://radioparty.pl/jaksluchac"],["pl-party-vtrance","RadioParty Vocal Trance","Vocal trance","https://radioparty.pl/play/vtrance.m3u","https://radioparty.pl/jaksluchac"],["pl-party-dj","RadioParty DJ Mixes","DJ mixes","https://radioparty.pl/play/djmixes.m3u","https://radioparty.pl/jaksluchac"],["pl-party-energy","RadioParty Energy 2000","Dance","https://radioparty.pl/play/energy2000.m3u","https://radioparty.pl/jaksluchac"],["pl-zlote","Radio Złote Przeboje","Przeboje","https://radiostream.pl/tuba8940-1.mp3","https://zloteprzeboje.pl/"],["pl-polnexus","PolNexus Radio","Polska muzyka","https://polnexus.pl/listen.mp3","https://polnexus.pl/"]]:
    add(id,name,"PL • "+genre,url,source)
# Existing catalogue is rechecked too, not silently trusted.
def https(url):
    p=urllib.parse.urlsplit(url)
    return p.scheme=="https" and bool(p.hostname) and not p.username and not p.password
def cors(response, origin):
    return response.headers.get("Access-Control-Allow-Origin","").strip() in ("*",origin)
class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def __init__(self, check): self.check=check
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not public_url(newurl): raise ValueError("redirect not public HTTPS")
        if self.check and headers.get("Access-Control-Allow-Origin","").strip() not in ("*",req.get_header("Origin",ORIGIN)):
            raise ValueError("CORS missing on redirect")
        next_req=super().redirect_request(req,fp,code,msg,headers,newurl)
        if self.check and urllib.parse.urlsplit(req.full_url).netloc!=urllib.parse.urlsplit(newurl).netloc:
            next_req.add_header("Origin","null")
        return next_req
def get(url,check=True):
    if not public_url(url): raise ValueError("not public HTTPS")
    headers={"User-Agent":"LG-Radio-Check/1.0","Accept":"*/*"}
    if check: headers["Origin"]=ORIGIN
    return urllib.request.build_opener(SafeRedirect(check)).open(urllib.request.Request(url,headers=headers),timeout=7)

TRUST_PAGE="https://www.trustfm.net/ebooks/CCRadio.php"
TRUST_M3U="https://www.trustfm.net/ebooks/Downloads/cc-radio-TrustFm.m3u"
TRUST_CACHE=HERE/"trustfm-candidates.json"
def public_url(url):
    try:
        p=urllib.parse.urlsplit(url)
        if not https(url) or p.port not in (None,443,8000,8001,8002,8080,8443):return False
        if not p.hostname or p.hostname.lower().endswith((".local",".internal",".localhost")):return False
        return all(ipaddress.ip_address(a[4][0]).is_global for a in socket.getaddrinfo(p.hostname,p.port or 443,type=socket.SOCK_STREAM))
    except Exception:return False
def parse_trust_m3u(body):
    rows=[];name="";seen=set()
    for line in body.splitlines():
        line=line.strip()
        if line.startswith("#EXTINF:"):
            name=line.split(",",1)[-1].strip()[:100] if "," in line else ""
        elif line and not line.startswith("#"):
            if name and https(line) and line not in seen and not re.search(r'\.(m3u8|pls)(?:[?#]|$)',line,re.I):
                seen.add(line)
                rows.append(dict(id="trust-"+hashlib.sha256(line.encode()).hexdigest()[:16],name=name,genre="CC/PD • katalog TrustFM",url=line,source=TRUST_PAGE))
            name=""
    return rows[:120]
def trust_candidates():
    try:
        with get(TRUST_M3U,False) as r:raw=r.read(524289)
        if len(raw)>524288:raise ValueError("TrustFM playlist too large")
        body=raw.decode("utf-8-sig","replace")
        if not body.lstrip().startswith("#EXTM3U"):raise ValueError("not M3U")
        rows=parse_trust_m3u(body)
        if not rows:raise ValueError("no HTTPS entries")
        TRUST_CACHE.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print("TrustFM HTTPS candidates:",len(rows))
        return rows
    except Exception as e:
        print("TrustFM source unavailable:",str(e)[:160])
        if TRUST_CACHE.exists():
            try:return json.loads(TRUST_CACHE.read_text(encoding="utf-8"))[:120]
            except Exception:pass
        return []

def frame_size(data,i):
    if i+4>len(data):return 0
    h=int.from_bytes(data[i:i+4],"big")
    if h>>21!=0x7ff:return 0
    version=(h>>19)&3;layer=(h>>17)&3;b=(h>>12)&15;s=(h>>10)&3
    if version==1 or layer!=1 or b in (0,15) or s==3:return 0
    rate=[44100,48000,32000][s]//(1 if version==3 else 2 if version==2 else 4)
    bitrate=([0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0] if version==3 else [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160,0])[b]
    return (144000 if version==3 else 72000)*bitrate//rate+((h>>9)&1)
def mp3(data):
    for i in range(len(data)-8):
        n=frame_size(data,i)
        if n and frame_size(data,i+n) and frame_size(data,i+n+frame_size(data,i+n)):return True
    return False
def probe(row):
    try:
        url=row["url"]
        if urllib.parse.urlsplit(url).path.lower().endswith(".m3u"):
            with get(url,False) as r:
                body=r.read(16385)
            if len(body)>16384:raise ValueError("playlist too large")
            url=next((x.strip() for x in body.decode("utf-8-sig","replace").splitlines() if https(x.strip())),"")
            if not url:raise ValueError("no HTTPS stream in playlist")
        with get(url) as r:
            origin=r.headers.get("Access-Control-Allow-Origin","").strip()
            if origin not in ("*",ORIGIN):raise ValueError("CORS missing")
            if not 200<=r.status<300:raise ValueError("HTTP "+str(r.status))
            content=r.headers.get_content_type()
            if content not in ("audio/mpeg","audio/mp3","audio/x-mpeg","application/octet-stream"):raise ValueError("format "+content)
            if not mp3(r.read(16384)):raise ValueError("no MPEG Layer III frames")
        return dict(row,url=url),dict(id=row["id"],name=row["name"],status="ok")
    except Exception as e:
        return None,dict(id=row["id"],name=row["name"],status="excluded",reason=str(e)[:180])
def main():
    html=(HERE/"index.html").read_text(encoding="utf-8")
    initial=json.loads(re.search(r'var freeRadioCatalog=(\[[\s\S]*?\]);',html).group(1))
    candidates=initial+CANDIDATES+trust_candidates()
    seen=set();candidates=[r for r in candidates if not (r['url'] in seen or seen.add(r['url']))]
    assert len({r["id"] for r in candidates})==len(candidates)
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        results=list(pool.map(probe,candidates))
    stations=[];seen=set()
    for r,d in results:
        if r and r["url"] not in seen:stations.append(r);seen.add(r["url"])
    if not stations:raise RuntimeError("No compatible streams; preserving previous published catalogue")
    report=[d for r,d in results]
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
    (HERE/"radio-verified.json").write_text(json.dumps(dict(version=1,checked=stamp,stations=stations,report=report),ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for d in report:print(d["status"],d["name"],d.get("reason",""))
    print(f"Verified {len(stations)}/{len(candidates)}")
if __name__=="__main__":main()
