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
 special.concat(c.facts||[]).forEach(function(f){if(f.text)places.push({text:f.text,source:f.source})});
 if(!places.length&&typeof c.lat==='number'&&typeof c.lon==='number'){var country=c.country||'';try{if(country&&typeof Intl.DisplayNames==='function')country=new Intl.DisplayNames(['pl'],{type:'region'}).of(country)}catch(e){} places.push({text:'Położenie geograficzne: '+(country?country+' • ':'')+Math.abs(c.lat).toFixed(2)+'°'+(c.lat<0?'S':'N')+', '+Math.abs(c.lon).toFixed(2)+'°'+(c.lon<0?'W':'E')+'. Opis turystyczny w przygotowaniu.',source:'Baza lokalizacji'})}
 var next=new Date(today+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+14);var limit=isNaN(next.getTime())?today:next.toISOString().slice(0,10);
 (data.events||[]).filter(function(e){return e.city===key&&e.start&&e.end&&e.end>=today&&e.start<=limit}).sort(function(a,b){return a.start.localeCompare(b.start)}).forEach(function(e){
  var when=e.start===e.end?dateLabel(e.start):dateLabel(e.start)+'–'+dateLabel(e.end);
  events.push({text:when+(e.time?' • '+e.time:'')+' – '+e.title+(e.venue?' • '+e.venue:''),source:e.source});
 });
 return {places:places,events:events};
}
function CameraTicker(o){
 var self=this,data=o.seed||null,items={places:[],events:[]},pi=0,ei=0,timer=null,key='',lastLoad=0,busy=false,hasCamera=false;
 function hide(){o.element.hidden=true;o.stage.classList.remove('withTicker');var w=document.getElementById('weather');if(w&&o.settings.position>=2)w.style.bottom='3%'}
 function render(){
  if(!hasCamera||!o.settings.tickerEnabled){hide();return}
  var a=items.places.length?items.places[pi%items.places.length]:{text:key?'Brak opisu turystycznego w bazie.':'Nie ustalono jeszcze lokalizacji tej kamery.',source:''};
  var e=items.events.length?items.events[ei%items.events.length]:{text:key?'Brak najbliższych wydarzeń w dostępnej bazie.':'Wydarzenia dostępne po ustaleniu lokalizacji.',source:''};
  o.placeText.textContent=a.text;o.placeSource.textContent=a.source||'';o.eventText.textContent=e.text;o.eventSource.textContent=e.source||'';
  o.element.hidden=false;o.stage.classList.add('withTicker');
  var off=(o.element.offsetHeight||80)+Math.round(o.stage.clientHeight*.03);o.stage.style.setProperty('--ticker-bottom',off+'px');
  var w=document.getElementById('weather');if(w&&o.settings.position>=2)w.style.bottom=off+'px';
 }
 function arm(){clearInterval(timer);if(!key||!o.settings.tickerEnabled)return;timer=setInterval(function(){
  var item=o.selected();if(data&&item)items=messages(data,key,item,localDay());pi++;ei++;render()
 },Math.max(10,Number(o.settings.tickerTime)||20)*1000)}
 self.select=function(){var item=o.selected(),loc=item&&o.location(item);hasCamera=!!item&&item.group!=='TV'&&item.group!=='Telewizja Polska';key=cityFor(data,item,loc);items=data&&item?messages(data,key,item,localDay()):{places:[],events:[]};if(!key&&loc&&hasCamera){items.places=[{text:'Położenie geograficzne: '+loc.name+' • '+Math.abs(loc.lat).toFixed(2)+'°, '+Math.abs(loc.lon).toFixed(2)+'°. Opis w przygotowaniu.',source:'Baza lokalizacji'}]}pi=0;ei=0;render();arm()};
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
if(typeof module!=='undefined')module.exports={norm:norm,cityFor:cityFor,messages:messages};
})(typeof window!=='undefined'?window:globalThis);
