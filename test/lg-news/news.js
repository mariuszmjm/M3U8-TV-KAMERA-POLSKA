'use strict';
// A direct CORS-enabled RSS feed or a public JSON conversion for publishers
// that do not offer cross-origin XML. Only the publisher's article links pass.
function feed(source,host,path,convert){
  var url='https://'+host+path;
  return {source:source,domain:host.replace(/^www\./,''),url:convert?'https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(url):url,json:!!convert};
}
function wp(name,sub){return feed(name,sub+'.wp.pl','/rss.xml');}
function polsat(scope){return feed('Polsat News','www.polsatnews.pl','/rss/'+scope+'.xml',true);}
function rmf(path){return feed('RMF24','www.rmf24.pl',path+'/feed',true);}
function interia(name,sub,path){return feed(name,sub+'.interia.pl',path||'/feed',true);}
function dgp(){var src=feed('Dziennik Gazeta Prawna','www.gazetaprawna.pl','/.feed',true);src.allowSubdomains=true;src.taxOnly=true;return src;}
function natureFeed(name,host,path,filtered){
  var src=feed(name,host,path,true);
  src.natureOnly=!!filtered;
  return src;
}

// New thematic feeds use publisher headlines and direct links; narrow broad feeds by subject.
function themeFeed(name,host,path,pattern){
  var src=feed(name,host,path,true);src.theme=pattern||'';src.titleOnly=true;return src;
}
var categories=[
  {name:'Polska',icon:'pl',feeds:[polsat('polska'),wp('WP Wiadomości','wiadomosci'),interia('Interia Wydarzenia','wydarzenia','/kraj/feed'),rmf('/fakty/polska'),feed('Onet Wiadomości','wiadomosci.onet.pl','/.feed',true)]},
  {name:'Świat',icon:'world',feeds:[{source:'Deutsche Welle',domain:'dw.com',url:'https://rss.dw.com/rdf/rss-pol-all'},polsat('swiat'),rmf('/fakty/swiat')]},
  {name:'Biznes',icon:'business',feeds:[feed('Money.pl','www.money.pl','/rss/rss.xml'),polsat('biznes'),interia('Interia Biznes','biznes'),feed('Bankier.pl','www.bankier.pl','/rss/wiadomosci.xml',true),rmf('/ekonomia')]},
  {name:'Sport',icon:'sport',feeds:[feed('Polsat Sport','www.polsatsport.pl','/rss/wszystkie.xml',true),feed('Sportowy24','sportowy24.pl','/rss/'),interia('Interia Sport','sport'),rmf('/sport')]},
  {name:'Technologie',icon:'tech',feeds:[feed('WP Tech','tech.wp.pl','/rss/aktualnosci'),feed('CHIP','www.chip.pl','/feed',true),polsat('technologie'),interia('Geekweek','geekweek')]},
  {name:'Kultura',icon:'culture',feeds:[wp('WP Kultura','kultura'),polsat('kultura'),rmf('/kultura')]},
  {name:'Podróże',icon:'travel',feeds:[wp('WP Turystyka','turystyka'),feed('WP Turystyka','turystyka.wp.pl','/rss.xml',true),feed('Podróże bez ości','podrozebezosci.pl','/feed/',true)]},
  {name:'Moto',icon:'moto',feeds:[wp('WP Moto','moto'),feed('Autokult','autokult.pl','/rss.xml'),interia('Interia Motoryzacja','motoryzacja')]},
  {name:'Podatki',icon:'tax',feeds:[feed('Prawo.pl','www.prawo.pl','/rss/podatki.xml',true),wpPosts('PIT.pl','www.pit.pl'),feed('Infor','ksiegowosc.infor.pl','/.feed',true),dgp(),feed('ZUS','www.zus.pl','/o-zus/aktualnosci/-/asset_publisher/aktualnosci/rss',true),feed('ZUS – wyjaśnienia','www.zus.pl','/baza-wiedzy/biezace-wyjasnienia-komorek-merytorycznych/-/asset_publisher/biezace-wyjasnienia-komorek-merytorycznych/rss',true)]},
  {name:'Ciekawostki',icon:'idea',feeds:[feed('Focus','www.focus.pl','/feed/nauka',true),feed('Nauka w Polsce','naukawpolsce.pl','/rss.xml',true),rmf('/nauka'),feed('Kopalnia Wiedzy','kopalniawiedzy.pl','/rss.xml',true)]},
  {name:'Regionalne',icon:'mapPin',feeds:[]},
  {name:'Natura',icon:'leaf',feeds:[natureFeed('Zielony Ogródek','zielonyogrodek.pl','/atom.xml',true),natureFeed('Deccoria','deccoria.pl','/feed',true),natureFeed('Lasy Państwowe','www.lasy.gov.pl','/rss.xml',true),natureFeed('Ogród – Dziennik.pl','ogrod.dziennik.pl','/.feed',false),natureFeed('National Geographic Polska','www.national-geographic.pl','/rss',true),natureFeed('PTOP Salamandra','www.salamandra.org.pl','/feed/',true)]},
  {name:'Media społecznościowe',icon:'social',feeds:[themeFeed('Wirtualne Media','www.wirtualnemedia.pl','/rss/aktualnosci','facebook|instagram|tiktok|youtube|social media|społecznościow|threads|reddit|influencer|linkedin|bluesky|snapchat'),themeFeed('CHIP','www.chip.pl','/feed','facebook|instagram|tiktok|youtube|społecznościow|threads|reddit|bluesky')]},
  {name:'Media i IPTV',icon:'television',feeds:[themeFeed('SAT Kurier','satkurier.pl','/rssfeed'),themeFeed('Wirtualne Media','www.wirtualnemedia.pl','/rss/aktualnosci','telewiz|iptv|streaming|kanał|platform|radio|vod|satelit|dvb')]},
  {name:'Nie z tej ziemi',icon:'orbit',feeds:[themeFeed('Kopalnia Wiedzy','kopalniawiedzy.pl','/rss.xml','tajemnic|zagadk|niezwyk|niewyjaśn|anomali|ufo|uap|nietypow'),themeFeed('Nauka w Polsce','naukawpolsce.pl','/all/rss.xml','tajemnic|zagadk|niezwyk|niewyjaśn|anomali|nietypow')]},
  {name:'Nauka i kosmos',icon:'telescope',feeds:[themeFeed('Nauka w Polsce','naukawpolsce.pl','/kosmos/rss.xml'),themeFeed('Kopalnia Wiedzy','kopalniawiedzy.pl','/rss.xml'),themeFeed('POLSA','polsa.gov.pl','/feed/')]},
  {name:'Świat jutra',icon:'robot',feeds:[themeFeed('CHIP','www.chip.pl','/feed','sztuczn|robot|kwant|fuzj|wodor|autonomicz|\\bai\\b|przyszłoś'),themeFeed('Nauka w Polsce','naukawpolsce.pl','/all/rss.xml','sztuczn|robot|kwant|fuzj|wodor|autonomicz|\\bai\\b|innowac')]},
  {name:'Zdrowie i życie',icon:'health',feeds:[themeFeed('Nauka w Polsce','naukawpolsce.pl','/zdrowie/rss.xml'),themeFeed('Kopalnia Wiedzy','kopalniawiedzy.pl','/rss.xml','zdrow|medyc|chorob|pacjent|szczep|terapi|sen|lecz|żywien')]},
  {name:'Historia i tajemnice',icon:'history',feeds:[themeFeed('Nauka w Polsce','naukawpolsce.pl','/historia/rss.xml'),themeFeed('Kopalnia Wiedzy','kopalniawiedzy.pl','/rss.xml','archeolog|histori|wykopalisk|starożyt|średniowiecz|zabyt')]},
  {name:'Dobre wiadomości',icon:'positive',feeds:[themeFeed('Nauka w Polsce','naukawpolsce.pl','/konkursy/rss.xml','nagrod|laureat|wyróżnien|sukces'),themeFeed('RMF24','www.rmf24.pl','/fakty/polska/feed','uratowan|uratowali|wolontari|odznaczon|sukces|pomogli|nagrodzon')]},
  {name:'Prawo i społeczeństwo',icon:'law',feeds:[themeFeed('Nauka w Polsce – prawo','naukawpolsce.pl','/prawo/rss.xml'),themeFeed('ZUS','www.zus.pl','/o-zus/aktualnosci/-/asset_publisher/aktualnosci/rss'),themeFeed('RMF24','www.rmf24.pl','/fakty/polska/feed','prawo pracy|kodeks|ustaw|orzeczeni|emerytur|świadczen')]},
  {name:'Inspiracje',icon:'spark',feeds:[themeFeed('Nauka w Polsce','naukawpolsce.pl','/innowacje/rss.xml'),themeFeed('CHIP','www.chip.pl','/feed','wynalaz|innowac|prototyp|pomysł|rozwiązani')]
  }
];
// Keep the numeric identifiers of existing topics unchanged in storage.
var topicGroups=[{name:'Wiadomości ogólne',ids:[0,1,10,2,8,20]},{name:'Cywilizacja i przyszłość',ids:[4,15,16,12,13]},{name:'Odkrywanie świata',ids:[11,6,9,14,18]},{name:'Życie i zainteresowania',ids:[3,7,5,17,19,21]}];
var topicOrder=[0,1,2,REGIONAL,3,8,9,11,4,5,6,7,12,13,14,15,16,17,18,19,20,21];
function plain(s,limit){
  var raw=String(s||'').slice(0,8000).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  var box=el('textarea');
  for(var i=0;i<2&&raw.indexOf('&')>=0;i++){
    box.innerHTML=raw.replace(/</g,'&lt;'); raw=box.value;
  }
  return raw.length>limit?raw.slice(0,limit-1).replace(/\s+\S*$/,'')+'…':raw;
}
// Longer reading lead only from content actually supplied by the feed.
function readingLead(description,content,title){
  var short=plain(description,1000).replace(/\s*\[…\]$/,'…');
  var rich=plain(String(content||'').replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' '),1200);
  if(!rich||rich===title||rich.length<=short.length+40)return short;
  // Do not concatenate repeated leads or invent missing details.
  var normalizedShort=short.replace(/[.…\s]+$/,'').toLowerCase();
  if(normalizedShort&&rich.toLowerCase().indexOf(normalizedShort)===0)return rich;
  return rich.length>=short.length+100?rich:short;
}
function newsItems(raw,src){
  var rows=[],list=[],seen={};
  if(src.wordpress){
    var posts=JSON.parse(raw);
    if(!Array.isArray(posts))return [];
    posts.forEach(function(post){
      if(!post.title||!post.date_gmt||!post.excerpt||post.excerpt.protected)return;
      rows.push({title:post.title.rendered,link:post.link,description:post.excerpt.rendered,pubDate:post.date_gmt+'Z'});
    });
  }else if(src.json){
    var obj=JSON.parse(raw);
    if(obj.status==='ok'&&Array.isArray(obj.items)) rows=obj.items;
  }else{
    var xml=new DOMParser().parseFromString(raw,'application/xml');
    each(xml.getElementsByTagName('item'),function(item){
      function field(key){var n=item.getElementsByTagName(key)[0];return n?n.textContent.trim():'';}
      rows.push({title:field('title'),link:field('link'),description:field('description'),content:field('content:encoded')||field('content'),pubDate:field('pubDate')||field('dc:date')});
    });
  }
  rows.forEach(function(a){
    var date=String(a.pubDate||'');
    if(src.json&&/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(date))date=date.replace(' ','T')+'Z';
    var t=Date.parse(date);
    var link=secure(a.link),host=link.split('/')[2],title=plain(a.title,250);
    if(!title||!link||!freshTime(t)||seen[title]||!(host===src.domain||host==='www.'+src.domain||(src.allowSubdomains&&host&&host.slice(-(src.domain.length+1))==='.'+src.domain)))return;
    if(/materiał (sponsorowany|partnera)|lokowanie produktu|kupon bukmacherski/i.test(title)) return;
    if(src.source==='WP Wiadomości'&&!/polsk|premier|minister|tusk|sejm|senat|wojewód|gmin[iyae]|powiecie|policja|warszaw|krakow|wrocław|poznań|gdańsk|złotych|łód[zź]|lubli[nń]|szczecin/i.test(title+' '+a.description))return;
    if(src.source==='PIT.pl'&&!/fiskus|podatk|podat[eę]|skarb[oó]|danin|rozlicze|ulgi|ulga|\b(vat|pit|cit|pcc|ksef)\b/i.test(title+' '+a.description))return;
    if(src.taxOnly&&!/podat|fiskus|skarb[oó]|ksi[eę]g|rachunk|sk[łl]adk|zasi[łl]|emerytur|wynagrodze|kodeks pracy|prawo pracy|urlop|ksef|\b(vat|pit|cit|pcc|zus|ppk|kadr)\b/i.test(title+' '+a.description))return;
    if(src.natureOnly){
      var natureText=title+' '+plain(a.description,550);
      if(!/przyrod|las(?:y|u|ach|em|ów|ek|ie|\b)|leśn|drzew|krzew|ogr[oó]d|ogrod|warzyw|roślin|roslin|zio[łl]|zielar|kompost|gleb|bioróżnorod|ptak|zwierz|ssak|owad|pszczo|grzyb|nasion|kwiat|sadzeni|upraw|ekosystem|rezerwat|park narod|natur|ekolog|zrównoważ|ściółk|łąk|balkon|parapet/i.test(natureText))return;
    }
    if(src.natureOnly||src.source==='Ogród – Dziennik.pl'){
      if(/nabór|rekrutacj|przetarg|zamówieni[ae]|oferta pracy|black friday|promocj|kupimy|cudown[ay]|detoks|oczyszczanie organizmu|zamiast lek[óo]w|leczy raka|wyleczy|odchudza/i.test(title))return;
    }
    if(src.theme&&!new RegExp(src.theme,'i').test(title+' '+plain(a.description,550)))return;
    if(src.titleOnly||src.source==='Nauka w Polsce'){a.description='';a.content='';}
    seen[title]=true;
    var desc=plain(a.description,1000).replace(/\s*\[…\]$/,'…');
    var detail=readingLead(a.description,a.content||a['content:encoded'],title);
    list.push({title:title,source:src.source,t:t,link:link,desc:desc,detail:detail});
  });
  return list.sort(function(a,b){return b.t-a.t;}).slice(0,18);
}
function freshTime(t){return t> Date.now()-7*86400000&&t<Date.now()+300000;}
var News=(function(){
  var cache=stored('lg-news.feeds.1',{}),lastRead=0,refreshing=false,fresh=0,complete=false,refreshAgain=false;
  function rows(n){
    if(typeof IntlNews!=='undefined'&&!IntlNews.nativeMode(settings))return IntlNews.rows(n,settings);
    if(n===REGIONAL){
      var local=Regions.rows(),official=typeof IntlNews!=='undefined'?IntlNews.rows(n,settings):[],groups=Object.create(null),seen=Object.create(null);
      local.concat(official).forEach(function(it){
        var title=it.title.toLowerCase();
        if(seen[it.link]||seen[title])return;
        seen[it.link]=seen[title]=true;
        (groups[it.region]||(groups[it.region]=[])).push(it);
      });
      var keys=settings.regions,merged=[],more=true;
      while(more){more=false;keys.forEach(function(k){if(groups[k]&&groups[k].length){merged.push(groups[k].shift());more=true;}});}
      return merged;
    }
    var entry=cache[n],items=entry&&Array.isArray(entry.items)?entry.items.filter(function(it){return it&&it.title&&freshTime(it.t)&&secure(it.link);}):[];
    if(n>=12&&typeof IntlNews!=='undefined'){
      var seen=Object.create(null);items.forEach(function(it){seen[it.link]=true;seen[it.title.toLowerCase()]=true;});
      IntlNews.rows(n,settings).forEach(function(it){if(!seen[it.link]&&!seen[it.title.toLowerCase()]){items.push(it);seen[it.link]=true;seen[it.title.toLowerCase()]=true;}});
    }
    return items;
  }
  function regionalCount(){
    var seen=Object.create(null);rows(REGIONAL).forEach(function(it){if(it.region)seen[it.region]=true;});return Object.keys(seen).length;
  }
  function count(){
    return categories.filter(function(c,i){return settings.weights[i]&&rows(i).length;}).length;
  }
  function cached(n,item){
    if(item&&item.international)return false;
    if(n===REGIONAL)return Regions.cached(item);
    return cache[n]&&Date.now()-cache[n].at>16*60000;
  }
  function status(){
    var countNow=count(),live=fresh>0&&Date.now()-lastRead<16*60000&&navigator.onLine!==false&&settings.weights.some(function(w,i){return w&&rows(i).length&&!cached(i);});
    var state=(!countNow&&refreshing)?'Łączenie':(!countNow?'Brak danych':!IntlNews.nativeMode(settings)?(IntlNews.stale()?'Baza opóźn.':'Baza tłum.'):live?'Na żywo':'Z pamięci');
    $('status').className='status'+(state==='Na żywo'?'':' wait');
    $('status').textContent=state;
    var when=lastRead?' Ostatni udany odczyt '+stamp(lastRead)+'.':'';
    var regions=settings.weights[REGIONAL]?' Województwa z wiadomościami '+regionalCount()+' z '+settings.regions.length+'.':'';
    $('refreshInfo').textContent=IntlNews.nativeMode(settings)?'Dostępne kategorie '+countNow+' z '+settings.weights.filter(Boolean).length+'.'+regions+' Odświeżanie co 10 minut.'+when:IntlNews.info(settings);
    $('refresh').disabled=refreshing;
  }
  // Rotate publishers and mix results instead of always choosing the first working feed.
  function fetchOne(n){
    var feeds=categories[n].feeds;
    if(!feeds.length)return Promise.resolve(false);
    var old=cache[n]||{},start=(Number(old.next)||0)%feeds.length;
    var attempts=0,groups=[],freshSources=Object.create(null),limit=Math.min(3,feeds.length);
    function finish(){
      if(!groups.length){
        // Keep the previous usable cache, but rotate away from an unavailable feed.
        if(cache[n])cache[n].next=(start+attempts)%feeds.length;
        return false;
      }
      var seen=Object.create(null),out=[],oldBySource=Object.create(null);
      (old.items||[]).forEach(function(it){
        if(!it||!it.source||freshSources[it.source]||!freshTime(it.t)||!secure(it.link))return;
        if(!oldBySource[it.source])oldBySource[it.source]=[];
        if(oldBySource[it.source].length<6)oldBySource[it.source].push(it);
      });
      Object.keys(oldBySource).forEach(function(source){groups.push(oldBySource[source]);});
      // One headline from each publisher in turn; recent items first within each publisher.
      groups.forEach(function(g){g.sort(function(a,b){return b.t-a.t;});});
      groups.sort(function(a,b){return b[0].t-a[0].t;});
      var more=true;
      while(more&&out.length<24){
        more=false;
        groups.forEach(function(g){
          while(g.length&&out.length<24){
            var it=g.shift(),key=String(it.title||'').toLowerCase().replace(/\s+/g,' ').trim();
            if(!key||seen[key]||seen[it.link])continue;
            seen[key]=true;seen[it.link]=true;out.push(it);more=true;break;
          }
        });
      }
      cache[n]={items:out,at:Date.now(),next:(start+attempts)%feeds.length};
      lastRead=Date.now();return true;
    }
    function next(){
      if(groups.length>=2||attempts>=limit)return finish();
      var src=feeds[(start+attempts++)%feeds.length];
      return get(src.url,6000).then(function(raw){
        var items=newsItems(raw,src);
        if(items.length){
          if(!freshSources[src.source]){
            groups.push(items.slice(0,8));freshSources[src.source]=true;
          }
        }
      }).catch(function(){/* Try the next publisher. */}).then(next);
    }
    return Promise.resolve().then(next);
  }
  function refresh(manual){
    if(refreshing){if(manual)refreshAgain=manual;return;}
    refreshing=true;status();
    var first=!complete,before=count(),done=0;
    var partialTimer;
    function progress(){
      if(modal||paused||boardPages.length)return;
      if(!before&&!complete)showLoading();
      if(!partialTimer){
        partialTimer=setTimeout(function(){
          if(!modal&&!paused&&!boardPages.length&&count())rebuildBoard();
        },1600);
      }
    }
    var native=IntlNews.nativeMode(settings);
    var jobs=native?categories.map(function(c,n){
      if(!settings.weights[n])return Promise.resolve();
      var job=n===REGIONAL?Regions.refresh(progress):fetchOne(n);
      return job.then(function(ok){
        if(!ok)return;
        done++;lastRead=Date.now();progress();
      });
    }):[IntlNews.refresh().then(function(ok){if(ok){done=1;lastRead=Date.now();}})];
    if(native)jobs.push(IntlNews.refresh().then(function(ok){if(ok)progress();}));
    Promise.all(jobs).then(function(){
      clearTimeout(partialTimer);refreshing=false;fresh=done;status();complete=true;
      if(fresh&&native)saveLocal('lg-news.feeds.1',cache,true);
      if((!before||!boardPages.length||manual||(first&&done&&!page))&&(!paused||!boardPages.length)&&!modal) rebuildBoard();
      else if(manual||!before||!boardPages.length) needBoard=true;
      if(refreshAgain){var reason=refreshAgain;refreshAgain=false;refresh(reason);return;}
      if(!native){if(manual===true)notify(IntlNews.info(settings));}
      else if(settings.weights[REGIONAL]&&regionalCount()<settings.regions.length){
        notify('Wiadomości regionalne są dostępne dla '+regionalCount()+' z '+settings.regions.length+' województw.');
      }else if(manual===true)notify(done?'Odświeżono '+done+' z '+settings.weights.filter(Boolean).length+' kategorii.':'Nie udało się odświeżyć wiadomości.');
    });
  }
  function resume(){if(Date.now()-lastRead>10*60000)refresh(false);}
  return {rows:rows,refresh:refresh,resume:resume,status:status,count:count,cached:cached,busy:function(){return refreshing;}};
})();

