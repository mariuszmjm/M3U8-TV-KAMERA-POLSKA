'use strict';
// A separate reading language and publisher country. No browser-side translation.
var IntlNews=(function(){
  var countries={PL:'Polska',DE:'Niemcy',ES:'Hiszpania',PT:'Portugalia',GB:'Wielka Brytania',US:'USA',FR:'Francja',RU:'Rosja',CN:'Chiny'};
  var languages={pl:'Polski',en:'English',de:'Deutsch',es:'Español',pt:'Português',fr:'Français',ru:'Русский',zh:'中文（简体）',original:'Oryginalny'};
  var lists={
    DE:[['BW','Badenia-Wirtembergia','Baden-Württemberg'],['BY','Bawaria','Bayern'],['BE','Berlin','Berlin'],['BB','Brandenburgia','Brandenburg'],['HB','Brema','Bremen'],['HH','Hamburg','Hamburg'],['HE','Hesja','Hessen'],['MV','Meklemburgia-Pomorze Przednie','Mecklenburg-Vorpommern'],['NI','Dolna Saksonia','Niedersachsen'],['NW','Nadrenia Północna-Westfalia','Nordrhein-Westfalen'],['RP','Nadrenia-Palatynat','Rheinland-Pfalz'],['SL','Saara','Saarland'],['SN','Saksonia','Sachsen'],['ST','Saksonia-Anhalt','Sachsen-Anhalt'],['SH','Szlezwik-Holsztyn','Schleswig-Holstein'],['TH','Turyngia','Thüringen']],
    ES:[['AN','Andaluzja','Andalucía'],['AR','Aragonia','Aragón'],['AS','Asturia','Asturias'],['IB','Baleary','Illes Balears'],['CN','Wyspy Kanaryjskie','Canarias'],['CB','Kantabria','Cantabria'],['CL','Kastylia i León','Castilla y León'],['CM','Kastylia-La Mancha','Castilla-La Mancha'],['CT','Katalonia','Cataluña'],['VC','Walencja','Comunitat Valenciana'],['EX','Estremadura','Extremadura'],['GA','Galicja','Galicia'],['RI','La Rioja','La Rioja'],['MD','Madryt','Madrid'],['MC','Murcja','Murcia'],['NC','Nawarra','Navarra'],['PV','Kraj Basków','País Vasco'],['CE','Ceuta','Ceuta'],['ML','Melilla','Melilla']],
    PT:[['N','Północ','Norte'],['C','Centrum','Centro'],['O','Zachód i dolina Tagu','Oeste e Vale do Tejo'],['L','Wielka Lizbona','Grande Lisboa'],['S','Półwysep Setúbal','Península de Setúbal'],['A','Alentejo','Alentejo'],['G','Algarve','Algarve'],['AC','Azory','Açores'],['MA','Madera','Madeira']],
    GB:[['ENG','Anglia','England'],['SCT','Szkocja','Scotland'],['WLS','Walia','Wales'],['NIR','Irlandia Północna','Northern Ireland']],
    US:[["AL","Alabama","Alabama"],["AK","Alaska","Alaska"],["AZ","Arizona","Arizona"],["AR","Arkansas","Arkansas"],["CA","Kalifornia","Kalifornia"],["CO","Kolorado","Kolorado"],["CT","Connecticut","Connecticut"],["DE","Delaware","Delaware"],["FL","Floryda","Floryda"],["GA","Georgia","Georgia"],["HI","Hawaje","Hawaje"],["ID","Idaho","Idaho"],["IL","Illinois","Illinois"],["IN","Indiana","Indiana"],["IA","Iowa","Iowa"],["KS","Kansas","Kansas"],["KY","Kentucky","Kentucky"],["LA","Luizjana","Luizjana"],["ME","Maine","Maine"],["MD","Maryland","Maryland"],["MA","Massachusetts","Massachusetts"],["MI","Michigan","Michigan"],["MN","Minnesota","Minnesota"],["MS","Missisipi","Missisipi"],["MO","Missouri","Missouri"],["MT","Montana","Montana"],["NE","Nebraska","Nebraska"],["NV","Nevada","Nevada"],["NH","New Hampshire","New Hampshire"],["NJ","New Jersey","New Jersey"],["NM","Nowy Meksyk","Nowy Meksyk"],["NY","Nowy Jork","Nowy Jork"],["NC","Karolina Północna","Karolina Północna"],["ND","Dakota Północna","Dakota Północna"],["OH","Ohio","Ohio"],["OK","Oklahoma","Oklahoma"],["OR","Oregon","Oregon"],["PA","Pensylwania","Pensylwania"],["RI","Rhode Island","Rhode Island"],["SC","Karolina Południowa","Karolina Południowa"],["SD","Dakota Południowa","Dakota Południowa"],["TN","Tennessee","Tennessee"],["TX","Teksas","Teksas"],["UT","Utah","Utah"],["VT","Vermont","Vermont"],["VA","Wirginia","Wirginia"],["WA","Waszyngton","Waszyngton"],["WV","Wirginia Zachodnia","Wirginia Zachodnia"],["WI","Wisconsin","Wisconsin"],["WY","Wyoming","Wyoming"],["DC","Dystrykt Kolumbii","Dystrykt Kolumbii"]],
    FR:[["ARA","Owernia-Rodan-Alpy","Owernia-Rodan-Alpy"],["BFC","Burgundia-Franche-Comté","Burgundia-Franche-Comté"],["BRE","Bretania","Bretania"],["CVL","Centre-Val de Loire","Centre-Val de Loire"],["GES","Grand Est","Grand Est"],["HDF","Hauts-de-France","Hauts-de-France"],["IDF","Île-de-France","Île-de-France"],["NOR","Normandia","Normandia"],["NAQ","Nowa Akwitania","Nowa Akwitania"],["OCC","Oksytania","Oksytania"],["PDL","Kraj Loary","Kraj Loary"],["PAC","Prowansja-Alpy-Lazurowe Wybrzeże","Prowansja-Alpy-Lazurowe Wybrzeże"],["COR","Korsyka","Korsyka"],["GUA","Gwadelupa","Gwadelupa"],["MAR","Martynika","Martynika"],["GUY","Gujana Francuska","Gujana Francuska"],["REU","Reunion","Reunion"],["MAY","Majotta","Majotta"]],
    RU:[["CEN","Centralny","Centralny"],["NWE","Północno-Zachodni","Północno-Zachodni"],["SOU","Południowy","Południowy"],["NCA","Północnokaukaski","Północnokaukaski"],["VOL","Nadwołżański","Nadwołżański"],["URA","Uralski","Uralski"],["SIB","Syberyjski","Syberyjski"],["FEA","Dalekowschodni","Dalekowschodni"]],
    CN:[["BJ","Pekin","Pekin"],["TJ","Tiencin","Tiencin"],["HE","Hebei","Hebei"],["SX","Shanxi","Shanxi"],["NM","Mongolia Wewnętrzna","Mongolia Wewnętrzna"],["LN","Liaoning","Liaoning"],["JL","Jilin","Jilin"],["HL","Heilongjiang","Heilongjiang"],["SH","Szanghaj","Szanghaj"],["JS","Jiangsu","Jiangsu"],["ZJ","Zhejiang","Zhejiang"],["AH","Anhui","Anhui"],["FJ","Fujian","Fujian"],["JX","Jiangxi","Jiangxi"],["SD","Shandong","Shandong"],["HA","Henan","Henan"],["HB","Hubei","Hubei"],["HN","Hunan","Hunan"],["GD","Guangdong","Guangdong"],["GX","Guangxi","Guangxi"],["HI","Hajnan","Hajnan"],["CQ","Chongqing","Chongqing"],["SC","Syczuan","Syczuan"],["GZ","Guizhou","Guizhou"],["YN","Yunnan","Yunnan"],["XZ","Tybet","Tybet"],["SN","Shaanxi","Shaanxi"],["GS","Gansu","Gansu"],["QH","Qinghai","Qinghai"],["NX","Ningxia","Ningxia"],["XJ","Sinciang","Sinciang"],["HK","Hongkong","Hongkong"],["MO","Makau","Makau"]]
  };
  var data=stored('lg-news.international.data.1',null),active=null;
  function regions(country){return country==='PL'?provinces:(lists[country]||[]).map(function(x){return {id:x[0],name:x[1],cities:[x[2]]};});}
  function keys(country){return regions(country).map(function(p){return p.id;});}
  function normalize(config){
    if(!countries[config.country])config.country='PL';
    if(!languages[config.readLang])config.readLang='pl';
    var old=config.foreignRegions||{},next={};
    Object.keys(lists).forEach(function(c){next[c]=keys(c).filter(function(k){return !Array.isArray(old[c])||old[c].indexOf(k)>=0;});});
    config.foreignRegions=next;
    return config;
  }
  function nativeMode(config){return config.country==='PL'&&(config.readLang==='pl'||config.readLang==='original');}
  function selection(config){return config.country==='PL'?config.regions:(config.foreignRegions[config.country]||[]);}
  function setSelection(config,values){if(config.country==='PL')config.regions=values;else config.foreignRegions[config.country]=values;}
  function regionOf(item){
    // Use explicit source metadata first; otherwise only clearly named places in headlines.
    if(item.region&&keys(item.country).indexOf(item.region)>=0)return item.region;
    var t=String(item.title||'').toLowerCase();
    if(item.country==='ES'){
      var rules=[['CE',/\bceuta\b/],['ML',/\bmelilla\b/],['CT',/\b(barcelona|cataluña|catalunya|girona|tarragona|lleida)\b/],['AN',/\b(andalucía|sevilla|málaga|granada|cádiz|huelva|almería|jaén)\b/],['GA',/\b(galicia|vigo|ourense|pontevedra|a coruña)\b/],['CN',/\b(canarias|tenerife|gran canaria|lanzarote)\b/],['IB',/\b(baleares|mallorca|menorca|ibiza)\b/],['VC',/\b(valencia|alicante|castellón)\b/],['AR',/\b(aragón|zaragoza|huesca|teruel)\b/],['AS',/\b(asturias|oviedo|gijón)\b/],['CB',/\b(cantabria|santander)\b/],['CM',/\b(castilla-la mancha|albacete|ciudad real|cuenca|toledo)\b/],['CL',/\b(castilla y león|valladolid|burgos|salamanca|segovia)\b/],['EX',/\b(extremadura|badajoz|cáceres)\b/],['MC',/\b(murcia|cartagena)\b/],['NC',/\b(navarra|pamplona)\b/],['PV',/\b(país vasco|bilbao|euskadi|vitoria)\b/],['RI',/\b(la rioja|logroño)\b/],['MD',/\bmadrid\b/]];
      var found=rules.filter(function(r){return r[1].test(t);});if(found.length===1)return found[0][0];
    }
    if(item.country==='GB'){
      var rr=[['ENG',/\b(england|london|manchester|birmingham|yorkshire|cornwall|norfolk|kent|bedfordshire|bunyan|liverpool)\b/],['SCT',/\b(scotland|scottish|edinburgh|glasgow)\b/],['WLS',/\b(wales|welsh|cardiff|swansea)\b/],['NIR',/\b(northern ireland|belfast|derry)\b/]];
      var hit=rr.filter(function(r){return r[1].test(t);});if(hit.length===1)return hit[0][0];
    }
    return '';
  }
  function regionName(country,id){var hit=regions(country).filter(function(p){return p.id===id;})[0];return hit?hit.name:'';}
  function valid(item,config){return item&&item.country===config.country&&secure(item.link)&&freshTime(Date.parse(item.date))&&(config.readLang==='original'||item.lang===config.readLang||!!(item.translations&&item.translations[config.readLang]&&item.translations[config.readLang].title));}
  function items(config){return (data&&Array.isArray(data.items)?data.items:[]).filter(function(i){return valid(i,config);});}
  function categoryOf(i){var n=categories.map(function(c){return c.name;}).indexOf(i.category);return n<0?1:n;}
  function rows(n,config){
    var wanted=selection(config);
    return items(config).filter(function(i){
      var reg=regionOf(i);
      if(n===REGIONAL)return !!reg&&wanted.indexOf(reg)>=0;
      return categoryOf(i)===n;
    }).map(function(i){
      var t=config.readLang!=='original'&&config.readLang!==i.lang&&i.translations&&i.translations[config.readLang];
      var reg=regionOf(i);
      return {country:i.country,lang:i.lang,readLang:t&&t.title?config.readLang:i.lang,source:i.source,publisherType:i.publisher_type||'',province:n===REGIONAL?regionName(i.country,reg):'',region:reg,
        title:t&&t.title||i.title,desc:t&&t.title?(t.description||''):(i.description||''),detail:t&&t.title?(t.detail||t.description||''):(i.detail||i.description||''),originalTitle:i.title,originalDesc:i.description||'',credit:i.credit||'',link:i.link,t:Date.parse(i.date),international:true};
    });
  }
  function countRegions(config){var a={};rows(REGIONAL,config).forEach(function(i){a[i.region]=true;});return Object.keys(a).length;}
  function refresh(){if(active)return active;active=get('international-data.json?t='+Date.now(),12000).catch(function(){return get('../lg-news-international/data.json?t='+Date.now(),12000);}).then(function(raw){
    var d=JSON.parse(raw);if(!Array.isArray(d.items))throw Error('Invalid data');data=d;saveLocal('lg-news.international.data.1',d,true);return true;
  }).catch(function(){return false;}).then(function(ok){active=null;return ok;});return active;}
  function availability(config,country){
    var c=Object.assign({},config,{country:country});
    if(nativeMode(c))return null;
    return items(c).length;
  }
  function coverage(config){
    var counts=Object.create(null);
    categories.forEach(function(c,n){var count=rows(n,config).length;if(count)counts[c.name]=count;});
    return Object.keys(counts).map(function(k){return k+': '+counts[k];}).join(' · ');
  }
  function info(config){
    var count=items(config).length,raw=(data&&data.items||[]).filter(function(i){return i.country===config.country&&freshTime(Date.parse(i.date));}).length;
    return countries[config.country]+' · '+languages[config.readLang]+' · '+count+' wiadomości w wybranym języku'+(raw>count?' (pominięto '+(raw-count)+' bez tłumaczenia)':'')+'. '+(data?'Baza: '+String(data.generated_at||'').slice(0,16).replace('T',' ')+' UTC.':'Oczekiwanie na bazę tłumaczeń.')+' Regiony z danymi: '+countRegions(config)+' z '+selection(config).length+'.';
  }
  function flag(country){var e=el('span','country-flag flag-'+country);e.setAttribute('aria-label',countries[country]||country);e.title=countries[country]||country;return e;}
  function mark(item){var src=item.lang||'pl',dest=item.readLang||src;return src.toUpperCase()+(src!==dest?' → '+dest.toUpperCase():'');}
  return {countries:countries,languages:languages,regions:regions,keys:keys,normalize:normalize,nativeMode:nativeMode,selection:selection,setSelection:setSelection,rows:rows,countRegions:countRegions,refresh:refresh,info:info,availability:availability,coverage:coverage,flag:flag,mark:mark};
})();
