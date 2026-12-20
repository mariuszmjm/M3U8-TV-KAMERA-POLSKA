from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import functools, threading
root=Path(__file__).resolve().parents[2]
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_address[1]}/test/lg-news/'
with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
  for viewport in [{'width':1920,'height':1080},{'width':390,'height':844}]:
    p=browser.new_page(viewport=viewport)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base.split('/test/')[0]) else r.fulfill(status=404,body='',headers={'Access-Control-Allow-Origin':'*'}))
    p.add_init_script("""if(!localStorage.getItem('lg-news.feeds.1')){let data={};for(let i=0;i<22;i++){if(i===10)continue;data[i]={at:Date.now(),items:[{t:Date.now(),title:'Przykładowa wiadomość — test czytelności '+i,desc:'Krótki opis testowy do sprawdzenia kolorystyki, kontrastu i zachowania istniejącego układu.',link:'https://example.com/artykul/'+i,source:'Źródło testowe',country:'PL',lang:'pl',readLang:'pl'}]}}localStorage.setItem('lg-news.feeds.1',JSON.stringify(data));}""")
    p.goto(base+'index.html',wait_until='domcontentloaded')
    p.wait_for_selector('#board .strip')
    def theme():return p.locator('html').get_attribute('data-news-theme')
    def background():return p.locator('#board .strip').first.evaluate('(n)=>getComputedStyle(n).getPropertyValue("--panel").trim()')
    def settings():
      p.locator('#settings').click()
      p.locator('[data-pane="display"]').click()
      assert p.get_by_role('group',name='Kolorystyka').is_visible()
    print(viewport,theme(),background(),flush=True)
    assert theme()=='navy' and background()=='#304b66'
    settings()
    assert p.get_by_role('button',name='Granatowy').get_attribute('aria-pressed')=='true'
    assert p.get_by_role('group',name='Kolorystyka').get_by_role('button').count()==6
    assert p.get_by_role('group',name='Kolorystyka').evaluate('(n)=>Array.from(n.querySelectorAll("button")).every(b=>b.scrollWidth<=b.clientWidth+2 && b.getBoundingClientRect().right<=n.getBoundingClientRect().right+2)')
    for label,value,bg in [('Morski','sea','#2c5754'),('Ciepły','warm','#614d40'),('Pomarańczowy','orange','#8e4825'),('Fioletowy','violet','#5a4a75'),('Klasyczny','classic','#191f2c')]:
      p.get_by_role('button',name=label,exact=True).click()
      assert theme()==value and background()==bg,(theme(),background())
      assert p.get_by_role('button',name=label,exact=True).get_attribute('aria-pressed')=='true'
    p.locator('#cancel').click()
    p.wait_for_timeout(150)
    assert theme()=='navy'
    settings();p.get_by_role('button',name='Pomarańczowy',exact=True).click();p.locator('#save').click()
    p.wait_for_timeout(150)
    assert theme()=='orange'
    assert p.evaluate("JSON.parse(localStorage.getItem('lg-news.preferences.1')).theme")=='orange'
    p.reload(wait_until='domcontentloaded')
    assert theme()=='orange'
    settings();p.get_by_role('button',name='Fioletowy',exact=True).click();p.keyboard.press('Escape')
    p.wait_for_timeout(150)
    assert theme()=='orange'
    settings();p.locator('#reset').click();assert theme()=='navy';p.locator('#cancel').click();assert theme()=='orange'
    assert not errors,errors
    print('PASS',viewport,'preview, cancel, save, reload, Esc, reset',flush=True)
    p.close()
  browser.close()
server.shutdown()
