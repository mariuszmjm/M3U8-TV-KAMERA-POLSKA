'use strict';
// A public, read-only snapshot. Only the authenticated administrator writes it.
var CentralPartners=(function(){
  var key='lg-news.central-partners.1',current=read(stored(key,null)),busy=false;
  function read(d){
    if(!d||d.schema!==1||d.active!==true||!Array.isArray(d.partners)||d.partners.length>24||typeof d.revision!=='number'||d.revision<1)return null;
    var list=d.partners.map(function(a){
      if(!a||typeof a!=='object')return null;
      var p=Partners.normalize({partnerMode:2,partners:[a]}).partners[0];
      if(!p||Partners.validate(p))return null;
      p.category=typeof a.category==='number'&&a.category>=0&&a.category<categories.length&&a.category%1===0?a.category:-1;
      p.start=typeof a.start==='string'?a.start:'';
      p.end=typeof a.end==='string'?a.end:'';
      p.weight=[1,2,3,4].indexOf(a.weight)>=0?a.weight:1;
      return p;
    });
    if(list.some(function(a){return !a;}))return null;
    return {schema:1,active:true,revision:d.revision,updatedAt:d.updatedAt,partnerMode:d.partnerMode===0?0:2,partners:list};
  }
  function refresh(callback){
    if(busy)return;busy=true;
    get('partners-public.json?t='+Date.now(),9000).then(function(raw){
      busy=false;var next;
      try{next=read(JSON.parse(raw));}catch(e){return;}
      if(!next||(current&&next.revision<current.revision))return;
      var changed=!current||next.revision!==current.revision;
      current=next;saveLocal(key,current,true);
      if(changed&&callback)callback();
    },function(){busy=false;});
  }
  function choose(settings,index,count,page,country,category){
    if(!current)return Partners.choose(settings,index,count,page,country);
    var today=new Date(),date=today.getFullYear()+'-'+two(today.getMonth()+1)+'-'+two(today.getDate());
    // Calendar dates use device local dates, inclusive.
    var pool=[];
    current.partners.forEach(function(a){
      if(!a.enabled||(a.category!==-1&&a.category!==category)||(a.start&&date<a.start)||(a.end&&date>a.end))return;
      for(var i=0;i<a.weight;i++)pool.push(a);
    });
    return Partners.choose({partnerMode:current.partnerMode,partners:pool,country:country},index,count,page,country);
  }
  return {active:function(){return !!current;},refresh:refresh,choose:choose,revision:function(){return current?current.revision:0;}};
})();