// Weighted fair scheduling carries fractional shares to subsequent pages.
// Skip items already on this page even if only one topic is enabled.
function Rotation(){
  this.credit=categories.map(function(){return 0;});
  this.cursor=categories.map(function(){return '';});
  this.lastRegion='';
}
Rotation.prototype.page=function(weights,limit,pool){
  var picked=[],used={},self=this;
  var lists=categories.map(function(c,n){
    var items=weights[n]?pool(n):[];
    var start=items.map(function(i){return i.link;}).indexOf(self.cursor[n])+1;
    if(n===REGIONAL&&!start&&self.lastRegion){
      var previous=items.findIndex(function(it){return it.region===self.lastRegion;});
      if(previous>=0)start=previous+1;
    }
    return items.slice(start).concat(items.slice(0,start));
  });
  for(var step=0;step<limit;step++){
    var best=-1,total=0;
    topicOrder.forEach(function(n){
      var queue=lists[n];
      while(queue.length&&used[queue[0].title])queue.shift();
      if(!queue.length)return;
      self.credit[n]+=weights[n];total+=weights[n];
      if(best===-1||self.credit[n]>self.credit[best])best=n;
    });
    if(best===-1)break;
    this.credit[best]-=total;
    var item=lists[best].shift();
    if(best===REGIONAL)this.lastRegion=item.region;
    this.cursor[best]=item.link;used[item.title]=true;
    picked.push({id:best,item:item});
  }
  return picked;
};
