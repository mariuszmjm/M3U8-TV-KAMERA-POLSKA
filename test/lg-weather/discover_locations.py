"""Slow, bounded metadata discovery. No HLS downloads or stream probing.
Only provider records containing BOTH an exact stream identity and coordinates
are accepted automatically. Titles and descriptions alone remain review hints.
"""
import csv, json, re, sys, time, urllib.request, urllib.robotparser
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from locations import HERE, PLAYLIST, OUT, coords, norm, write_csv

ROOT=HERE.parents[1]
DIR=HERE/'discovery'
STATE=DIR/'state.json'
VERIFIED=DIR/'verified.csv'
REPORT=DIR/'report.csv'
CATALOG='https://explore.org/livecams/explore-all-cams/explore-live-events'
UA='LG-camera-location-catalog/1.0'
LIMIT=12
DAY=86400
EXP='EXPLORE.ORG - Afryka i nie tylko'
ROBOTS={}
HOSTS={'explore.org','www.explore.org','ipcamlive.com','www.ipcamlive.com'}
EXP_ID=re.compile(r'https?://outbound-production\.explore\.org/stream-production-(\d+)/',re.I)
IPC_ID=re.compile(r'https?://s\d+\.ipcamlive\.com/streams/([a-z0-9]+)/',re.I)

def allowed(url):
    u=urlsplit(url)
    return u.scheme=='https' and u.hostname in HOSTS and not u.username and not u.password and u.port in (None,443)

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl): raise ValueError('redirect outside provider')
        return super().redirect_request(req,fp,code,msg,headers,newurl)

OPENER=urllib.request.build_opener(SafeRedirect())

def raw(url,limit=5_000_000):
    if not allowed(url): raise ValueError('unsupported source')
    req=urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'text/html,application/json,text/plain'})
    with OPENER.open(req,timeout=8) as r:
        data=r.read(limit+1)
        if len(data)>limit: raise ValueError('page too large')
        return data.decode('utf-8','replace')

def fetch(url):
    u=urlsplit(url); host=u.hostname
    if host not in ROBOTS:
        rp=urllib.robotparser.RobotFileParser()
        try:
            rp.parse(raw('https://'+host+'/robots.txt',200000).splitlines())
            ROBOTS[host]=rp
        except Exception:
            ROBOTS[host]=None
    rp=ROBOTS[host]
    if rp is None or not rp.can_fetch(UA,url): raise ValueError('robots unavailable or disallowed')
    time.sleep(max(1,min(10,rp.crawl_delay(UA) or 1)))
    return raw(url)

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.links=[]; self.scripts=[]; self.meta=[]; self.title=[]; self.in_title=False; self.buf=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a' and a.get('href'): self.links.append(a['href'])
        if tag=='meta' and a.get('content'): self.meta.append((a.get('property') or a.get('name') or '',a['content']))
        if tag=='title': self.in_title=True
        if tag=='script' and (('json' in a.get('type','').lower()) or a.get('id')=='__NEXT_DATA__'): self.buf=[]
    def handle_data(self,s):
        if self.in_title:self.title.append(s)
        if self.buf is not None:self.buf.append(s)
    def handle_endtag(self,tag):
        if tag=='title':self.in_title=False
        if tag=='script' and self.buf is not None:
            try:self.scripts.append(json.loads(''.join(self.buf)))
            except (ValueError,TypeError):pass
            self.buf=None

def parse(html):
    p=Page();p.feed(html);return p

def objects(v):
    if isinstance(v,dict):
        yield v
        for child in v.values():yield from objects(child)
    elif isinstance(v,list):
        for child in v:yield from objects(child)

def fields(obj):
    # Direct scalar fields only; never join IDs from one nested camera with
    # coordinates from another camera or a site's organization.
    return {str(k).lower().replace('_','').replace('-',''):v for k,v in obj.items() if isinstance(v,(str,int,float)) and not isinstance(v,bool)}

def gps(obj):
    f=fields(obj)
    for k in ('geo','location','coordinates','position','gps'):
        sub=obj.get(k)
        if isinstance(sub,dict):
            subf=fields(sub)
            f={**subf,**f}
    lat=next((f[k] for k in ('latitude','lat') if k in f),None)
    lon=next((f[k] for k in ('longitude','lon','lng','long') if k in f),None)
    xy=coords(lat,lon)
    return xy if xy and xy!=(0,0) else None

