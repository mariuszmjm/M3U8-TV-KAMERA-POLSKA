"""Read-only AZTV diagnostic. No signature creation, refresh or playlist writes."""
import csv, datetime as dt, html, json, re, sys, time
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
        return {'status':type(e).__name__,'body':'','headers':{},'url':url}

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

def probe(row):
    group,name,url=row;initial=meta(url)
    r=read(url,ORIGIN);final=meta(r['url'])
    is_hls,variants,segments,child_params=manifest_info(r['body'])
    cors=r['headers'].get('access-control-allow-origin','')
    # Never print raw URLs, signed query values, body contents, or response headers containing credentials.
    return {'group':group,'camera':name,'host':initial['host'],'final_host':final['host'],'query_params':initial['params'],'redirect_query_params':final['params'],'schash':initial['schash'],'conn_id':initial['conn_id'],'expiry_utc':initial['scendtime_utc'],'seconds_remaining':initial['seconds_remaining'],'http':r['status'],'hls':is_hls,'variants':variants,'segments':segments,'child_query_params':child_params,'cors':cors if cors in ('*',ORIGIN,'null') else ('other' if cors else ''),'cors_for_lg':cors in ('*',ORIGIN)}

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
    good=sum(x['hls']=='tak' for x in results)
    cors=sum(x['cors_for_lg'] for x in results if x['hls']=='tak')
    lines=['# Test AZTV – '+dt.datetime.now(dt.timezone.utc).isoformat(),'','Wpisy: %d; manifest HLS: %d; HLS z CORS dla GitHub Pages: %d.'%(len(results),good,cors),'','Strona urzędu Nasielsk HTTP: '+official_status,'','## Nasielsk','']
    for x in results:
        if 'nasielsk' in x['camera'].lower():lines.append('- '+x['camera']+': HTTP '+x['http']+', HLS '+x['hls']+', parametry: '+(x['query_params'] or 'brak'))
    for x in pages:lines.append('- '+x['page'].rsplit('/',1)[-1]+': HTTP '+x['http']+', scendtime '+str(x['mentions_scendtime'])+', schash '+str(x['mentions_schash']))
    lines+=['','## Wnioski i ograniczenia','','HTTP 200 i #EXTM3U potwierdzają dostępność manifestu, nie odtwarzanie segmentów. Brak CORS może wpływać na HLS.js; nie rozstrzyga działania Native. HTTP 401/403 nie dowodzi sam w sobie tokenizacji. Statyczny HTML nie ujawnia danych generowanych wyłącznie w JavaScript. Test nie pobiera obrazu i nie modyfikuje parametrów autoryzacji ani playlisty.']
    (OUT/'podsumowanie.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('\n'.join(lines))

def test():
    assert meta('https://cdn01.aztv.pl/a/playlist.m3u8?scendtime=1796051367&schash=abc')['scendtime_utc']=='2026-11-30T15:09:27+00:00'
    assert meta('https://cdn01.aztv.pl/a/playlist.m3u8')['schash'] is False
    assert manifest_info('#EXTM3U\n#EXTINF:4,\na.ts?scendtime=1&schash=x\n')==('tak',0,1,'scendtime,schash')
    assert playlist('#EXTINF:-1 group-title="A,B",Nasielsk\nhttps://cdn02.aztv.pl/a/playlist.m3u8\n')==[('A,B','Nasielsk','https://cdn02.aztv.pl/a/playlist.m3u8')]
    assert not allowed('https://cdn01.aztv.pl.example.org/a')
    print('AZTV parser tests OK')

if __name__=='__main__':test() if '--test' in sys.argv else run()
