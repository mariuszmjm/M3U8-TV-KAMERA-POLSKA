'use strict';
// Local commercial partner registry. No authentication or shared production data.
var Partners=(function(){
  var MAX=24,COUNTRIES=['ALL','PL','DE','ES','PT','GB','US','FR','RU','CN'];
  function str(v,n){return typeof v==='string'?v.slice(0,n):'';}
  function countryCode(v){v=String(v||'ALL').toUpperCase();return COUNTRIES.indexOf(v)>=0?v:'ALL';}
  function empty(country){return {name:'',slogan:'',logo:'',website:'',slot:0,country:countryCode(country),enabled:true};}
  function normalize(config){
    // Migrate all prior versions without discarding country, slot, logo or link.
    if(!Array.isArray(config.partners)&&Array.isArray(config.advertisers))config.partners=config.advertisers;
    if(config.adMode!==undefined)config.partnerMode=Number(config.adMode);
    if(config.adIndex!==undefined)config.partnerSlot=Number(config.adIndex);
    if(!config.website&&config.adUrl)config.website=config.adUrl;
    config.partnerMode=[0,1,2].indexOf(Number(config.partnerMode))>=0?Number(config.partnerMode):1;
    config.partnerSlot=Math.max(0,Math.min(8,Number(config.partnerSlot)||0));
    if(!Array.isArray(config.partners)){
      config.partners=[];
      if(config.logo||config.slogan||config.website){
        config.partners.push({name:config.slogan||'Dotychczasowy partner',slogan:config.slogan||'',logo:config.logo||'',website:config.website||'',slot:config.partnerSlot,country:'ALL',enabled:true});
      }
    }
    config.partners=config.partners.filter(function(a){return a&&typeof a==='object';}).slice(0,MAX).map(function(a){
      var slot=Number(a.slot);
      return {name:str(a.name,100),slogan:str(a.slogan,42),logo:str(a.logo,1400000),website:str(a.website||a.adUrl,2048),slot:slot>=0&&slot<=8&&Math.floor(slot)===slot?slot:0,country:countryCode(a.country),enabled:a.enabled!==false};
    });
    // Once migrated, do not resurrect deleted entries or store a second copy of a data URI.
    delete config.logo;delete config.slogan;delete config.website;
    delete config.advertisers;delete config.adMode;delete config.adIndex;delete config.adUrl;
    return config;
  }
  function logoUrl(s){return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s||'')?s:secure(s);}
  function validate(a){
    if(a.logo&&!logoUrl(a.logo))return 'Nieprawidłowy adres lub format logo.';
    if(a.website&&!secure(a.website))return 'Podaj pełny adres HTTPS strony partnera.';
    if(a.enabled&&(!a.logo&&!String(a.slogan||'').trim()))return 'Dodaj logo lub tekst reklamy.';
    return '';
  }
  function choose(config,index,count,page,sourceCountry){
    if(index<0||index>=count)return null;
    if(Number(config.partnerMode)===1)return Number(config.partnerSlot)===0||index===Math.min(count,Number(config.partnerSlot))-1?{partnerMode:1}:null;
    if(Number(config.partnerMode)!==2)return null;
    var country=countryCode(sourceCountry||config.country||'PL');
    var active=(config.partners||[]).filter(function(a){
      var c=countryCode(a.country);
      return a.enabled!==false&&(a.logo||a.slogan)&&!validate(a)&&(c==='ALL'||c===country);
    });
    // Exact country/slot wins, then global slot, then country-wide and global fallback.
    var pools=[
      active.filter(function(a){return countryCode(a.country)===country&&Number(a.slot)===index+1;}),
      active.filter(function(a){return countryCode(a.country)==='ALL'&&Number(a.slot)===index+1;}),
      active.filter(function(a){return countryCode(a.country)===country&&Number(a.slot)===0;}),
      active.filter(function(a){return countryCode(a.country)==='ALL'&&Number(a.slot)===0;})
    ];
    var pool=pools.filter(function(p){return p.length;})[0];
    if(!pool)return null;
    var offset=Math.max(0,Number(page)||0)+(Number(pool[0].slot)===0?index:0);
    return Object.assign({},pool[offset%pool.length],{partnerMode:2});
  }
  function plan(config,count,page){
    var result=[];
    for(var i=0;i<count;i++)result.push(choose(config,i,count,page,config.country));
    return result;
  }
  return {MAX:MAX,empty:empty,normalize:normalize,logoUrl:logoUrl,validate:validate,choose:choose,plan:plan};
})();
