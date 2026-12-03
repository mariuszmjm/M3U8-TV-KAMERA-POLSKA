"""Read-only AZTV diagnostic. No signature creation, refresh or playlist writes."""
import csv, datetime as dt, html, json, re, sys, time, socket, ssl
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, parse_qs, urljoin
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'aztv-diagnostic'
ORIGIN='https://mariuszmjm.github.io'
OFFICIAL='https://nasielsk.pl/nasielsk-on-line.html'
CDN={'cdn01.aztv.pl','cdn02.aztv.pl'}
HOSTS=CDN|{'nasielsk.pl','www.nasielsk.pl','nasielsk.aztv.pl'}
LIMIT=128*1024
UA='AZTV-public-stream-diagnostic/1.0'

def allowed(url):
    try:
        p=urlsplit(url)
        return p.scheme=='https' and p.hostname in HOSTS and p.port in (None,443) and not p.username and not p.password
    except ValueError:return False

class Redirect(HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl):raise ValueError('redirect outside permitted hosts')
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def network_reason(e):
    reason=getattr(e,'reason',e)
    if isinstance(reason,socket.gaierror):return 'dns'
    if isinstance(reason,(TimeoutError,socket.timeout)):return 'timeout'
    if isinstance(reason,ssl.SSLError):return 'tls'
    if isinstance(reason,ConnectionRefusedError):return 'connection_refused'
    if isinstance(reason,ConnectionResetError):return 'connection_reset'
    if isinstance(reason,ValueError):return 'invalid_or_outside_scope'
    return 'network_other'

def read(url,origin=None,limit=LIMIT):
    if not allowed(url):return {'status':'URL poza zakresem','body':'','headers':{},'url':url}
    headers={'User-Agent':UA,'Accept':'*/*'}
    if origin:headers['Origin']=origin
    try:
        with build_opener(Redirect()).open(Request(url,headers=headers),timeout=8) as r:
            body=r.read(limit+1)
            return {'status':str(r.status),'body':body[:limit].decode('utf-8-sig','replace'),'headers':dict((k.lower(),v) for k,v in r.headers.items()),'url':r.geturl()}
    except HTTPError as e:
        return {'status':str(e.code),'body':'','headers':dict((k.lower(),v) for k,v in e.headers.items()),'url':e.geturl()}
    except Exception as e:
        return {'status':type(e).__name__,'body':'','headers':{},'url':url,'network_reason':network_reason(e)}

def meta(url):
    p=urlsplit(url);q=parse_qs(p.query,keep_blank_values=True);low={k.lower():v for k,v in q.items()}
    end=low.get('scendtime',[''])[0];expiry='';remaining=''
    if re.fullmatch(r'\d{9,11}',end):
        try:
            expiry=dt.datetime.fromtimestamp(int(end),dt.timezone.utc).isoformat()
            remaining=int(end)-int(time.time())
        except (ValueError,OverflowError,OSError):pass
    return {'host':p.hostname or '', 'params':','.join(sorted(low)), 'scendtime_utc':expiry, 'seconds_remaining':remaining, 'schash':bool(low.get('schash',[''])[0]),'conn_id':bool(low.get('conn_id',[''])[0])}

def playlist(text):
    rows=[];pending=None
    for line in text.splitlines():
        line=line.strip()
        if line.startswith('#EXTINF:'):
            quoted=False
            for i,c in enumerate(line):
                if c=='"':quoted=not quoted
                elif c==',' and not quoted:break
            else:pending=None;continue
            g=re.search(r'group-title="([^"]*)"',line[:i],re.I)
            pending=(g.group(1) if g else '',line[i+1:].strip())
        elif pending and line.startswith(('https://','http://')):
            if urlsplit(line).hostname in CDN:rows.append((*pending,line))
            pending=None
    return rows

def manifest_info(body):
    body=body.lstrip('\ufeff \r\n')
    if not body.startswith('#EXTM3U'):return 'nie',0,0,''
    lines=body.splitlines()
    variants=sum(x.startswith('#EXT-X-STREAM-INF') for x in lines)
    segments=sum(x.startswith('#EXTINF:') for x in lines)
    keys=set()
    for line in lines:
        if not line or line.startswith('#'):continue
        try:keys.update(k.lower() for k in parse_qs(urlsplit(line.strip()).query,keep_blank_values=True))
        except ValueError:pass
    return 'tak',variants,segments,','.join(sorted(keys))


