(function(root){
'use strict';
function norm(s){s=String(s||'').toLowerCase();if(s.normalize)s=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');return s.replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim()}
function cityFor(data,item,location){
 if(!item||!data)return '';
 var n=norm(item.name), loc=norm(location&&location.name), cc=location&&location.country;
 var names=Object.keys(data.cities);
 for(var i=0;i<names.length;i++){
  var k=names[i], c=data.cities[k];
  if(c.aliases.some(function(a){var v=norm(a);return loc===v||loc.indexOf(v+' ')===0})&&(!cc||cc===c.country))return k;
 }
 for(var j=0;j<names.length;j++){
  var key=names[j],city=data.cities[key];
  if(city.country==='CZ'&&item.group!=='Miasta ze świata'&&item.group!=='TEST')continue;
  if(city.aliases.some(function(a){var v=norm(a);return n===v||n.indexOf(v+' ')===0}))return key;
 }
 return '';
}
function localDay(){var d=new Date();try{return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}catch(e){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}}
function dateLabel(s){return s.slice(8,10)+'.'+s.slice(5,7)}
function messages(data,key,item,mode,today){
 if(!key||mode==='off'||!data.cities[key])return [];
 var c=data.cities[key], out=[], n=norm(item.name), facts=[];
 var special=(c.objects||[]).filter(function(o){return o.match.some(function(m){return n.indexOf(norm(m))>=0})});
 var events=(data.events||[]).filter(function(e){return e.city===key&&e.start&&e.end&&e.end>=today}).sort(function(a,b){return a.start.localeCompare(b.start)});
 if(mode!=='events'){
  special.forEach(function(o){facts.push({label:'MIEJSCE • '+c.name,text:o.text,source:o.source})});
  (c.facts||[]).forEach(function(f){facts.push({label:'O MIEJSCU • '+c.name,text:f.text,source:f.source})});
 }
 if(mode!=='places')events.forEach(function(e){
  var when=e.start===e.end?dateLabel(e.start):dateLabel(e.start)+'–'+dateLabel(e.end);
  out.push({label:'WYDARZENIA • '+c.name,text:when+(e.time?' • '+e.time:'')+' – '+e.title+(e.venue?' • '+e.venue:''),source:e.source});
 });
 return special.length&&mode==='auto'?facts.slice(0,special.length).concat(out,facts.slice(special.length)):out.concat(facts);
}
function CameraTicker(o){
 var self=this, data=null, items=[], index=0, timer=null, key='', lastLoad=0,busy=false;
 function hide(){o.element.hidden=true;o.stage.classList.remove('withTicker');var w=document.getElementById('weather');if(w&&o.settings.position>=2)w.style.bottom='3%'}
 function render(){
  if(!items.length||o.settings.tickerMode==='off'){hide();return}
  var a=items[index%items.length];o.label.textContent=a.label;o.text.textContent=a.text;o.source.textContent=a.source||'';o.element.hidden=false;o.stage.classList.add('withTicker');
  var off=(o.element.offsetHeight||48)+Math.round(o.stage.clientHeight*.03);o.stage.style.setProperty('--ticker-bottom',off+'px');
  var w=document.getElementById('weather');if(w&&o.settings.position>=2)w.style.bottom=off+'px';
 }
 function arm(){clearInterval(timer);timer=setInterval(function(){index++;render()},Math.max(10,Number(o.settings.tickerTime)||20)*1000)}
 self.select=function(){var item=o.selected();key=cityFor(data,item,item&&o.location(item));items=data&&item?messages(data,key,item,o.settings.tickerMode,localDay()):[];index=0;render();arm()};
 self.updateSettings=function(){o.element.style.minHeight=(Number(o.settings.tickerSize)||6)+'%';o.element.style.background='rgba(8,24,38,'+(Number(o.settings.tickerOpacity)||85)/100+')';o.element.style.fontSize=({4:'1.15vw',6:'1.35vw',8:'1.65vw',10:'1.95vw'}[o.settings.tickerSize]||'1.35vw');o.element.style.fontSize='max(14px,'+o.element.style.fontSize+')';render()};
 self.repositionWeather=function(w,pos){if(pos>=2&&!o.element.hidden)w.style.bottom=((o.element.offsetHeight||48)+Math.round(o.stage.clientHeight*.03))+'px'};
 self.load=function(){if(busy)return;busy=true;fetch('data.json?v='+Math.floor(Date.now()/3600000),{cache:'no-store'}).then(function(r){if(!r.ok)throw Error(r.status);return r.json()}).then(function(d){if(d.version===1&&d.cities){data=d;self.select()}}).catch(function(){}).then(function(){busy=false});lastLoad=Date.now()};
 setInterval(function(){if(Date.now()-lastLoad>=3600000)self.load()},60000);
 window.addEventListener('resize',render);
}
root.CameraTicker=CameraTicker;
if(typeof module!=='undefined')module.exports={norm:norm,cityFor:cityFor,messages:messages};
})(typeof window!=='undefined'?window:globalThis);
