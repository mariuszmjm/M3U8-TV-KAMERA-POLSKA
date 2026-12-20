from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
root=Path(__file__).resolve().parents[2]
server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
port=server.server_address[1]
failed=[]
base="http://127.0.0.1:%s/test/"%port
rows=[]
for nm,path,genre,country in [('Test Jazz A','a','jazz smooth','PL'),('Test Jazz B','b','jazz smooth','PL'),('Test Jazz C','c','jazz smooth','PL'),('Radio ZET','zet','jazz smooth','PL')]:
 rows.append(dict(name=nm,url='https://radio-example.net/'+path,url_resolved='https://radio-example.net/'+path,countrycode=country,stationuuid='abc-'+path,codec='AAC',tags=genre,lastcheckok=1,hls=0,ssl_error=0,bitrate=128))
init="""
(()=>{const paused=new WeakMap();Object.defineProperty(HTMLMediaElement.prototype,'paused',{get(){return paused.get(this)!==false}});
HTMLMediaElement.prototype.play=function(){paused.set(this,false);let self=this;setTimeout(()=>{if(!self.paused)self.dispatchEvent(new Event('playing'))},10);return Promise.resolve()};
HTMLMediaElement.prototype.pause=function(){paused.set(this,true);};HTMLMediaElement.prototype.load=function(){};
})();
"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
 for app in ['radio-smart/admin.html','radio-finder/index.html','lg-WESOLEK/index.html','lg-info/index.html','lg-news/index.html']:
  pg=browser.new_page(viewport={'width':1280,'height':800})
  pg.add_init_script(init)
  errors=[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  def route(r):
   u=r.request.url
   if ('127.0.0.1:%s'%port) in u:return r.continue_()
   if '.api.radio-browser.info' in u:
    val=rows if '/stations/search' in u else [{'name':'PL','stationcount':4}] if 'countrycodes' in u else []
    return r.fulfill(json=val,headers={'Access-Control-Allow-Origin':'*'})
   if 'hls.min.js' in u or 'youtube.com/iframe_api' in u:return r.fulfill(body='',content_type='application/javascript')
   return r.fulfill(status=404,body='',headers={'Access-Control-Allow-Origin':'*'})
  pg.route('**/*',route)
  try:
   pg.goto(base+app+'?radioTest=1',wait_until='domcontentloaded',timeout=20000);pg.wait_for_timeout(500)
   if app.startswith('radio-smart'):
    pg.locator('#testName').fill('Radio ZET');pg.locator('#testCountry').fill('PL');pg.locator('#testRule').click();assert 'Poza katalogiem' in pg.locator('#testResult').inner_text()
    pg.locator('#groups button').first.click();pg.locator('#testRule').click();assert 'Dostępna' in pg.locator('#testResult').inner_text()
    pg.locator('#stationKind').select_option('name');pg.locator('#stationValue').fill('Test Station');pg.locator('#addStation').click();assert 'Test Station' in pg.locator('#output').input_value()
   elif app.startswith('radio-finder'):
    pg.locator('#search').click();pg.wait_for_timeout(200)
    assert 'Test Jazz A' in pg.locator('#rows').inner_text() and 'Radio ZET' not in pg.locator('#rows').inner_text()
    pg.get_by_role('button',name='Tryb: normalny').click()
    pg.locator('#rows').get_by_role('button',name='Słuchaj').first.click();pg.wait_for_timeout(100)
    assert 'Test Jazz A' in pg.locator('#playing').inner_text()
    pg.get_by_role('button',name='TEST: symuluj blok').click();pg.wait_for_timeout(100)
    assert 'Test Jazz B' in pg.locator('#playing').inner_text(),pg.locator('#playing').inner_text()
   elif app.startswith('lg-WESOLEK'):
    # Open hidden details programmatically without altering the UI implementation.
    pg.evaluate("document.getElementById('finder').open=true;document.getElementById('finderTerm').value='jazz';document.getElementById('finderGo').click()")
    pg.wait_for_timeout(300)
    body=pg.locator('#finderResults').inner_text()
    assert 'Test Jazz A' in body and 'Radio ZET' not in body,body
    pg.evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Tryb: normalny').click()")
    pg.evaluate("Array.from(document.querySelectorAll('#finderResults button')).find(b=>b.textContent.includes('Test Jazz A')).click()")
    pg.wait_for_timeout(150)
    assert 'Test Jazz A' in pg.locator('#radioLink').inner_text()
    pg.evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='TEST: symuluj blok').click()")
    pg.wait_for_timeout(150)
    assert 'Test Jazz A' not in pg.locator('#radioLink').inner_text(),pg.locator('#wSmartStatus').inner_text()
   elif app.startswith('lg-info') or app.startswith('lg-news'):
    pg.evaluate("document.getElementById('%s').click()" % ('finderButton' if app.startswith('lg-info') else 'finder'))
    pg.wait_for_timeout(200)
    assert pg.locator('#radioFinder').count()==1
    if app.startswith('lg-info'):
     assert pg.locator('#rfCueControls').is_visible()
     pg.evaluate("document.getElementById('rfCueToggle').click()")
     assert 'wł.' in pg.locator('#rfCueToggle').inner_text()
     pg.evaluate("document.getElementById('rfCueCapture').click()")
     assert 'MP3' in pg.locator('#rfCueStatus').inner_text()
     pg.evaluate("document.getElementById('rfCueToggle').click()")
    else:
     assert not pg.locator('#rfCueControls').is_visible()
    pg.evaluate("document.getElementById('rfWorld').click()");pg.wait_for_timeout(200)
    content=pg.locator('#rfList').inner_text()
    assert 'Test Jazz A' in content and 'Radio ZET' not in content,content
    pg.evaluate("document.getElementById('rfSmartMode').click()")
    pg.evaluate("Array.from(document.querySelectorAll('#rfList .rfRow')).filter(r=>r.textContent.includes('Test Jazz')).forEach(r=>r.querySelector('.rfPick').click())")
    pg.evaluate("document.querySelector('#rfList .rfPlay').click()");pg.wait_for_timeout(200)
    before=pg.locator('#rfStatus').inner_text()
    assert 'Test Jazz A' in before,before
    pg.evaluate("document.getElementById('rfSmartTest').click()");pg.wait_for_timeout(200)
    after=pg.locator('#rfStatus').inner_text()
    assert 'Test Jazz B' in after,after+' / '+pg.locator('#rfSmartStatus').inner_text()
    pg.screenshot(path='/tmp/'+app.split('/')[0]+'.png')
   assert not errors,errors
   print('PASS',app,'pageerrors=',errors[:5],flush=True)
  except Exception as e:
   failed.append(app);print('FAIL',app,repr(e),'pageerrors=',errors[:8],flush=True)
   pg.screenshot(path='/tmp/fail-'+app.split('/')[0]+'.png')
  finally:pg.close()
 browser.close()
server.shutdown()
if failed: raise SystemExit('Failed integration scenarios: '+', '.join(failed))
