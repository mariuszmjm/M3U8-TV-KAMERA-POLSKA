"""Independent bounded enrichment of the location registry; no camera/TV requests."""
import datetime as dt, json, math, re, time, unicodedata, urllib.request, urllib.parse
from pathlib import Path
HERE=Path(__file__).resolve().parent
REG=HERE.parent/'lg-weather/cards/locations.json'
CACHE=HERE/'wiki-cache.json'
UA='LG-camera-info/3.0 (https://github.com/mariuszmjm/M3U8-TV-KAMERA-POLSKA)'
def norm(s):
    s=unicodedata.normalize('NFKD',str(s or '').lower().replace('ł','l'))
    return ' '.join(re.sub(r'[^a-z0-9]+',' ',''.join(c for c in s if not unicodedata.combining(c))).split())
def near(a,b,km=15):
    return math.hypot((a['lat']-b['lat'])*111,(a['lon']-b['lon'])*111*math.cos(math.radians(a['lat'])))<=km
def expand(base,reg):
    base['cameras']={};base['locationKeys']={}
    curated=set(base['cities'])
    for ident,l in reg['locations'].items():
        name=l['name'];cc=l.get('country','')
        k=next((k for k in sorted(curated) if base['cities'][k]['country']==cc and any(norm(a)==norm(name) or (k=='warszawa' and norm(name).startswith('warszawa ')) for a in base['cities'][k]['aliases'])),None)
        if not k:
            stem=(cc or 'xx').lower()+'-'+norm(name).replace(' ','-')
            k=stem
            if k in base['cities'] and not near(l,base['cities'][k],15):k=stem+'-'+ident
            if k not in base['cities']:base['cities'][k]=dict(name=name,country=cc,aliases=[name],lat=l['lat'],lon=l['lon'],facts=[],objects=[])
        c=base['cities'][k];c.setdefault('lat',l['lat']);c.setdefault('lon',l['lon'])
        base['locationKeys'][ident]=k
    for key,ident in reg['cameras'].items():
        if ident in base['locationKeys']:base['cameras'][key]=base['locationKeys'][ident]
    base['registrySignature']=reg.get('signature','')
    return base
def candidate(c):
    # A title with local qualifier is tried as written, not guessed by dropping the qualifier.
    return c['name'].replace(' – ',' – ').strip()
def request(titles):
    params=dict(action='query',format='json',formatversion=2,redirects=1,prop='extracts|coordinates|pageprops|info',inprop='url',exintro=1,explaintext=1,exlimit=20,exchars=450,colimit=50,ppprop='disambiguation',maxlag=5,titles='|'.join(titles))
    req=urllib.request.Request('https://pl.wikipedia.org/w/api.php?'+urllib.parse.urlencode(params),headers={'User-Agent':UA,'Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=12) as r:
        raw=r.read(2_000_001)
    if len(raw)>2_000_000:raise ValueError('response too large')
    obj=json.loads(raw)
    if 'error' in obj:raise ValueError(obj['error'].get('code','API error'))
    q=obj['query']; aliases={norm(x['from']):norm(x['to']) for x in q.get('normalized',[])+q.get('redirects',[])}
    pages={norm(p['title']):p for p in q.get('pages',[]) if 'title' in p}
    def resolve(title):
        n=norm(title);visited=set()
        while n in aliases and n not in visited:visited.add(n);n=aliases[n]
        return pages.get(n,{})
    return {title:resolve(title) for title in titles}
def fact(page,c):
    if 'missing' in page or 'disambiguation' in page.get('pageprops',{}):return None
    xy=page.get('coordinates',[])
    if not xy or not near(c,{'lat':xy[0]['lat'],'lon':xy[0]['lon']},15):return None
    txt=' '.join((page.get('extract') or '').split())
    if not txt:return None
    if len(txt)>310:
        end=max(txt.rfind('. ',0,310),txt.rfind('! ',0,310),txt.rfind('? ',0,310))
        txt=txt[:end+1] if end>100 else txt[:305].rsplit(' ',1)[0]+'…'
    url=page.get('fullurl','')
    if not url.startswith('https://pl.wikipedia.org/'):return None
    return dict(text=txt,source='Wikipedia • CC BY-SA',url=url,license='https://creativecommons.org/licenses/by-sa/4.0/',title=page.get('title',''))
def enrich(base,limit=60):
    cache=json.loads(CACHE.read_text(encoding='utf-8')) if CACHE.exists() else {}
    now=int(time.time())
    def cachekey(c):return '|'.join([c.get('country',''),norm(c['name']),str(round(c['lat'],3)),str(round(c['lon'],3))])
    todo=[]
    for k,c in base['cities'].items():
        if c.get('facts') or 'lat' not in c:continue
        ck=cachekey(c);entry=cache.get(ck,{})
        if entry.get('fact'):c['facts']=[entry['fact']]
        if now-entry.get('at',0)>(90 if entry.get('fact') else 30)*86400:todo.append((k,c,ck))
    todo.sort(key=lambda x:cache.get(x[2],{}).get('at',0))
    done=0
    for i in range(0,min(limit,len(todo)),20):
        batch=todo[i:min(i+20,limit)]
        try:pages=request(sorted({candidate(c) for _,c,_ in batch}))
        except Exception as e:
            print('Wikipedia unavailable:',str(e)[:160]);break
        for k,c,ck in batch:
            f=fact(pages.get(candidate(c),{}),c)
            old=cache.get(ck,{})
            cache[ck]={'at':now,'fact':f or old.get('fact')}
            if cache[ck]['fact']:c['facts']=[cache[ck]['fact']]
            done+=1
        time.sleep(1)
    tmp=CACHE.with_suffix('.tmp');tmp.write_text(json.dumps(cache,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8');tmp.replace(CACHE)
    print('Wikipedia checked:',done,'of',len(todo))
def test():
    assert norm('Głuchołazy')=='glucholazy'
    c={'lat':50.3,'lon':17.3}
    assert not fact({'coordinates':[{'lat':52,'lon':21}],'extract':'Wrong','fullurl':'https://pl.wikipedia.org/wiki/Test'},c)
    assert fact({'coordinates':[{'lat':50.31,'lon':17.31}],'extract':'Test','fullurl':'https://pl.wikipedia.org/wiki/Test'},c)['text']=='Test'
    base=expand({'cities':{}},{'locations':{'x':{'name':'Test','country':'PL','lat':50,'lon':20}},'cameras':{'Miasta\x1fTest':'x'}})
    assert base['cameras']['Miasta\x1fTest']=='pl-test'
if __name__=='__main__':test()
