'use strict';
// A separate reading language and publisher country. No browser-side translation.
var IntlNews=(function(){
  var countries={"PL":"Polska","DE":"Niemcy","ES":"Hiszpania","PT":"Portugalia","GB":"Wielka Brytania","FR":"Francja","AT":"Austria","BE":"Belgia","CH":"Szwajcaria","CZ":"Czechy","SK":"Słowacja","NL":"Holandia","IT":"Włochy","IE":"Irlandia","DK":"Dania","NO":"Norwegia","SE":"Szwecja","FI":"Finlandia","IS":"Islandia","EE":"Estonia","LV":"Łotwa","LT":"Litwa","UA":"Ukraina","RO":"Rumunia","BG":"Bułgaria","HU":"Węgry","GR":"Grecja","HR":"Chorwacja","SI":"Słowenia","RS":"Serbia","BA":"Bośnia i Hercegowina","ME":"Czarnogóra","MK":"Macedonia Północna","AL":"Albania","MD":"Mołdawia","LU":"Luksemburg","MT":"Malta","CY":"Cypr","AD":"Andora","MC":"Monako","SM":"San Marino","LI":"Liechtenstein","VA":"Watykan","XK":"Kosowo","US":"USA","CA":"Kanada","MX":"Meksyk","BZ":"Belize","GT":"Gwatemala","HN":"Honduras","SV":"Salwador","NI":"Nikaragua","CR":"Kostaryka","PA":"Panama","CU":"Kuba","DO":"Dominikana","HT":"Haiti","JM":"Jamajka","BS":"Bahamy","BB":"Barbados","AG":"Antigua i Barbuda","DM":"Dominika","GD":"Grenada","KN":"Saint Kitts i Nevis","LC":"Saint Lucia","VC":"Saint Vincent i Grenadyny","TT":"Trynidad i Tobago","PR":"Portoryko","BR":"Brazylia","AR":"Argentyna","CL":"Chile","PE":"Peru","CO":"Kolumbia","EC":"Ekwador","UY":"Urugwaj","PY":"Paragwaj","BO":"Boliwia","GY":"Gujana","SR":"Surinam","VE":"Wenezuela","GF":"Gujana Francuska","JP":"Japonia","KR":"Korea Południowa","CN":"Chiny","KP":"Korea Północna","TW":"Tajwan","MN":"Mongolia","SG":"Singapur","MY":"Malezja","ID":"Indonezja","VN":"Wietnam","TH":"Tajlandia","PH":"Filipiny","KH":"Kambodża","LA":"Laos","MM":"Mjanma","BN":"Brunei","TL":"Timor Wschodni","IN":"Indie","NP":"Nepal","BD":"Bangladesz","LK":"Sri Lanka","PK":"Pakistan","AF":"Afganistan","BT":"Bhutan","MV":"Malediwy","RU":"Rosja","KZ":"Kazachstan","UZ":"Uzbekistan","KG":"Kirgistan","TJ":"Tadżykistan","TM":"Turkmenistan","IR":"Iran","AM":"Armenia","AZ":"Azerbejdżan","GE":"Gruzja","TR":"Turcja","IL":"Izrael","PS":"Palestyna","JO":"Jordania","LB":"Liban","SY":"Syria","IQ":"Irak","SA":"Arabia Saudyjska","AE":"Zjednoczone Emiraty Arabskie","QA":"Katar","BH":"Bahrajn","KW":"Kuwejt","OM":"Oman","YE":"Jemen","MA":"Maroko","DZ":"Algieria","TN":"Tunezja","LY":"Libia","EG":"Egipt","SD":"Sudan","ZA":"RPA","KE":"Kenia","TZ":"Tanzania","UG":"Uganda","RW":"Rwanda","GH":"Ghana","NG":"Nigeria","SN":"Senegal","BW":"Botswana","NA":"Namibia","ET":"Etiopia","CI":"Wybrzeże Kości Słoniowej","MG":"Madagaskar","AO":"Angola","BJ":"Benin","BF":"Burkina Faso","BI":"Burundi","CV":"Republika Zielonego Przylądka","CM":"Kamerun","CF":"Republika Środkowoafrykańska","TD":"Czad","KM":"Komory","CG":"Kongo","CD":"Demokratyczna Republika Konga","DJ":"Dżibuti","GQ":"Gwinea Równikowa","ER":"Erytrea","SZ":"Eswatini","GA":"Gabon","GM":"Gambia","GN":"Gwinea","GW":"Gwinea Bissau","LS":"Lesotho","LR":"Liberia","MW":"Malawi","ML":"Mali","MR":"Mauretania","MU":"Mauritius","MZ":"Mozambik","NE":"Niger","ST":"Wyspy Świętego Tomasza i Książęca","SC":"Seszele","SL":"Sierra Leone","SO":"Somalia","SS":"Sudan Południowy","TG":"Togo","ZM":"Zambia","ZW":"Zimbabwe","AU":"Australia","NZ":"Nowa Zelandia","PG":"Papua-Nowa Gwinea","FJ":"Fidżi","WS":"Samoa","TO":"Tonga","VU":"Vanuatu","SB":"Wyspy Salomona","KI":"Kiribati","TV":"Tuvalu","NR":"Nauru","PW":"Palau","FM":"Mikronezja","MH":"Wyspy Marshalla","CK":"Wyspy Cooka","NU":"Niue","NC":"Nowa Kaledonia","PF":"Polinezja Francuska","GU":"Guam","AS":"Samoa Amerykańskie","MP":"Mariany Północne","MIX":"Wybrane obszary"};
  var zoneList=[{"id":"EU","name":"Europa","codes":["PL","DE","ES","PT","GB","FR","AT","BE","CH","CZ","SK","NL","IT","IE","DK","NO","SE","FI","IS","EE","LV","LT","UA","RO","BG","HU","GR","HR","SI","RS","BA","ME","MK","AL","MD","LU","MT","CY","AD","MC","SM","LI","VA","XK"]},{"id":"US","name":"USA","codes":["US"]},{"id":"CA","name":"Kanada","codes":["CA"]},{"id":"CAM","name":"Meksyk, Ameryka Środkowa i Karaiby","codes":["MX","BZ","GT","HN","SV","NI","CR","PA","CU","DO","HT","JM","BS","BB","AG","DM","GD","KN","LC","VC","TT","PR"]},{"id":"SA","name":"Ameryka Południowa","codes":["BR","AR","CL","PE","CO","EC","UY","PY","BO","GY","SR","VE","GF"]},{"id":"AS","name":"Azja Wschodnia, Południowa i Południowo-Wschodnia","codes":["JP","KR","CN","KP","TW","MN","SG","MY","ID","VN","TH","PH","KH","LA","MM","BN","TL","IN","NP","BD","LK","PK","AF","BT","MV"]},{"id":"AC","name":"Azja Środkowa, Zachodnia i Północna","codes":["RU","KZ","UZ","KG","TJ","TM","IR","AM","AZ","GE","TR","IL","PS","JO","LB","SY","IQ","SA","AE","QA","BH","KW","OM","YE"]},{"id":"AN","name":"Afryka Północna","codes":["MA","DZ","TN","LY","EG","SD"]},{"id":"AFS","name":"Afryka Subsaharyjska","codes":["ZA","KE","TZ","UG","RW","GH","NG","SN","BW","NA","ET","CI","MG","AO","BJ","BF","BI","CV","CM","CF","TD","KM","CG","CD","DJ","GQ","ER","SZ","GA","GM","GN","GW","LS","LR","MW","ML","MR","MU","MZ","NE","ST","SC","SL","SO","SS","TG","ZM","ZW"]},{"id":"OC","name":"Australia i Oceania","codes":["AU","NZ","PG","FJ","WS","TO","VU","SB","KI","TV","NR","PW","FM","MH","CK","NU","NC","PF","GU","AS","MP"]}];
  var reviewedOnly=['RU','CN','IR','CU','KP'];
  var excludedThemes=['Polska','Świat'];
  function editorialAllowed(i){return reviewedOnly.indexOf(i.country)<0||(i.editorial_reviewed===true&&excludedThemes.indexOf(i.category)<0);}
  function countryCodes(){return Object.keys(countries).filter(function(k){return k!=='MIX';});}
  function countryLabel(k){return countries[k]||k;}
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
  function selectedCountries(config){var c=config&&config.sourceCountries;return countryCodes().filter(function(k){return Array.isArray(c)?c.indexOf(k)>=0:k===(config&&config.country||'PL');});}
  function setCountries(config,values){
    var chosen=countryCodes().filter(function(k){return values.indexOf(k)>=0;});
    if(!chosen.length)return false;
    config.sourceCountries=chosen;config.country=chosen.length===1?chosen[0]:'MIX';return true;
  }
  function chooseArea(config,values,multiple){
    if(!multiple)return setCountries(config,values);
    var selected=selectedCountries(config),all=values.every(function(k){return selected.indexOf(k)>=0;});
    return setCountries(config,all?selected.filter(function(k){return values.indexOf(k)<0;}):selected.concat(values));
  }
  function regions(country,config){
    if(country==='MIX')return selectedCountries(config).map(function(k){return {id:k,name:countryLabel(k),cities:[]};});
    if(country==='PL')return provinces;
    if(!lists[country]&&countries[country])return [{id:'ALL',name:'Cały kraj',cities:[]}];
    return (lists[country]||[]).map(function(x){return {id:x[0],name:x[1],cities:[x[2]]};});
  }
  function keys(country,config){return regions(country,config).map(function(p){return p.id;});}
  function filters(config){
    var zones=zoneList.slice(),north=zones.filter(function(z){return z.id==='AN';})[0],south=zones.filter(function(z){return z.id==='AFS';})[0];
    function volume(z){return (data&&Array.isArray(data.items)?data.items:[]).filter(function(i){return valid(i,Object.assign({},config,{sourceCountries:z.codes,country:'MIX'}));}).length;}
    // Split only with a useful corpus on both sides; selections are stored by country so they survive regrouping.
    if((function(){var n=volume(north),s=volume(south);return n+s<40||n<10||s<10;})()){
      zones=zones.filter(function(z){return z.id!=='AN'&&z.id!=='AFS';});
      zones.splice(zones.length-1,0,{id:'AF',name:'Afryka',codes:north.codes.concat(south.codes)});
    }
    return zones;
  }
  function normalize(config){
    if(!setCountries(config,selectedCountries(config)))setCountries(config,['PL']);
    if(!languages[config.readLang])config.readLang='pl';
    var old=config.foreignRegions||{},next={};
    countryCodes().filter(function(c){return c!=='PL';}).forEach(function(c){next[c]=keys(c).filter(function(k){return !Array.isArray(old[c])||old[c].indexOf(k)>=0;});});
    config.foreignRegions=next;
    return config;
  }
  function nativeMode(config){return config.country==='PL'&&(config.readLang==='pl'||config.readLang==='original');}
  function selection(config){if(config.country==='MIX')return selectedCountries(config).filter(function(k){return !Array.isArray(config.mixedRegionExcluded)||config.mixedRegionExcluded.indexOf(k)<0;});return config.country==='PL'?config.regions:(config.foreignRegions[config.country]||[]);}
  function setSelection(config,values){if(config.country==='MIX')config.mixedRegionExcluded=selectedCountries(config).filter(function(k){return values.indexOf(k)<0;});else if(config.country==='PL')config.regions=values;else config.foreignRegions[config.country]=values;}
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
  function valid(item,config){return item&&SourceRights.allowed(item,config)&&editorialAllowed(item)&&countries[item.country]&&item.country!=='MIX'&&(Array.isArray(config.sourceCountries)?config.sourceCountries.indexOf(item.country)>=0:item.country===(config.country||'PL'))&&secure(item.link)&&freshTime(Date.parse(item.date))&&(config.readLang==='original'||item.lang===config.readLang||!!(item.translations&&item.translations[config.readLang]&&item.translations[config.readLang].title));}
  function items(config){return (data&&Array.isArray(data.items)?data.items:[]).filter(function(i){return valid(i,config);});}
  function categoryOf(i){var n=categories.map(function(c){return c.name;}).indexOf(i.category);return n<0?1:n;}
  function rows(n,config){
    var wanted=selection(config);
    return items(config).filter(function(i){
      var reg=regionOf(i);
      if(n===REGIONAL){if(config.country==='MIX')return wanted.indexOf(i.country)>=0&&(!!reg||categoryOf(i)===REGIONAL);return reg?wanted.indexOf(reg)>=0:categoryOf(i)===REGIONAL&&wanted.indexOf('ALL')>=0;}
      return categoryOf(i)===n;
    }).sort(function(a,b){
      // Recent stories first within each topic. Preserve country selection, never backfill another edition.
      var cutoff=Date.now()-3*86400000;
      var af=a.rights==='B'&&Date.parse(a.date)>=cutoff,bf=b.rights==='B'&&Date.parse(b.date)>=cutoff;
      return Number(bf)-Number(af)||Date.parse(b.date)-Date.parse(a.date);
    }).map(function(i){
      var t=config.readLang!=='original'&&config.readLang!==i.lang&&i.translations&&i.translations[config.readLang];
      var reg=regionOf(i);
      return {country:i.country,publisherCountry:i.publisher_country||i.country,lang:i.lang,readLang:t&&t.title?config.readLang:i.lang,source:i.source+(i.publisher_country&&i.publisher_country!==i.country?' · '+(i.publisher_country==='INT'?'międzynarodowe':countryLabel(i.publisher_country)):''),publisherType:i.publisher_type||'',province:n===REGIONAL?(config.country==='MIX'?countryLabel(i.country)+(reg?' · '+regionName(i.country,reg):''):regionName(i.country,reg)): '',region:config.country==='MIX'?i.country:(reg||'ALL'),
        title:t&&t.title||i.title,rights:i.rights,desc:i.rights==='B'?(t&&t.description||i.description):'',detail:i.rights==='B'?(t&&t.description||i.description):'',originalTitle:i.title,originalDesc:i.rights==='B'?i.description:'',credit:SourceRights.credit(i),link:i.link,t:Date.parse(i.date),datePrecision:i.date_precision||'',international:true};
    });
  }
  function countRegions(config){var a={};rows(REGIONAL,config).forEach(function(i){a[i.region]=true;});return Object.keys(a).length;}
  function refresh(){if(active)return active;active=get('international-data.json?t='+Date.now(),12000).catch(function(){return get('../lg-news-international/data.json?t='+Date.now(),12000);}).then(function(raw){
    var d=JSON.parse(raw);if(!Array.isArray(d.items))throw Error('Invalid data');data=d;saveLocal('lg-news.international.data.1',d,true);return true;
  }).catch(function(){return false;}).then(function(ok){active=null;return ok;});return active;}
  function availability(config,country){
    var c=Object.assign({},config,{country:country,sourceCountries:[country]});
    if(nativeMode(c))return null;
    return items(c).length;
  }
  function coverage(config){
    var counts=Object.create(null);
    categories.forEach(function(c,n){var count=rows(n,config).length;if(count)counts[c.name]=count;});
    return Object.keys(counts).map(function(k){return k+': '+counts[k];}).join(' · ');
  }
  function stale(){var t=Date.parse(data&&data.generated_at||'');return !isFinite(t)||Date.now()-t>2.5*60*60*1000||t>Date.now()+5*60000;}
  function info(config){
    var count=items(config).length,raw=(data&&data.items||[]).filter(function(i){return selectedCountries(config).indexOf(i.country)>=0&&freshTime(Date.parse(i.date));}).length;
    return countryLabel(config.country)+' · '+languages[config.readLang]+' · '+count+' wiadomości w wybranym języku'+(raw>count?' (pominięto '+(raw-count)+' bez tłumaczenia)':'')+'. '+(data?'Baza: '+String(data.generated_at||'').slice(0,16).replace('T',' ')+' UTC.':'Oczekiwanie na bazę tłumaczeń.')+ (stale()?' UWAGA: baza nieaktualna lub brak daty; plan odświeżania co godzinę.':' Plan odświeżania co godzinę.')+' Regiony z danymi: '+countRegions(config)+' z '+selection(config).length+'.';
  }
  function flag(country){var known=['PL','DE','ES','PT','GB','US','FR'].indexOf(country)>=0,e=el('span','country-flag '+(known?'flag-'+country:'flag-code'),known?'':country==='MIX'?'🌐':country);e.setAttribute('aria-label',countryLabel(country));e.title=countryLabel(country);return e;}
  function mark(item){var src=item.lang||'pl',dest=item.readLang||src;return src.toUpperCase()+(src!==dest?' → '+dest.toUpperCase():'');}
  return {countries:countries,countryCodes:countryCodes,countryLabel:countryLabel,selectedCountries:selectedCountries,setCountries:setCountries,chooseArea:chooseArea,filters:filters,languages:languages,regions:regions,keys:keys,normalize:normalize,nativeMode:nativeMode,selection:selection,setSelection:setSelection,rows:rows,countRegions:countRegions,refresh:refresh,info:info,availability:availability,coverage:coverage,stale:stale,flag:flag,mark:mark};
})();