def segment_sample(url):
    # Read only a bounded prefix, never persist media or authentication values.
    if not allowed(url):return {'segment_http':'outside_scope','segment_bytes':0,'segment_type':'','segment_sample_ok':False,'segment_cors':False}
    try:
        req=Request(url,headers={'User-Agent':UA,'Origin':ORIGIN,'Range':'bytes=0-4095','Accept':'*/*'})
        with build_opener(Redirect()).open(req,timeout=8) as r:
            data=r.read(4096)
            mime=r.headers.get('Content-Type','').split(';')[0].lower()
            ts=len(data)>376 and data[0]==71 and data[188]==71 and data[376]==71
            mp4=len(data)>8 and data[4:8] in (b'ftyp',b'styp',b'moof',b'mdat',b'sidx')
            aac=len(data)>2 and data[0]==255 and data[1]&246==240
            kind='MPEG-TS' if ts else 'MP4' if mp4 else 'AAC' if aac else 'unknown'
            return {'segment_http':str(r.status),'segment_bytes':len(data),'segment_type':kind,'segment_sample_ok':r.status in (200,206) and kind!='unknown','segment_cors':r.headers.get('Access-Control-Allow-Origin','') in ('*',ORIGIN)}
    except HTTPError as e:status=str(e.code)
    except Exception as e:status=type(e).__name__
    return {'segment_http':status,'segment_bytes':0,'segment_type':'','segment_sample_ok':False,'segment_cors':False}

def child_uris(body):
    variants=[];segments=[];pending=None;encrypted=False;byterange=False
    for raw in body.splitlines():
        line=raw.strip()
        if line.startswith('#EXT-X-STREAM-INF:'):pending='variant'
        elif line.startswith('#EXTINF:'):pending='segment'
        elif line.startswith('#EXT-X-KEY:') and 'METHOD=NONE' not in line:encrypted=True
        elif line.startswith('#EXT-X-BYTERANGE:'):byterange=True
        elif line and not line.startswith('#'):
            if pending=='variant':variants.append(line)
            elif pending=='segment':segments.append(line)
            pending=None
    return variants,segments,encrypted,byterange

def media_probe(r):
    result={'child_http':'','segment_http':'not_tested','segment_bytes':0,'segment_type':'','segment_sample_ok':False,'segment_cors':False}
    if manifest_info(r['body'])[0]!='tak':return result
    variants,segments,encrypted,byterange=child_uris(r['body'])
    if variants:
        child=read(urljoin(r['url'],variants[0]),ORIGIN)
        result['child_http']=child['status']
        if manifest_info(child['body'])[0]!='tak':return result
        r=child
        _,segments,encrypted,byterange=child_uris(r['body'])
    if encrypted or byterange:
        result['segment_http']='encrypted_or_byterange_not_tested'
    elif segments:
        result.update(segment_sample(urljoin(r['url'],segments[-1])))
    return result

def published_hls(body,base):
    # Only explicit publicly published unsigned URLs; do not generate or reuse signatures.
    body=html.unescape(body).replace(r'\/','/')
    candidates=[]
    for match in re.findall(r"""(?:https://|//)[^\s"'<>\\]+?\.m3u8(?:\?[^\s"'<>\\]*)?""",body,re.I):
        u=urljoin(base,match)
        p=urlsplit(u)
        if allowed(u) and p.hostname in CDN and not p.query and not p.fragment and u not in candidates:
            candidates.append(u)
    return candidates[:3]


def classify(r, initial):
    status=r['status']
    if manifest_info(r['body'])[0]=='tak':return 'manifest_available'
    if status in ('401','403'):
        remaining=initial['seconds_remaining']
        if isinstance(remaining,int) and remaining<0:return 'access_denied_expired_marker'
        return 'access_denied_unconfirmed_reason'
    if status in ('404','410'):return 'not_found_or_removed_unconfirmed'
    if status=='429':return 'rate_limited'
    if status.startswith('5') and len(status)==3:return 'server_error'
    if status=='200':return 'http_200_not_hls'
    return r.get('network_reason',status)

