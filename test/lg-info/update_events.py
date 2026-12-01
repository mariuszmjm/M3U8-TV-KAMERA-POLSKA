"""Municipal-only local news, with conservative source and date checks."""
import datetime as dt, json, re, sys, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zoneinfo import ZoneInfo
from enrich_places import expand,enrich,REG,norm
HERE=Path(__file__).resolve().parent
SOURCES={
'pl-gdansk':['https://www.gdansk.pl/subpages/rss/'+x+'_rss.xml' for x in ('wiadomosci','komunikaty','kultura','sport')],
'opole':['https://www.opole.pl/rss-aktualnosci.xml'],
'krakow':['https://www.krakow.pl/feeds/rss/komunikaty/26'],
'suprasl':['https://suprasl.pl/index-php/'],
'glucholazy':['https://glucholazy.pl/1192/aktualnosci.html'],
'karpacz':['https://www.karpacz.pl/'],
'zakopane':['https://www.zakopane.pl/strefa-miejska/aktualnosci'],
}
def same(a,b):
    return (urllib.parse.urlsplit(a).hostname or '').removeprefix('www.')==(urllib.parse.urlsplit(b).hostname or '').removeprefix('www.')
def fetch(url,origin):
    if not same(url,origin) or not url.startswith('https://'):raise ValueError('outside source')
    req=urllib.request.Request(url,headers={'User-Agent':'LG-local-info/4.0','Accept':'application/rss+xml, application/atom+xml, text/html, */*'})
    with urllib.request.urlopen(req,timeout=10) as r:
        if not same(r.geturl(),origin):raise ValueError('redirect outside source')
        raw=r.read(2_000_001)
        if len(raw)>2_000_000:raise ValueError('too large')
        return raw
class FeedLinks(HTMLParser):
    def __init__(self):super().__init__();self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='link' and a.get('type') in ('application/rss+xml','application/atom+xml') and a.get('href'):self.links.append(a['href'])
def parse_date(s):
    try:return dt.datetime.fromisoformat(s.replace('Z','+00:00')).date()
    except (ValueError,TypeError):
        try:return parsedate_to_datetime(s).date()
        except (ValueError,TypeError,OverflowError):return None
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
        if not title or not date or not link.startswith('https://') or not same(link,origin) or not today-dt.timedelta(days=7)<=date<=today:continue
        out.append(dict(city=key,title=title,published=date.isoformat(),kind='local_news',source='Urząd miasta/gminy',url=link,municipal=True))
    return out
def local_news(key,urls,today):
    out=[]
    for origin in urls:
        try:
            raw=fetch(origin,origin)
            try:out.extend(parse_feed(raw,key,origin,today));continue
            except ET.ParseError:pass
            parser=FeedLinks();parser.feed(raw.decode('utf-8','replace'))
            for link in parser.links[:2]:
                u=urllib.parse.urljoin(origin,link)
                if same(u,origin):out.extend(parse_feed(fetch(u,origin),key,origin,today))
        except Exception as e:print(key,type(e).__name__)
    unique={r['title']:r for r in out}
    return sorted(unique.values(),key=lambda x:x['published'],reverse=True)[:35] if key in ('pl-gdansk','warszawa','krakow','pl-wroclaw','pl-poznan','pl-lodz') else sorted(unique.values(),key=lambda x:x['published'],reverse=True)[:15]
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
    return result
def build():
    today=dt.datetime.now(ZoneInfo('Europe/Warsaw')).date()
    base=json.loads((HERE/'content.json').read_text(encoding='utf-8'))
    if REG.exists():expand(base,json.loads(REG.read_text(encoding='utf-8')))
    try:enrich(base)
    except Exception as e:print('Tourism:',type(e).__name__)
    sources=catalog_sources(base)
    with ThreadPoolExecutor(max_workers=12) as pool:
        batches=list(pool.map(lambda p:local_news(p[0],p[1],today),sources.items()))
    base['events']=[r for batch in batches for r in batch]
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
    print('Municipal feed tests OK')
if __name__=='__main__':test() if '--test' in sys.argv else build()