def records(page,provider):
    regex=EXP_ID if provider=='explore' else IPC_ID
    result=[]
    for script in page.scripts:
        for obj in objects(script):
            f=fields(obj)
            vals=[str(v) for v in f.values()]
            ids={m.group(1).lower() for v in vals for m in regex.finditer(v)}
            # Permit explicit stream ID fields, but never a generic page ID.
            if provider=='ipc':
                for k in ('streamid','streamkey'):
                    if k in f and re.fullmatch(r'[a-z0-9]{10,40}',str(f[k]),re.I):ids.add(str(f[k]).lower())
            if len(ids)!=1:continue
            xy=gps(obj)
            title=next((str(f[k]).strip() for k in ('locationname','cameraname','name','title','label') if f.get(k)), '')
            if not title:
                sub=obj.get('location')
                if isinstance(sub,dict):title=str(sub.get('name') or sub.get('city') or '').strip()
            cc=str(f.get('countrycode') or f.get('country') or '').upper()
            if not re.fullmatch(r'[A-Z]{2}',cc):cc=''
            if xy and title:result.append((next(iter(ids)),title,cc,*xy))
    return result

def playlist():
    pending=None; result=[]
    for line in PLAYLIST.read_text(encoding='utf-8-sig').splitlines():
        line=line.strip()
        if line.startswith('#EXTINF:'):
            quoted=False
            for i,c in enumerate(line):
                if c=='"':quoted=not quoted
                elif c==',' and not quoted:break
            else:continue
            m=re.search(r'group-title="([^"]*)"',line[:i],re.I)
            pending=(m.group(1) if m else 'Bez kategorii',line[i+1:].strip())
        elif pending and line.startswith(('https://','http://')):
            result.append((*pending,line));pending=None
    return result

def csv_rows(path,delimiter=','):
    if not path.exists():return []
    with path.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f,delimiter=delimiter))

def ipc_sources():
    by_id=defaultdict(set);by_name=defaultdict(set)
    for path in (ROOT/'ipcamlive/ipcamlive_online.csv',ROOT/'ipcamlive/ipcamlive_wyniki_wszystkie.csv',ROOT/'scripts/ipcamlive_kandydaci_249.csv'):
        for r in csv_rows(path):
            alias=r.get('alias','').strip()
            if not re.fullmatch(r'[A-Za-z0-9_-]{1,100}',alias):continue
            if r.get('streamid'):by_id[r['streamid'].strip().lower()].add(alias)
            if r.get('nazwa'):by_name[norm(r['nazwa'])].add(alias)
    return by_id,by_name

def catalog_links(page):
    urls=set()
    for href in page.links:
        u=urlsplit(urljoin(CATALOG,href))
        if u.hostname in ('explore.org','www.explore.org') and re.fullmatch(r'/livecams/[^/]+/[^/]+/?',u.path):
            url='https://explore.org'+u.path.rstrip('/')
            if url!=CATALOG:urls.add(url)
    return sorted(urls)

def save_json(path,obj):
    tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');tmp.replace(path)