def probe(row):
    group,name,url=row;initial=meta(url)
    r=read(url,ORIGIN)
    first_status=r['status'];first_reason=classify(r,initial);attempts=1
    # Retry only potentially transient failures, never authorization or rate-limit denials.
    if first_reason in ('dns','timeout','connection_reset','connection_refused','network_other','server_error'):
        time.sleep(1)
        r=read(url,ORIGIN);attempts=2
    final=meta(r['url'])
    is_hls,variants,segments,child_params=manifest_info(r['body'])
    cors=r['headers'].get('access-control-allow-origin','')
    # Never print raw URLs, signed query values, body contents, or response headers containing credentials.
    return {**media_probe(r),'attempts':attempts,'first_http':first_status,'first_reason':first_reason,'reason':classify(r,initial),'recovered_on_retry':attempts==2 and manifest_info(r['body'])[0]=='tak','group':group,'camera':name,'host':initial['host'],'final_host':final['host'],'query_params':initial['params'],'redirect_query_params':final['params'],'schash':initial['schash'],'conn_id':initial['conn_id'],'expiry_utc':initial['scendtime_utc'],'seconds_remaining':initial['seconds_remaining'],'http':r['status'],'hls':is_hls,'variants':variants,'segments':segments,'child_query_params':child_params,'cors':cors if cors in ('*',ORIGIN,'null') else ('other' if cors else ''),'cors_for_lg':cors in ('*',ORIGIN)}

class Sources(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.urls=[]
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k in ('src','href','data-src') and v:self.urls.append(v)

def public_pages():
    r=read(OFFICIAL,limit=1024*1024)
    p=Sources();p.feed(r['body'])
    known=[]
    for src in p.urls:
        u=urljoin(OFFICIAL,src);parts=urlsplit(u)
        if allowed(u) and parts.hostname=='nasielsk.aztv.pl' and re.fullmatch(r'/sesja_nasielsk[1-5]\.php',parts.path,re.I):
            known.append('https://nasielsk.aztv.pl'+parts.path)
    # Check known public player pages even if the municipal site changed its iframe markup.
    pages=sorted(set(known)|{'https://nasielsk.aztv.pl/sesja_nasielsk%d.php'%i for i in range(1,6)})
    out=[]
    for u in pages:
        s=read(u,limit=512*1024)
        body=html.unescape(s['body']).replace(r'\/','/')
        # Observe parameter names and expiry markers only; never extract or save signed stream URLs.
        ends=re.findall(r'(?i)scendtime(?:%3d|=|["\x27]\s*:\s*["\x27]?)(\d{9,11})',body)
        expires=[]
        for e in sorted(set(ends)):
            try:expires.append(dt.datetime.fromtimestamp(int(e),dt.timezone.utc).isoformat())
            except (ValueError,OSError,OverflowError):pass
        out.append({'page':u,'linked_from_municipality':u in known,'http':s['status'],'mentions_m3u8':bool(re.search(r'\.m3u8',body,re.I)),'mentions_scendtime':bool(re.search(r'\bscendtime\b',body,re.I)),'mentions_schash':bool(re.search(r'\bschash\b',body,re.I)),'mentions_conn_id':bool(re.search(r'\bconn_id\b',body,re.I)),'expiry_utc':','.join(expires),'cdn_hosts':','.join(sorted(set(re.findall(r'cdn0[12]\.aztv\.pl',body,re.I))))})
        candidates=published_hls(body,u)
        checks=[read(c,ORIGIN) for c in candidates]
        out[-1].update({'public_unsigned_hls_candidates':len(candidates),'public_unsigned_hls_ok':sum(manifest_info(c['body'])[0]=='tak' for c in checks),'public_unsigned_media_ok':sum(media_probe(c)['segment_sample_ok'] for c in checks)})
        time.sleep(.5)
    return r['status'],out

def write_csv(path,rows):
    if not rows:return
    with path.open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter=';');w.writeheader()
        for row in rows:
            w.writerow({k:("'"+v if isinstance(v,str) and v.startswith(('=','+','-','@','\t','\r')) else v) for k,v in row.items()})


