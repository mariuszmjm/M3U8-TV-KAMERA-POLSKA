'use strict';
var Radio=(function(){
  var localKey='lg-news.audio.1',info=stored(localKey,{}),cat=window.LGRadioCatalog;
  var sound=$('sound'),state='off',timeout,ticket=0,library=[],finder;
  var stars=cat.merge([],info.stars),station=cat.station(info.station);
  if(!station||!station.https||(window.LGRadioSmart&&!LGRadioSmart.allowed(station)))station=cat.station({name:'RMF FM',genre:'PL • pop',url:'https://rs101-krk.rmfstream.pl/rmf_fm'});
  function loadLG(){
    if(library.length)return;
    get('../lg-info/radio-verified.json').then(function(s){
      library=cat.merge([],JSON.parse(s).stations);finder.refresh()
    }).catch(function(){});
  }
  function persist(){saveLocal(localKey,{station:station,stars:stars,level:+$('level').value});}
  function volume(){
    var v=+$('level').value/100;
    sound.volume=v;sound.muted=!v;
    $('level').style.setProperty('--p',String(v*100)+'%');
    $('mute').innerHTML=icon(v?'sound':'mute');
    label($('mute'),v?'Wycisz radio':'Włącz dźwięk');
  }
  $('level').value=typeof info.level==='number'?info.level:65;
  $('level').oninput=volume;
  $('level').onchange=persist;
  $('mute').onclick=function(){
    var slider=$('level');
    if(+slider.value){slider.dataset.last=slider.value;slider.value=0;}
    else slider.value=slider.dataset.last||65;
    volume();persist();
  };
  volume();
  function active(){return state==='playing'||state==='waiting';}
  function reflect(){
    $('stationName').textContent=station.name;
    $('player').classList.toggle('playing',state==='playing');
    $('play').innerHTML=icon(active()?'stop':'play');
    label($('play'),(active()?'Zatrzymaj ':'Włącz ')+station.name);
    if(finder)finder.status();
  }
  function stop(){
    ++ticket;clearTimeout(timeout);sound.onerror=sound.onplaying=null;
    sound.pause();sound.removeAttribute('src');sound.load();
    state='off';reflect();
  }
  function play(r){
    if(!r||!cat.valid(r.url)||(window.LGRadioSmart&&!LGRadioSmart.allowed(r))||(finder&&!finder.allows(r))){notify('Stacja niedostępna w wybranym katalogu.');return;}
    if(station.url===r.url&&active()){stop();return;}
    stop();station=r;persist();state='waiting';reflect();
    var run=ticket;
    function error(){
      if(ticket!==run)return;
      stop();state='error';reflect();
      notify('Stacja '+station.name+' jest niedostępna. Wybierz inną w Radio Finder.');
    }
    sound.onerror=error;
    sound.onplaying=function(){if(run!==ticket)return;clearTimeout(timeout);state='playing';reflect();};
    sound.onended=function(){if(run===ticket)stop();};
    timeout=setTimeout(error,18000);
    sound.src=r.url;
    try{var p=sound.play();if(p&&p.catch)p.catch(error);}catch(e){error();}
  }
  function toggle(){play(station);}
  function status(){return ({waiting:'Łączenie… ',playing:'Teraz gra • ',off:'Wybrano • ',error:'Błąd odtwarzania • '})[state]+station.name}
  finder=window.LGRadioFinder({
    own:function(){return stored('lgCamerasInfoPilot',{}).radioStations||[]},
    shared:function(){return stored('lgCamerasInfoPilot',{}).radioStars||[]},
    presets:function(){return library},stars:stars,maxStars:300,saveStars:function(rows){stars=rows;persist()},
    level:function(){return +$('level').value},
    volume:function(dir){$('level').value=+$('level').value+5*dir;volume();persist()},
    state:function(){return {text:status(),active:active(),playing:state==='playing',last:station,url:station.url}},
    play:play,stop:stop,close:function(){closeDialog()}
  });
  function open(){
    openDialog('radio','Radio Finder','radio');finder.open();loadLG()
  }
  [32,68,100,55,78,43,23].forEach(function(h,k){
    var w=el('span');w.style.height=h*.013+'em';w.style.animationDelay=-k*.22+'s';$('wave').appendChild(w);
  });
  $('play').onclick=toggle;
  $('finder').onclick=$('station').onclick=open;
  reflect();
  return {open:open,toggle:toggle,close:finder.close,keys:finder.keys,step:finder.step};
})();
