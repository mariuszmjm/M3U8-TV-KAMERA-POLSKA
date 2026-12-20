/* Shared directory client, stream checks and file formats for LG-INFO and LG-NEWS. */
window.LGRadioCatalog=(function(){
 'use strict';
 // Polish labels are also available on webOS versions without Intl.DisplayNames.
 var names={"AW":"Aruba","AF":"Afganistan","AO":"Angola","AI":"Anguilla","AX":"Wyspy Alandzkie","AL":"Albania","AD":"Andora","AE":"Zjednoczone Emiraty Arabskie","AR":"Argentyna","AM":"Armenia","AS":"Samoa Amerykańskie","AQ":"Antarktyda","TF":"Francuskie Terytoria Południowe i Antarktyczne","AG":"Antigua i Barbuda","AU":"Australia","AT":"Austria","AZ":"Azerbejdżan","BI":"Burundi","BE":"Belgia","BJ":"Benin","BQ":"Niderlandy Karaibskie","BF":"Burkina Faso","BD":"Bangladesz","BG":"Bułgaria","BH":"Bahrajn","BS":"Bahamy","BA":"Bośnia i Hercegowina","BL":"Saint-Barthélemy","BY":"Białoruś","BZ":"Belize","BM":"Bermudy","BO":"Boliwia","BR":"Brazylia","BB":"Barbados","BN":"Brunei","BT":"Bhutan","BV":"Wyspa Bouveta","BW":"Botswana","CF":"Republika Środkowoafrykańska","CA":"Kanada","CC":"Wyspy Kokosowe","CH":"Szwajcaria","CL":"Chile","CN":"Chiny","CI":"Côte d’Ivoire","CM":"Kamerun","CD":"Demokratyczna Republika Konga","CG":"Kongo","CK":"Wyspy Cooka","CO":"Kolumbia","KM":"Komory","CV":"Republika Zielonego Przylądka","CR":"Kostaryka","CU":"Kuba","CW":"Curaçao","CX":"Wyspa Bożego Narodzenia","KY":"Kajmany","CY":"Cypr","CZ":"Czechy","DE":"Niemcy","DJ":"Dżibuti","DM":"Dominika","DK":"Dania","DO":"Dominikana","DZ":"Algieria","EC":"Ekwador","EG":"Egipt","ER":"Erytrea","EH":"Sahara Zachodnia","ES":"Hiszpania","EE":"Estonia","ET":"Etiopia","FI":"Finlandia","FJ":"Fidżi","FK":"Falklandy","FR":"Francja","FO":"Wyspy Owcze","FM":"Mikronezja","GA":"Gabon","GB":"Wielka Brytania","GE":"Gruzja","GG":"Guernsey","GH":"Ghana","GI":"Gibraltar","GN":"Gwinea","GP":"Gwadelupa","GM":"Gambia","GW":"Gwinea Bissau","GQ":"Gwinea Równikowa","GR":"Grecja","GD":"Grenada","GL":"Grenlandia","GT":"Gwatemala","GF":"Gujana Francuska","GU":"Guam","GY":"Gujana","HK":"SRA Hongkong (Chiny)","HM":"Wyspy Heard i McDonalda","HN":"Honduras","HR":"Chorwacja","HT":"Haiti","HU":"Węgry","ID":"Indonezja","IM":"Wyspa Man","IN":"Indie","IO":"Brytyjskie Terytorium Oceanu Indyjskiego","IE":"Irlandia","IR":"Iran","IQ":"Irak","IS":"Islandia","IL":"Izrael","IT":"Włochy","JM":"Jamajka","JE":"Jersey","JO":"Jordania","JP":"Japonia","KZ":"Kazachstan","KE":"Kenia","KG":"Kirgistan","KH":"Kambodża","KI":"Kiribati","KN":"Saint Kitts i Nevis","KR":"Korea Południowa","KW":"Kuwejt","LA":"Laos","LB":"Liban","LR":"Liberia","LY":"Libia","LC":"Saint Lucia","LI":"Liechtenstein","LK":"Sri Lanka","LS":"Lesotho","LT":"Litwa","LU":"Luksemburg","LV":"Łotwa","MO":"SRA Makau (Chiny)","MF":"Saint-Martin","MA":"Maroko","MC":"Monako","MD":"Mołdawia","MG":"Madagaskar","MV":"Malediwy","MX":"Meksyk","MH":"Wyspy Marshalla","MK":"Macedonia Północna","ML":"Mali","MT":"Malta","MM":"Mjanma (Birma)","ME":"Czarnogóra","MN":"Mongolia","MP":"Mariany Północne","MZ":"Mozambik","MR":"Mauretania","MS":"Montserrat","MQ":"Martynika","MU":"Mauritius","MW":"Malawi","MY":"Malezja","YT":"Majotta","NA":"Namibia","NC":"Nowa Kaledonia","NE":"Niger","NF":"Norfolk","NG":"Nigeria","NI":"Nikaragua","NU":"Niue","NL":"Holandia","NO":"Norwegia","NP":"Nepal","NR":"Nauru","NZ":"Nowa Zelandia","OM":"Oman","PK":"Pakistan","PA":"Panama","PN":"Pitcairn","PE":"Peru","PH":"Filipiny","PW":"Palau","PG":"Papua-Nowa Gwinea","PL":"Polska","PR":"Portoryko","KP":"Korea Północna","PT":"Portugalia","PY":"Paragwaj","PS":"Terytoria Palestyńskie","PF":"Polinezja Francuska","QA":"Katar","RE":"Reunion","RO":"Rumunia","RU":"Rosja","RW":"Rwanda","SA":"Arabia Saudyjska","SD":"Sudan","SN":"Senegal","SG":"Singapur","GS":"Georgia Południowa i Sandwich Południowy","SH":"Wyspa Świętej Heleny","SJ":"Svalbard i Jan Mayen","SB":"Wyspy Salomona","SL":"Sierra Leone","SV":"Salwador","SM":"San Marino","SO":"Somalia","PM":"Saint-Pierre i Miquelon","RS":"Serbia","SS":"Sudan Południowy","ST":"Wyspy Świętego Tomasza i Książęca","SR":"Surinam","SK":"Słowacja","SI":"Słowenia","SE":"Szwecja","SZ":"Eswatini","SX":"Sint Maarten","SC":"Seszele","SY":"Syria","TC":"Turks i Caicos","TD":"Czad","TG":"Togo","TH":"Tajlandia","TJ":"Tadżykistan","TK":"Tokelau","TM":"Turkmenistan","TL":"Timor Wschodni","TO":"Tonga","TT":"Trynidad i Tobago","TN":"Tunezja","TR":"Turcja","TV":"Tuvalu","TW":"Tajwan","TZ":"Tanzania","UG":"Uganda","UA":"Ukraina","UM":"Dalekie Wyspy Mniejsze Stanów Zjednoczonych","UY":"Urugwaj","US":"Stany Zjednoczone","UZ":"Uzbekistan","VA":"Watykan","VC":"Saint Vincent i Grenadyny","VE":"Wenezuela","VG":"Brytyjskie Wyspy Dziewicze","VI":"Wyspy Dziewicze Stanów Zjednoczonych","VN":"Wietnam","VU":"Vanuatu","WF":"Wallis i Futuna","WS":"Samoa","YE":"Jemen","ZA":"Republika Południowej Afryki","ZM":"Zambia","ZW":"Zimbabwe","UN":"Organizacja Narodów Zjednoczonych","XK":"Kosowo"};
 var hosts=['de1','at1','nl1'],counts={},current='de1',ready=false,loading=null;
 function text(value){return String(value==null?'':value).replace(/[\u0000-\u001f\u007f]/g,' ').trim()}
 function fold(value){
  var s=text(value).toLowerCase().replace(/ł/g,'l');
  return s.normalize?s.normalize('NFD').replace(/[\u0300-\u036f]/g,''):s
 }
 function valid(value){
  if(typeof value!=='string'||value.length>2048||/[\u0000-\u001f\u007f]/.test(value))return '';
  try{
   var u=new URL(value),host=u.hostname.toLowerCase().replace(/\.$/,'');
   if(u.protocol!=='https:'||u.username||u.password||!/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/.test(host)||
    /\.(local|internal|localhost|test|invalid|lan|home|onion|example)$/.test(host))return '';
   u.hash='';return u.href
  }catch(e){return ''}
 }
 function country(code){return names[code]||code}
 function station(r){
  if(!r)return null;
  var url=text(r.url_resolved||r.url),secure=valid(url);
  if(!url||url.length>2048||!/^https?:\/\//i.test(url))return null;
  try{var parsed=new URL(url);if(parsed.username||parsed.password)return null}catch(e){return null}
  var genre=text(r.tags||r.genre).slice(0,180),match=genre.match(/^([A-Z]{2})\s*•\s*/);
  var code=text(r.countrycode||r.code||(match&&match[1])).toUpperCase();
  if(match)genre=genre.slice(match[0].length);
  return {name:text(r.name).slice(0,100)||'Radio',url:secure||url,https:!!secure,
   uuid:text(r.stationuuid||r.uuid),genre:genre,code:code,country:country(code)||text(r.country),
   codec:text(r.codec||(r.stationuuid?'?':'MP3')).toUpperCase().slice(0,18),bitrate:Number(r.bitrate)||0,
   hls:Number(r.hls)===1||/\.m3u8?(?:[?#]|$)/i.test(url),source:valid(r.homepage||r.source)}
 }
 function merge(out,data,online){
  if(!Array.isArray(data))return out;
  var seen=new Set(out.map(function(r){return r.url}));
  data.forEach(function(raw){
   var r=station(raw);
   if(r&&!seen.has(r.url)&&(online||r.https)){seen.add(r.url);out.push(r)}
  });
  return out
 }
 function request(path,params){
  var order=[current].concat(hosts.filter(function(n){return n!==current}));
  function attempt(){
   if(!order.length)return Promise.reject(Error('Radio Browser jest niedostępny.'));
   var name=order.shift(),c=window.AbortController?new AbortController():null,timer;
   return new Promise(function(resolve,reject){
    timer=setTimeout(function(){if(c)c.abort();reject(Error('Limit czasu'))},6500);
    var opts={credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'};
    if(c)opts.signal=c.signal;
    fetch('https://'+name+'.api.radio-browser.info/json/'+path+(params?'?'+params:''),opts)
     .then(function(res){if(!res.ok)throw Error('HTTP '+res.status);return res.json()})
     .then(function(data){if(!Array.isArray(data))throw Error('Błąd formatu');resolve(data)}).catch(reject)
   }).then(function(data){clearTimeout(timer);current=name;return data},function(){clearTimeout(timer);return attempt()})
  }
  return attempt()
 }
 function loadCountries(){
  if(ready)return Promise.resolve();
  if(loading)return loading;
  request('servers').then(function(rows){
   rows.forEach(function(r){
    var match=text(r.name).match(/^([a-z0-9-]+)\.api\.radio-browser\.info$/i);
    if(match&&hosts.indexOf(match[1])<0)hosts.push(match[1])
   })
  }).catch(function(){});
  loading=request('countrycodes','hidebroken=false').then(function(rows){
   rows.forEach(function(r){if(/^[A-Z]{2}$/.test(r.name))counts[r.name]=Number(r.stationcount)||0});
   ready=!!Object.keys(counts).length;loading=null
  }).catch(function(){loading=null});
  return loading
 }
 function countries(){
  var list=Object.keys(ready?counts:names).map(function(code){
   return [code,country(code),counts[code]||'']
  });
  list.sort(function(a,b){return a[1].localeCompare(b[1],'pl')});
  return [['','Cały świat']].concat(list)
 }
 function find(q,offset){
  var params={limit:q.limit,offset:offset,order:q.order,reverse:q.order!=='name',hidebroken:q.working};
  ['name','countrycode','tag','language','codec'].forEach(function(k){if(q[k])params[k]=q[k]});
  var query=Object.keys(params).map(function(k){return k+'='+encodeURIComponent(params[k])}).join('&');
  return request('stations/search',query).then(function(raw){
   var rows=merge([],raw.filter(function(r){return !window.LGRadioSmart||LGRadioSmart.allowed(r)}),true).filter(function(r){return (!window.LGRadioSmart||LGRadioSmart.allowed(r))&&(!q.https||r.https)&&(!q.nonHls||!r.hls)});
   return {rows:rows,total:raw.length,more:raw.length===Number(q.limit)}
  })
 }
 // A positive result requires three adjacent MPEG Layer III frames in at most 16 KiB.
function frameSize(b,i){if(i+4>b.length)return 0;var h=(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0;if((h>>>21)!==2047)return 0;var version=(h>>>19)&3,layer=(h>>>17)&3,rateIndex=(h>>>10)&3,k=(h>>>12)&15;if(version===1||layer!==1||!k||k===15||rateIndex===3)return 0;var rate=[44100,48000,32000][rateIndex]/(version===3?1:version===2?2:4),br=(version===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160,0])[k];return Math.floor((version===3?144000:72000)*br/rate)+((h>>>9)&1)}
function mp3(b){for(var i=0;i+8<b.length;i++){var n=frameSize(b,i);if(n){var m=frameSize(b,i+n);if(m&&frameSize(b,i+n+m))return true}}return false}
 function probe(r,controllers){
  if(window.LGRadioSmart&&!LGRadioSmart.allowed(r))return Promise.resolve({label:'Stacja poza katalogiem'});
  var url=valid(r.url);
  if(!url||r.hls)return Promise.resolve({label:'Wymagany bezpośredni adres HTTPS'});
  if(!window.AbortController)return Promise.resolve({label:'Brak obsługi testu w przeglądarce'});
  var c=new AbortController(),timer=setTimeout(function(){c.abort()},12000);
  controllers.add(c);
  function finish(result){clearTimeout(timer);controllers.delete(c);c.abort();return result}
  return fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',signal:c.signal,referrerPolicy:'no-referrer'}).then(function(res){
   if(!res.ok)return {label:'HTTP '+res.status};
   if(!valid(res.url))return {label:'Przekierowanie poza HTTPS'};
   var mime=(res.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
   if(['audio/mpeg','audio/mp3','audio/x-mpeg','application/octet-stream'].indexOf(mime)<0)return {label:'Format '+(mime||'nieznany')};
   if(!res.body||!res.body.getReader)return {label:'Brak odczytu strumienia'};
   var reader=res.body.getReader(),buffer=new Uint8Array(16384),n=0;
   function read(){
    return reader.read().then(function(x){
     if(!x.done){var part=x.value.subarray(0,buffer.length-n);buffer.set(part,n);n+=part.length}
     if(mp3(buffer.subarray(0,n)))return {ok:true,label:'MP3 + CORS OK'};
     return x.done||n===buffer.length?{label:'Brak 3 ramek MP3'}:read()
    })
   }
   return read()
  }).then(finish,function(e){return finish({label:e.name==='AbortError'?'Limit 12 s':'CORS / sieć / TLS'})})
 }
 function download(name,data,mime){
  var url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url)},2000)
 }
 function copy(value){
  function fallback(){
   var old=document.activeElement,box=document.createElement('textarea'),ok=false;
   box.value=value;document.body.appendChild(box);box.select();
   try{ok=document.execCommand('copy')}catch(e){}
   box.remove();old.focus();return ok
  }
  if(!navigator.clipboard||!navigator.clipboard.writeText)return Promise.resolve(fallback());
  return navigator.clipboard.writeText(value).then(function(){return true},fallback)
 }
 function file(kind,rows,tests){
  var name='radio-finder.';
  if(kind==='m3u')return download(name+kind,'#EXTM3U\n'+rows.map(function(r){return '#EXTINF:-1,'+text(r.name)+'\n'+r.url}).join('\n')+'\n','audio/x-mpegurl');
  if(kind==='csv'){
   var quote=function(x){x=text(x);if(/^[=+\-@]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};
   return download(name+kind,'\ufeff'+['Nazwa;Kraj;Kodek;kb/s;URL;Test'].concat(rows.map(function(r){
    return [r.name,r.country,r.codec,r.bitrate,r.url,(tests.get(r.url)||{}).label||'Nie sprawdzono'].map(quote).join(';')
   })).join('\r\n'),'text/csv;charset=utf-8')
  }
  download('radio-finder-lg.json',JSON.stringify({version:1,checked:new Date().toISOString(),stations:rows.map(function(r,i){
   return {id:'finder-'+i+'-'+r.uuid.replace(/[^a-z0-9-]/gi,'').slice(0,48),name:r.name,genre:[r.code,r.genre].filter(Boolean).join(' • '),url:r.url,codec:r.codec,source:r.source||'https://www.radio-browser.info/',verified:!!(tests.get(r.url)||{}).ok}
  })},null,2),'application/json')
 }
 return {station:station,merge:merge,fold:fold,valid:valid,loadCountries:loadCountries,countries:countries,find:find,probe:probe,copy:copy,file:file}
})();
