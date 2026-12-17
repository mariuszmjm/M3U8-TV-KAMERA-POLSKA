'use strict';
// The local edition determines the province. Saved keys do not depend on order.
var provinces=[
  ['ds','Dolnośląskie','Wrocław','Legnica','Jelenia Góra'],
  ['kp','Kujawsko-pomorskie','Bydgoszcz','Toruń','Włocławek'],
  ['lu','Lubelskie','Lublin','Chełm','Zamość'],
  ['lb','Lubuskie','Zielona Góra','Gorzów','Żary'],
  ['ld','Łódzkie','Łódź','Piotrków','Skierniewice'],
  ['ma','Małopolskie','Kraków','Tarnów','Nowy Sącz'],
  ['mz','Mazowieckie','Warszawa','Płock','Radom'],
  ['op','Opolskie','Opole','Kędzierzyn','Nysa'],
  ['pk','Podkarpackie','Rzeszów','Przemyśl','Krosno'],
  ['pd','Podlaskie','Białystok','Suwałki','Łomża'],
  ['pm','Pomorskie','Gdańsk','Gdynia','Słupsk'],
  ['sl','Śląskie','Katowice','Gliwice','Częstochowa'],
  ['sk','Świętokrzyskie','Kielce','Starachowice','Ostrowiec'],
  ['wn','Warmińsko-mazurskie','Olsztyn','Elbląg','Ełk'],
  ['wp','Wielkopolskie','Poznań','Kalisz','Gniezno'],
  ['zp','Zachodniopomorskie','Szczecin','Koszalin','Stargard']
].map(function(a){return {id:a[0],name:a[1],cities:a.slice(2)};});
var regionKeys=provinces.map(function(p){return p.id;});
var REGIONAL=10;
function wpPosts(name,domain,type){
  return {source:name,domain:domain.replace(/^www\./,''),wordpress:true,
    url:'https://'+domain+'/wp-json/wp/v2/'+(type||'posts')+'?per_page=8&_fields=date_gmt,link,title,excerpt'};
}
function cityFeed(city){
  var plural=['Żary','Skierniewice','Suwałki','Katowice','Gliwice','Kielce','Starachowice'].indexOf(city)>=0;
  var slug=city.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[^a-z]/g,'');
  return wpPosts((plural?'Liczą się ':'Liczy się ')+city,(plural?'liczasie':'liczysie')+slug+'.pl','wiadomosci');
}
// Skip a headline explicitly about a different region (local papers
// sometimes syndicate national stories). Do not reassign the article.
var placeNames={
  ds:/\b(wroclaw|legnic|jeleni[a-z]* gor|dolnoslask|doln[a-z]* slask)/,
  kp:/\b(bydgos|torun|wloclaw|kujawsko.pomors)/,
  lu:/\b(lublin|lubelsk|chelmie\b|chelm[a-z]?\b|zamosc)/,
  lb:/\b(zielon[a-z]* gor|gorzow|zarach\b|lubusk)/,
  ld:/\b(lodz|piotrkow|skierniewic)/,
  ma:/\b(krakow|tarnow[aue]?\b|now[a-z]* sacz|malopolsk)/,
  mz:/\b(warszaw|plock|radom[iu]|radom\b|mazowieck|mazowsz)/,
  op:/\b(opol|kedzierzyn|nys[ayie]\b)/,
  pk:/\b(rzeszow|przemysl(u|a)\b|krosn|podkarpac)/,
  pd:/\b(bial[a-z]*stok|suwalk|lomz|podlas)/,
  pm:/\b(gdansk|gdyni|slupsk|trojmiast|wojewodztw[a-z]* pomorsk)/,
  sl:/\b(katowic|gliwic|czestochow|wojewodztw[a-z]* slask)/,
  sk:/\b(kielc|starachowic|ostrow(iec|c)|swietokrzysk)/,
  wn:/\b(olsztyn|elbla[gz]|elk(u|iem)?\b|warminsko.mazurs)/,
  wp:/\b(poznan|kalisz|gniez(n|ni)|wielkopolsk)/,
  zp:/\b(szczecin|koszalin|stargard|zachodniopomors)/
};
function inEdition(item,p){
  var title=item.title.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(placeNames[p.id].test(title))return true;
  return !regionKeys.some(function(id){return id!==p.id&&placeNames[id].test(title);});
}
var Regions=(function(){
  var storeKey='lg-news.local.1',cache=stored(storeKey,{});
  function selected(p){return settings.weights[REGIONAL]&&settings.regions.indexOf(p.id)!==-1;}
  function active(){return provinces.filter(selected);}
  function articles(p){
    var entry=cache[p.id];
    if(!entry||!Array.isArray(entry.items))return [];
    return entry.items.filter(function(it){
      return it&&it.region===p.id&&it.title&&freshTime(it.t)&&secure(it.link);
    });
  }
  function count(){return active().filter(function(p){return articles(p).length;}).length;}
  function cached(item){
    return !active().some(function(p){
      return (!item||item.region===p.id)&&cache[p.id]&&Date.now()-cache[p.id].at<16*60000;
    });
  }
  // Deal one item per group before returning to the first group.
  function weave(groups){
    var out=[],used=Object.create(null),more=true;
    while(more){
      more=false;
      groups.forEach(function(g){
        while(g.length){
          var a=g.shift();
          if(used[a.title])continue;
          used[a.title]=true;out.push(a);more=true;break;
        }
      });
    }
    return out;
  }
  function rows(){
    return weave(active().map(articles));
  }
  function latest(a,b){return b[0].t-a[0].t;}
  function fetchGroup(p,budget,onProgress){
    var feeds=[];
    // Supplement city editions with established regional publishers.
    if(p.id==='wn'){
      feeds.push(feed('WM.pl – Gazeta Olsztyńska','wm.pl','/rss',true));
      feeds.push(feed('Olsztyn.com.pl','www.olsztyn.com.pl','/rss',true));
    }
    var rmfRegions={ds:'/regiony/wroclaw',kp:'/regiony/bydgoszcz',ld:'/regiony/lodz',ma:'/regiony/krakow',mz:'/regiony/warszawa',pm:'/regiony/trojmiasto',sl:'/regiony/slask',wp:'/regiony/poznan',zp:'/regiony/szczecin',lu:'/regiony/lublin'};
    if(rmfRegions[p.id])feeds.push(rmf(rmfRegions[p.id]));
    if(p.id==='mz'){
      var reporter=wpPosts('Miejski Reporter','miejskireporter.pl');
      // Warszawa, without Polska, Świat or sponsored posts.
      reporter.url+='&categories=24&categories_exclude=26,27,2362';
      feeds.push(reporter);
    }
    // Prefer established fallback feeds before local network endpoints.
    feeds=feeds.concat(p.cities.map(cityFeed));
    var start=(cache[p.id]&&cache[p.id].next)||0;
    var limit=Math.min(budget,feeds.length),attempt=0,groups=[];
    function next(){
      if(!selected(p))return false;
      if(groups.length===limit||attempt===feeds.length||attempt>=limit+1){
        if(!groups.length)return false;
        cache[p.id]={at:Date.now(),items:weave(groups.sort(latest)).slice(0,20),next:(start+attempt)%feeds.length};
        onProgress();return true;
      }
      var src=feeds[(start+attempt++)%feeds.length];
      return get(src.url,5200).then(function(raw){
        var items=newsItems(raw,src).filter(function(i){return inEdition(i,p);});
        items.forEach(function(i){i.region=p.id;i.province=p.name;});
        if(items.length)groups.push(items);
      }).catch(function(){/* Try another city or retain this province's previous data. */}).then(next);
    }
    return Promise.resolve().then(next);
  }
  function refresh(onProgress){
    // Limit requests on TVs. With many provinces, rotate the local editions
    // at each refresh. With just a few, include them all in each round.
    var todo=active(),ok=0,budget=Math.max(1,Math.floor(16/Math.max(1,todo.length)));
    function worker(){
      if(!todo.length)return Promise.resolve();
      return fetchGroup(todo.shift(),budget,onProgress).then(function(success){if(success)ok++;return worker();});
    }
    return Promise.all([worker(),worker(),worker(),worker()]).then(function(){
      if(ok)saveLocal(storeKey,cache,true);
      return ok>0;
    });
  }
  return {rows:rows,count:count,cached:cached,refresh:refresh};
})();
