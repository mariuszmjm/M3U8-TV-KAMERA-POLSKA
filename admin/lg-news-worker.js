// Deploy as a Cloudflare Worker module. All write operations require a verified Access JWT.
// Set TEAM_DOMAIN, ACCESS_AUD, ADMIN_EMAIL and secret GITHUB_TOKEN in Cloudflare.
const API='https://api.github.com/repos/mariuszmjm/M3U8-TV-KAMERA-POLSKA/contents/test/lg-news/partners-public.json';
const MAX_BYTES=850000;
const PAGE="<!doctype html><html lang=\"pl\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>LIBRA NEWS ADMIN</title><link rel=\"icon\" type=\"image/svg+xml\" href=\"https://mariuszmjm.github.io/M3U8-TV-KAMERA-POLSKA/test/lg-news/libra-logo.svg\">\n<style>*{box-sizing:border-box}body{margin:0;background:#101827;color:#e8eef8;font:15px system-ui,Arial,sans-serif}main{max-width:980px;margin:auto;padding:24px}h1{margin:0 0 8px}p{color:#b4c3d6}button,input,select{font:inherit;color:inherit;background:#24344b;border:1px solid #536783;border-radius:6px;padding:9px}button{cursor:pointer}button:disabled{opacity:.5;cursor:default}button.primary{background:#276b54}button.danger{background:#593345}label{display:flex;flex-direction:column;gap:5px;font-size:13px;color:#c5d3e6}input,select{min-width:0;width:100%}input[type=checkbox]{width:auto}article{border:1px solid #40516b;border-radius:12px;padding:16px;margin:12px 0;background:#182438}header,.actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px}header strong{flex:1}.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0}.wide{grid-column:1/-1}.preview{display:flex;justify-content:center;align-items:center;height:90px;background:white;border-radius:6px;overflow:hidden;color:#162338}.preview img{max-width:100%;max-height:100%;object-fit:contain}#status{white-space:pre-wrap;padding:10px;border-left:3px solid #779fc8}#file{display:none}.check{flex-direction:row;align-items:center}small{color:#b4c3d6}@media(max-width:560px){main{padding:12px}.fields{grid-template-columns:1fr}}.libra-heading{display:flex;align-items:center;gap:14px;flex:1;min-width:0}.libra-heading img{flex:none;object-fit:contain;border-radius:50%}.libra-heading h1{color:#f4dfaa;font-size:clamp(20px,4vw,30px)}.libra-heading p{margin:0}@media(max-width:560px){.libra-heading img{width:54px;height:54px}}</style>\n<main><header><div class=\"libra-heading\"><img src=\"https://mariuszmjm.github.io/M3U8-TV-KAMERA-POLSKA/test/lg-news/libra-logo.svg\" alt=\"\" width=\"76\" height=\"76\"><div><h1>LIBRA NEWS ADMIN</h1><p>Prywatny panel partnerów komercyjnych</p></div></div><a href=\"/cdn-cgi/access/logout\" style=\"color:#b6d9ff\">Wyloguj</a></header>\n<p id=\"status\" role=\"status\">Odczyt konfiguracji…</p>\n<div class=\"actions\"><button id=\"reload\">Odczytaj z GitHuba</button><button id=\"import\">Importuj kopię JSON</button><input id=\"file\" type=\"file\" accept=\".json,application/json\"><button id=\"export\">Pobierz kopię JSON</button><button id=\"add\">+ Dodaj partnera</button><button id=\"publish\" class=\"primary\" disabled>Opublikuj na wszystkich urządzeniach</button></div>\n<p><label class=\"check\"><input type=\"checkbox\" id=\"enabled\" checked> Włącz emisję partnerów</label></p><div id=\"list\"></div>\n<p>Publikacja po raz pierwszy przełącza publiczną aplikację w tryb centralny i zamyka lokalną edycję. Wyłączenie emisji nie cofa tego zabezpieczenia. Dane partnerów są publiczne; token zapisu pozostaje po stronie Worker.</p></main>\n<script>\n'use strict';\nconst $=id=>document.getElementById(id);\nconst countries=[['ALL','Wszystkie kraje'],['PL','Polska'],['DE','Niemcy'],['ES','Hiszpania'],['PT','Portugalia'],['GB','Wielka Brytania'],[\"US\",\"USA\"],[\"FR\",\"Francja\"],[\"RU\",\"Rosja\"],[\"CN\",\"Chiny\"]];\nconst categories=[[-1,'Wszystkie kategorie'],[0,'Polska'],[1,'Świat'],[2,'Biznes'],[3,'Sport'],[4,'Technologie'],[5,'Kultura'],[6,'Podróże'],[7,'Moto'],[8,'Podatki'],[9,'Ciekawostki'],[10,'Regionalne'],[11,'Natura'],[12,\"Media społecznościowe\"],[13,\"Media i IPTV\"],[14,\"Nie z tej ziemi\"],[15,\"Nauka i kosmos\"],[16,\"Świat jutra\"],[17,\"Zdrowie i życie\"],[18,\"Historia i tajemnice\"],[19,\"Dobre wiadomości\"],[20,\"Prawo i społeczeństwo\"],[21,\"Inspiracje\"]];\nlet partners=[],revision=0,ready=false,dirty=false;\nfunction status(s){$('status').textContent=s;}\nfunction el(tag,txt){let e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e;}\nfunction button(txt,fn,cls){let b=el('button',txt);b.type='button';b.onclick=fn;if(cls)b.className=cls;return b;}\nfunction mark(){dirty=true;}\nfunction fresh(){return {name:'',slogan:'',logo:'',website:'',country:'PL',slot:0,category:-1,start:'',end:'',weight:1,enabled:true};}\nfunction safeImage(v){return typeof v==='string'&&(/^data:image\\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)||/^https:\\/\\/[^ ]+$/i.test(v))?v:'';}\nfunction draw(){\n $('list').textContent='';\n partners.forEach((p,i)=>{\n  let card=el('article'),head=el('header'),title=el('strong',(i+1)+'. '+(p.name||'Nowy partner'));\n  head.append(title,button('Usuń',()=>{if(confirm('Usunąć tego partnera?')){partners.splice(i,1);mark();draw();}},'danger'));card.append(head);\n  let fields=el('div');fields.className='fields';card.append(fields);\n  function input(label,key,type,max,wide){let l=el('label',label),x=el('input');x.type=type||'text';x.value=p[key]||'';if(max)x.maxLength=max;l.className=wide?'wide':'';x.oninput=()=>{p[key]=x.value;mark();if(key==='name')title.textContent=(i+1)+'. '+(p.name||'Nowy partner');if(key==='logo')preview();};l.append(x);fields.append(l);return x;}\n  function pick(label,key,values,numeric){let l=el('label',label),x=el('select');for(const pair of values){let o=el('option',pair[1]);o.value=pair[0];x.append(o);}x.value=p[key];x.onchange=()=>{p[key]=numeric?Number(x.value):x.value;mark();};l.append(x);fields.append(l);}\n  input('Nazwa partnera','name','text',100);input('Krótki slogan (opcjonalny)','slogan','text',42);\n  input('Strona otwierana po kliknięciu','website','url',2048,true);\n  let logo=input('Adres HTTPS logo (lub wczytaj plik poniżej)','logo','text',2048,true);\n  if(/^data:image\\//.test(p.logo)){logo.value='';logo.placeholder='Grafika zapisana w konfiguracji';}\n  pick('Kraj wiadomości','country',countries,false);\n  pick('Pasek','slot',[[0,'Wszystkie'],...Array.from({length:8},(_,n)=>[n+1,String(n+1)])],true);\n  pick('Kategoria','category',categories,true);\n  pick('Częstotliwość wśród równorzędnych','weight',[[1,'Normalna'],[2,'2×'],[3,'3×'],[4,'4×']],true);\n  input('Emisja od (włącznie)','start','date');input('Emisja do (włącznie)','end','date');\n  const label=el('label','Aktywny'),chk=el('input');chk.type='checkbox';chk.checked=p.enabled;chk.onchange=()=>{p.enabled=chk.checked;mark();};label.className='check';label.append(chk);fields.append(label);\n  const actions=el('div');actions.className='actions';const f=el('input');f.type='file';f.accept='image/png,image/jpeg,image/webp';f.hidden=true;\n  f.onchange=()=>{let file=f.files[0];if(!file)return;if(!/^image\\/(png|jpeg|webp)$/.test(file.type)||file.size>180000){status('Wybierz PNG, JPG lub WebP do 180 KB.');return;}const r=new FileReader();r.onload=()=>{p.logo=r.result;logo.value='';logo.placeholder='Grafika zapisana w konfiguracji';mark();preview();};r.readAsDataURL(file);};\n  actions.append(button('Wczytaj plik logo',()=>f.click()),f,button('Usuń logo',()=>{p.logo='';logo.value='';mark();preview();}));card.append(actions);\n  const pv=el('div');pv.className='preview';card.append(pv);\n  function preview(){pv.textContent='';let src=safeImage(p.logo);if(src){let img=el('img');img.alt='Logo partnera';img.onerror=()=>{pv.textContent='Nie można wyświetlić grafiki';};img.src=src;pv.append(img);}else pv.textContent=p.slogan||'Brak logo';}\n  preview();$('list').append(card);\n });\n $('add').disabled=partners.length>=24;\n}\nasync function request(method,body){let r=await fetch('/api/config',{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});let d;try{d=await r.json();}catch(e){throw Error('Sesja wygasła lub serwer nie odpowiada. Odśwież stronę.');}if(!r.ok)throw Error(d.error||'Błąd '+r.status);return d;}\nasync function load(){if(dirty&&!confirm('Odrzucić niezapisane zmiany?'))return;try{let d=await request('GET');revision=d.revision||0;partners=(d.partners||[]).map(p=>Object.assign(fresh(),p));$('enabled').checked=d.partnerMode!==0||!d.active;ready=true;dirty=false;draw();$('publish').disabled=false;status('Wersja '+revision+' · '+(d.active?'Tryb centralny aktywny':'Przed pierwszą publikacją')+(d.updatedAt?' · '+d.updatedAt:''));}catch(e){status(e.message);}}\n$('reload').onclick=load;$('enabled').onchange=mark;$('add').onclick=()=>{if(partners.length<24){partners.push(fresh());mark();draw();}};\n$('import').onclick=()=>$('file').click();\n$('file').onchange=async()=>{try{let f=$('file').files[0];if(!f)return;if(f.size>1500000)throw Error('Plik jest zbyt duży.');let d=JSON.parse(await f.text()),a=Array.isArray(d)?d:d.partners||d.advertisers;if(!Array.isArray(a)||a.length>24)throw Error('Nieprawidłowa kopia partnerów.');if(!confirm('Zastąpić bieżącą listę zaimportowanymi partnerami?'))return;partners=a.map(x=>Object.assign(fresh(),x,{website:x.website||x.adUrl||''}));$('enabled').checked=d.partnerMode!==0;mark();draw();status('Import gotowy. Sprawdź dane i opublikuj.');}catch(e){status(e.message);}finally{$('file').value='';}};\n$('export').onclick=()=>{let blob=new Blob([JSON.stringify({schema:1,partnerMode:$('enabled').checked?2:0,partners},null,2)],{type:'application/json'});let url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='lg-news-partnerzy.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};\n$('publish').onclick=async()=>{if(!ready||!confirm('Opublikować tę konfigurację dla wszystkich użytkowników LG-NEWS?'))return;$('publish').disabled=true;try{let d=await request('POST',{revision,partnerMode:$('enabled').checked?2:0,partners});revision=d.revision;dirty=false;status('Opublikowano wersję '+revision+'. GitHub Pages musi jeszcze udostępnić aktualizację.');}catch(e){status(e.message);}finally{$('publish').disabled=false;}};\nwindow.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});\nload();\n</script></html>";
const encoder=new TextEncoder();
const decoder=new TextDecoder();
function bytes(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').replace(/\s/g,'')),c=>c.charCodeAt(0));}
function b64(u){let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s);}
function fail(message,status=400){return Object.assign(new Error(message),{status});}
function response(body,status=200,type='application/json; charset=utf-8'){return new Response(type.startsWith('application/json')?JSON.stringify(body):body,{status,headers:{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src https: data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});}
let jwksCache=null;
async function authorized(request,env,ctx){
  const issuer=String(env.TEAM_DOMAIN||'').trim().replace(/\/$/,'');
  const aud=String(env.ACCESS_AUD||'').trim(),email=String(env.ADMIN_EMAIL||'').trim().toLowerCase();
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!aud||!email||!env.GITHUB_TOKEN)throw fail('Panel nie jest jeszcze skonfigurowany.',503);
  function denied(code){console.warn('LIBRA NEWS ADMIN: '+code);throw fail('Brak uprawnień administratora. Kod: '+code,403);}
  // Cloudflare-provided execution context is trusted, never a caller-provided identity header.
  if(ctx&&ctx.access){
    if(ctx.access.aud!==aud)return denied('AUD_MISMATCH');
    try{
      const identity=await ctx.access.getIdentity();
      if(identity&&typeof identity.email==='string'){
        if(identity.email.trim().toLowerCase()!==email)return denied('EMAIL_MISMATCH');
        return true;
      }
    }catch(e){if(e.status===403)throw e;}
    // If identity lookup is unavailable, require a fully verified application JWT instead.
  }
  const jwt=request.headers.get('Cf-Access-Jwt-Assertion')||'';
  if(!jwt||jwt.length>16000)return denied('JWT_MISSING_OR_INVALID');
  const parts=jwt.split('.');if(parts.length!==3)return denied('JWT_FORMAT');
  try{
    const h=JSON.parse(decoder.decode(bytes(parts[0]))),p=JSON.parse(decoder.decode(bytes(parts[1])));
    const now=Math.floor(Date.now()/1000);
    if(h.alg!=='RS256'||typeof h.kid!=='string')return denied('JWT_ALGORITHM');
    if(p.iss!==issuer)return denied('ISSUER_MISMATCH');
    if(!Array.isArray(p.aud)||!p.aud.includes(aud))return denied('AUD_MISMATCH');
    if(typeof p.exp!=='number'||p.exp<=now||(p.nbf!==undefined&&(typeof p.nbf!=='number'||p.nbf>now+30)))return denied('JWT_EXPIRED_OR_NOT_YET_VALID');
    if(typeof p.email!=='string'||p.email.trim().toLowerCase()!==email)return denied('EMAIL_MISMATCH');
    if(!jwksCache||jwksCache.issuer!==issuer||jwksCache.until<Date.now()||!jwksCache.keys.some(k=>k.kid===h.kid)){
      const r=await fetch(issuer+'/cdn-cgi/access/certs');if(!r.ok)return denied('CERTS_UNAVAILABLE');
      const j=await r.json();if(!Array.isArray(j.keys))return denied('CERTS_INVALID');
      jwksCache={issuer,keys:j.keys,until:Date.now()+600000};
    }
    const key=jwksCache.keys.find(k=>k.kid===h.kid&&k.kty==='RSA');if(!key)return denied('SIGNING_KEY_NOT_FOUND');
    const pub=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,bytes(parts[2]),encoder.encode(parts[0]+'.'+parts[1])))return denied('SIGNATURE_INVALID');
    return true;
  }catch(e){if(e.status===403)throw e;return denied('JWT_VERIFICATION_FAILED');}
}
function str(v,max,label){if(typeof v!=='string'||v.length>max)throw fail('Nieprawidłowe pole: '+label);return v.trim();}
function https(v,label){if(!v)return '';let u;try{u=new URL(v);}catch(e){throw fail('Nieprawidłowy adres: '+label);}if(u.protocol!=='https:'||u.username||u.password||!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname)||/\.(local|internal|localhost|test|invalid|lan|home)$/i.test(u.hostname))throw fail('Wymagany publiczny adres HTTPS: '+label);return u.href;}
function date(v,label){if(!v)return '';if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw fail('Nieprawidłowa data: '+label);return v;}
function validate(body){
 if(!body||!Number.isInteger(body.revision)||body.revision<0||![0,2].includes(body.partnerMode)||!Array.isArray(body.partners)||body.partners.length>24)throw fail('Nieprawidłowa konfiguracja.');
 const partners=body.partners.map((p,i)=>{
  if(!p||typeof p!=='object')throw fail('Nieprawidłowy partner '+(i+1));
  const name=str(p.name,100,'nazwa'),slogan=str(p.slogan||'',42,'slogan'),website=https(str(p.website||'',2048,'strona'),'strona'),country=p.country,slot=p.slot,category=p.category??-1,weight=p.weight??1;
  let logo=str(p.logo||'',1400000,'logo');
  if(logo.startsWith('data:')){if(!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo)||logo.length>240100)throw fail('Logo '+(i+1)+': wybierz obraz do 180 KB.');}
  else logo=https(logo,'logo');
  const start=date(p.start||'','od'),end=date(p.end||'','do');
  if(!name||!['ALL','PL','DE','ES','PT','GB','US','FR','RU','CN'].includes(country)||!Number.isInteger(slot)||slot<0||slot>8||!Number.isInteger(category)||category< -1||category>21||![1,2,3,4].includes(weight)||typeof p.enabled!=='boolean'||(p.enabled&&!logo&&!slogan)||(start&&end&&start>end))throw fail('Sprawdź dane partnera '+(i+1)+'.');
  return {name,slogan,logo,website,country,slot,category,weight,start,end,enabled:p.enabled};
 });
 return {partnerMode:body.partnerMode,partners};
}
async function github(env,method='GET',body){
 const r=await fetch(API+(method==='GET'?'?ref=main':''),{method,headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json','User-Agent':'LG-NEWS-Admin','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 if(!r.ok)throw fail('GitHub: '+r.status+'. Sprawdź uprawnienia tokenu lub odczytaj konfigurację ponownie.',r.status===409?409:502);
 return r.json();
}
async function load(env){const f=await github(env);return {sha:f.sha,data:JSON.parse(decoder.decode(bytes(f.content)))};}
export default {async fetch(request,env,ctx){
 try{
  if(!await authorized(request,env,ctx))return response({error:'Brak uprawnień administratora.'},403);
  const url=new URL(request.url);
  if(url.pathname==='/'&&request.method==='GET')return response(PAGE,200,'text/html; charset=utf-8');
  if(url.pathname!=='/api/config')return response({error:'Nie znaleziono.'},404);
  if(request.method==='GET')return response((await load(env)).data);
  if(request.method!=='POST')return response({error:'Metoda niedozwolona.'},405);
  if(request.headers.get('Origin')!==url.origin||!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))throw fail('Nieprawidłowe żądanie.',403);
  if(Number(request.headers.get('Content-Length')||0)>MAX_BYTES)throw fail('Konfiguracja jest za duża.',413);
  const reader=request.body.getReader(),chunks=[];let total=0;
  while(true){let v=await reader.read();if(v.done)break;total+=v.value.length;if(total>MAX_BYTES){await reader.cancel();throw fail('Konfiguracja jest za duża.',413);}chunks.push(v.value);}
  const raw=new Uint8Array(total);let offset=0;for(const c of chunks){raw.set(c,offset);offset+=c.length;}
  let body;try{body=JSON.parse(decoder.decode(raw));}catch(e){throw fail('Nieprawidłowy JSON.');}
  const clean=validate(body),prev=await load(env);
  if(body.revision!==prev.data.revision)throw fail('Konfiguracja została zmieniona. Odczytaj najnowszą wersję przed zapisem.',409);
  const data={schema:1,active:true,revision:body.revision+1,updatedAt:new Date().toISOString(),...clean};
  const content=encoder.encode(JSON.stringify(data,null,2)+'\n');if(content.length>MAX_BYTES)throw fail('Zmniejsz łączny rozmiar logo.',413);
  await github(env,'PUT',{message:'LIBRA NEWS ADMIN: publish central partners v'+data.revision,content:b64(content),sha:prev.sha,branch:'main'});
  return response({revision:data.revision,updatedAt:data.updatedAt});
 }catch(e){return response({error:e.status?e.message:'Błąd serwera. Sprawdź konfigurację panelu.'},e.status||500);}
}};
