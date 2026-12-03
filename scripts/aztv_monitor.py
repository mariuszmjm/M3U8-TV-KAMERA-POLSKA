"""Read-only public player observation and church availability snapshots."""
import argparse, csv, datetime as dt, json, os, re
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo
import test_aztv_token as base

OUT=base.ROOT/'aztv-monitor'
TZ=ZoneInfo('Europe/Warsaw')

def churches():
    rows=[r for r in base.playlist((base.ROOT/'Kamery-pogodowe.m3u8').read_text(encoding='utf-8-sig')) if r[0].casefold()=='kościoły']
    stamp=dt.datetime.now(dt.timezone.utc).isoformat()
    with ThreadPoolExecutor(max_workers=3) as pool:
        results=list(pool.map(base.probe,rows))
    data=[{'timestamp_utc':stamp,'timestamp_local':dt.datetime.fromisoformat(stamp).astimezone(TZ).isoformat(),'camera':r['camera'],'host':r['host'],'http':r['http'],'reason':r['reason'],'hls':r['hls'],'media_ok':r['segment_sample_ok'],'segment_cors':r['segment_cors']} for r in results]
    base.write_csv(OUT/'church-snapshot.csv',data)
    report=f"Church entries: {len(data)}; media samples: {sum(r['media_ok'] for r in data)}. No stream at test time is not proof of failure."
    print(report)
    (OUT/'summary.md').write_text(report+'\n',encoding='utf-8')

def event_type(url):
    p=urlsplit(url)
    path=p.path.lower()
    if path.endswith('.m3u8'):return 'hls'
    if path.endswith('.mpd'):return 'dash'
    if path.endswith(('.ts','.m4s','.mp4','.aac')):return 'media'
    return ''

def public_host(url):
    # Only record known public web hosts, never query values or URL paths.
    try:
        p=urlsplit(url)
        if p.scheme not in ('http','https') or not p.hostname:return ''
        h=p.hostname
        if h in base.HOSTS or h.endswith('.aztv.pl'):return h
        return 'other_public_host'
    except ValueError:return ''

def browser_test():
    from playwright.sync_api import sync_playwright
    records=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        for key,sources in base.CITY_SOURCES.items():
            for source in sources:
                context=browser.new_context()
                page=context.new_page()
                counts=Counter()
                def response(r):
                    t=event_type(r.url)
                    if t:
                        h=public_host(r.url)
                        if h:counts[(h,t,str(r.status),'response')]+=1
                def failure(r):
                    t=event_type(r.url)
                    if t:
                        h=public_host(r.url)
                        if h:counts[(h,t,'','failed')]+=1
                page.on('response',response)
                page.on('requestfailed',failure)
                status='unknown';videos=0;ready=0;advancing=0
                try:
                    r=page.goto(source,wait_until='domcontentloaded',timeout=20000)
                    status=str(r.status) if r else 'no_response'
                    page.wait_for_timeout(6000)
                    # Normal public playback only. No login, custom credentials, or bypass.
                    # Measure video clock twice without changing the provider's player.
                    sample=[]
                    for frame in page.frames[:12]:
                        try:
                            info=frame.locator('video').evaluate_all("(vs)=>vs.map(v=>({ready:v.readyState,t:v.currentTime,paused:v.paused}))")
                            sample.append((frame,info))
                            videos+=len(info);ready+=sum(v['ready']>=2 for v in info)
                        except Exception:pass
                    page.wait_for_timeout(2500)
                    for frame,before in sample:
                        try:
                            after=frame.locator('video').evaluate_all("(vs)=>vs.map(v=>({ready:v.readyState,t:v.currentTime,paused:v.paused}))")
                            advancing+=sum(b['ready']>=2 and not b['paused'] and b['t']-a['t']>=0.5 for a,b in zip(before,after))
                        except Exception:pass
                except Exception as e:status=type(e).__name__
                for (host,kind,http,outcome),n in counts.items():
                    records.append({'camera_key':key,'source':source,'page_http':status,'video_elements':videos,'video_ready':ready,'video_advancing':advancing,'request_host':host,'kind':kind,'http':http,'outcome':outcome,'count':n})
                if not counts:records.append({'camera_key':key,'source':source,'page_http':status,'video_elements':videos,'video_ready':ready,'video_advancing':advancing,'request_host':'','kind':'none','http':'','outcome':'no_media_observed','count':0})
                context.close()
        browser.close()
    base.write_csv(OUT/'city-browser.csv',records)
    lines=['# AZTV public browser observation','No raw media URLs, query values, cookies, or response bodies are retained.','Autoplay or interaction requirements can limit results.']
    for k in base.CITY_SOURCES:
        rr=[r for r in records if r['camera_key']==k]
        lines.append(f"- {k}: HLS responses {sum(r['count'] for r in rr if r['kind']=='hls' and r['outcome']=='response')}; failed HLS requests {sum(r['count'] for r in rr if r['kind']=='hls' and r['outcome']=='failed')}; video ready observed {any(r['video_ready'] for r in rr)}; advancing video clock {any(r['video_advancing'] for r in rr)}")
        for (host,kind,http,outcome),n in sorted(Counter({key:sum(r['count'] for r in rr if (r['request_host'],r['kind'],r['http'],r['outcome'])==key) for key in {(r['request_host'],r['kind'],r['http'],r['outcome']) for r in rr if r['request_host']}}).items()):
            lines.append(f"  - {host} | {kind} | {http or 'no HTTP response'} | {outcome} | {n}")
        for source in base.CITY_SOURCES[k]:
            page_rows=[r for r in rr if r['source']==source]
            if page_rows:
                lines.append(f"  - Public page: {source} | HTTP {page_rows[0]['page_http']} | advancing {any(r['video_advancing'] for r in page_rows)}")
    (OUT/'summary.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('\n'.join(lines))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('mode',choices=['church','browser','test'])
    mode=p.parse_args().mode
    OUT.mkdir(exist_ok=True)
    if mode=='test':
        assert event_type('https://cdn01.aztv.pl/a.m3u8?x=secret')=='hls'
        assert public_host('https://cdn01.aztv.pl/a?x=secret')=='cdn01.aztv.pl'
        assert len(base.CITY_SOURCES)==8
        print('Monitor tests OK')
    elif mode=='church':churches()
    else:browser_test()
