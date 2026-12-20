/* Shared radio selection. ES5 syntax; no audio recording, proxy or parallel station playback. */
(function(root){
 'use strict';
 var data=root.LGRadioPolicyData||{},loaded=data.version===1&&Array.isArray(data.groups)&&Array.isArray(data.stations),cfg=loaded?data:{groups:[],stations:[],metadata:[],adFree:[]};
 function arr(x){return Array.isArray(x)?x:[]}
 function text(x){return String(x==null?'':x).trim()}
 function fold(x){var s=text(x).toLowerCase().replace(/ł/g,'l');if(s.normalize)s=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');return s.replace(/[^a-z0-9]+/g,' ').trim()}
 function url(x){try{var u=new URL(text(x));if(u.protocol!=='https:'||u.username||u.password||!/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/i.test(u.hostname)||/\.(local|internal|localhost|test|invalid|lan|home|onion|example)$/i.test(u.hostname))return '';u.hash='';return u.href}catch(e){return ''}}
 function domain(x){try{return new URL(x).hostname.toLowerCase().replace(/\.$/,'')}catch(e){return ''}}
 function matches(r,q){
  if(!r||!q||!text(q.value))return false;
  var country=text(r.countrycode||r.code||r.country).toUpperCase();
  if(country==='POLSKA'||country==='POLAND')country='PL';
  if(!country&&r.genre&&/^[A-Z]{2}\s*•/.test(r.genre))country=r.genre.slice(0,2);
  if(q.country&&country!==text(q.country).toUpperCase()&&!(q.allowUnknownCountry===true&&!country))return false;
  var n=fold(r.name),v=fold(q.value),urls=[r.url,r.url_resolved,r.source,r.homepage,r.page].concat(arr(r.streams)).filter(Boolean);
  if(q.kind==='name')return !!v&&n===v;
  if(q.kind==='namePrefix')return !!v&&(n===v||n.indexOf(v+' ')===0);
  if(q.kind==='uuid')return text(r.uuid||r.stationuuid).toLowerCase()===text(q.value).toLowerCase();
  if(q.kind==='domain'){var d=text(q.value).toLowerCase().replace(/^\./,'').replace(/\.$/,'');return urls.some(function(x){var h=domain(x);return h===d||h.slice(-d.length-1)==='.'+d});}
  if(q.kind==='url')return !!url(q.value)&&urls.some(function(x){return url(x)===url(q.value)});
  if(q.kind==='urlPrefix'){var p=url(q.value);return !!p&&p.slice(-1)==='/'&&urls.some(function(x){return url(x).indexOf(p)===0})}
  return false
 }
 function active(entry,now){return entry&&entry.blocked===true&&(!entry.until||(isFinite(Date.parse(entry.until))&&Date.parse(entry.until)>now))}
 function owner(r){var g=arr(cfg.groups).filter(function(g){return arr(g.rules).some(function(q){return matches(r,q)})})[0];return g?g.id:''}
 function allowed(r,now){now=typeof now==='number'?now:Date.now();if(!r||!loaded)return false;
  return !arr(cfg.groups).some(function(g){return active(g,now)&&arr(g.rules).some(function(q){return matches(r,q)})})&&!arr(cfg.stations).some(function(s){return active(s,now)&&matches(r,s.rule)})
 }
 function adFreeStations(){return arr(cfg.adFree).filter(function(x){return x.station&&x.evidence&&x.streamSource&&matches(x.station,x.rule)&&allowed(x.station)}).map(function(x){return x.station})}
 function adFree(r){return !!r&&arr(cfg.adFree).some(function(x){return !!text(x.evidence)&&x.rule&&x.rule.kind==='url'&&matches({url:r.url},x.rule)})}
 function metadata(r){
  return arr(cfg.metadata).filter(function(x){return x.enabled===true&&!!text(x.evidence)&&x.rule&&x.rule.kind==='url'&&url(x.endpoint)&&matches({url:r.url},x.rule)})[0]||null
 }
 function approvedSignal(value,now){
  // Explicit documented field, never an artist/title keyword, silence or speech.
  if(!value||typeof value.advertisement!=='boolean'||typeof value.observedAt!=='string')return null;
  var t=Date.parse(value.observedAt);return isFinite(t)&&t<=now+5000&&now-t<=45000?{ad:value.advertisement,time:t}:null
 }
 function words(r){return fold(r.genre||r.tags).split(' ').filter(function(x){return x.length>2&&['radio','music','muzyka','mp3','aac'].indexOf(x)<0})}
 function similarity(a,b){var w=words(a),x=words(b);return w.filter(function(y){return x.indexOf(y)>=0}).length}
 function key(r){return url(r&&r.url)}
 function pool(current,candidates,explicit){
  var seen={},source=current?[current].concat(arr(candidates)):arr(candidates),base=key(current);
  var rows=source.filter(function(r){var k=key(r);if(!k||seen[k]||!allowed(r))return false;seen[k]=true;return true});
  var others=rows.filter(function(r){return key(r)!==base&&(explicit||!current||!words(current).length||similarity(current,r)>0)});
  // Similarity then diversity among known owners. Unknown ownership stays unknown.
  var chosen=rows.filter(function(r){return key(r)===base}),used={};
  if(current&&owner(current))used[owner(current)]=true;
  while(chosen.length<5&&others.length){
   var best=0,bscore=-Infinity;
   others.forEach(function(r,i){var id=owner(r),score=(current?similarity(current,r):0)*10+(id&&!used[id]?3:id&&used[id]?-2:0)+(adFree(r)?1:0);if(score>bscore){bscore=score;best=i}});
   var item=others.splice(best,1)[0];chosen.push(item);if(owner(item))used[owner(item)]=true
  }
  return chosen
 }
 function controller(opts){
  var mode='normal',current=null,chosen=[],generation=0,timer=null,request=null,phase='off',lastSignal=null,cooldowns={},switchAt=-Infinity,pending=false;
  var now=opts.now||function(){return Date.now()},schedule=opts.schedule||function(fn,ms){return setTimeout(fn,ms)},cancel=opts.cancel||function(id){clearTimeout(id)};
  function status(s){phase=s;if(opts.status)opts.status(s)}
  function resetPoll(){generation++;if(timer!==null)cancel(timer);timer=null;if(request&&request.abort)try{request.abort()}catch(e){}request=null;lastSignal=null}
  function stop(){resetPoll();current=null;pending=false;chosen=[];cooldowns={};switchAt=-Infinity;status('Radio zatrzymane.')}
  function selectNext(simulated,reason){
   if(mode!=='smart'||!current||pending||!opts.isPlaying())return false;
   var t=now();if(!simulated&&t-switchAt<20000)return false;
   var currentKey=key(current);
   cooldowns[currentKey]=t+300000;
   var choices=chosen.filter(function(r){return key(r)!==currentKey&&allowed(r,t)&&!(cooldowns[key(r)]>t)});
   // Prefer another confirmed owner over a known identical owner.
   var id=owner(current);choices.sort(function(a,b){function rank(r){var o=owner(r);return o&&id&&o!==id?0:o&&id&&o===id?2:1}return rank(a)-rank(b)});
   if(!choices.length){status('Brak stacji rezerwowej – pozostaję przy bieżącej.');return false}
   var next=choices[0];resetPoll();pending=true;switchAt=t;
   status((simulated?'TEST: ':reason==='cue'?'Rozpoznano wyuczony sygnał reklamowy. ':'Rozpoznano blok reklamowy. ')+'Zmiana na '+next.name);
   try{opts.switchStation(next,simulated)}catch(e){stop();status('Nie udało się przełączyć stacji.');return false}
   return true
  }
  function observe(value){if(mode!=='smart'||!current||!opts.isPlaying()||pending)return false;
   var s=approvedSignal(value,now());if(!s||!s.ad){lastSignal=null;return false}
   // Two fresh distinct timestamped confirmations. Absent or stale data never switches.
   var prior=lastSignal;lastSignal=s;
   if(prior&&s.time>prior.time&&s.time-prior.time<=45000)return selectNext(false);
   return false
  }
  function poll(){
   resetPoll();if(mode!=='smart'||!current)return;
   var feed=metadata(current);if(!feed){status('Tryb inteligentny: brak zatwierdzonych metadanych tej stacji.');return}
   if(!opts.isPlaying()){status('Oczekiwanie na odtwarzanie.');return}
   var ticket=generation,interval=Math.max(15000,Math.min(120000,Number(feed.intervalMs)||15000));
   function next(){if(ticket===generation)timer=schedule(run,interval)}
   function run(){
    if(ticket!==generation||!opts.isPlaying())return;
    if(!allowed(current,now())){stop();return}
    var xhr=new XMLHttpRequest();request=xhr;
    function done(){if(ticket!==generation)return;request=null;next()}
    try{xhr.open('GET',url(feed.endpoint),true);xhr.timeout=5000;xhr.withCredentials=false;
     xhr.onload=function(){if(ticket!==generation)return;
      if(xhr.status===200&&url(xhr.responseURL||feed.endpoint)===url(feed.endpoint)&&xhr.responseText.length<=16384){
       try{var value=JSON.parse(xhr.responseText);if(!approvedSignal(value,now())){lastSignal=null;status('Metadane nieaktualne lub niejednoznaczne.')}else{status('Metadane aktywne – oczekiwanie na sygnał bloku reklamowego.');observe(value)}}catch(e){lastSignal=null;status('Metadane: nieprawidłowy format.')}
      }else{lastSignal=null;status('Brak dostępnych metadanych.')}
      done()
     };
     xhr.onerror=xhr.ontimeout=function(){if(ticket!==generation)return;lastSignal=null;status('Metadane niedostępne – radio gra dalej.');done()};xhr.send()
    }catch(e){lastSignal=null;next()}
   }
   status('Metadane: sprawdzanie…');run()
  }
  function start(r,candidates,explicit){
   if(!allowed(r)||!key(r))return false;
   var automatic=pending&&chosen.some(function(x){return key(x)===key(r)});
   resetPoll();if(!automatic){chosen=pool(r,candidates,explicit);cooldowns={};switchAt=-Infinity}
   pending=false;current=r;status(mode==='smart'?'Tryb inteligentny: oczekuję na odtwarzanie.':mode==='adfree'?'Wybrano stację z potwierdzoną deklaracją bez reklam.':'Tryb normalny.');
   if(mode==='smart'&&opts.isPlaying())poll();return true
  }
  function playing(){if(current&&mode==='smart')poll()}
  function setMode(m){mode=['normal','smart','adfree'].indexOf(m)>=0?m:'normal';resetPoll();pending=false;status(mode==='normal'?'Tryb normalny.':mode==='adfree'?'Tylko stacje z udokumentowaną deklaracją bez reklam.':'Tryb inteligentny.');if(mode==='smart'&&current&&opts.isPlaying())poll()}
  function recoverFailed(){stop()}
  return {start:start,playing:playing,stop:stop,failed:recoverFailed,setMode:setMode,mode:function(){return mode},status:function(){return phase},pool:function(){return chosen.slice()},simulate:function(){return selectNext(true)},recognizeCue:function(st){return !!current&&key(current)===st&&allowed(current,now())&&selectNext(false,'cue')},observe:observe};
 }
 function testMode(){return /(?:[?&])radioTest=1(?:&|$)/.test(root.location&&root.location.search||'')}
 root.LGRadioSmart={allowed:allowed,owner:owner,adFree:adFree,adFreeStations:adFreeStations,metadata:metadata,approvedSignal:approvedSignal,pool:pool,controller:controller,testMode:testMode,url:url,matches:matches,config:cfg};
})(typeof window!=='undefined'?window:globalThis);
