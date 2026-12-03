(function(root){
'use strict';
function norm(s){s=String(s||'').toLowerCase();if(s.normalize)s=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');return s.replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim()}
function cityFor(data,item,location){
 if(!item||!data)return '';
 var exact=data.cameras&&data.cameras[item.group+'\u001f'+item.name];if(exact&&data.cities[exact])return exact;
 if(location&&data.locationKeys&&data.locationKeys[location.id])return data.locationKeys[location.id];
 var n=norm(item.name), loc=norm(location&&location.name), cc=location&&location.country;
 var names=Object.keys(data.cities);
 for(var i=0;i<names.length;i++){
  var k=names[i], c=data.cities[k];
  if(c.aliases.some(function(a){var v=norm(a);return loc===v||(k==='warszawa'&&loc.indexOf(v+' ')===0)})&&(!cc||cc===c.country))return k;
 }
 for(var j=0;j<names.length;j++){
  var key=names[j],city=data.cities[key];
  if(city.country==='CZ'&&item.group!=='Miasta ze świata'&&item.group!=='TEST')continue;
  if(!location&&city.aliases.some(function(a){var v=norm(a);return n===v||n.indexOf(v+' ')===0}))return key;
 }
 return '';
}
function localDay(){var d=new Date();try{return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}catch(e){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}}
function dateLabel(s){return s.slice(8,10)+'.'+s.slice(5,7)}
// County labels originate in the spatially matched registry. Coordinates guard
// against the same county name in different voivodeships; never borrow on distance alone.
function sameCounty(a,b){
 if(!a||!b||a.country!=='PL'||b.country!=='PL'||!a.county||a.county!==b.county)return false;
 if(![a.lat,a.lon,b.lat,b.lon].every(function(x){return typeof x==='number'&&isFinite(x)}))return false;
 var dy=(a.lat-b.lat)*111.2,dx=(a.lon-b.lon)*111.2*Math.cos((a.lat+b.lat)*Math.PI/360);
 return Math.sqrt(dx*dx+dy*dy)<=85
}
function messages(data,key,item,today){
 if(!key||!data.cities[key])return {places:[],events:[]};
 var c=data.cities[key],places=[],events=[],countyKeys=[];
 function addPlace(f,text){if(text&&f.source!=='Opis kamery'&&!places.some(function(p){return p.text===text}))places.push({text:text,source:f.source})}
 (c.objects||[]).concat(c.facts||[]).forEach(function(f){addPlace(f,f.text)});
 if(c.country==='PL'&&c.county)countyKeys=Object.keys(data.cities).filter(function(k){return k!==key&&sameCounty(c,data.cities[k])&&norm(c.name)!==norm(data.cities[k].name)});
 var countySet=Object.create(null);countyKeys.forEach(function(k){countySet[k]=true});
 // Rebuild county facts from original local facts, not inherited countyFacts.
 // Keep local information, supplement sparse locations with at most five regional facts.
 if(places.length<4){
  var count=0;
  countyKeys.forEach(function(k){var q=data.cities[k];(q.facts||[]).concat(q.objects||[]).forEach(function(f){
   if(count>=5||!f.text||f.source==='Opis kamery'||!/zabyt|zamek|pałac|muze|history|histori|kośció|katedr|park|turyst|uzdrow|szlak|rynek|UNESCO|architektur|twierdz|most|wież|klasztor|ratusz|atrakc/i.test(f.text))return;
   var before=places.length;addPlace(f,c.county.charAt(0).toUpperCase()+c.county.slice(1)+' – '+q.name+': '+f.text);if(places.length>before)count++;
  })})
 }
 var next=new Date(today+'T12:00:00Z'),prev=new Date(today+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+14);prev.setUTCDate(prev.getUTCDate()-7);
 var limit=isNaN(next.getTime())?today:next.toISOString().slice(0,10),since=isNaN(prev.getTime())?today:prev.toISOString().slice(0,10);
 var own=[],regional=[];
 (data.events||[]).forEach(function(e){
  if(e.municipal!==true||!e.title)return;
  if(e.kind==='culture_event'){if(!e.start||e.start>limit||(e.end||e.start)<today)return}
  else if(!e.published||e.published<since||e.published>today)return;
  // Old nearby copies can cross county borders. Use original records only in Poland.
  if(e.city===key&&(!e.nearby||c.country!=='PL'))own.push(e);
  else if(countySet[e.city]&&!e.nearby&&!e.area_scope&&(e.kind==='culture_event'||e.kind==='culture_news')){
   // If the source explicitly states a venue, it must belong to this donor locality.
   var q=data.cities[e.city];
   if(e.venue_city&&norm(e.venue_city)!==norm(q.name)&&!(q.aliases||[]).some(function(a){return norm(a)===norm(e.venue_city)}))return;
   regional.push(e)
  }
 });
 function type(a,k){return a.filter(function(e){return e.kind===k})}
 var localDated=type(own,'culture_event'),countyDated=type(regional,'culture_event'),localNews=type(own,'culture_news'),countyNews=type(regional,'culture_news');
 // Local dated culture first; then county dated culture (with any local announcements).
 // Only if there are no dated events, fall back to cultural announcements and local news.
 var chosen=localDated.length?localDated:countyDated.length?countyDated.concat(localNews):localNews.length?localNews:countyNews.length?countyNews:own;
 var seen=Object.create(null);
 chosen.forEach(function(e){
  var id=(e.url||e.title)+'|'+(e.start||e.published);if(seen[id])return;seen[id]=true;
  var label=e.kind==='culture_event'?dateLabel(e.start)+(e.end&&e.end!==e.start?'–'+dateLabel(e.end):''):dateLabel(e.published);
  var prefix=e.city===key?'':c.county.charAt(0).toUpperCase()+c.county.slice(1)+' – '+data.cities[e.city].name+': ';
  events.push({text:label+' – '+prefix+e.title,source:e.source,county:e.city!==key})
 });
 return {places:places,events:events};
}
function randomIndex(n,previous){if(n<2)return 0;var r=Math.floor(Math.random()*(n-(previous>=0?1:0)));return previous>=0&&r>=previous?r+1:r}
function pickMessage(rows,last){var prev=rows.findIndex(function(r){return r.text===last});return randomIndex(rows.length,prev)}
function CameraTicker(o){
 var self=this,data=o.seed||null,items={places:[],events:[]},pi=0,ei=0,timer=null,key='',lastLoad=0,busy=false,hasCamera=false,history=Object.create(null);
 function pick(){var h=history[key]||{};pi=pickMessage(items.places,h.place);ei=pickMessage(items.events,h.event);history[key]={place:items.places[pi]&&items.places[pi].text,event:items.events[ei]&&items.events[ei].text}}
 function hide(){o.element.hidden=true;o.stage.classList.remove('withTicker');var w=document.getElementById('weather');if(w&&o.settings.position>=2)w.style.bottom='3%'}
 function render(){
  if(!hasCamera||!o.settings.tickerEnabled){hide();return}
  var a=items.places.length?items.places[pi%items.places.length]:{text:'Brak informacji turystycznej.',source:''};
  var e=items.events.length?items.events[ei%items.events.length]:{text:'Brak informacji',source:''};
  o.placeText.textContent=a.text;o.placeSource.textContent=a.source||'';o.eventText.textContent=e.text;o.eventSource.textContent=e.source||'';
  o.element.hidden=false;o.stage.classList.add('withTicker');
  var off=(o.element.offsetHeight||80)+Math.round(o.stage.clientHeight*.03);o.stage.style.setProperty('--ticker-bottom',off+'px');
  var w=document.getElementById('weather');if(w&&o.settings.position>=2)w.style.bottom=off+'px';
 }
 function arm(){clearInterval(timer);if(!key||!o.settings.tickerEnabled)return;timer=setInterval(function(){
  var item=o.selected();if(data&&item)items=messages(data,key,item,localDay());pick();render()
 },Math.max(10,Number(o.settings.tickerTime)||20)*1000)}
 self.select=function(){var item=o.selected(),loc=item&&o.location(item);hasCamera=!!item&&item.group!=='TV'&&item.group!=='Telewizja Polska';key=cityFor(data,item,loc);items=data&&item?messages(data,key,item,localDay()):{places:[],events:[]};pick();render();arm()};
 self.updateSettings=function(){
  var size=Number(o.settings.tickerSize)||6,alpha=(Number(o.settings.tickerOpacity)||85)/100;
  o.placeRow.style.minHeight=o.eventRow.style.minHeight=Math.max(32,Math.round(o.stage.clientHeight*size/100))+'px';
  o.placeRow.style.background='rgba(8,24,38,'+alpha+')';o.eventRow.style.background='rgba(19,38,53,'+alpha+')';
  var vw={4:1.15,6:1.35,8:1.65,10:1.95}[size]||1.35;
  o.element.style.fontSize=Math.max(14,Math.min(32,Math.round(window.innerWidth*vw/100)))+'px';render();
 };
 self.repositionWeather=function(w,pos){if(pos>=2&&!o.element.hidden)w.style.bottom=((o.element.offsetHeight||80)+Math.round(o.stage.clientHeight*.03))+'px'};
 self.load=function(){if(busy)return;busy=true;lastLoad=Date.now();o.getJson('data.json?v='+Math.floor(Date.now()/3600000),8000).then(function(d){if(d.version===1&&d.cities){data=d;self.select()}}).catch(function(){lastLoad=Date.now()-3500000}).then(function(){busy=false})};
 setInterval(function(){if(Date.now()-lastLoad>=3600000)self.load()},60000);
 window.addEventListener('resize',self.updateSettings);
}
root.CameraTicker=CameraTicker;
if(typeof module!=='undefined')module.exports={norm:norm,cityFor:cityFor,messages:messages,randomIndex:randomIndex,pickMessage:pickMessage};
})(typeof window!=='undefined'?window:globalThis);