CATALOGS=['https://aztv.pl/transmisje-internetowe-na-zywo-realizacja-transmisji-online-koscioly-i-obiekty-sakralne/','https://aztv.pl/kamery-widokowe/']
# Match official catalog links to existing stream identifiers, not guessed URLs.
PLAYER_NAMES={'live_limanowa':'limanowa','aztv_bazylikalimanowa':'bazylikalimanowa','aztv_pasierbiec':'pasierbiec','aztv_tarnow':'tarnow','aztv_bogucice':'bogucice','aztv_biegonice':'biegonice','aztv_parafiajazowsko':'parafiajazowsko','aztv_parafia-kazimierzamala':'parafia-kazimierzamala','aztv_nowohuckie':'nowohuckie','aztv_parafiaczyzyny':'parafiaczyzyny','aztv_mbnpkrynica':'mbnpkrynica','aztv_lubomierz':'lubomierz','aztv_parafialacko':'parafialacko','aztv_parafiaproszowice':'parafiaproszowice','aztv_parafiaprzyszowa':'parafiaprzyszowa','aztv_skalbmierz':'skalbmierz','aztv_parafiaswiebodzin':'parafiaswiebodzin','aztv_parafiaszyk':'parafiaszyk','aztv_tylicz':'tylicz','aztv_kalwariawielewska':'kalwariawielewska','aztv_parafiawloszczowa':'parafiawloszczowa','aztv_parafiajadwiga':'parafiajadwiga','aztv_wolapiskulina':'wolapiskulina'}
HOSTS.update({'aztv.pl','www.aztv.pl','czorsztyn.pl','www.czorsztyn.pl'}|{x+'.aztv.pl' for x in PLAYER_NAMES.values()})
# Official catalog snapshot: verified links listed on AZTV's public church and view-camera catalogs.
# Fallback to public player homepages only; no guessed stream URLs or signatures.
PLAYER_NAMES['aztv_parafiastarawies']='parafiastarawies'
HOSTS.add('parafiastarawies.aztv.pl')
OFFICIAL_FALLBACK={key:'https://'+host+'.aztv.pl/' for key,host in PLAYER_NAMES.items()}
def dns_report():
    out=[]
    for host in sorted(CDN):
        try:
            addresses=sorted({x[4][0] for x in socket.getaddrinfo(host,443,type=socket.SOCK_STREAM)})
            out.append({'host':host,'dns':'ok','addresses':','.join(addresses)})
        except OSError as e:out.append({'host':host,'dns':network_reason(e),'addresses':''})
    return out

def catalog_links(body,base):
    parser=Sources();parser.feed(body)
    out={}
    for src in parser.urls:
        try:
            u=urljoin(base,src);p=urlsplit(u)
            if allowed(u) and not p.query and not p.fragment and p.hostname in {x+'.aztv.pl' for x in PLAYER_NAMES.values()}:
                out.setdefault(p.hostname,[])
                if u not in out[p.hostname]:out[p.hostname].append(u)
        except ValueError:continue
    return out

def recovery_report(rows,results):
    links={};catalog_status=[]
    for catalog in CATALOGS:
        r=read(catalog,limit=1024*1024)
        catalog_status.append({'source':catalog,'http':r['status']})
        for host,urls in catalog_links(r['body'],catalog).items():
            links.setdefault(host,[]).extend(u for u in urls if u not in links.get(host,[]))
    def inspect(pair):
        row,old=pair
        group,name,url=row
        key=urlsplit(url).path.split('/')[1] if '/' in urlsplit(url).path else ''
        host=PLAYER_NAMES.get(key,'')
        sources=links.get(host+'.aztv.pl',[])[:2] if host else []
        if not sources and key in OFFICIAL_FALLBACK:sources=[OFFICIAL_FALLBACK[key]]
        if key=='sesja_nasielsk':sources=[OFFICIAL]+['https://nasielsk.aztv.pl/sesja_nasielsk%d.php'%i for i in range(1,6)]
        if key=='sesja_czorsztyn':sources=['https://czorsztyn.pl/pl/1081/0/kamery-widokowe.html']
        found=[];statuses=[];signed=False
        for source in sources:
            r=read(source,limit=512*1024);statuses.append(r['status'])
            signed=signed or bool(re.search(r'\b(?:schash|scendtime)\b',r['body'],re.I))
            for u in published_hls(r['body'],source):
                if u not in found:found.append(u)
        proposals=[]
        for u in found[:3]:
            r=read(u,ORIGIN);m=media_probe(r)
            # Do not publish opaque stream paths or any URL with query parameters.
            p=urlsplit(u);safe_path=bool(re.fullmatch(r'/(?:aztv_|live_|sesja_)[a-z0-9_-]+/(?:aztv_|live_|sesja_)[a-z0-9_-]+\.stream(?:_dcs)?/playlist\.m3u8',p.path))
            if m['segment_sample_ok'] and safe_path and not urlsplit(r['url']).query:
                proposals.append(u)
        return {'camera':name,'category':group,'schedule_sensitive':group.casefold()=='kościoły','old_host':old['host'],'old_reason':old['reason'],'official_pages':' | '.join(sources),'page_http':','.join(statuses),'auth_markers_present':signed,'unsigned_candidates':len(found),'verified_unsigned_alternatives':len(proposals),'proposed_urls':' | '.join(proposals),'status':'candidate_review_required' if proposals else 'scheduled_stream_possible' if group.casefold()=='kościoły' and any(v=='200' for v in statuses) else 'official_player_only' if any(v=='200' for v in statuses) else 'source_unreachable' if sources else 'no_confirmed_source'}
    failures=[(row,old) for row,old in zip(rows,results) if old['hls']!='tak' or not old['segment_sample_ok']]
    with ThreadPoolExecutor(max_workers=3) as pool:out=list(pool.map(inspect,failures))
    return out,catalog_status