def build():
    DIR.mkdir(exist_ok=True)
    state=json.loads(STATE.read_text(encoding='utf-8')) if STATE.exists() else {'pages':{},'catalog':[],'catalog_at':0}
    now=int(time.time())
    registry=json.loads(OUT.read_text(encoding='utf-8'))
    unresolved={tuple(x) for x in registry['unresolved']}
    by_id,by_name=ipc_sources()
    targets=defaultdict(list); ipc_pages={}
    for group,name,url in playlist():
        if (group,name) not in unresolved:continue
        regex=EXP_ID if group==EXP else IPC_ID if group.startswith('IPCamLive') else None
        m=regex.search(url) if regex else None
        if not m:continue
        provider='explore' if group==EXP else 'ipc'
        sid=m.group(1).lower()
        targets[(provider,sid)].append((group,name))
        if provider=='ipc':
            aliases=by_id.get(sid) or by_name.get(norm(name)) or set()
            if len(aliases)==1:ipc_pages['https://www.ipcamlive.com/'+next(iter(aliases))]=sid
    if any(p=='explore' for p,s in targets) and now-state.get('catalog_at',0)>7*DAY:
        try:
            page=parse(fetch(CATALOG));links=catalog_links(page)
            if links:state['catalog']=links
            state['catalog_at']=now
            # Catalog itself may contain fully identified records.
            state['pages'][CATALOG]={'at':now,'provider':'explore','records':records(page,'explore'),'title':'Explore catalog','status':'ok'}
        except Exception as e:
            state['catalog_at']=now;print('Explore catalog:',type(e).__name__,str(e)[:150])
    for provider,pages in [('ipc',sorted(ipc_pages)),('explore',state.get('catalog',[]))]:
        due=[u for u in pages if now-state['pages'].get(u,{}).get('at',0)>7*DAY]
        due.sort(key=lambda u:state['pages'].get(u,{}).get('at',0))
        for url in due[:LIMIT]:
            row={'at':now,'provider':provider,'records':[],'title':'','status':''}
            try:
                page=parse(fetch(url));row['title']=' '.join(page.title).strip()[:250]
                row['description']=next((v[:350] for k,v in page.meta if k in ('description','og:description')), '')
                row['records']=records(page,provider)
                if provider=='ipc':row['records']=[r for r in row['records'] if r[0]==ipc_pages[url]]
                row['status']='metadata' if row['records'] else 'review'
            except Exception as e:
                row['status']='error: '+type(e).__name__+' '+str(e)[:120]
                if state['pages'].get(url,{}).get('records'):row['records']=state['pages'][url]['records']
            state['pages'][url]=row
    evidence=defaultdict(list)
    for url,row in state['pages'].items():
        for sid,title,cc,lat,lon in row.get('records',[]):
            evidence[(row['provider'],sid)].append((title,cc,lat,lon,url))
    previous={(r['grupa'],r['nazwa_kamery']):r for r in csv_rows(VERIFIED,';')}
    for (provider,sid),cams in targets.items():
        found=evidence.get((provider,sid),[])
        if not found:continue
        # Reject conflicting positions, even if an ID matches.
        if any(abs(x[2]-found[0][2])>.01 or abs(x[3]-found[0][3])>.01 or (x[1] and found[0][1] and x[1]!=found[0][1]) for x in found):continue
        title,cc,lat,lon,url=found[0]
        for group,name in cams:
            previous[(group,name)]={'grupa':group,'nazwa_kamery':name,'miejscowosc':title,'kraj':cc,'lat':lat,'lon':lon,'zrodlo':url,'identyfikator':sid}
    header=['grupa','nazwa_kamery','miejscowosc','kraj','lat','lon','zrodlo','identyfikator']
    write_csv(VERIFIED,header,[[r.get(k,'') for k in header] for _,r in sorted(previous.items())])
    report=[]
    for url,row in sorted(state['pages'].items()):
        if url==CATALOG:continue
        report.append([row['provider'],url,ipc_pages.get(url,''),row.get('title',''),row.get('description',''),row.get('status',''),len(row.get('records',[])),time.strftime('%Y-%m-%d',time.gmtime(row['at']))])
    write_csv(REPORT,['dostawca','strona','stream_id','tytul','opis','status','rekordy_GPS','sprawdzono_UTC'],report)
    save_json(STATE,state)
    print('Verified:',len(previous),'Pages checked:',len(state['pages']),'Explore queue:',len(state.get('catalog',[])))

def test():
    p=parse('<script type="application/json">{"cameras":[{"stream":"https://outbound-production.explore.org/stream-production-17/.m3u8","name":"Test","latitude":-24.1,"longitude":31.2},{"stream":"https://outbound-production.explore.org/stream-production-18/.m3u8","name":"No GPS"},{"name":"Other","lat":11,"lon":12}]}</script>')
    assert records(p,'explore')==[('17','Test','',-24.1,31.2)]
    p=parse('<script type="application/ld+json">{"streamId":"abcdefghijk123","name":"Test","geo":{"latitude":52.1,"longitude":21.1}}</script>')
    assert records(p,'ipc')==[('abcdefghijk123','Test','',52.1,21.1)]
    assert not allowed('https://example.com/a')
    assert not allowed('http://explore.org/a')
    assert catalog_links(parse('<a href="/livecams/group/camera">Camera</a>'))==['https://explore.org/livecams/group/camera']
    print('Discovery tests OK')

if __name__=='__main__':
    test() if '--test' in sys.argv else build()
