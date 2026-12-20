/* One directory and remote control for both players. Each host owns its audio session. */
window.LGRadioFinder=function(api){
 'use strict';
 function $(id){return document.getElementById(id)}
 var smart=window.LGRadioSmart,cat=window.LGRadioCatalog,panel=$('radioFinder');
 var icons={
  radio:'M9 8a5 5 0 0 0 0 8m6-8a5 5 0 0 1 0 8M6 4a10 10 0 0 0 0 16M18 4a10 10 0 0 1 0 16m-7-8a1 1 0 1 0 2 0 1 1 0 1 0-2 0M12 14v7',
  play:'M6 4v16l13-8z',stop:'M5 5h14v14H5z',next:'M4 5v14l11-7zM19 5v14',prev:'M20 5v14L9 12zM5 5v14',
  close:'M6 6l12 12M6 18 18 6',search:'M15.5 15.5L21 21M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0',
  star:'m12 2 3.08 6.26 6.92 1-5 4.88L18.18 21 12 17.76 5.82 21 7 14.14 2 9.26l6.92-1z',
  check:'M4 12l5 5L20 6',more:'M5 12h.2M12 12h.2M19 12h.2',wave:'M3 9v6M8 5v14M13 8v8M18 4v16M22 10v4'
 };
 function icon(k){
  return '<svg aria-hidden="true" fill="'+(/^(play|stop|prev|next)$/.test(k)?'currentColor':'none')+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(k==='more'?4:1.9)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
 }
 panel.innerHTML=(
  "<div class=\"rfPanel\">"+
  "<div class=\"rfHeader\">"+
  "<h2 id=\"rfTitle\"><i data-rfi=\"radio\"></i>Radio Finder</h2>"+
  "<div class=\"rfTransport\">"+
  "<button id=\"rfPrev\" title=\"Poprzednia stacja (6)\" aria-label=\"Poprzednia stacja\" data-rfi=\"prev\"></button>"+
  "<button id=\"rfPower\" aria-label=\"Włącz radio\" data-rfi=\"play\"></button>"+
  "<button id=\"rfNext\" title=\"Następna stacja (7)\" aria-label=\"Następna stacja\" data-rfi=\"next\"></button>"+
  "</div>"+
  "<div id=\"rfStatus\" role=\"status\" aria-live=\"polite\"></div>"+
  "<div class=\"rfVolume\"><button id=\"rfMinus\" aria-label=\"Ciszej\">−</button><span id=\"rfLevel\"></span><button id=\"rfPlus\" aria-label=\"Głośniej\">+</button></div>"+
  "<button id=\"rfClose\" title=\"Zamknij\" aria-label=\"Zamknij\" data-rfi=\"close\"></button>"+
  "</div>"+
  "<div class=\"rfContent\">"+
  "<button id=\"rfFilterBtn\" aria-expanded=\"false\">Kraj i filtry</button>"+
  "<div id=\"rfFilters\">"+
  "<div class=\"rfForm\">"+
  "<div class=\"rfBetween\"><strong>Wyszukiwanie</strong><button id=\"rfReset\" title=\"Wyczyść wszystkie filtry\">Wyczyść</button></div>"+
  "<input id=\"rfQuery\" type=\"search\" maxlength=\"90\" placeholder=\"Nazwa stacji\" aria-label=\"Nazwa stacji\" autocomplete=\"off\">"+
  "<div class=\"rfField\">Kraj<button id=\"rfCountry\" class=\"rfChoice\" aria-label=\"Kraj\"></button></div>"+
  "<div class=\"rfPair\">"+
  "<label>Gatunek / tag<input id=\"rfTag\" placeholder=\"np. jazz\" maxlength=\"80\"></label>"+
  "<label>Język<input id=\"rfLanguage\" placeholder=\"np. english\" maxlength=\"65\"></label>"+
  "</div>"+
  "<div class=\"rfField\">Sortowanie<button id=\"rfOrder\" class=\"rfChoice\" aria-label=\"Sortowanie\"></button></div>"+
  "<div class=\"rfPair\">"+
  "<div class=\"rfField\">Kodek<button id=\"rfCodec\" class=\"rfChoice\" aria-label=\"Kodek\"></button></div>"+
  "<div class=\"rfField\">Na stronę<button id=\"rfLimit\" class=\"rfChoice\" aria-label=\"Wyniki na stronę\"></button></div>"+
  "</div>"+
  "<button class=\"rfCheck\" id=\"rfHttps\">Tylko HTTPS</button>"+
  "<button class=\"rfCheck\" id=\"rfNonHls\">Bez HLS</button>"+
  "<button class=\"rfCheck\" id=\"rfWorking\">Sprawne wg katalogu</button>"+
  "</div>"+
  "<button class=\"rfPrimary\" id=\"rfGo\"><i data-rfi=\"search\"></i>Szukaj w Radio Browser</button>"+
  "</div>"+
  "<div id=\"rfBrowse\">"+
  "<div class=\"rfTabs\">"+
  "<button id=\"rfAll\">Katalog LG</button><button id=\"rfWorld\">Online</button>"+
  "<button id=\"rfSaved\">Ulubione</button><button id=\"rfChosen\">Wybrane</button><button id=\"rfOwn\">Moje stacje</button>"+
  "</div>"+
  "<div id=\"rfSmartControls\"><button id=\"rfSmartMode\">Tryb: normalny</button><button id=\"rfSmartTest\" hidden>TEST: symuluj blok</button><span id=\"rfSmartStatus\" role=\"status\"></span></div>"+
  "<div id=\"rfCueControls\" hidden><div class=\"rfCueButtons\"><button id=\"rfCueToggle\">Nauka sygnału: wył.</button><button id=\"rfCueCapture\">Ucz wzorca</button><button id=\"rfCueConfirm\">Potwierdź wykrycie</button><button id=\"rfCueClear\">Wyczyść</button></div><div id=\"rfCueStatus\" role=\"status\"></div></div>"+
  "<div id=\"rfLabel\" role=\"status\"></div>"+
  "<div id=\"rfActions\">"+
  "<button id=\"rfSelect\" class=\"rfCheck\">Zaznacz widoczne</button>"+
  "<button id=\"rfVerified\" class=\"rfCheck\">Tylko potwierdzone</button>"+
  "<button id=\"rfClear\">Wyczyść wybór</button>"+
  "</div>"+
  "<div id=\"rfList\" role=\"group\" aria-label=\"Lista stacji\"></div>"+
  "<div class=\"rfBetween rfBottom\">"+
  "<button id=\"rfTools\"><i data-rfi=\"check\"></i>Test i eksport</button>"+
  "<button id=\"rfAdd\">+ Dodaj / importuj</button>"+
  "<div id=\"rfPages\">"+
  "<button id=\"rfPageBack\" aria-label=\"Poprzednia strona\">‹</button>"+
  "<span id=\"rfPage\"></span>"+
  "<button id=\"rfPageNext\" aria-label=\"Następna strona\">›</button>"+
  "</div>"+
  "</div>"+
  "</div>"+
  "</div>"+
  "<div id=\"rfFooter\"><span>↑ ↓ Wybierz　 OK Słuchaj　 → ★ Zapisz　 6 / 7 Zmień stację</span><span id=\"rfInfo\">Radio Browser</span></div>"+
  "<div id=\"rfLayer\" hidden>"+
  "<div class=\"rfCard\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"rfLayerTitle\">"+
  "<div class=\"rfBetween\"><h3 id=\"rfLayerTitle\"></h3><button id=\"rfBack\" aria-label=\"Wróć\" data-rfi=\"close\"></button></div>"+
  "<div id=\"rfOptions\" hidden>"+
  "<input type=\"search\" id=\"rfCountrySearch\" placeholder=\"Wpisz nazwę kraju lub kod\" aria-label=\"Szukaj kraju\" autocomplete=\"off\">"+
  "<div id=\"rfChoices\"></div>"+
  "</div>"+
  "<div id=\"rfDetail\" class=\"rfScroll\" hidden>"+
  "<p id=\"rfMeta\"></p><div id=\"rfAddress\" dir=\"ltr\"></div>"+
  "<div class=\"rfGroup\">"+
  "<button id=\"rfListen\" class=\"rfPrimary\">Słuchaj</button>"+
  "<button id=\"rfPreview\">Odsłuch w przeglądarce</button>"+
  "<button id=\"rfCopyUrl\">Kopiuj URL</button><button id=\"rfOneTest\">Test MP3/CORS</button>"+
  "<button id=\"rfEdit\">Edytuj stację</button><button id=\"rfSaveOne\">Dodaj do moich</button>"+
  "</div>"+
  "<p id=\"rfSupport\"></p>"+
  "</div>"+
  "<div id=\"rfTests\" class=\"rfScroll\" hidden>"+
  "<p id=\"rfTotals\"></p>"+
  "<div class=\"rfGroup\">"+
  "<button id=\"rfTest\" class=\"rfPrimary\">Sprawdź zaznaczone MP3/CORS</button>"+
  "<button id=\"rfAbort\">Zatrzymaj test</button>"+
  "</div>"+
  "<progress id=\"rfProgress\" value=\"0\" max=\"1\"></progress>"+
  "<p id=\"rfTestStatus\" role=\"status\">Test odczytuje krótkie próbki z publicznych serwerów, bez zapisywania nagrań.</p>"+
  "<h4>Eksport listy</h4>"+
  "<button id=\"rfSafeExport\" class=\"rfCheck\" aria-pressed=\"true\">Eksportuj tylko potwierdzone</button>"+
  "<div class=\"rfGroup\">"+
  "<button id=\"rfCopy\">Kopiuj adresy</button><button id=\"rfM3u\">M3U</button>"+
  "<button id=\"rfCsv\">CSV</button><button id=\"rfJson\">JSON dla LG</button>"+
  "<button id=\"rfSaveMany\">★ Dodaj do ulubionych</button>"+
  "</div>"+
  "<p>Eksport obejmuje bezpośrednie adresy HTTPS bez HLS. Wybór zostaje w tej karcie podczas kolejnych wyszukiwań.</p>"+
  "</div>"+
  "<div id=\"rfManage\" class=\"rfScroll\" hidden>"+
  "<div id=\"rfCustom\">"+
  "<h4>Własny strumień</h4>"+
  "<input id=\"rfName\" placeholder=\"Nazwa stacji\" aria-label=\"Nazwa własnej stacji\" maxlength=\"80\">"+
  "<input id=\"rfUrl\" placeholder=\"Publiczny adres HTTPS\" aria-label=\"Publiczny adres HTTPS\" maxlength=\"2048\" type=\"url\">"+
  "<div class=\"rfGroup\"><button id=\"rfCustomTest\" class=\"rfPrimary\">Dodaj i sprawdź</button><button id=\"rfCustomSave\">★ Zapisz w ulubionych</button></div>"+
  "<h4>Import JSON</h4>"+
  "<textarea id=\"rfPaste\" rows=\"3\" maxlength=\"600000\" placeholder=\"Wklej listę JSON lub wybierz plik\" aria-label=\"Lista stacji JSON\"></textarea>"+
  "<div class=\"rfGroup\"><button id=\"rfImport\">Importuj do ulubionych</button><button id=\"rfFileBtn\">Wczytaj JSON</button><input id=\"rfFile\" type=\"file\" accept=\".json,application/json\" hidden></div>"+
  "</div>"+
  "<div id=\"rfHostControls\"></div>"+
  "</div>"+
  "<div id=\"rfNotice\" role=\"status\" hidden></div>"+
  "</div>"+
  "</div>"+
  "</div>"
 );
 if(api.editor){
  $('rfCustom').hidden=true;$('rfHostControls').appendChild(api.editor);api.editor.hidden=false
 }
 function each(nodes,fn){Array.prototype.forEach.call(nodes,fn)}
 each(panel.querySelectorAll('[data-rfi]'),function(el){el.innerHTML=icon(el.dataset.rfi)});
 function el(type,text,cls){
  var node=document.createElement(type);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node
 }
 function label(b,t){b.title=t;b.setAttribute('aria-label',t)}
 function press(b,on){b.setAttribute('aria-pressed',String(!!on))}
 function on(b){return b.getAttribute('aria-pressed')==='true'}
 function bind(id,fn){$(id).onclick=fn}
 function button(cls,tip,fn){
  var b=el('button',null,cls);b.type='button';b.onclick=fn;label(b,tip);return b
 }
 function position(arr,url){return arr.findIndex(function(r){return r.url===url})}
 function focus(node){
  if(!node||node.disabled)return;
  try{node.focus({preventScroll:true})}catch(e){node.focus()}
  var box=node.closest('#rfList,#rfChoices,.rfForm,.rfScroll,.rfTabs');
  if(!box)return;
  var a=node.getBoundingClientRect(),b=box.getBoundingClientRect();
  if(a.top<b.top+3)box.scrollTop-=b.top-a.top+3;
  if(a.bottom>b.bottom-3)box.scrollTop+=a.bottom-b.bottom+3;
  if(a.left<b.left)box.scrollLeft-=b.left-a.left;
  if(a.right>b.right)box.scrollLeft+=a.right-b.right
 }
 var list=$('rfList'),query=$('rfQuery'),tabs=['All','World','Saved','Chosen','Own'],mode='All';
 var rows=[],results=[],selected=new Map(),tests=new Map(),stars=cat.merge([],api.stars);
 var layer='',returnTo,detail,run=0,searching=false,feedback='',pageQuery=null,page=0,hasMore=false;
 var checking=false,cancelled=false,controllers=new Set(),lastFocus=0;
 var seeds=[
  {name:'RMF FM',genre:'PL • pop',url:'https://rs101-krk.rmfstream.pl/rmf_fm'},
  {name:'Radio ZET',genre:'PL • pop',url:'https://r.dcs.redcdn.pl/sc/o2/Eurozet/live/audio.livx?audio=5'},
  {name:'Radio ESKA',genre:'PL • pop',url:'https://waw.ic.smcdn.pl/2380-1.mp3'},
  {name:'Radio Złote Przeboje',genre:'PL • przeboje',url:'https://radiostream.pl/tuba8904-1.mp3'},
  {name:'RMF Classic',genre:'PL • muzyka filmowa',url:'https://rs203-krk.rmfstream.pl/rmf_classic'},
  {name:'TOK FM',genre:'PL • informacje',url:'https://radiostream.pl/tuba10-2.mp3'}
 ];
 function catalog(){
  var data=stars.slice();
  cat.merge(data,api.own());cat.merge(data,api.shared());cat.merge(data,seeds);cat.merge(data,api.presets());
  if(smart)cat.merge(data,smart.adFreeStations());
  return data.filter(allowed)
 }
 function allowed(r){return !!r&&(!smart||smart.allowed(r))}
 function eligible(r){return allowed(r)&&(!control||control.mode()!=='adfree'||smart.adFree(r))}
 function selectedRows(){return Array.from(selected.values()).filter(allowed)}
 function checked(r){return !!(tests.get(r.url)||{}).ok}
 function notice(text){
  if(layer){$('rfNotice').textContent=text;$('rfNotice').hidden=!text}
  else $('rfLabel').textContent=text
 }
 function show(id,title,trigger){
  if(!layer)returnTo=trigger||document.activeElement;
  layer=id;
  ['Options','Tests','Manage','Detail'].forEach(function(k){$('rf'+k).hidden=k!==id});
  $('rfLayer').hidden=false;$('rfLayerTitle').textContent=title;
  $('rf'+id).scrollTop=0;notice('');
  focus($('rfBack'))
 }
 function back(){
  layer='';$('rfLayer').hidden=true;
  if(returnTo&&panel.contains(returnTo)&&returnTo.offsetWidth&&!returnTo.disabled)focus(returnTo);
  else focusRow(lastFocus);
  returnTo=null
 }
 function focusRow(i,col){
  if(!rows.length){focus($('rf'+mode));return}
  var line=list.children[Math.max(0,Math.min(rows.length-1,i))];
  focus(line.children[col||0])
 }
 var control=null,playRequest=null,observedUrl='',observedPlaying=false,dispatching=false;
 function smartMessage(text){$('rfSmartStatus').textContent=text;$('rfSmartStatus').title=text}
 function poolFor(r){var explicit=selectedRows().filter(function(x){return x.https&&eligible(x)});
  if(explicit.length>1&&explicit.some(function(x){return x.url===r.url}))return {rows:explicit,explicit:true};
  var source=(mode==='World'?results:rows).concat(stars,catalog());
  return {rows:cat.merge([],source).filter(function(x){return x.https&&eligible(x)}),explicit:false}
 }
 if(smart){control=smart.controller({isPlaying:function(){return !!api.state().playing},status:smartMessage,switchStation:function(row,simulated){playSmart(row,false,true)}});
  $('rfSmartTest').hidden=!smart.testMode();
 }else $('rfSmartControls').hidden=true;
 function syncPlayback(){
  if(!control||dispatching)return;
  var state=api.state();
  if(!state.active){if(observedUrl){observedUrl='';observedPlaying=false;control.stop()}return}
  if(!state.url)return;
  if(observedUrl!==state.url){
   var r=playRequest&&playRequest.url===state.url?playRequest:catalog().concat(results,stars).filter(function(x){return x.url===state.url})[0]||(state.last&&state.last.url===state.url?state.last:null)||{name:'Radio',url:state.url};
   if(!eligible(r)){api.stop();return}
   var p=poolFor(r);observedUrl=state.url;observedPlaying=!!state.playing;control.start(r,p.rows,p.explicit)
  }else if(!observedPlaying&&state.playing){observedPlaying=true;control.playing()}
  else if(!state.playing)observedPlaying=false
 }
 function playSmart(r,preview,automatic){
  if(!eligible(r)){notice('Stacja niedostępna w wybranym katalogu.');return}
  playRequest=r;dispatching=true;try{if(preview&&api.preview)api.preview(r);else api.play(r)}finally{dispatching=false}
  syncPlayback()
 }
 bind('rfSmartMode',function(){
  if(!control)return;var modes=['normal','smart','adfree'],next=modes[(modes.indexOf(control.mode())+1)%modes.length];
  control.setMode(next);this.textContent='Tryb: '+({normal:'normalny',smart:'inteligentny',adfree:'bez reklam'})[next];
  if(next==='adfree'&&api.state().active&&!smart.adFree({url:api.state().url}))api.stop();
  if(next==='adfree'){mode='All';feedback='';query.value='';run++;searching=false}draw()
 });
 function cueStatus(t){var e=$('rfCueStatus');if(e){e.textContent=t;e.title=t}}
 if(api.cue&&smart&&smart.testMode()){
  $('rfCueControls').hidden=false;cueStatus('Test lokalny. Ucz wyłącznie powtarzalnego sygnału rozpoczynającego reklamy. Odtwarzanie MP3/Web Audio.');
  function cueButtons(){var on=api.cue.enabled();$('rfCueToggle').textContent='Nauka sygnału: '+(on?'wł.':'wył.');['Capture','Confirm','Clear'].forEach(function(k){$('rfCue'+k).disabled=!on})}
  cueButtons();
  ['Toggle','Capture','Confirm','Clear'].forEach(function(k){bind('rfCue'+k,function(){api.cue.action(k.toLowerCase());cueButtons()})});
 }
 bind('rfSmartTest',function(){if(control&&smart.testMode()){if(control.mode()!=='smart')smartMessage('Włącz tryb inteligentny i rozpocznij odtwarzanie.');else if(!control.simulate())smartMessage('TEST: brak odtwarzanej stacji lub dostępnej rezerwy.')}});
 function select(r){
  if(!eligible(r))return;
  if(!r.https){details(r);return}
  var state=api.state();
  if(state.playing&&state.url===r.url){api.close();return}
  playSmart(r)
 }
 function status(){
  syncPlayback();
  if(panel.hidden)return;
  var state=api.state(),text=state.text.replace(' (Web Audio)','');
  if(state.last&&text==='Radio wyłączone')text='Ostatnio • '+state.last.name;
  $('rfStatus').textContent=text;$('rfStatus').title=text;
  $('rfLevel').textContent=api.level()+'%';
  var power=$('rfPower');
  if(power.dataset.active!==String(state.active)){
   power.dataset.active=String(state.active);power.innerHTML=icon(state.active?'stop':'play');
   label(power,state.active?'Zatrzymaj radio':'Włącz radio')
  }
  rows.forEach(function(r,i){
   var play=list.children[i].firstChild,active=state.active&&state.url===r.url;
   if(play.getAttribute('aria-current')!==String(active)){
    play.setAttribute('aria-current',String(active));play.firstChild.innerHTML=icon(active?'wave':'play')
   }
  })
 }
 function step(delta){
  var state=api.state(),items=stars.length>1?stars:(mode==='World'&&results.length?results:catalog());
  items=items.filter(function(r){return r.https&&eligible(r)});
  if(!items.length)return;
  var i=position(items,state.url);
  var r=items[i<0?(delta>0?0:items.length-1):(i+delta+items.length)%items.length];
  playSmart(r);
  if(list.contains(document.activeElement)&&position(rows,r.url)>=0)focusRow(position(rows,r.url))
 }
 bind('rfClose',api.close);bind('rfBack',back);
 bind('rfMinus',function(){api.volume(-1);status()});bind('rfPlus',function(){api.volume(1);status()});
 bind('rfPrev',function(){step(-1)});bind('rfNext',function(){step(1)});
 bind('rfPower',function(){
  var state=api.state();
  if(state.active)api.stop();else playSmart((eligible(state.last)?state.last:null)||rows.find(function(r){return r.https&&eligible(r)})||catalog().find(eligible))
 });
 panel.onclick=function(e){if(e.target===$('rfLayer'))back();else if(e.target===panel)api.close()};
 function markStar(b,r){
  var saved=position(stars,r.url)>=0;
  press(b,saved);label(b,(saved?'Usuń z ulubionych • ':'Dodaj do ulubionych • ')+r.name)
 }
 function toggleStar(r,i,b){
  var n=position(stars,r.url);
  if(n>=0)stars.splice(n,1);
  else if(stars.length<api.maxStars)stars.push(r);
  else return notice('Limit ulubionych stacji wynosi '+api.maxStars+'.');
  api.saveStars(stars);markStar(b,r);count();
  if(mode==='Saved'){draw();focusRow(i,1)}
 }
 function count(){
  var n=selectedRows().length,all=rows.length&&rows.every(function(r){return selected.has(r.url)});
  $('rfChosen').textContent='Wybrane ('+n+')';
  press($('rfSelect'),all);$('rfSelect').textContent=all?'Odznacz widoczne':'Zaznacz widoczne';
  $('rfSelect').disabled=!rows.length;$('rfClear').disabled=!n;
  $('rfTotals').textContent='Wybrane • '+n+'   /   Potwierdzone MP3/CORS • '+selectedRows().filter(checked).length;
  $('rfTest').disabled=checking||!n;$('rfAbort').disabled=!checking;
  $('rfInfo').textContent='★ '+stars.length+'   /   Radio Browser';
 }
 function describe(r){
  return [r.country,r.genre,r.codec+(r.bitrate?' · '+r.bitrate+' kb/s':''),r.hls?'HLS':'',!r.https?'Poza HTTPS':''].filter(Boolean).join('  •  ')
 }
 function row(r,i){
  var line=el('div',null,'rfRow'),t=tests.get(r.url);
  line.index=i;line.url=r.url;
  var play=button('rfPlay',(r.https?'Słuchaj • ':'Szczegóły • ')+r.name,function(){select(r)});
  play.appendChild(el('i'));
  var words=el('span',null,'rfStation');
  words.appendChild(el('strong',r.name));words.appendChild(el('small',[r.country,r.genre].filter(Boolean).join(' • ')||'Radio'));
  play.appendChild(words);
  var codec=el('span',null,'rfFormat');
  codec.appendChild(el('span',!r.https?'HTTP':r.hls?'HLS':r.codec));
  codec.appendChild(el('small',t?t.label:r.bitrate?r.bitrate+' kb/s':''));
  if(t)codec.classList.add(t.ok?'rfOk':'rfWarn');
  play.appendChild(codec);play.title=describe(r)+' • '+r.url;
  var star=button('rfStar','',function(){toggleStar(r,i,star)});
  star.innerHTML=icon('star');markStar(star,r);star.disabled=!r.https;
  var pick=button('rfPick rfCheck','Zaznacz • '+r.name,function(){
   if(selected.has(r.url))selected.delete(r.url);else selected.set(r.url,r);
   press(pick,selected.has(r.url));
   if(mode==='Chosen'){draw();focusRow(i,2)}else count()
  });
  press(pick,selected.has(r.url));
  var more=button('rfDetails','Szczegóły • '+r.name,function(){details(r)});
  more.innerHTML=icon('more');
  [play,star,pick,more].forEach(function(b){line.appendChild(b)});
  return line
 }
 function draw(){
  if(panel.hidden)return;
  var a=document.activeElement,old=list.contains(a)?a.parentNode:null;
  var url=old&&old.url,col=old?Array.prototype.indexOf.call(old.children,a):0;
  var q=cat.fold(query.value);
  if(mode==='World')rows=results.slice();
  else{
   var data=mode==='Saved'?stars:mode==='Own'?cat.merge([],api.own()):mode==='Chosen'?selectedRows():catalog();
   rows=data.filter(function(r){return !q||mode==='Chosen'||cat.fold(r.name+' '+r.genre+' '+r.country).indexOf(q)>=0})
  }
  rows=rows.filter(eligible);
  if(on($('rfVerified')))rows=rows.filter(checked);
  tabs.forEach(function(k){press($('rf'+k),k===mode)});
  $('rfPages').hidden=mode!=='World'||!pageQuery;
  $('rfPage').textContent='Str. '+(page+1);
  $('rfPageBack').disabled=searching||page===0;
  $('rfPageNext').disabled=searching||!hasMore;
  $('rfLabel').textContent=feedback||('Stacje • '+rows.length+'   /   '+({All:'Katalog LG i zapisane stacje',Own:'Moje stacje LG-INFO',Saved:'Ulubione w tej aplikacji',Chosen:'Zaznaczone do testu lub eksportu',World:'Radio Browser'})[mode]);
  list.textContent='';
  if(!rows.length)list.appendChild(el('p',searching?'Pobieranie stacji…':on($('rfVerified'))?'Brak potwierdzonych stacji. Wykonaj test lub wyłącz filtr.':mode==='Saved'?'Wybierz gwiazdkę obok nazwy stacji.':mode==='Chosen'?'Zaznacz kwadraty przy stacjach, które chcesz sprawdzić lub wyeksportować.':mode==='Own'?'Tu pojawią się Twoje stacje z LG-INFO.':'Brak stacji. Zmień filtry lub wybierz kolejną stronę.','rfEmpty'));
  var frag=document.createDocumentFragment();
  rows.forEach(function(r,i){frag.appendChild(row(r,i))});list.appendChild(frag);
  count();status();
  if(old)focusRow(Math.max(0,position(rows,url)),col);
 }
 function chooseTab(next){
  run++;searching=false;mode=next;feedback='';if(next!=='World')query.value='';list.scrollTop=0;
  if(next==='World'){search(0);return}
  draw()
 }
 tabs.forEach(function(k){bind('rf'+k,function(){chooseTab(k)})});
 bind('rfSelect',function(){
  var remove=on(this);
  rows.forEach(function(r){if(remove)selected.delete(r.url);else selected.set(r.url,r)});
  draw();if(this.disabled)focus($('rf'+mode))
 });
 bind('rfVerified',function(){press(this,!on(this));draw()});
 bind('rfClear',function(){selected.clear();draw();focus($('rf'+mode))});
 bind('rfSafeExport',function(){press(this,!on(this))});
 var filters={
  Country:['Kraj',[['','Cały świat']]],Order:['Sortowanie',[['votes','Popularność (głosy)'],['clickcount','Odsłuchania'],['name','Nazwa A–Z'],['bitrate','Przepływność']]],
  Codec:['Kodek',[['','Wszystkie'],['MP3'],['AAC'],['AAC+'],['OGG'],['FLAC'],['OPUS']]],
  Limit:['Wyniki na stronę',[['50'],['100'],['200'],['500']]]
 };
 var optionKey;
 function setChoice(k,value){
  var b=$('rf'+k),opt=filters[k][1].find(function(item){return item[0]===value})||[value];
  b.dataset.value=value;b.textContent=opt[1]||opt[0];label(b,filters[k][0]+' • '+b.textContent)
 }
 function options(){
  var k=optionKey,box=$('rfChoices'),value=$('rf'+k).dataset.value,key=cat.fold($('rfCountrySearch').value);
  box.textContent='';
  filters[k][1].forEach(function(opt){
   if(key&&cat.fold(opt[0]+' '+(opt[1]||'')).indexOf(key)<0)return;
   var b=button('rfOption',opt[1]||opt[0],function(){
    setChoice(k,opt[0]);back();
    if(k==='Country')search(0)
   });
   b.textContent=opt[1]||opt[0];press(b,opt[0]===value);
   if(opt[2])b.appendChild(el('small',String(opt[2])));
   box.appendChild(b)
  });
  if(!box.children.length)box.appendChild(el('p','Brak kraju o tej nazwie.'))
 }
 Object.keys(filters).forEach(function(k){
  bind('rf'+k,function(){
   optionKey=k;
   if(k==='Country')filters[k][1]=cat.countries();
   show('Options',filters[k][0],this);
   $('rfCountrySearch').hidden=k!=='Country';$('rfCountrySearch').value='';
   options();focus($('rfChoices').querySelector('[aria-pressed=true]')||$('rfChoices').firstChild)
  })
 });
 $('rfCountrySearch').oninput=options;
 function resetFilters(defaults){
  filters.Country[1]=cat.countries();
  setChoice('Country','');setChoice('Codec','');setChoice('Order','votes');setChoice('Limit','100');
  query.value=$('rfLanguage').value=$('rfTag').value='';
  ['Https','NonHls','Working'].forEach(function(k){press($('rf'+k),defaults)});
  press($('rfVerified'),false)
 }
 resetFilters(true);
 ['Https','NonHls','Working'].forEach(function(k){bind('rf'+k,function(){press(this,!on(this))})});
 bind('rfReset',function(){resetFilters(false);if(mode==='World')search(0);else draw()});
 function currentQuery(){
  return {name:query.value.trim(),countrycode:$('rfCountry').dataset.value,tag:$('rfTag').value.trim(),language:$('rfLanguage').value.trim(),
   codec:$('rfCodec').dataset.value,order:$('rfOrder').dataset.value,limit:Number($('rfLimit').dataset.value),
   https:on($('rfHttps')),nonHls:on($('rfNonHls')),working:on($('rfWorking'))}
 }
 function mobileFilters(showPanel){
  panel.classList.toggle('rfFiltering',showPanel);$('rfFilterBtn').setAttribute('aria-expanded',String(showPanel));
  $('rfFilterBtn').textContent=showPanel?'Wróć do stacji':'Kraj i filtry • '+$('rfCountry').textContent
 }
 bind('rfFilterBtn',function(){mobileFilters(!panel.classList.contains('rfFiltering'))});
 function search(n,paging){
  var ticket=++run,q=paging?pageQuery:currentQuery();
  if(!q||n<0)return;
  var prev=mode==='World'&&paging;
  if(!prev){page=0;hasMore=false;pageQuery=null;results=[]}
  mode='World';searching=true;feedback='Szukam w Radio Browser…';mobileFilters(false);draw();
  if(!document.activeElement.offsetWidth||document.activeElement.disabled)focus($('rfWorld'));
  cat.find(q,n*q.limit).then(function(data){
   if(run!==ticket)return;
   results=data.rows;page=n;pageQuery=q;hasMore=data.more;searching=false;
   feedback=($('rfCountry').textContent)+'   /   '+results.length+' z '+data.total+' po filtrach   •   Radio Browser';
   list.scrollTop=0;draw();
   if(!layer&&(document.activeElement===$('rfWorld')||document.activeElement===$('rfGo')||document.activeElement===document.body))focusRow(0)
  }).catch(function(){
   if(run!==ticket)return;
   searching=false;
   if(!prev)mode='All';
   feedback='Radio Browser jest niedostępny. '+(prev?'Pozostajesz na poprzedniej stronie.':'Wyświetlam katalog LG.');
   draw()
  })
 }
 bind('rfGo',function(){search(0)});
 bind('rfPageBack',function(){search(page-1,true)});
 bind('rfPageNext',function(){search(page+1,true)});
 query.oninput=function(){
  if(mode==='World'){mode='All';run++;searching=false}
  feedback='';list.scrollTop=0;draw()
 };
 function details(r){
  if(!eligible(r))return;detail=r;show('Detail',r.name);
  $('rfMeta').textContent=describe(r);$('rfAddress').textContent=r.url;
  $('rfListen').disabled=!r.https;
  $('rfPreview').hidden=!api.preview||!r.https||r.hls;
  $('rfOneTest').disabled=checking||!r.https||r.hls;
  $('rfSupport').textContent=!r.https?'Odtwarzanie ze strony HTTPS wymaga bezpiecznego, publicznego strumienia HTTPS.':r.hls?'Odtwarzanie HLS zależy od obsługi formatu w przeglądarce.':api.preview?'Do słuchania z kamerą najlepiej wybrać MP3 z CORS. Odsłuch w przeglądarce może wstrzymać obraz na niektórych telewizorach.':'Obsługa kodeka zależy od przeglądarki.';
  var own=api.editor&&api.own().find(function(s){return s.url===r.url});
  $('rfEdit').hidden=!own;$('rfSaveOne').hidden=!api.editor||!!own||!r.https||r.hls;
  if(tests.has(r.url))notice(tests.get(r.url).label);
  focus(r.https?$('rfListen'):$('rfCopyUrl'))
 }
 bind('rfListen',function(){back();playSmart(detail)});
 bind('rfPreview',function(){back();playSmart(detail,true)});
 function copy(value){
  cat.copy(value).then(function(ok){notice(ok?'Skopiowano.':'Przeglądarka zablokowała kopiowanie. Wybierz eksport do pliku.')})
 }
 bind('rfCopyUrl',function(){copy(detail.url)});
 function stopCheck(){
  cancelled=true;controllers.forEach(function(c){c.abort()})
 }
 function batch(items){
  items=items.filter(allowed);if(checking||!items.length)return;
  if(items.length>100){notice('Wybierz do 100 stacji do jednego testu. Możesz je sprawdzać partiami.');return}
  checking=true;cancelled=false;
  var i=0,done=0,ok=0,progress=$('rfProgress'),report=$('rfTestStatus');
  progress.max=items.length;progress.value=0;report.textContent='Trwa test MP3/CORS…';
  notice(report.textContent);count();$('rfOneTest').disabled=true;
  if(layer==='Tests')focus($('rfAbort'));
  function worker(){
   if(cancelled||i>=items.length)return Promise.resolve();
   var r=items[i++];
   return cat.probe(r,controllers).then(function(t){
    if(cancelled)return;
    tests.set(r.url,t);done++;if(t.ok)ok++;
    progress.value=done;report.textContent='Sprawdzono '+done+' / '+items.length+' • MP3 + CORS OK • '+ok;
    if(layer==='Tests')notice('');return worker()
   })
  }
  function finish(){
   checking=false;draw();
   var single=items.length===1&&tests.get(items[0].url);
   report.textContent=cancelled?'Test zatrzymany.':single?items[0].name+' • '+single.label:'Sprawdzono '+done+' stacji. Potwierdzone MP3/CORS • '+ok;
   if(layer==='Tests'){
    notice('');if(document.activeElement===$('rfAbort')||document.activeElement===document.body)focus($('rfTest'))
   }else if(layer==='Detail'){
    $('rfOneTest').disabled=!detail.https||detail.hls;
    if(single&&detail.url===items[0].url)notice(single.label)
   }else if(layer==='Manage')notice(report.textContent)
  }
  Promise.all([worker(),worker(),worker()]).then(finish,function(){stopCheck();finish()})
 }
 bind('rfTools',function(){show('Tests','Test i eksport');count();focus(checking?$('rfAbort'):selected.size?$('rfTest'):$('rfBack'))});
 bind('rfTest',function(){batch(selectedRows())});bind('rfAbort',stopCheck);
 bind('rfOneTest',function(){batch([detail])});
 ['M3u','Csv','Json','Copy'].forEach(function(k){
  bind('rf'+k,function(){
   var items=selectedRows().filter(function(r){return r.https&&!r.hls&&(!on($('rfSafeExport'))||checked(r))});
   if(!items.length)return notice('Zaznacz stacje HTTPS bez HLS. Wykonaj test lub wyłącz filtr eksportu.');
   if(k==='Copy')return copy(items.map(function(r){return r.name+'\t'+r.url}).join('\n'));
   try{cat.file(k.toLowerCase(),items,tests);notice('Przygotowano do eksportu • '+items.length)}
   catch(e){notice('Przeglądarka nie obsługuje pobierania. Użyj kopiowania.')}
  })
 });
 function addStars(items){
  items=items.filter(allowed);var before=stars.length;cat.merge(stars,items);stars=stars.slice(0,api.maxStars);
  api.saveStars(stars);draw();notice('Dodano do ulubionych • '+(stars.length-before)+'. Pominięto • '+(items.length-stars.length+before)+'.')
 }
 bind('rfSaveMany',function(){addStars(selectedRows())});
 function manage(r){
  show('Manage','Moje stacje • dodawanie i import');
  if(api.editor){api.prepare(r);focus($('radioName'))}else focus($('rfName'))
 }
 bind('rfAdd',function(){manage()});
 bind('rfEdit',function(){manage(detail)});
 bind('rfSaveOne',function(){manage(detail)});
 function custom(){
  var r=cat.station({name:$(api.editor?'radioName':'rfName').value.trim()||'Moja stacja',url:$(api.editor?'radioUrl':'rfUrl').value.trim()});
  if(r&&!allowed(r)){notice('Stacja poza katalogiem.');return}
  if(!r||!r.https||r.hls){notice('Podaj publiczny adres HTTPS do bezpośredniego strumienia.');return}
  return r
 }
 function customTest(){
  var r=custom();if(!r||checking)return;
  selected.set(r.url,r);mode='Chosen';feedback='';press($('rfVerified'),false);draw();batch([r])
 }
 bind('rfCustomTest',customTest);
 if(api.editor)bind('rfCheckAddress',customTest);
 bind('rfCustomSave',function(){var r=custom();if(r)addStars([r])});
 bind('rfImport',function(){
  var value=$('rfPaste').value.trim();
  try{
   var data=cat.valid(value)?[{name:$('rfName').value||'Moja stacja',url:value}]:JSON.parse(value).stations;
   if(!Array.isArray(data)||!data.length)throw Error();
   addStars(data)
  }catch(e){notice('Wybierz JSON z listą stations lub podaj adres HTTPS.')}
 });
 bind('rfFileBtn',function(){$('rfFile').click()});
 $('rfFile').onchange=function(){
  var file=this.files[0];this.value='';if(!file)return;
  if(file.size>600000){notice('Plik jest większy niż 600 kB.');return}
  var reader=new FileReader();
  reader.onload=function(){$('rfPaste').value=reader.result;focus($('rfImport'))};
  reader.onerror=function(){notice('Błąd odczytu pliku.')};reader.readAsText(file)
 };
 function nodes(root){
  return Array.prototype.filter.call(root.querySelectorAll('button,input,textarea,a[href]'),function(x){return !x.disabled&&x.offsetWidth&&x.offsetHeight})
 }
 // Keep native text editing, and use spatial movement between the two TV columns.
 function keys(e,k,isBack){
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  var a=document.activeElement,editing=/^(INPUT|TEXTAREA)$/.test(a.tagName)&&a.type!=='checkbox'&&a.type!=='file';
  var direction=k===37||k===38||k===39||k===40;
  var pg=k===33||k===427?-8:k===34||k===428?8:0;
  function take(){e.preventDefault();e.stopImmediatePropagation()}
  if(editing&&(k===8||e.key==='Backspace'||k===13&&a.tagName==='TEXTAREA'))return;
  if(editing&&(k===37||k===39)){
   if(layer||!a.closest('#rfFilters')||a.selectionStart!==a.selectionEnd||
      (k===37?a.selectionStart>0:a.selectionEnd<a.value.length))return
  }
  if(isBack){
   take();if(e.repeat)return;
   if(layer)back();else if(panel.classList.contains('rfFiltering')){mobileFilters(false);focus($('rfFilterBtn'))}else api.close();
   return
  }
  if(!layer&&!editing&&(k===54||k===55||k===102||k===103||e.key==='6'||e.key==='7')){
   take();if(!e.repeat)step(k===54||k===102||e.key==='6'?-1:1);return
  }
  if(k===13){
   take();if(e.repeat)return;
   if(editing){
    if(!layer)search(0);
    else if(a===$('rfCountrySearch')){var first=$('rfChoices').querySelector('button');if(first)first.click()}
    else {var after=nodes($('rfLayer'));focus(after[after.indexOf(a)+1])}
   }else if(panel.contains(a))a.click();else focus(layer?$('rfBack'):$('rfClose'));
   return
  }
  if(!direction&&k!==9&&!pg)return;
  take();
  var up=k===38,left=k===37,right=k===39,down=k===40;
  if(direction&&!layer&&a.closest('#rfFilters')){
   var fields=[['rfReset'],['rfQuery'],['rfCountry'],['rfTag','rfLanguage'],['rfOrder'],
    ['rfCodec','rfLimit'],['rfHttps'],['rfNonHls'],['rfWorking'],['rfGo']];
   var y=fields.findIndex(function(group){return group.indexOf(a.id)!==-1});
   if(y!==-1){
    var x=fields[y].indexOf(a.id);
    if(right||left){
     if(right&&x===fields[y].length-1&&!panel.classList.contains('rfFiltering'))focusRow(lastFocus);
     else focus($(fields[y][Math.min(fields[y].length-1,Math.max(0,x+(right?1:-1)))]));
    }else if(up&&y===0)focus($('rfFilterBtn').offsetWidth?$('rfFilterBtn'):$('rfPrev'));
    else{
     var dest=fields[Math.max(0,Math.min(fields.length-1,y+(up?-1:1)))];
     focus($(dest[Math.min(x,dest.length-1)]))
    }
    return
   }
  }
  if(k!==9&&!layer&&list.contains(a)){
   var line=a.parentNode,x=Array.prototype.indexOf.call(line.children,a),i=line.index;
   lastFocus=i;
   if(left&&x===0){focus($('rfFilters').offsetWidth?$('rfCountry'):$('rfFilterBtn'));return}
   if(up&&i===0){focus($('rfSelect'));return}
   if(down&&i===rows.length-1){focus($('rfTools'));return}
   if(left||right){
    var next=right?a.nextElementSibling:a.previousElementSibling;
    if(next&&next.disabled)next=right?next.nextElementSibling:next.previousElementSibling;
    focus(next);return
   }
   i=Math.max(0,Math.min(rows.length-1,i+(pg||(up?-1:1))));
   focusRow(i,list.children[i].children[x].disabled?0:x);return
  }
  if(layer==='Options'&&k!==9){
   var choices=$('rfChoices').querySelectorAll('button'),at=Array.prototype.indexOf.call(choices,a);
   if(at>=0){
    if(up&&!at)focus($('rfCountrySearch').hidden?$('rfBack'):$('rfCountrySearch'));
    else if(!left&&!right)focus(choices[Math.min(choices.length-1,Math.max(0,at+(pg||(up?-1:1))))]);
    return
   }
   if(a===$('rfCountrySearch')&&up){focus($('rfBack'));return}
   if(down||pg){focus(a===$('rfBack')&&!$('rfCountrySearch').hidden?$('rfCountrySearch'):choices[0]);return}
  }
  if(!layer&&rows.length&&k!==9){
   if(up&&a.closest('.rfBottom')){focusRow(rows.length-1);return}
   if(down&&a.closest('#rfActions')){focusRow(0);return}
   if(up&&a.closest('#rfActions')){focus(api.cue&&!$('rfCueControls').hidden?$('rfCueToggle'):$('rfSmartMode'));return}
   if(down&&a.closest('.rfTabs')){focus($('rfSmartMode'));return}
   if(down&&a.closest('#rfSmartControls')){focus(api.cue&&!$('rfCueControls').hidden?$('rfCueToggle'):$('rfSelect'));return}
   if(down&&a.closest('#rfCueControls')){focus($('rfSelect'));return}
   if(up&&a.closest('#rfCueControls')){focus($('rfSmartMode'));return}
   if(up&&a.closest('#rfSmartControls')){focus($('rf'+mode));return}
  }
  var all=nodes(layer?$('rfLayer'):panel);
  if(!all.length)return;
  if(k===9){focus(all[(all.indexOf(a)+(e.shiftKey?-1:1)+all.length)%all.length]);return}
  if(pg&&layer){var scroll=a.closest('.rfScroll');if(scroll){scroll.scrollTop+=pg*32;return}}
  var ar=a.getBoundingClientRect(),ax=ar.left+ar.width/2,ay=ar.top+ar.height/2,nearest,score=Infinity;
  all.forEach(function(b){
   if(b===a)return;
   var br=b.getBoundingClientRect(),dx=br.left+br.width/2-ax,dy=br.top+br.height/2-ay;
   var primary=left?-dx:right?dx:up?-dy:dy,side=Math.abs(left||right?dy:dx);
   if(primary<5)return;
   var cost=primary+side*2.7;
   if(cost<score){score=cost;nearest=b}
  });
  if(nearest)focus(nearest)
 }
 function open(){
  panel.hidden=false;mobileFilters(false);
  if(mode==='World'&&!pageQuery)mode='All';
  if(mode!=='World')feedback='';draw();
  var i=position(rows,api.state().url);focusRow(i<0?lastFocus:i);
  cat.loadCountries().then(function(){
   if(layer!=='Options'||optionKey!=='Country')return;
   var before=document.activeElement,choice=before.closest('.rfOption');
   filters.Country[1]=cat.countries();options();
   if(choice)focus(Array.prototype.find.call($('rfChoices').children,function(b){return b.title===choice.title})||$('rfCountrySearch'))
  })
 }
 function close(){
  run++;searching=false;
  if(checking)stopCheck();
  if(list.contains(document.activeElement))lastFocus=document.activeElement.parentNode.index;
  layer='';$('rfLayer').hidden=true;panel.hidden=true;list.textContent='';rows=[]
 }
 return {open:open,close:close,step:step,keys:keys,status:status,refresh:draw,allows:eligible,cueStatus:cueStatus,recognizeCue:function(st){return !!control&&control.recognizeCue(st)}}
};
