'use strict';
var Radio=(function(){
  var localKey='lg-news.audio.1',info=stored(localKey,{}),library=[],stars=[],station,mode='list';
  var sound=$('sound'),state='off',timeout,ticket=0,searchTicket=0,world=false,remote=[],querying=false;
  function clean(r){
    var url=secure(r.url_resolved||r.url);
    if(!url||Number(r.hls)||/\.m3u8?(?:[?#]|$)/i.test(url)||(r.codec&&!/^mp3$/i.test(r.codec)))return null;
    return {name:String(r.name||'Radio').replace(/\s*\[https?:.*$/,'').trim().slice(0,80)||'Radio',url:url,genre:String(r.genre||[r.countrycode,r.tags].filter(Boolean).join(' • ')||'MP3').slice(0,65)};
  }
  function position(list,url){
    for(var i=0;i<list.length;i++)if(list[i].url===url)return i;
    return -1;
  }
  function merge(list,entries){
    if(!Array.isArray(entries))return;
    entries.forEach(function(r){
      if(!r||list.length>=300)return;
      var item=clean(r);
      if(item&&position(list,item.url)<0)list.push(item);
    });
  }
  merge(library,[
    {name:'RMF FM',genre:'PL • pop',url:'https://rs101-krk.rmfstream.pl/rmf_fm'},
    {name:'Radio ZET',genre:'PL • pop',url:'https://r.dcs.redcdn.pl/sc/o2/Eurozet/live/audio.livx?audio=5'},
    {name:'Radio Nowy Świat',genre:'PL • muzyka, publicystyka',url:'https://stream.nowyswiat.online/mp3'},
    {name:'Radio ESKA',genre:'PL • pop',url:'https://waw.ic.smcdn.pl/2380-1.mp3'},
    {name:'Radio Złote Przeboje',genre:'PL • przeboje',url:'https://radiostream.pl/tuba8904-1.mp3'},
    {name:'RMF Classic',genre:'PL • muzyka filmowa',url:'https://rs203-krk.rmfstream.pl/rmf_classic'},
    {name:'TOK FM',genre:'PL • informacje',url:'https://radiostream.pl/tuba10-2.mp3'},
    {name:'FIP',genre:'FR • muzyka różnorodna',url:'https://icecast.radiofrance.fr/fip-midfi.mp3?id=openapi'}
  ]);
  merge(stars,info.stars);
  merge(library,stored('lgCamerasInfoPilot',{}).radioStations);
  station=info.station&&clean(info.station)||library[0];
  var catalog='https://mariuszmjm.github.io/M3U8-TV-KAMERA-POLSKA/test/lg-info/radio-verified.json';
  function loadLG(){
    if(loadLG.called)return;
    loadLG.called=true;
    get(catalog).then(function(s){
      merge(library,JSON.parse(s).stations);
      if(mode==='list'&&modal==='radio'&&!querying&&!remote.length&&!$('results').contains(document.activeElement))draw();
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
    $('playerStatus').textContent=({waiting:'Łączenie… ',playing:'Teraz gra • ',off:'Wybrano • ',error:'Błąd odtwarzania • '})[state]+station.name;
    ['play','radioPlay'].forEach(function(id){
      $(id).innerHTML=icon(active()?'stop':'play');
      label($(id),(active()?'Zatrzymaj ':'Włącz ')+station.name);
    });
    each($('results').children,function(row){
      if(!row.dataset.url)return;
      var on=active()&&station.url===row.dataset.url;
      row.firstChild.classList.toggle('current',on);
      row.firstChild.firstChild.innerHTML=icon(on?'stop':'play');
      label(row.firstChild,(on?'Zatrzymaj ':'Słuchaj ')+row.dataset.name);
    });
  }
  function stop(){
    ++ticket;clearTimeout(timeout);sound.onerror=sound.onplaying=null;
    sound.pause();sound.removeAttribute('src');sound.load();
    state='off';reflect();
  }
  function play(r){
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
  function fold(s){return String(s).toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
  function draw(){
    var query=fold($('search').value.trim()),list=[],box=$('results');
    box.textContent='';
    if(mode==='stars')merge(list,stars);
    else{
      merge(list,library.filter(function(r){return !query||fold(r.name+' '+r.genre).indexOf(query)>=0;}));
      merge(list,remote);
      list.sort(function(a,b){return Number(b.genre.slice(0,2)==='PL')-Number(a.genre.slice(0,2)==='PL');});
      $('resultsLabel').textContent=querying?'Szukam w Radio Browser…':('Stacje: '+list.length+'  •  '+(remote.length?'Radio Browser i katalog LG':'Katalog LG i własne stacje'));
    }
    if(!list.length)box.appendChild(el('p','',mode==='stars'?'Wybierz gwiazdkę obok stacji, aby dodać ją do ulubionych.':querying?'Wyszukiwanie…':'Brak wyników. Zmień nazwę lub zakres wyszukiwania.'));
    list.forEach(function(r){
      var row=el('div','result'),choose=btn('',function(){play(r);}),favorite=btn('',function(){
        var k=position(stars,r.url);
        if(k>=0)stars.splice(k,1);
        else if(stars.length<300)stars.push(r);
        else return notify('Osiągnięto limit 300 ulubionych stacji.');
        persist();mark();
        if(mode==='stars'){
          var next=row.nextElementSibling||row.previousElementSibling;
          if(next){row.remove();next.lastChild.focus();}
          else{draw();document.querySelector('[data-tab="stars"]').focus();}
        }
      });
      function mark(){
        var saved=position(stars,r.url)>=0;
        favorite.classList.toggle('favorite',saved);
        label(favorite,(saved?'Usuń z ulubionych • ':'Dodaj do ulubionych • ')+r.name);
      }
      favorite.innerHTML=icon('star');mark();
      row.dataset.url=r.url;row.dataset.name=r.name;
      choose.appendChild(el('i'));choose.appendChild(el('span','',r.name));choose.appendChild(el('small','',r.genre));
      row.appendChild(choose);row.appendChild(favorite);box.appendChild(row);
    });
    reflect();
  }
  function search(){
    var q=$('search').value.trim(),run=++searchTicket;
    querying=true;remote=[];draw();
    var tail='/json/stations/search?hidebroken=true&codec=MP3&order=clickcount&reverse=true&limit=100'+
      (world?'':'&countrycode=PL')+(q?'&name='+encodeURIComponent(q):'');
    function server(name){return get('https://'+name+'.api.radio-browser.info'+tail,6500).then(function(s){
      var list=JSON.parse(s);if(!Array.isArray(list))throw Error();return list;
    });}
    server('de1').catch(function(){return server('at1');}).then(function(list){
      if(run!==searchTicket)return;
      merge(remote,list);querying=false;draw();
      if(!remote.length)$('resultsLabel').textContent='Brak dodatkowych wyników MP3 w Radio Browser.';
    }).catch(function(){
      if(run!==searchTicket)return;
      querying=false;draw();$('resultsLabel').textContent='Radio Browser jest niedostępny. Pokazuję lokalne wyniki.';
    });
  }
  $('country').onclick=function(){world=!world;this.textContent=world?'Cały świat':'Polska';search();};
  $('searchForm').onsubmit=function(e){e.preventDefault();search();};
  $('search').oninput=function(){searchTicket++;remote=[];querying=false;draw();};
  function tab(name){
    mode=name;searchTicket++;querying=false;
    each($('radio').querySelectorAll('[data-tab]'),function(b){b.classList.toggle('active',b.dataset.tab===name);});
    $('searchBox').hidden=name!=='list';$('results').hidden=name==='import';$('import').hidden=name!=='import';
    $('results').parentNode.scrollTop=0;draw();
  }
  $('addStations').onclick=function(){
    var raw=$('customUrl').value.trim(),entries;
    try{
      entries=secure(raw)?[{url:raw,name:$('customName').value.trim()||'Moje radio'}]:JSON.parse(raw).stations;
      if(!Array.isArray(entries)||!entries.length)throw Error();
    }catch(e){$('importStatus').textContent='Podaj adres HTTPS lub poprawny JSON z polem stations.';return;}
    var before=stars.length;merge(stars,entries);persist();
    $('importStatus').textContent='Dodano do ulubionych: '+(stars.length-before)+'. Pominięto duplikaty lub nieobsługiwane wpisy: '+(entries.length-stars.length+before)+'.';
    if(stars.length>before){$('customName').value='';$('customUrl').value='';}
  };
  $('loadJson').onclick=function(){$('radioFile').click();};
  $('radioFile').onchange=function(){
    var file=this.files[0];if(!file)return;this.value='';
    if(file.size>600000)return notify('Plik jest za duży. Limit wynosi 600 kB.');
    var reader=new FileReader();
    reader.onload=function(){$('customUrl').value=reader.result;$('addStations').focus();};
    reader.onerror=function(){notify('Nie udało się odczytać pliku.');};reader.readAsText(file);
  };
  each($('radio').querySelectorAll('[data-tab]'),function(b){b.onclick=function(){tab(b.dataset.tab);};});
  function open(){
    $('search').value='';remote=[];tab('list');
    openDialog('radio','Radio Finder','radio');loadLG();
    document.querySelector('[data-tab="list"]').focus();
  }
  [32,68,100,55,78,43,23].forEach(function(h,k){
    var w=el('span');w.style.height=h*.013+'em';w.style.animationDelay=-k*.22+'s';$('wave').appendChild(w);
  });
  $('play').onclick=$('radioPlay').onclick=toggle;
  $('finder').onclick=$('station').onclick=open;
  reflect();
  return {open:open,toggle:toggle};
})();