CITY_SOURCES={
 'sesja_rabka':['https://rabka.aztv.pl/','https://rabka.pl/Kamera_online.html'],
 'live_bochnia':['https://bochnia.eu/turystyka/przewodnik-po-miescie/atrakcje/kamera-live-na-bochenski-rynek/','https://bochnia.aztv.pl/'],
 'live_limanowa':['https://www.sacz.in/kamera','https://limanowa.aztv.pl/'],
 'sesja_kroscienko':['https://kroscienko.pl/pl/931/0/kamery.html'],
 'sesja_nasielsk':[OFFICIAL],
 'sesja_czorsztyn':['https://czorsztyn.pl/pl/1081/0/kamery-widokowe.html'],
 'sesja_laskowa':['https://laskowa.aztv.pl/'],
 'sesja_jaslo':['https://um.jaslo.pl/pl/kamera/']
}
HOSTS.update({urlsplit(u).hostname for urls in CITY_SOURCES.values() for u in urls})
HOSTS.update({'www.rabka.pl','www.bochnia.eu','www.kroscienko.pl','sacz.in'})
def city_report(rows):
    out=[]
    for group,name,old in rows:
        key=urlsplit(old).path.split('/')[1]
        if key not in CITY_SOURCES:continue
        queue=list(CITY_SOURCES[key]);seen=set();found=set()
        while queue and len(seen)<8:
            source=queue.pop(0)
            if source in seen:continue
            seen.add(source)
            r=read(source,limit=1024*1024)
            body=r['body'];parser=Sources();parser.feed(body)
            for raw in parser.urls:
                try:
                    u=urljoin(r['url'],raw);p=urlsplit(u)
                    if allowed(u) and not p.query and not p.fragment and p.hostname.endswith('.aztv.pl') and p.hostname not in CDN and (p.path.endswith('.php') or p.path=='/') and u not in seen and u not in queue:queue.append(u)
                except ValueError:continue
            candidates=published_hls(body,source)
            for u in candidates:
                if u in found:continue
                found.add(u)
                h=read(u,ORIGIN);m=media_probe(h)
                out.append({'camera':name,'source':source,'page_http':r['status'],'type':'unsigned_manifest','host':urlsplit(u).hostname,'hls':manifest_info(h['body'])[0],'media_ok':m['segment_sample_ok'],'cors':m['segment_cors'],'auth_markers':False})
            out.append({'camera':name,'source':source,'page_http':r['status'],'type':'page','host':urlsplit(source).hostname,'hls':'','media_ok':False,'cors':False,'auth_markers':bool(re.search(r'\b(?:schash|scendtime)\b',body,re.I))})
    return out


