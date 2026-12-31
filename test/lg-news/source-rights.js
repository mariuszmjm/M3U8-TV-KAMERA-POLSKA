'use strict';
var SOURCE_RULES=[{"host":"gov.pl","mode":"public","translate":true,"license":"CC BY-SA 4.0","terms":"https://www.gov.pl/web/gov/prawa-autorskie","path":"/web/","reviewed":"2026-12-30"},{"host":"gov.uk","mode":"public","translate":true,"license":"Open Government Licence 3.0","terms":"https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/","path":"/","reviewed":"2026-12-30"},{"host":"lamoncloa.gob.es","mode":"public","translate":true,"license":"Aviso legal – reutilización","terms":"https://www.lamoncloa.gob.es/paginas/es_avisolegal.aspx","path":"/","reviewed":"2026-12-30"},{"host":"destatis.de","mode":"public","translate":true,"license":"Datenlizenz Deutschland – Namensnennung 2.0","terms":"https://www.destatis.de/DE/Service/Impressum/copyright-allgemein.html","path":"/","reviewed":"2026-12-30"},{"host":"ine.pt","mode":"public","translate":true,"license":"CC BY 4.0 – dane statystyczne (INE)","terms":"https://www.ine.pt/ine_novidades/semin/INEWS66/4/","path":"/","reviewed":"2026-12-30"},{"host":"boe.es","mode":"public","translate":true,"license":"BOE – reutilización de información","terms":"https://www.boe.es/informacion/aviso_legal.php","path":"/","reviewed":"2026-12-30"},{"host":"stmi.bayern.de","mode":"public","translate":false,"license":"Pressemitteilungen – źródło obowiązkowe","terms":"https://www.stmi.bayern.de/service/impressum/","path":"/","reviewed":"2026-12-30"},{"host":"lfu.bayern.de","mode":"public","translate":false,"license":"Pressemitteilungen – źródło obowiązkowe","terms":"https://www.lfu.bayern.de/impressum/index.htm","path":"/","reviewed":"2026-12-30"},{"host":"bls.gov","mode":"public","translate":true,"license":"Public domain – z wyłączeniem praw osób trzecich","terms":"https://www.bls.gov/opub/copyright-information.htm","path":"/","reviewed":"2026-12-30"},{"host":"stat.gov.pl","mode":"public","translate":true,"license":"Ponowne wykorzystanie informacji publicznej – GUS","terms":"https://bip.stat.gov.pl/kontakt/ponowne-wykorzystywanie-informacji-sektora-publicznego/","path":"/","reviewed":"2026-12-30"},{"host":"service-public.gouv.fr","mode":"public","translate":false,"license":"Syndication RSS – nagłówki","terms":"https://www.service-public.gouv.fr/P10008","path":"/","reviewed":"2026-12-30"},{"host":"entreprendre.service-public.gouv.fr","mode":"public","translate":false,"license":"Syndication RSS – nagłówki","terms":"https://www.service-public.gouv.fr/P10008","path":"/","reviewed":"2026-12-30"},{"host":"euskadi.eus","mode":"public","translate":false,"license":"Open Data Euskadi – informacje urzędowe z zestawu danych","terms":"https://opendata.euskadi.eus/general/-/informacion-legal-opendata/","path":"/","reviewed":"2026-12-30"},{"host":"gov.scot","mode":"public","translate":true,"license":"Open Government Licence 3.0","terms":"https://www.gov.scot/publications/guide-to-information/pages/copyright/","path":"/news/","reviewed":"2026-12-30"},{"host":"wp.pl","mode":"links","translate":false,"license":"Wymagana odrębna weryfikacja/zgoda","terms":"https://holding.wp.pl/zasady","path":"/","reviewed":"2026-12-30"},{"host":"interia.pl","mode":"links","translate":false,"license":"Wymagana odrębna weryfikacja/zgoda","terms":"https://prywatnosc.interia.pl/regulamin","path":"/","reviewed":"2026-12-30"},{"host":"english.seoul.go.kr","mode":"public","translate":true,"license":"KOGL Type 1 – Seoul Metropolitan Government (SMG), 2026; zweryfikowany komunikat City News","terms":"https://english.seoul.go.kr/copyright-policy/","path":"/five-new-seoul-exemplary-hanoks-selected-including-baekujae/","exact":true,"reviewed":"2026-12-31"},{"host":"english.seoul.go.kr","mode":"public","translate":true,"license":"KOGL Type 1 – Seoul Metropolitan Government (SMG), 2026; zweryfikowany komunikat City News","terms":"https://english.seoul.go.kr/copyright-policy/","path":"/discover-the-winter-charms-of-the-hangang-river-aboard-the-hangang-bus-from-christmas-markets-to-snow-sledding/","exact":true,"reviewed":"2026-12-31"},{"host":"english.seoul.go.kr","mode":"public","translate":true,"license":"KOGL Type 1 – Seoul Metropolitan Government (SMG), 2026; zweryfikowany komunikat City News","terms":"https://english.seoul.go.kr/copyright-policy/","path":"/seoul-to-launch-youth-ai-growth-pass-program-supporting-500000-youth-in-accessing-high-performance-ai-for-one-year/","exact":true,"reviewed":"2026-12-31"}];
var SourceRights=(function(){
  function rule(url){
    var m=/^https:\/\/([^/?#]+)(\/[^?#]*)?/i.exec(String(url||''));
    if(!m)return null;
    var host=m[1].toLowerCase().replace(/^www\./,''),path=m[2]||'/';
    for(var i=0;i<SOURCE_RULES.length;i++){
      var r=SOURCE_RULES[i];
      if((host===r.host||(r.mode==='links'&&host.slice(-(r.host.length+1))==='.'+r.host))&&(r.exact?path===r.path:path.indexOf(r.path)===0))return r;
    }
    return null;
  }
  function factUrl(u){return typeof u==='string'&&/^https:\/\/[a-z0-9.-]+\/[\S]*$/i.test(u);}
  function factAllowed(i){
    if(!i||i.rights!=='B'||i.editorial_reviewed!==true||i.lang!=='pl'||!/^fact-[a-f0-9]{20}$/.test(i.id||'')||['RU','CN','IR','CU','KP'].indexOf(i.country)>=0)return false;
    var today=new Date().toISOString().slice(0,10),day=/^\d{4}-\d{2}-\d{2}$/;
    if(!day.test(i.reviewed_on||'')||!day.test(i.expires_on||'')||i.reviewed_on>today||i.expires_on<=today||!isFinite(Date.parse(i.date)))return false;
    function short(x,max){return typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[<>]/.test(x);}
    if(!short(i.title,160)||!short(i.description,280)||!short(i.source,100)||!factUrl(i.link)||!Array.isArray(i.evidence)||i.evidence.length<1||i.evidence.length>3||i.evidence.indexOf(i.link)<0||!i.evidence.every(factUrl))return false;
    return Object.keys(i.translations||{}).every(function(k){var t=i.translations[k];return /^[a-z]{2}$/.test(k)&&t&&short(t.title,200)&&short(t.description,320);});
  }
  function allowed(item,config){
    if(item&&item.rights==='B')return factAllowed(item);
    var r=rule(item&&item.link);
    if(!r||r.mode!=='public'||(r.host==='ine.pt'&&item.source!=='INE Portugal'))return false;
    return !config||!config.readLang||config.readLang==='original'||!item.lang||item.lang===config.readLang||r.translate;
  }
  function credit(item){if(item.rights==='B'&&factAllowed(item))return 'Własna notatka LIBRA NEWS · '+item.source+' · sprawdzono '+item.reviewed_on+' · '+item.evidence.join(' · ');var r=rule(item.link);return r?item.source+' · '+r.license+' · '+r.terms+' · Tytuł; tłumaczenie nieoficjalne, jeśli zastosowano.':'';}
  function directory(){
    var target=document.getElementById('sourceDirectory');if(!target)return;
    target.textContent='';var seen={};
    function add(name,url,description){
      if(seen[url])return;seen[url]=true;
      var p=document.createElement('p'),a=document.createElement('a');
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=name;
      p.appendChild(a);p.appendChild(document.createTextNode(' — '+description));target.appendChild(p);
    }
    SOURCE_RULES.forEach(function(r){add(r.host,r.terms,(r.mode==='public'?'A · Nagłówki'+(r.translate?' i tłumaczenia':' w oryginale'):'C · Tylko odnośniki')+' · '+r.license);});
    var feeds=[];categories.forEach(function(c){feeds=feeds.concat(c.feeds);});provinces.forEach(function(p){feeds=feeds.concat(regionalFeeds(p));});
    feeds.forEach(function(f){if(/^[a-z0-9.-]+$/i.test(f.domain))add(f.source,'https://'+f.domain+'/', 'C · Strona wydawcy; bez automatycznego pobierania');});
  }
  return {rule:rule,allowed:allowed,credit:credit,directory:directory};
})();
