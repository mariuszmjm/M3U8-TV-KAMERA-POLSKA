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

def run():
    OUT.mkdir(exist_ok=True)
    rows=playlist((ROOT/'Kamery-pogodowe.m3u8').read_text(encoding='utf-8-sig'))
    with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(probe,rows))
    official_status,pages=public_pages()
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
    print('AZTV parser tests OK')

if __name__=='__main__':test() if '--test' in sys.argv else run()