def run():
    OUT.mkdir(exist_ok=True)
    rows=playlist((ROOT/'Kamery-pogodowe.m3u8').read_text(encoding='utf-8-sig'))
    with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(probe,rows))
    official_status,pages=public_pages()
    dns=dns_report();recovery,catalog_status=recovery_report(rows,results)
    cities=city_report(rows);write_csv(OUT/'miasta.csv',cities)
    write_csv(OUT/'dns.csv',dns);write_csv(OUT/'odzyskiwanie.csv',recovery);write_csv(OUT/'katalogi.csv',catalog_status)
    write_csv(OUT/'kamery.csv',results);write_csv(OUT/'nasielsk-strony.csv',pages)
    failed=[x for x in results if x['hls']!='tak' or not x['segment_sample_ok']]
    write_csv(OUT/'niedostepne.csv',failed)
    hosts=[]
    for host in sorted({x['host'] for x in results}):
        rr=[x for x in results if x['host']==host]
        hosts.append({'host':host,'total':len(rr),'hls_ok':sum(x['hls']=='tak' for x in rr),'media_ok':sum(x['segment_sample_ok'] for x in rr),'failed_manifest':sum(x['hls']!='tak' for x in rr),'recovered':sum(x['recovered_on_retry'] for x in rr)})
    write_csv(OUT/'cdn.csv',hosts)
    good=sum(x['hls']=='tak' for x in results)
    cors=sum(x['cors_for_lg'] for x in results if x['hls']=='tak')
    lines=['# Test AZTV – '+dt.datetime.now(dt.timezone.utc).isoformat(),'','Wpisy: %d; manifest HLS: %d; HLS z CORS dla GitHub Pages: %d.'%(len(results),good,cors),'','Strona urzędu Nasielsk HTTP: '+official_status,'','## Nasielsk','']
    for x in results:
        if 'nasielsk' in x['camera'].lower():lines.append('- '+x['camera']+': HTTP '+x['http']+', HLS '+x['hls']+', parametry: '+(x['query_params'] or 'brak'))
    for x in pages:lines.append('- '+x['page'].rsplit('/',1)[-1]+': HTTP '+x['http']+', scendtime '+str(x['mentions_scendtime'])+', schash '+str(x['mentions_schash']))
    lines+=['','## Etap 2: segmenty','', 'Segmenty z rozpoznanym formatem: %d; segmenty z CORS: %d.'%(sum(x['segment_sample_ok'] for x in results),sum(x['segment_sample_ok'] and x['segment_cors'] for x in results)), 'Publiczne adresy bez podpisu: %d; poprawne manifesty: %d; poprawne probki segmentow: %d.'%(sum(x['public_unsigned_hls_candidates'] for x in pages),sum(x['public_unsigned_hls_ok'] for x in pages),sum(x['public_unsigned_media_ok'] for x in pages))]
    lines+=['','## Etap 3: przyczyny niedostepnosci','']
    for reason,n in sorted(Counter(x['reason'] for x in results if x['hls']!='tak').items()):
        lines.append('- '+reason+': '+str(n))
    lines+=['','## CDN','']
    for h in hosts:
        lines.append('- %s: HLS %d/%d; media %d; odzyskane po ponowieniu %d'%(h['host'],h['hls_ok'],h['total'],h['media_ok'],h['recovered']))
    lines+=['','## Niedostepne wpisy','']
    for x in failed:
        lines.append('- '+x['camera']+' | '+x['host']+' | '+x['reason']+' | HTTP '+x['http']+' | segment '+x['segment_http'])
    lines+=['','## Etap 4: oficjalne zrodla i DNS','']
    for d in dns:lines.append('- '+d['host']+': '+d['dns']+' '+d['addresses'])
    for c in catalog_status:lines.append('- Katalog: HTTP '+c['http']+' '+c['source'])
    lines.append('- Wpisy z oficjalnym zrodlem: %d/%d; wpisy z kandydatem do recznej weryfikacji: %d'%(sum(bool(x['official_pages']) for x in recovery),len(recovery),sum(bool(x['verified_unsigned_alternatives']) for x in recovery)))
    for x in recovery:lines.append('- '+x['camera']+' | '+x['status']+' | HTTP '+x['page_http']+' | kandydaci '+str(x['verified_unsigned_alternatives']))
    lines+=['','## Etap 4B: transmisje okresowe','']
    lines.append('- Koscioly: %d; probka multimedialna %d; bez probki %d. Brak transmisji poza nabozenstwem nie oznacza awarii.'%(sum(x['group'].casefold()=='kościoły' for x in results),sum(x['group'].casefold()=='kościoły' and x['segment_sample_ok'] for x in results),sum(x['group'].casefold()=='kościoły' and not x['segment_sample_ok'] for x in results)))
    lines.append('- Dostepne strony zrodlowe: %d; potencjalnie okresowe transmisje: %d'%(sum('200' in x['page_http'].split(',') for x in recovery),sum(x['status']=='scheduled_stream_possible' for x in recovery)))
    lines.append('- Probka segmentu nie rozroznia planszy informacyjnej od obrazu na zywo. Nie usuwac wpisow na podstawie pojedynczego testu.')
    lines+=['','## Etap 4C: kamery miejskie','']
    for name in sorted({x['camera'] for x in cities}):
        rr=[x for x in cities if x['camera']==name]
        lines.append('- %s: strony HTTP 200 %d; publiczne manifesty %d; probki multimedialne %d; strony z markerami autoryzacji %d'%(name,sum(x['type']=='page' and x['page_http']=='200' for x in rr),sum(x['hls']=='tak' for x in rr),sum(x['media_ok'] for x in rr),sum(x['auth_markers'] for x in rr)))
    lines+=['','## Wnioski i ograniczenia','','HTTP 200 i #EXTM3U potwierdzają dostępność manifestu, nie odtwarzanie segmentów. Brak CORS może wpływać na HLS.js; nie rozstrzyga działania Native. HTTP 401/403 nie dowodzi sam w sobie tokenizacji. Statyczny HTML nie ujawnia danych generowanych wyłącznie w JavaScript. Test pobiera maksymalnie 4096 bajtow wybranego segmentu i nie zapisuje obrazu. Nie potwierdza ciaglego odtwarzania ani zgodnosci z telewizorem. Nie modyfikuje parametrow autoryzacji ani playlisty.']
    (OUT/'podsumowanie.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('\n'.join(lines))

def test():
    assert meta('https://cdn01.aztv.pl/a/playlist.m3u8?scendtime=1796051367&schash=abc')['scendtime_utc']=='2026-11-30T15:09:27+00:00'
    assert meta('https://cdn01.aztv.pl/a/playlist.m3u8')['schash'] is False
    assert manifest_info('#EXTM3U\n#EXTINF:4,\na.ts?scendtime=1&schash=x\n')==('tak',0,1,'scendtime,schash')
    assert playlist('#EXTINF:-1 group-title="A,B",Nasielsk\nhttps://cdn02.aztv.pl/a/playlist.m3u8\n')==[('A,B','Nasielsk','https://cdn02.aztv.pl/a/playlist.m3u8')]
    assert not allowed('https://cdn01.aztv.pl.example.org/a')
    assert child_uris('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=100\na.m3u8\n')[0]==['a.m3u8']
    assert child_uris('#EXTM3U\n#EXTINF:4,\na.ts\n')[1]==['a.ts']
    assert published_hls('https://cdn01.aztv.pl/a.m3u8',OFFICIAL)==['https://cdn01.aztv.pl/a.m3u8']
    assert not published_hls('https://cdn01.aztv.pl/a.m3u8?schash=x',OFFICIAL)
    assert network_reason(URLError(socket.gaierror(-2,'test')))=='dns'
    assert network_reason(URLError(TimeoutError()))=='timeout'
    assert classify({'status':'403','body':''},{'seconds_remaining':-1})=='access_denied_expired_marker'
    assert classify({'status':'404','body':''},{'seconds_remaining':''})=='not_found_or_removed_unconfirmed'
    assert classify({'status':'200','body':'<html>'},{'seconds_remaining':''})=='http_200_not_hls'
    assert catalog_links('<a href="https://limanowa.aztv.pl/live.php">x</a>',CATALOGS[1])=={'limanowa.aztv.pl':['https://limanowa.aztv.pl/live.php']}
    assert not catalog_links('<a href="https://limanowa.aztv.pl.example.org/live.php">x</a>',CATALOGS[1])
    assert OFFICIAL_FALLBACK['aztv_parafiastarawies']=='https://parafiastarawies.aztv.pl/'
    assert allowed(OFFICIAL_FALLBACK['aztv_parafiastarawies'])
    assert len(CITY_SOURCES)==8
    assert all(allowed(u) for urls in CITY_SOURCES.values() for u in urls)
    print('AZTV parser tests OK')

if __name__=='__main__':test() if '--test' in sys.argv else run()
