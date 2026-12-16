'use strict';
// Local advertiser registry. No authentication or shared production data.
var Ads=(function(){
  var MAX=24;
  function str(v,n){return typeof v==='string'?v.slice(0,n):'';}
  function empty(){return {name:'',slogan:'',logo:'',adUrl:'',slot:0,enabled:true};}
  function normalize(config){
    if(!Array.isArray(config.advertisers)){
      config.advertisers=[];
      if(config.logo||config.slogan||config.adUrl){
        config.advertisers.push({name:config.slogan||'Dotychczasowy reklamodawca',slogan:config.slogan||'',logo:config.logo||'',adUrl:config.adUrl||'',slot:config.adIndex,enabled:true});
      }
    }
    config.advertisers=config.advertisers.filter(function(a){return a&&typeof a==='object';}).slice(0,MAX).map(function(a){
      var slot=Number(a.slot);
      return {name:str(a.name,100),slogan:str(a.slogan,42),logo:str(a.logo,1400000),adUrl:str(a.adUrl,2048),slot:slot>=0&&slot<=8&&Math.floor(slot)===slot?slot:0,enabled:a.enabled!==false};
    });
    // Once migrated, do not resurrect deleted entries or store a second copy of a data URI.
    delete config.logo;delete config.slogan;delete config.adUrl;
    return config;
  }
  function logoUrl(s){return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s||'')?s:secure(s);}
  function validate(a){
    if(a.logo&&!logoUrl(a.logo))return 'Nieprawidłowy adres lub format logo.';
    if(a.adUrl&&!secure(a.adUrl))return 'Podaj pełny adres HTTPS strony reklamodawcy.';
    if(a.enabled&&(!a.name.trim()||(!a.logo&&!a.slogan.trim())))return 'Wpisz nazwę oraz dodaj logo lub tekst reklamy.';
    return '';
  }
  function choose(config,index,count,page){
    if(config.adMode===1)return config.adIndex===0||index===Math.min(count,config.adIndex)-1?{adMode:1}:null;
    if(config.adMode!==2)return null;
    var active=(config.advertisers||[]).filter(function(a){return a.enabled&&(a.logo||a.slogan)&&!validate(a);});
    var exact=active.filter(function(a){return a.slot===index+1;});
    var shared=active.filter(function(a){return a.slot===0;});
    var pool=exact.length?exact:shared;
    if(!pool.length)return null;
    var offset=Math.max(0,page||0)+(exact.length?0:index);
    return Object.assign({adMode:2},pool[offset%pool.length]);
  }
  return {MAX:MAX,empty:empty,normalize:normalize,logoUrl:logoUrl,validate:validate,choose:choose};
})();
