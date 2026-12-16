'use strict';
// A direct CORS-enabled RSS feed or a public JSON conversion for publishers
// that do not offer cross-origin XML. Only the publisher's article links pass.
function feed(source,host,path,convert){
  var url='https://'+host+path;
  return {source:source,domain:host.replace(/^www\./,''),url:convert?'https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(url):url,json:!!convert};
}
function wp(name,sub){return feed(name,sub+'.wp.pl','/rss.xml');}
function polsat(scope){return feed('Polsat News','www.polsatnews.pl','/rss/'+scope+'.xml',true);}
var categories=[
  {name:'Polska',icon:'pl',feeds:[polsat('polska'),wp('WP Wiadomości','wiadomosci')]},
  {name:'Świat',icon:'world',feeds:[{source:'Deutsche Welle',domain:'dw.com',url:'https://rss.dw.com/rdf/rss-pol-all'},polsat('swiat')]},
  {name:'Biznes',icon:'business',feeds:[feed('Money.pl','www.money.pl','/rss/rss.xml'),polsat('biznes')]},
  {name:'Sport',icon:'sport',feeds:[feed('Polsat Sport','www.polsatsport.pl','/rss/wszystkie.xml',true),feed('Sportowy24','sportowy24.pl','/rss/')]},
  {name:'Technologie',icon:'tech',feeds:[feed('WP Tech','tech.wp.pl','/rss/aktualnosci'),feed('CHIP','www.chip.pl','/feed',true),polsat('technologie')]},
  {name:'Kultura',icon:'culture',feeds:[wp('WP Kultura','kultura'),polsat('kultura')]},
  {name:'Podróże',icon:'travel',feeds:[wp('WP Turystyka','turystyka'),feed('WP Turystyka','turystyka.wp.pl','/rss.xml',true)]},
  {name:'Moto',icon:'moto',feeds:[wp('WP Moto','moto'),feed('Autokult','autokult.pl','/rss.xml')]},
  {name:'Podatki',icon:'tax',feeds:[feed('Prawo.pl','www.prawo.pl','/rss/podatki.xml',true),wpPosts('PIT.pl','www.pit.pl'),feed('Infor','ksiegowosc.infor.pl','/.feed',true)]},
  {name:'Ciekawostki',icon:'idea',feeds:[feed('Focus','www.focus.pl','/feed/nauka',true),feed('Nauka w Polsce','naukawpolsce.pl','/rss.xml',true)]},
  {name:'Regionalne',icon:'mapPin',feeds:[]}
];
// Keep the numeric identifiers of existing topics unchanged in storage.
var topicOrder=[0,1,2,REGIONAL,3,8,9,4,5,6,7];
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
    if(obj.status==='ok') rows=obj.items;
  }else{
    var xml=new DOMParser().parseFromString(raw,'application/xml');
    each(xml.getElementsByTagName('item'),function(item){
      function field(key){var n=item.getElementsByTagName(key)[0];return n?n.textContent.trim():'';}
      rows.push({title:field('title'),link:field('link'),description:field('description'),content:field('content:encoded')||field('content'),pubDate:field('pubDate')||field('dc:date')});
    });
  }
  rows.forEach(function(a){
    var t=Date.parse(src.json?String(a.pubDate).replace(' ','T')+'Z':a.pubDate);
    var link=secure(a.link),host=link.split('/')[2],title=plain(a.title,250);
    if(!title||!link||!freshTime(t)||seen[title]||!(host===src.domain||host==='www.'+src.domain))return;
    if(/materiał (sponsorowany|partnera)|lokowanie produktu|kupon bukmacherski/i.test(title)) return;
    if(src.source==='WP Wiadomości'&&!/polsk|premier|minister|tusk|sejm|senat|wojewód|gmin[iyae]|powiecie|policja|warszaw|krakow|wrocław|poznań|gdańsk|złotych|łód[zź]|lubli[nń]|szczecin/i.test(title+' '+a.description))return;
    if(src.source==='PIT.pl'&&!/fiskus|podatk|podat[eę]|skarb[oó]|danin|rozlicze|ulgi|ulga|\b(vat|pit|cit|pcc|ksef)\b/i.test(title+' '+a.description))return;
    if(src.source==='Nauka w Polsce'){a.description='';a.content='';}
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
    if(n===REGIONAL)return Regions.rows();
    var entry=cache[n];
    if(!entry||!Array.isArray(entry.items))return [];
    return entry.items.filter(function(it){return it&&it.title&&freshTime(it.t)&&secure(it.link);});
  }
  function count(){
    return categories.filter(function(c,i){return settings.weights[i]&&rows(i).length;}).length;
  }
  function cached(n,item){
    if(n===REGIONAL)return Regions.cached(item);
    return cache[n]&&Date.now()-cache[n].at>16*60000;
  }
  function status(){
    var countNow=count(),live=fresh>0&&Date.now()-lastRead<16*60000&&navigator.onLine!==false&&settings.weights.some(function(w,i){return w&&rows(i).length&&!cached(i);});
    var state=(!countNow&&refreshing)?'Łączenie':(!countNow?'Brak danych':live?'Na żywo':'Z pamięci');
    $('status').className='status'+(state==='Na żywo'?'':' wait');
    $('status').textContent=state;
    var when=lastRead?' Ostatni udany odczyt '+stamp(lastRead)+'.':'';
    var regions=settings.weights[REGIONAL]?' Województwa z wiadomościami '+Regions.count()+' z '+settings.regions.length+'.':'';
    $('refreshInfo').textContent='Dostępne kategorie '+countNow+' z '+settings.weights.filter(Boolean).length+'.'+regions+' Odświeżanie co 10 minut.'+when;
    $('refresh').disabled=refreshing;
  }
  function fetchOne(n,k){
    var src=categories[n].feeds[k];
    if(!src)return Promise.resolve(false);
    return get(src.url,6000).then(function(raw){
      var items=newsItems(raw,src);
      if(!items.length)throw Error('Pusty kanał');
      cache[n]={items:items,at:Date.now()};
      lastRead=Date.now();
      return true;
    }).catch(function(){return fetchOne(n,k+1);});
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
    var jobs=categories.map(function(c,n){
      if(!settings.weights[n])return Promise.resolve();
      var job=n===REGIONAL?Regions.refresh(progress):fetchOne(n,0);
      return job.then(function(ok){
        if(!ok)return;
        done++;lastRead=Date.now();progress();
      });
    });
    Promise.all(jobs).then(function(){
      clearTimeout(partialTimer);refreshing=false;fresh=done;status();complete=true;
      if(fresh)saveLocal('lg-news.feeds.1',cache,true);
      if((!before||!boardPages.length||manual||(first&&done&&!page))&&(!paused||!boardPages.length)&&!modal) rebuildBoard();
      else if(manual||!before||!boardPages.length) needBoard=true;
      if(refreshAgain){var reason=refreshAgain;refreshAgain=false;refresh(reason);return;}
      if(settings.weights[REGIONAL]&&Regions.count()<settings.regions.length){
        notify('Wiadomości regionalne są dostępne dla '+Regions.count()+' z '+settings.regions.length+' województw.');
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
