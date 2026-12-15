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
  {name:'Moto',icon:'moto',feeds:[wp('WP Moto','moto'),feed('Autokult','autokult.pl','/rss.xml')]}
];
function plain(s,limit){
  var raw=String(s||'').slice(0,8000).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  var box=el('textarea');
  for(var i=0;i<2&&raw.indexOf('&')>=0;i++){
    box.innerHTML=raw.replace(/</g,'&lt;'); raw=box.value;
  }
  return raw.length>limit?raw.slice(0,limit-1).replace(/\s+\S*$/,'')+'…':raw;
}
function newsItems(raw,src){
  var rows=[],list=[],seen={};
  if(src.json){
    var obj=JSON.parse(raw);
    if(obj.status==='ok') rows=obj.items;
  }else{
    var xml=new DOMParser().parseFromString(raw,'application/xml');
    each(xml.getElementsByTagName('item'),function(item){
      function field(key){var n=item.getElementsByTagName(key)[0];return n?n.textContent.trim():'';}
      rows.push({title:field('title'),link:field('link'),description:field('description'),pubDate:field('pubDate')||field('dc:date')});
    });
  }
  rows.forEach(function(a){
    var t=Date.parse(src.json?String(a.pubDate).replace(' ','T')+'Z':a.pubDate);
    var link=secure(a.link),host=link.split('/')[2],title=plain(a.title,250);
    if(!title||!link||!freshTime(t)||seen[title]||!(host===src.domain||host==='www.'+src.domain))return;
    if(/materiał (sponsorowany|partnera)|lokowanie produktu|kupon bukmacherski/i.test(title)) return;
    if(src.source==='WP Wiadomości'&&!/polsk|premier|minister|tusk|sejm|senat|wojewód|gmin[iyae]|powiecie|policja|warszaw|krakow|wrocław|poznań|gdańsk|złotych|łód[zź]|lubli[nń]|szczecin/i.test(title+' '+a.description))return;
    seen[title]=true;
    list.push({title:title,source:src.source,t:t,link:link,desc:plain(a.description,550)});
  });
  return list.sort(function(a,b){return b.t-a.t;}).slice(0,18);
}
function freshTime(t){return t> Date.now()-7*86400000&&t<Date.now()+300000;}
var News=(function(){
  var cache=stored('lg-news.feeds.1',{}),lastRead=0,refreshing=false,fresh=0,complete=false,refreshAgain=false;
  function rows(n){
    var entry=cache[n];
    if(!entry||!Array.isArray(entry.items))return [];
    return entry.items.filter(function(it){return it&&it.title&&freshTime(it.t)&&secure(it.link);});
  }
  function count(){
    return categories.filter(function(c,i){return settings.weights[i]&&rows(i).length;}).length;
  }
  function cached(n){return cache[n]&&Date.now()-cache[n].at>16*60000;}
  function status(){
    var countNow=count(),live=fresh>0&&Date.now()-lastRead<16*60000&&navigator.onLine!==false&&settings.weights.some(function(w,i){return w&&rows(i).length&&!cached(i);});
    var state=(!countNow&&refreshing)?'Łączenie':(!countNow?'Brak danych':live?'Na żywo':'Z pamięci');
    $('status').className='status'+(state==='Na żywo'?'':' wait');
    $('status').textContent=state;
    var when=lastRead?' Ostatni udany odczyt '+stamp(lastRead)+'.':'';
    $('refreshInfo').textContent='Dostępne kategorie: '+countNow+' z '+settings.weights.filter(Boolean).length+'. Odświeżanie co 10 minut.'+when;
    $('refresh').disabled=refreshing;
  }
  function fetchOne(n,k){
    var src=categories[n].feeds[k];
    if(!src)return Promise.resolve(false);
    return get(src.url,6000).then(function(raw){
      var items=newsItems(raw,src);
      if(!items.length)throw Error('Pusty kanał');
      cache[n]={items:items,at:Date.now()};
      fresh++; lastRead=Date.now();
      return true;
    }).catch(function(){return fetchOne(n,k+1);});
  }
  function refresh(manual){
    if(refreshing){if(manual)refreshAgain=true;return;}
    refreshing=true;status();
    var first=!complete,before=count(),done=0;
    var jobs=categories.map(function(c,n){
      if(!settings.weights[n])return Promise.resolve();
      return fetchOne(n,0).then(function(ok){
        if(!ok)return;
        done++;
        if(!before&&!complete&&!boardPages.length&&!modal&&!paused) showLoading();
      });
    });
    Promise.all(jobs).then(function(){
      refreshing=false;fresh=done;status();complete=true;
      if(fresh)saveLocal('lg-news.feeds.1',cache,true);
      if((!before||!boardPages.length||manual||(first&&done&&!page))&&(!paused||!boardPages.length)&&!modal) rebuildBoard();
      else if(manual||!before||!boardPages.length) needBoard=true;
      if(refreshAgain){refreshAgain=false;refresh(true);return;}
      if(manual)notify(done?'Odświeżono kategorie: '+done+'.':'Nie udało się odświeżyć wiadomości.');
    });
  }
  return {rows:rows,refresh:refresh,status:status,count:count,cached:cached,busy:function(){return refreshing;}};
})();

// Weighted fair scheduling carries fractional shares to subsequent pages.
// Skip items already on this page even if only one topic is enabled.
function Rotation(){
  this.credit=categories.map(function(){return 0;});
  this.cursor=categories.map(function(){return '';});
}
Rotation.prototype.page=function(weights,limit,pool){
  var picked=[],used={},self=this;
  var lists=categories.map(function(c,n){
    var items=weights[n]?pool(n):[];
    var start=items.map(function(i){return i.link;}).indexOf(self.cursor[n])+1;
    return items.slice(start).concat(items.slice(0,start));
  });
  for(var step=0;step<limit;step++){
    var best=-1,total=0;
    lists.forEach(function(queue,n){
      while(queue.length&&used[queue[0].title])queue.shift();
      if(!queue.length)return;
      self.credit[n]+=weights[n];total+=weights[n];
      if(best===-1||self.credit[n]>self.credit[best])best=n;
    });
    if(best===-1)break;
    this.credit[best]-=total;
    var item=lists[best].shift();
    this.cursor[best]=item.link;used[item.title]=true;
    picked.push({id:best,item:item});
  }
  return picked;
};
