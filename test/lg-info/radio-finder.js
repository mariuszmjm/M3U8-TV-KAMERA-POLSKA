/* The host owns playback, camera rotation and storage. This panel never starts a second media element. */
window.LGInfoRadioFinder=function(api){
 'use strict';
 function $(id){return document.getElementById(id)}
 var panel=$('radioFinder'),list=$('rfList'),query=$('rfQuery'),label=$('rfLabel');
 var tab='all',world=false,results=[],revision=0,busy=false,message='',rows=[];
 var seeds=[
  {name:'RMF FM',genre:'PL • pop',url:'https://rs101-krk.rmfstream.pl/rmf_fm'},
  {name:'Radio ZET',genre:'PL • pop',url:'https://r.dcs.redcdn.pl/sc/o2/Eurozet/live/audio.livx?audio=5'},
  {name:'Radio ESKA',genre:'PL • pop',url:'https://waw.ic.smcdn.pl/2380-1.mp3'},
  {name:'Radio Złote Przeboje',genre:'PL • przeboje',url:'https://radiostream.pl/tuba8904-1.mp3'},
  {name:'RMF Classic',genre:'PL • muzyka filmowa',url:'https://rs203-krk.rmfstream.pl/rmf_classic'},
  {name:'TOK FM',genre:'PL • informacje',url:'https://radiostream.pl/tuba10-2.mp3'}
 ];
 function clean(raw){
  if(!raw||Number(raw.hls)||raw.codec&&!/^mp3$/i.test(raw.codec))return null;
  var u=api.valid(raw.url_resolved)||api.valid(raw.url);
  if(!u||u.href.length>2048)return null;
  return {name:String(raw.name||u.hostname).trim().slice(0,80)||u.hostname,url:u.href,
   genre:String(raw.genre||[raw.countrycode,raw.tags].filter(Boolean).join(' • ')||'MP3').slice(0,65)};
 }
 function merge(out,items){
  if(!Array.isArray(items))return out;
  var seen=Object.create(null);
  out.forEach(function(r){seen[r.url]=true});
  items.slice(0,300).forEach(function(raw){
   var r=clean(raw);
   if(r&&!seen[r.url]){seen[r.url]=true;out.push(r)}
  });
  return out
 }
 function fromNews(){
  try{return (JSON.parse(localStorage.getItem('lg-news.audio.1')||'{}')||{}).stars}catch(e){return []}
 }
 var favorites=merge([],api.stars);
 function catalog(){
  var out=favorites.slice();
  merge(out,api.own());merge(out,fromNews());merge(out,seeds);merge(out,api.presets());
  return out
 }
 function stationIndex(items,url){
  return items.findIndex(function(r){return r.url===url})
 }
 function star(button,r){
  var saved=stationIndex(favorites,r.url)>=0;
  button.firstChild.textContent=saved?'★':'☆';
  button.setAttribute('aria-pressed',String(saved));
  button.setAttribute('aria-label',(saved?'Usuń z ulubionych • ':'Dodaj do ulubionych • ')+r.name);
 }
 function text(tag,content){
  var node=document.createElement(tag);node.textContent=content;return node
 }
 function status(){
  if(panel.hidden)return;
  var state=api.state();
  $('rfStatus').textContent=state.last&&state.text==='Radio wyłączone'?'Ostatnio • '+state.last.name:state.text.replace(' (Web Audio)','');
  $('rfPower').textContent=state.active?'Wyłącz':'Włącz';
  rows.forEach(function(r,i){
   list.children[i].firstChild.setAttribute('aria-current',String(state.active&&r.url===state.url));
  })
 }
 function focus(el){
  if(!el)return;
  el.focus();
  if(!list.contains(el))return;
  var rect=el.getBoundingClientRect(),box=list.getBoundingClientRect();
  if(rect.top<box.top)list.scrollTop-=box.top-rect.top+4;
  if(rect.bottom>box.bottom)list.scrollTop+=rect.bottom-box.bottom+4;
 }
 function focusRow(index,col){
  if(!rows.length){focus(tab==='all'?query:$('rf'+(tab==='saved'?'Saved':'Own')));return}
  focus(list.children[Math.max(0,Math.min(rows.length-1,index))].children[col||0])
 }
 function select(r){
  var state=api.state();
  if(state.playing&&state.url===r.url){api.close();return}
  api.play(r);
 }
 function draw(){
  var row=list.contains(document.activeElement)?document.activeElement.parentNode:null;
  var current=row&&row.stationUrl,starred=row&&row.lastChild===document.activeElement;
  var q=api.fold(query.value.trim());
  rows=tab==='saved'?favorites.slice():tab==='own'?merge([],api.own()):catalog().filter(function(r){
   return !q||api.fold(r.name+' '+r.genre).indexOf(q)>=0
  });
  if(tab==='all')merge(rows,results);
  label.textContent=busy?'Szukam w Radio Browser…':message||('Stacje • '+rows.length+'   /   '+(tab==='saved'?'Zapisz co najmniej dwie, by przełączać je klawiszami 6 i 7':tab==='own'?'Zapisane w LG-INFO':'Katalog LG i własne stacje'));
  list.textContent='';
  if(!rows.length)list.appendChild(text('p',tab==='saved'?'Zaznacz gwiazdkę obok nazwy stacji.':tab==='own'?'Dodaj stację w ustawieniach LG-INFO lub zaimportuj plik JSON.':busy?'Wyszukiwanie…':'Brak stacji. Zmień nazwę lub wybierz „Szukaj online”.'));
  rows.forEach(function(r,i){
   var line=document.createElement('div'),play=text('button',''),mark=text('button','');
   line.className='rfRow';line.stationUrl=r.url;line.index=i;
   play.type=mark.type='button';play.className='rfPlay';mark.className='rfStar';
   play.appendChild(text('strong',r.name));play.appendChild(text('small',r.genre));
   play.onclick=function(){select(r)};
   mark.appendChild(text('span',''));star(mark,r);
   mark.onclick=function(){
    var pos=stationIndex(favorites,r.url);
    if(pos>=0)favorites.splice(pos,1);
    else if(favorites.length<200)favorites.push(r);
    else{label.textContent='Masz już 200 ulubionych stacji.';return}
    api.saveStars(favorites);
    if(tab==='saved'){draw();focusRow(i,1)}else star(mark,r)
   };
   line.appendChild(play);line.appendChild(mark);list.appendChild(line)
  });
  status();
  if(current)focusRow(stationIndex(rows,current),starred?1:0)
 }
 function reset(){
  revision++;results=[];busy=false;message=''
 }
 function search(){
  reset();var ticket=revision,q=query.value.trim();
  busy=true;draw();
  var path='/json/stations/search?hidebroken=true&codec=MP3&order=clickcount&reverse=true&limit=100'+
    (world?'':'&countrycode=PL')+(q?'&name='+encodeURIComponent(q):'');
  function server(host){
   return api.get('https://'+host+'.api.radio-browser.info'+path,6500).then(function(data){
    if(!Array.isArray(data))throw Error('Niepoprawny katalog');
    return data
   })
  }
  server('de1').catch(function(){if(revision===ticket)return server('at1')}).then(function(data){
   if(revision!==ticket)return;
   merge(results,data);busy=false;
   message=results.length?'Radio Browser • '+results.length+' wyników online • wymagane MP3 i CORS':'Brak dodatkowych stacji MP3 przez HTTPS.';
   draw()
  }).catch(function(){
   if(revision!==ticket)return;
   busy=false;message='Radio Browser jest niedostępny. Pokazuję lokalne wyniki.';draw()
  })
 }
 function chooseTab(next){
  reset();tab=next;query.value='';$('rfForm').hidden=tab!=='all';
  ['All','Saved','Own'].forEach(function(name){$('rf'+name).setAttribute('aria-pressed',String(tab===name.toLowerCase()))});
  list.scrollTop=0;draw()
 }
 $('rfAll').onclick=function(){chooseTab('all')};
 $('rfSaved').onclick=function(){chooseTab('saved')};
 $('rfOwn').onclick=function(){chooseTab('own')};
 $('rfCountry').onclick=function(){world=!world;this.textContent=world?'Cały świat':'Polska';search()};
 $('rfForm').onsubmit=function(e){e.preventDefault();search()};
 query.oninput=function(){reset();draw();list.scrollTop=0};
 $('rfClose').onclick=api.close;
 $('rfMore').onclick=function(){api.close();api.more()};
 $('rfPower').onclick=function(){
  var s=api.state();
  if(s.active)api.stop();else if(s.last||rows.length)api.play(s.last||rows[0])
 };
 function step(dir){
  var arr=favorites.length>=2?favorites:catalog(),s=api.state();
  if(!arr.length)return;
  var i=stationIndex(arr,s.url);
  var r=arr[i<0?(dir>0?0:arr.length-1):(i+dir+arr.length)%arr.length];
  api.play(r);
  if(list.contains(document.activeElement)&&stationIndex(rows,r.url)>=0)focusRow(stationIndex(rows,r.url))
 }
 $('rfPrev').onclick=function(){step(-1)};$('rfNext').onclick=function(){step(1)};
 panel.onclick=function(e){if(e.target===panel)api.close()};
 function keys(e,k,back){
  var active=document.activeElement,inList=list.contains(active),input=active===query;
  function take(){e.preventDefault();e.stopImmediatePropagation()}
  if(input&&(k===8||e.key==='Backspace'||k===37||k===39||e.isComposing))return;
  if(back){take();if(!e.repeat)api.close();return}
  if(!input&&(k===54||k===55||k===102||k===103||e.key==='6'||e.key==='7')){
   take();if(!e.repeat)step(k===54||k===102||e.key==='6'?-1:1);return
  }
  if(k===13){
   take();if(!e.repeat){if(input)search();else if(panel.contains(active))active.click()}
   return
  }
  var up=k===38,down=k===40,left=k===37,right=k===39,pg=k===33||k===427?-6:k===34||k===428?6:0;
  if(!up&&!down&&!left&&!right&&!pg&&k!==9)return;
  take();
  var groups=[['rfMore','rfClose'],['rfPrev','rfPower','rfNext'],['rfAll','rfSaved','rfOwn']];
  if(tab==='all')groups.push(['rfQuery','rfCountry','rfGo']);
  if(k===9){
   var all=Array.prototype.filter.call(panel.querySelectorAll('button,input'),function(x){return x.offsetWidth});
   focus(all[(all.indexOf(active)+(e.shiftKey?-1:1)+all.length)%all.length]);return
  }
  if(inList){
   var index=active.parentNode.index,col=active===active.parentNode.lastChild?1:0;
   if(up&&index===0)focus($(groups[groups.length-1][col?2:0]));
   else focusRow(index+(pg||(down?1:up?-1:0)),left?0:right?1:col);
   return
  }
  var y=groups.findIndex(function(group){return group.indexOf(active.id)>=0});
  if(y<0||pg||down&&y===groups.length-1){focusRow(0);return}
  var x=groups[y].indexOf(active.id);
  var g=groups[Math.max(0,y+(up?-1:down?1:0))];
  focus($(g[Math.max(0,Math.min(g.length-1,x+(left?-1:right?1:0)))]))
 }
 return {
  open:function(){panel.hidden=false;chooseTab('all');focusRow(stationIndex(rows,api.state().url))},
  close:function(){reset();panel.hidden=true;list.textContent='';rows=[]},
  refresh:function(){if(!panel.hidden&&tab==='all')draw()},
  status:status,step:step,keys:keys
 }
};
