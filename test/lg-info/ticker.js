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
function messages(data,key,item,today){
 if(!key||!data.cities[key])return {places:[],events:[]};
 var c=data.cities[key], n=norm(item.name), places=[], events=[];
 var special=(c.objects||[]).filter(function(o){return o.match.some(function(m){return n.indexOf(norm(m))>=0})});
 (c.objects||[]).concat(c.facts||[]).forEach(function(f){if(f.text&&f.source!=='Opis kamery'&&!places.some(function(p){return p.text===f.text}))places.push({text:f.text,source:f.source})});
 var next=new Date(today+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+14);var limit=isNaN(next.getTime())?today:next.toISOString().slice(0,10);
 var eligible=(data.events||[]).filter(function(e){if(e.city!==key||e.municipal!==true)return false;if(e.kind==='culture_event')return e.start&&e.start<=limit&&(e.end||e.start)>=today;var day=new Date(today+'T12:00:00Z');day.setUTCDate(day.getUTCDate()-7);return e.published&&e.published>=day.toISOString().slice(0,10)&&e.published<=today});
 var cultural=eligible.filter(function(e){return e.kind==='culture_event'}), announcements=eligible.filter(function(e){return e.kind==='culture_news'});
 (cultural.length?cultural:announcements.length?announcements:eligible).forEach(function(e){var label=e.kind==='culture_event'?dateLabel(e.start)+(e.end&&e.end!==e.start?'–'+dateLabel(e.end):''):dateLabel(e.published);events.push({text:label+' – '+e.title,source:e.source})});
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
