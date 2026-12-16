'use strict';
function $(id){ return document.getElementById(id); }
function each(list,fn){ Array.prototype.forEach.call(list,fn); }
function el(tag,cls,txt){
  var e=document.createElement(tag);
  if(cls) e.className=cls;
  if(txt!=null) e.textContent=txt;
  return e;
}
function btn(txt,fn,cls){
  var e=el('button',cls,txt);
  e.type='button'; e.onclick=fn;
  return e;
}
function label(e,text){ e.title=text; e.setAttribute('aria-label',text); }
var icons={
  social:'M3 4h13v10H8l-5 4zm7 12h6l5 4V8h-3',
  television:'M3 6h18v13H3zM8 3l4 3 4-3M8 22h8',
  orbit:'<ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-35 12 12)"/><circle cx="12" cy="12" r="5"/><circle cx="20" cy="5" r="2"/>',
  telescope:'M3 10l15-7 3 6-15 7zM11 14l-4 8m5-9 5 9',
  robot:'M4 8h16v13H4zM12 8V3m-2 0h4M8 13h1m6 0h1M8 17h8M2 12v5m20-5v5',
  health:'M12 21S2 15 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13zM4 11h4l2-4 3 8 2-4h5',
  history:'M2 8l10-6 10 6zM4 10v9m5-9v9m6-9v9m5-9v9M2 22h20M3 19h18',
  positive:'<circle cx="12" cy="12" r="10"/><path d="M7 15q5 5 10 0M8 8v1m8-1v1"/>',
  law:'M12 3v18M4 6h16M4 6l-3 9h6zM20 6l-3 9h6zM7 21h10',
  spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5zM20 2v4m-2-2h4',

  leaf:'M20 3C8 2 3 8 5 15c2 6 12 6 15-12ZM3 21 15 9M9 15V9m0 6h6',
  tax:'<path d="M5 22V2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2zM9 15l6-6"/><circle cx="9.5" cy="9.4" r=".65"/><circle cx="14.5" cy="14.6" r=".65"/>',
  idea:'M9 18h6m-5 3.5h4M9 15c0-2-3.5-3.3-3.5-7.1a6.5 6.5 0 0 1 13 0C18.5 11.7 15 13 15 15zM12 15v-5l-2-2m2 2 2-2',
  mapPin:'<path d="M20 10c0 5.4-8 12-8 12s-8-6.6-8-12a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.85"/>',
  check:'m4.5 12 5 5L20 6.5',
  play:'<path fill="currentColor" stroke="none" d="M6 4.7Q6 2.4 8.1 3.6L21 11q1.6 1 0 2L8.1 20.4Q6 21.6 6 19z"/>',
  pause:'<path fill="currentColor" stroke="none" d="M4.6 4q0-1 1-1h3q1 0 1 1v16q0 1-1 1h-3q-1 0-1-1zm9.8 0q0-1 1-1h3q1 0 1 1v16q0 1-1 1h-3q-1 0-1-1z"/>',
  stop:'<rect x="4" y="4" width="16" height="16" rx="2" fill="currentColor" stroke="none"/>',
  settings:'<circle cx="12" cy="12" r="3.4"/><path d="m9.5 3.8.6-2h3.8l.6 2 2.1 1.3 2.2-.5 2 3.4-1.6 1.7v4.6l1.6 1.7-2 3.4-2.2-.5-2.1 1.3-.6 2h-3.8l-.6-2-2.1-1.3-2.2.5-2-3.4 1.6-1.7V9.7L3.2 8l2-3.4 2.2.5z"/>',
  expand:'M9 3H4Q3 3 3 4v5m12-6h5q1 0 1 1v5M3 15v5q0 1 1 1h5m12-6v5q0 1-1 1h-5',
  shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6',
  external:'M13 4h7v7m0-7L10 14m9 0v5q0 1-1 1H5q-1 0-1-1V6q0-1 1-1h5',
  sound:'M3 9h4l5-4v14l-5-4H3z M16 8.5a5 5 0 0 1 0 7m2.8-10a9 9 0 0 1 0 13',
  mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
  left:'M15 5l-7 7 7 7', right:'M9 5l7 7-7 7', up:'M5 15l7-7 7 7', close:'M5 5l14 14m0-14L5 19',
  radio:'<circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M7.5 7.6a6.3 6.3 0 0 0 0 8.8m9-8.8a6.3 6.3 0 0 1 0 8.8M4.7 4.8a10.2 10.2 0 0 0 0 14.4M19.3 4.8a10.2 10.2 0 0 1 0 14.4"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/>',
  star:'m12 2 3.05 6.4 7 1-5.06 4.94 1.2 7L12 18l-6.2 3.34 1.2-7L2 9.4l7-1z',
  refresh:'M21 4v6h-6m6 0a9 9 0 1 0-.3 5',
  image:'<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-4 3 2 5-5 6 6"/>',
  pl:'M4 22V3m0 1c6-5 10 5 17 0v11c-7 5-11-5-17 0',
  world:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.3" ry="10"/><path d="M2 12h20"/>',
  business:'M2 18l7-7 4.5 4.5L22 7M15 7h7v7',
  sport:'<circle cx="12" cy="12" r="10"/><path d="M12 7.8 16.1 11 14.5 16h-5l-1.6-5L12 7.8Zm0 0V4L8 2.9M12 4l4-1.1M7.9 11 4 9.5l-1.9 3.4M4 9.5l.5-4.1M16.1 11 20 9.5l1.9 3.4M20 9.5l-.5-4.1M9.5 16 7 19l1 2M7 19l-3.4-1.7M14.5 16l2.5 3-1 2m1-2 3.4-1.7"/>',
  tech:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3m14-8h3m-3 4h3m-3 4h3"/>',
  culture:'M3 11h18v8q0 2-2 2H5q-2 0-2-2zM3 11 2 6q0-1 1-1.2L20 1.5l1 5zM6 4.3l3.2 5.3M12 3.1l3.2 5.3',
  travel:'m3 21 3-5-4-4 1.5-1.5L9 13l4-4-5.5-6L9 1.5 17 5l2.5-2.5Q23 .6 22 4l-3 3 3.5 8L21 16.5l-6-5.6-4 4 2.5 5.6L12 22l-4-4z',
  moto:'M3 17v3h3v-3m12 0v3h3v-3M2 17v-6l2-1 2-6h12l2 6 2 1v6zM4 10h16M6 13h2m8 0h2'
};
function icon(key){
  var s=icons[key];
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(s[0]==='<'?s:'<path d="'+s+'"/>')+'</svg>';
}
each(document.querySelectorAll('[data-icon]'),function(node){node.innerHTML=icon(node.dataset.icon);});
var notifyTimer;
function notify(msg){
  $('toast').textContent=msg; $('toast').hidden=false;
  clearTimeout(notifyTimer); notifyTimer=setTimeout(function(){$('toast').hidden=true;},4200);
}
function stored(k,def){
  try{return JSON.parse(localStorage.getItem(k))||def;}catch(e){return def;}
}
function saveLocal(k,value,quiet){
  try{localStorage.setItem(k,JSON.stringify(value)); return true;}
  catch(e){if(!quiet)notify('Brak miejsca w pamięci. Zmiany będą działać do zamknięcia strony.'); return false;}
}
function secure(url){
  if(typeof url!=='string'||url.length>2048||!/^https:\/\//i.test(url))return '';
  var u=document.createElement('a'); u.href=url;
  if(u.protocol!=='https:'||u.username||u.password||!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname)||/\.(local|internal|localhost|test|invalid|lan|home)$/i.test(u.hostname))return '';
  return u.href;
}
function get(url,ms){
  return new Promise(function(ok,fail){
    var r=new XMLHttpRequest();
    r.open('GET',url,true);r.timeout=ms||8500;
    r.onload=function(){if(r.status===200&&r.responseText.length<2500000)ok(r.responseText);else fail();};
    r.onerror=r.onabort=r.ontimeout=function(){fail();}; r.send();
  });
}
function two(n){return n<10?'0'+n:String(n);}
function hm(d){return two(d.getHours())+':'+two(d.getMinutes());}
function stamp(t){
  var d=new Date(t);
  return (d.toDateString()===new Date().toDateString()?'':two(d.getDate())+'.'+two(d.getMonth()+1)+' · ')+hm(d);
}
