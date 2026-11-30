import csv, datetime as dt, html, io, json, re, sys, unicodedata, urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo
from enrich_places import expand,enrich,REG
HERE=Path(__file__).resolve().parent
URL='https://www.gov.pl/web/kultura/odkryj-kulture'
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD',s.lower().replace('ł','l')) if not unicodedata.combining(c)).strip()
def date(s):
    for fmt in ('%d.%m.%Y','%Y-%m-%d'):
        try:return dt.datetime.strptime(s.strip(),fmt).date()
        except ValueError:pass
    return None
def clean(s,maxlen=180):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>',' ',s or '')).split())[:maxlen]
def parse_page(page):
    # The public government registry embeds a JSON object with sourceType FILE and a semicolon CSV string.
    for source in (page,html.unescape(page)):
        for m in re.finditer(r'\{\s*"sourceType"\s*:\s*"FILE"\s*,\s*"data"\s*:',source):
            try:
                obj,_=json.JSONDecoder().raw_decode(source[m.start():])
                data=obj.get('data','').lstrip('\ufeff')
                if 'Nazwa wydarzenia' in data and 'Miejscowość' in data:
                    return list(csv.DictReader(io.StringIO(data),delimiter=';'))
            except (ValueError,TypeError):continue
    raise ValueError('Nie znaleziono osadzonej tabeli CSV')
def event_rows(rows,cities,today):
    matches={}
    for k,c in cities.items():
        if c['country']=='PL':
            for a in c['aliases']:matches.setdefault(norm(a),set()).add(k)
    mapping={a:next(iter(keys)) for a,keys in matches.items() if len(keys)==1}
    out=[]
    for r in rows:
        k=mapping.get(norm(r.get('Miejscowość','') or ''))
        start=date(r.get('Data / od','') or '')
        endraw=(r.get('Data do','') or '').strip()
        end=date(endraw) if endraw else start
        title=clean(r.get('Nazwa wydarzenia'))
        if not k or not title or not start or not end or end<start or end<today or start>today+dt.timedelta(days=14):continue
        urlmatch=re.search(r'https://[^\s|{}<>"]+',r.get('www','') or '')
        out.append(dict(city=k,title=title,start=start.isoformat(),end=end.isoformat(),time=clean(r.get('Godzina'),35),venue=clean(r.get('Organizator'),80),source='MKiDN',url=urlmatch.group() if urlmatch else URL))
    return out
def build():
    today=dt.datetime.now(ZoneInfo('Europe/Warsaw')).date()
    base=json.loads((HERE/'content.json').read_text(encoding='utf-8'))
    if REG.exists():expand(base,json.loads(REG.read_text(encoding='utf-8')))
    try:enrich(base)
    except Exception as e:print('Opis miejsc: zachowano dane bazowe',str(e)[:150])
    path=HERE/'data.json'
    old=json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
    try:
        req=urllib.request.Request(URL,headers={'User-Agent':'LG-info-pilot/1.0'})
        with urllib.request.urlopen(req,timeout=25) as r:
            raw=r.read(15_000_001)
            if len(raw)>15_000_000:raise ValueError('page too large')
        rows=parse_page(raw.decode('utf-8','replace'))
        if not rows:raise ValueError('empty source')
        events=event_rows(rows,base['cities'],today)
        fetched=dt.datetime.now(dt.timezone.utc).isoformat()
        print('MKiDN:',len(rows),'rows;',len(events),'events for camera localities')
    except Exception as e:
        print('Source unavailable; keep dated last results:',type(e).__name__,str(e)[:150])
        events=[x for x in old.get('events',[]) if x.get('source')=='MKiDN' and x.get('city') in base['cities']]
        fetched=old.get('fetched')
    allrows=base['events']+events
    seen=set();out=[]
    for e in sorted(allrows,key=lambda e:(e['start'],e['city'],e['title'])):
        if e['end']<today.isoformat() or e['start']>(today+dt.timedelta(days=14)).isoformat():continue
        key=(e['city'],norm(e['title']),e['start'])
        if key in seen:continue
        seen.add(key);out.append(e)
    # Limit payload while preserving entries for every city.
    limited=[]
    for city in base['cities']:
        limited.extend([e for e in out if e['city']==city][:30])
    base['events']=limited;base['fetched']=fetched
    tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(base,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8');tmp.replace(path)
def test():
    csvdata='Nazwa wydarzenia;Data / od;Data do;Godzina;Miejscowość;Organizator;www\nKoncert;05.12.2026;;17:00;Opole;Test;\nStare;01.11.2026;;10:00;Opole;Test;\n'
    rows=parse_page('<script type="application/json">'+json.dumps({'sourceType':'FILE','data':csvdata},ensure_ascii=False)+'</script>')
    e=event_rows(rows,{'opole':{'country':'PL','aliases':['Opole']}},dt.date(2026,11,30))
    assert len(e)==1 and e[0]['title']=='Koncert' and e[0]['end']=='2026-12-05'
    print('Event parser tests OK')
if __name__=='__main__':
    test() if '--test' in sys.argv else build()
