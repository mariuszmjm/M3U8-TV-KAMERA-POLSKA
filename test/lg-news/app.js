'use strict';
var prefKey='lg-news.preferences.1';
var newsThemes=[['Granatowy','navy'],['Morski','sea'],['Ciepły','warm'],['Pomarańczowy','orange'],['Fioletowy','violet'],['Klasyczny','classic']];
function validNewsTheme(value){return newsThemes.some(function(pair){return pair[1]===value;})?value:'navy';}
function applyNewsTheme(value){
  var theme=validNewsTheme(value);
  document.documentElement.setAttribute('data-news-theme',theme);
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute('content',({navy:'#243d58',sea:'#204846',warm:'#514034',orange:'#71381e',violet:'#493d64',classic:'#090d16'})[theme]);
}
function defaults(){
  return {weights:[2,2,2,2,2,2,2,0,2,2,2,2,1,1,1,1,1,1,1,1,1,1],regions:regionKeys.slice(),country:'PL',readLang:'pl',foreignRegions:{},rows:7,delay:25,images:true,theme:'navy',usageMode:'home',partnerMode:1,partnerSlot:3,slogan:'',logo:'',website:''};
}
function preferences(){
  var saved=stored(prefKey,{}),config=defaults();
  // Preserve all eight legacy weights and the radio and advertising preferences.
  var weights=config.weights.map(function(value,n){
    var v=saved.weights&&saved.weights[n];
    return [0,1,2,4].indexOf(v)>=0?v:value;
  });
  var regions=regionKeys.filter(function(key){return !Array.isArray(saved.regions)||saved.regions.indexOf(key)>=0;});
  if(!weights.some(Boolean))weights=config.weights;
  if(!regions.length&&weights[REGIONAL])regions=regionKeys.slice();
  return Partners.normalize(IntlNews.normalize(Object.assign(config,saved,{weights:weights,regions:regions,theme:validNewsTheme(saved.theme)})));
}
var settings=preferences(),draft,modal='',returnTo,paused=false,needBoard=false;
var rotation,boardPages=[],page=-1,rotTimer,idleUntil=0;
function arm(){
  clearTimeout(rotTimer);
  if(!paused&&!modal&&!document.hidden)rotTimer=setTimeout(function(){
    if(Date.now()>idleUntil)changePage(1);
    else arm();
  },settings.delay*1000);
}
function tick(){
  var d=new Date(),days=['Niedziela','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota'];
  var months='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ');
  $('today').textContent=days[d.getDay()]+', '+d.getDate()+' '+months[d.getMonth()];
  $('clock').innerHTML=hm(d)+'<small>:'+two(d.getSeconds())+'</small>';
  if(d.getSeconds()===0)News.status();
}
function partnerTile(config,interactive){
  var url=interactive&&config.partnerMode===2?secure(config.website):'';
  var area=el(url?'a':'span','partner-tile');
  if(url){area.href=url;area.target='_blank';area.rel='noopener noreferrer sponsored';area.classList.add('partner-link');area.title='Otwórz stronę partnera';}
  if(config.partnerMode===1){
    area.appendChild(el('small','','Partner – przykład'));
    area.classList.add('demo');
    var logo=el('strong');
    logo.innerHTML='<svg viewBox="0 0 42 36" aria-hidden="true"><g fill="none" stroke-width="4" transform="rotate(-32 21 18)"><ellipse cx="21" cy="18" rx="20" ry="9" stroke="#55d9ff"/><ellipse cx="21" cy="18" rx="10" ry="17" stroke="#fff"/></g></svg>orbita';
    area.appendChild(logo);
  }else{
    area.classList.add('custom');area.appendChild(el('small','partner-disclosure','Reklama'));area.setAttribute('aria-label',url?'Otwórz stronę partnera'+((config.name||config.slogan)?' – '+(config.name||config.slogan):''):'Logo partnera');
    if(config.logo){
      area.classList.add('has-logo');if(config.slogan)area.classList.add('has-slogan');
      var img=el('img');img.alt='Logo partnera';
      img.onerror=function(){img.hidden=true;if(!config.slogan)area.appendChild(el('span','slogan',config.name||'Brak grafiki'));if(area.closest('.news-slot'))updateStripDiagnostics();};
      img.onload=function(){if(area.closest('.news-slot'))updateStripDiagnostics();};
      img.src=Partners.logoUrl(config.logo);area.appendChild(img);
    }
    if(config.slogan)area.appendChild(el('span','slogan',config.slogan));
  }
  return area;
}
function newsStamp(item){return item.datePrecision==='day'?new Date(item.t).toISOString().slice(0,10):stamp(item.t);}
function sourceLine(item){
  return (IntlNews.countryLabel(item.country||'PL'))+' • '+(item.province?item.province+' • ':'')+item.source+(item.publisherType?' • '+item.publisherType:'')+' • '+IntlNews.mark(item);
}
function storyDescription(item){
  var desc=String(item.desc||'').trim();
  var title=String(item.title||'').trim();
  if(!desc||desc===title)return '';
  // Do not repeat the headline when the publisher includes it in the lead.
  if(title&&desc.indexOf(title)===0&&desc.length>title.length&&/^[\s:;.!?–—-]/.test(desc.slice(title.length))){
    desc=desc.slice(title.length).replace(/^[\s:;.!?–—-]+/,'');
  }
  return desc;
}
function makeRow(n,item,partnerConfig,emptySlot){
  var c=categories[n],slot=el('div','news-slot'),row=btn('',function(){if(item)openStory(n,item);},'strip c'+n);
  slot.appendChild(row);
  var badge=el('span','badge'),copy=el('span','copy'),meta=el('span','meta');
  badge.innerHTML=icon(c.icon);badge.appendChild(el('span','',emptySlot?'LIBRA NEWS':c.name));row.appendChild(badge);
  if(item){
    slot.dataset.country=item.country||'PL';
    meta.appendChild(IntlNews.flag(item.country||'PL'));
    var clock=el('span','news-clock');clock.innerHTML=icon('clock');meta.appendChild(clock);
    meta.appendChild(el('span','',newsStamp(item)));meta.appendChild(el('b'));if(item.province){
      meta.appendChild(el('span','province',item.province));meta.appendChild(el('b','sourceDot'));
    }
    meta.appendChild(el('span','publisher',item.source+(item.publisherType?' · '+item.publisherType:'')));
    if(item.readLang&&item.readLang!==item.lang){meta.appendChild(el('b'));meta.appendChild(el('span','lang-mark',IntlNews.mark(item)));}
    if(News.cached(n,item))meta.appendChild(el('span','cached','Z pamięci'));
    row.setAttribute('aria-label',c.name+' • '+item.title+' • '+sourceLine(item)+' • '+newsStamp(item));
  }else{
    row.disabled=true;row.classList.add(emptySlot?'empty-slot':'loading');row.setAttribute('aria-label',emptySlot?'Brak kolejnej wiadomości':'Pobieranie wiadomości');
  }
  copy.appendChild(el('span','title',item?item.title:emptySlot?'Brak kolejnej wiadomości w wybranych kategoriach':''));
  var summary=item?storyDescription(item):'';
  if(summary){
    row.classList.add('with-summary');
    copy.appendChild(el('span','summary',summary));
  }
  copy.appendChild(meta);row.appendChild(copy);
  // The right-hand field is a sibling of the news button, not an overlay.
  var media=el('div','media-panel');slot.appendChild(media);
  if(partnerConfig){
    slot.classList.add('has-media');media.appendChild(partnerTile(partnerConfig,!!item||!!emptySlot));
  }else if(settings.images){
    slot.classList.add('has-media');
    var pic=el('span','photo');
    if(n>=12){
      pic.classList.add('themed');pic.classList.add('c'+n);pic.innerHTML=icon(c.icon);
    }else if(n===11){
      pic.classList.add('nature');
      pic.innerHTML=icon('leaf');
    }else if(n>=8){
      pic.classList.add('extra');
      pic.style.setProperty('--x','50%');pic.style.setProperty('--y',(.35+(n-8)*49.65)+'%');
    }else{
      pic.style.setProperty('--x',n%2?'99.55%':'0.45%');
      pic.style.setProperty('--y',(.18+Math.floor(n/2)*33.21)+'%');
    }
    if(n<11)pic.appendChild(el('span'));media.appendChild(pic);
    if(item){media.onclick=function(){openStory(n,item);};media.style.cursor='pointer';}
  }else{media.hidden=true;row.classList.add('noimg');}
  return slot;
}
// Fit the viewport first, then fit text into that fixed row. Never let a headline
// or a partner-tile's intrinsic image size change the height of another row.
function rowHeightPlan(available,count,gap){
  return Math.max(0,Math.floor((available-gap*(count-1))/count));
}
function textLinePlan(available,titleLine,summaryLine,maxTitle,maxSummary,hasSummary){
  var title=Math.min(maxTitle,Math.max(0,Math.floor(available/titleLine)));
  if(title===0)return {title:0,summary:0};
  // Keep at least a one-line lead where a headline and a lead can both fit.
  if(hasSummary&&title>1&&available-title*titleLine<summaryLine&&available-titleLine>=summaryLine)title=1;
  return {title:title,summary:hasSummary?Math.min(maxSummary,Math.max(0,Math.floor((available-title*titleLine)/summaryLine))):0};
}
// Measure the actual rendered label, including the loaded font and Polish letters.
function fitBadge(row,mobile){
  var badge=row.querySelector('.badge'),label=badge&&badge.querySelector('span');
  if(!label)return;
  label.style.fontSize='';
  label.classList.remove('single-word');
  if(mobile)return;
  var single=!/\s/.test(label.textContent.trim());
  label.classList.toggle('single-word',single);
  var size=parseFloat(getComputedStyle(label).fontSize);
  if(!size||!label.clientWidth)return;
  // No split inside a word. Reduce only this label, and allow at most two lines.
  for(var i=0;i<36;i++){
    var line=parseFloat(getComputedStyle(label).lineHeight)||size*1.13;
    if(label.scrollWidth<=label.clientWidth+1&&label.scrollHeight<=Math.min(badge.clientHeight,Math.ceil(line*(single?1:2))+1))break;
    size*=.95;
    label.style.fontSize=size.toFixed(2)+'px';
  }
}
function fit(){
  var board=$('board'),list=board.children;
  var mobile=window.matchMedia('(max-width:720px),(max-aspect-ratio:11/10)').matches;
  var count=Math.max(4,Math.min(8,Number(settings.rows)||7));
  var gap=mobile?7:Math.max(4,Math.floor(window.innerHeight*(count===8?.0065:.0105)));
  // Measure from the fixed screen and header/footer, never from content-dependent rows.
  var screen=$('screen'),header=screen.querySelector('header'),footer=screen.querySelector('footer');
  var available=Math.max(0,screen.clientHeight-header.offsetHeight-footer.offsetHeight);
  board.classList.add('fixed-strips');
  board.classList.toggle('viewport-strips',!mobile);
  board.style.height=mobile?'':available+'px';
  board.style.flexBasis=mobile?'':available+'px';
  var height=mobile?(count===8?102:count===7?112:126):rowHeightPlan(available,count,gap);
  if(!height)return;
  board.setAttribute('data-strips',String(count));
  each(list,function(node,i){
    var row=node.querySelector('.strip');
    if(!row||!row.classList.contains('strip'))return;
    node.style.height=height+'px';node.style.maxHeight=height+'px';node.style.marginTop=mobile&&(i>0)?gap+'px':'0px';
    node.style.top=mobile?'':(i*(height+gap))+'px';
    row.style.height=height+'px';row.style.maxHeight=height+'px';
    var media=node.querySelector('.media-panel');if(media){media.style.height=height+'px';media.style.maxHeight=height+'px';}
    row.classList.remove('more','fewer','summary-two','summary-one','summary-none');
    fitBadge(row,mobile);
    var title=row.querySelector('.title'),copy=row.querySelector('.copy'),summary=row.querySelector('.summary'),meta=row.querySelector('.meta');
    if(!title||!copy||!meta)return;
    // Reset on resize; use pixel budgets, not the content's preferred height.
    [title,summary,meta].forEach(function(e){if(!e)return;e.style.fontSize='';e.style.lineHeight='';e.style.maxHeight='';e.style.webkitLineClamp='';e.style.display='';e.style.marginTop='';});
    copy.style.maxHeight='';copy.style.height='';
    if(!row.classList.contains('loading')&&!row.classList.contains('empty-slot')){
      var padding=mobile?8:Math.max(4,Math.floor(height*.06));
      var badge=mobile?row.querySelector('.badge'):null;
      var budget=Math.max(0,height-2*padding-(badge?badge.offsetHeight+5:0));
      var baseTitle=parseFloat(getComputedStyle(title).fontSize)||16;
      var baseMeta=parseFloat(getComputedStyle(meta).fontSize)||12;
      var baseSummary=summary?(parseFloat(getComputedStyle(summary).fontSize)||13):0;
      var titleSize=Math.min(baseTitle,Math.max(11,Math.floor(height*(count===8?.30:.34))));
      var metaSize=Math.min(baseMeta,Math.max(9,Math.floor(height*.19)));
      var summarySize=summary?Math.min(baseSummary,Math.max(10,Math.floor(height*.21))):0;
      var titleLine=Math.ceil(titleSize*1.16),metaLine=Math.ceil(metaSize*1.12),summaryLine=Math.ceil(summarySize*1.2);
      var metaGap=2,leadGap=summary?2:0;
      // Preserve source and headline even on an unusually short desktop window.
      if(budget<metaLine+metaGap+titleLine){
        metaSize=Math.max(8,Math.min(metaSize,Math.floor(budget*.32)));
        titleSize=Math.max(9,Math.min(titleSize,Math.floor((budget-metaSize-2)/1.16)));
        titleLine=Math.ceil(titleSize*1.16);metaLine=Math.ceil(metaSize*1.12);
      }
      copy.style.maxHeight=budget+'px';
      title.style.fontSize=titleSize+'px';title.style.lineHeight=titleLine+'px';
      meta.style.fontSize=metaSize+'px';meta.style.lineHeight=metaLine+'px';meta.style.maxHeight=metaLine+'px';meta.style.marginTop=metaGap+'px';
      var textBudget=Math.max(0,budget-metaLine-metaGap);
      if(summary){summary.style.fontSize=summarySize+'px';summary.style.lineHeight=summaryLine+'px';summary.style.marginTop=leadGap+'px';}
      var plan=textLinePlan(Math.max(0,textBudget-(summary?leadGap:0)),titleLine,summaryLine||1,2,count===8?1:3,!!summary);
      var lines=Math.max(1,plan.title);
      title.style.webkitLineClamp=String(lines);title.style.maxHeight=Math.min(textBudget,lines*titleLine)+'px';
      // Short titles may need only one line; spend any remaining room on the lead.
      if(summary){
        var used=Math.min(lines*titleLine,title.offsetHeight||lines*titleLine);
        var room=Math.max(0,textBudget-used-leadGap);
        var leadLines=Math.min(count===8?1:3,Math.floor(room/summaryLine));
        if(leadLines<1){summary.style.display='none';}
        else{summary.style.webkitLineClamp=String(leadLines);summary.style.maxHeight=(leadLines*summaryLine)+'px';}
      }
    }
    var photo=node.querySelector('.photo');
    if(!photo||(photo.classList.contains('nature')||photo.classList.contains('themed')))return;
    var w=photo.offsetWidth,h=photo.offsetHeight,inner=photo.firstChild;
    if(!inner||!w||!h)return;
    var width=Math.max(w,2*h),ph=width/2;
    inner.style.width=width+'px';inner.style.height=ph+'px';
    inner.style.top=(h-ph)/2+'px';inner.style.right=(w-width)*.33+'px';
  });
  updateStripDiagnostics();
}
function updateStripDiagnostics(){
  var board=$('board'),bounds=board.getBoundingClientRect(),slots=board.querySelectorAll('.news-slot'),shown=0,ads=0,adsShown=0,loaded=0,expected=Number(board.dataset.expectedPartners)||0;
  function visible(e){if(!e)return false;var b=e.getBoundingClientRect(),style=getComputedStyle(e);return b.width>2&&b.height>2&&b.bottom>bounds.top&&b.top<bounds.bottom&&style.display!=='none'&&style.visibility!=='hidden';}
  each(slots,function(slot){if(visible(slot.querySelector('.strip')))shown++;var ad=slot.querySelector('.partner-tile');if(ad){ads++;if(visible(ad))adsShown++;var img=ad.querySelector('img');if(!img||(img.complete&&img.naturalWidth>0))loaded++;}});
  var tag=$('stripCount');tag.textContent=(board.dataset.actual||'0')+'/'+(board.dataset.requested||settings.rows)+' · P '+shown+'/'+slots.length+' · R '+adsShown+'/'+expected;
  tag.title='Wiadomości / ustawienie; P – widoczne paski / utworzone; R – widoczne pola partnerów / przypisane. Wczytane grafiki: '+loaded+'/'+ads+'. Utworzone pola partnerów: '+ads+'/'+expected+'.';
  var details=$('partnerDiagnostics');if(details)details.textContent='Wersja 25 · '+tag.textContent+' · pola partnerów '+ads+'/'+expected+' · grafiki '+loaded+'/'+ads+' · kraj '+settings.country+' · tryb '+(CentralPartners.active()?'centralny v'+CentralPartners.revision():settings.partnerMode)+'.';
}
function render(rows){
  var main=$('board'),active=document.activeElement,focusRow=active.closest('.news-slot')||active,focusIndex=Array.prototype.indexOf.call(main.children,focusRow),wasAd=active.classList.contains('partner-link');
  var count=Math.max(4,Math.min(8,Number(settings.rows)||7));
  // Never render cached stories from a previous country selection.
  var allowed=IntlNews.selectedCountries(settings);
  rows=rows.filter(function(r){return !r.item||allowed.indexOf(r.item.country||'PL')>=0;});
  var actual=rows.filter(function(r){return !!r.item;}).length;
  var slots=rows.slice(0,count);
  if(slots.length){while(slots.length<count)slots.push({id:1,item:null,emptySlot:true});}
  main.textContent='';main.className=count<6?'large':count>7?'dense':'';
  main.dataset.actual=String(actual);main.dataset.requested=String(count);
  $('stripCount').textContent=actual+'/'+count;
  var expectedPartners=0;
  slots.forEach(function(r,k){var selected=settings.usageMode==='public'?CentralPartners.choose(settings,k,count,page,r.item&&r.item.country||settings.country,r.id):null;if(selected)expectedPartners++;main.appendChild(makeRow(r.id,r.item,selected,r.emptySlot));});
  main.dataset.expectedPartners=String(expectedPartners);
  if(!rows.length){
    var errorBox=el('div','empty');
    errorBox.appendChild(el('h3','',IntlNews.nativeMode(settings)?'Brak aktualnych wiadomości':'Brak aktualnych wiadomości z wybranego obszaru'));
    errorBox.appendChild(el('p','',News.busy()?'Pobieranie wiadomości…':IntlNews.nativeMode(settings)?'Sprawdź połączenie z internetem lub włącz więcej kategorii.':IntlNews.info(settings)+' Nie pokazujemy zastępczych wiadomości z innych państw. Wybierz inny kraj lub język, jeśli baza jest pusta.'));
    errorBox.appendChild(btn('Spróbuj ponownie',function(){News.refresh(true);},'primary'));
    main.appendChild(errorBox);
  }
  fit();
  if(focusIndex>=0&&slots.length){var node=main.children[Math.min(slots.length-1,focusIndex)],target=node.classList.contains('news-slot')?((wasAd&&node.querySelector('.partner-link'))||node.querySelector('.strip')):node;if(target&&target.disabled)target=node.querySelector('.partner-link')||main.querySelector('.strip:not(:disabled)');focusNode(target);}
}
function showLoading(){
  if(!IntlNews.nativeMode(settings)&&!News.count()){render([]);return;}
  var list=[],ids=[];
  topicOrder.forEach(function(i){if(settings.weights[i])ids.push(i);});
  for(var i=0;i<settings.rows&&ids.length;i++){
    var id=ids[i%ids.length];list.push({id:id,item:News.rows(id)[Math.floor(i/ids.length)]});
  }
  render(list);
}
function rebuildBoard(){
  boardPages=[];page=-1;rotation=new Rotation();needBoard=false;
  changePage(1);
}
function changePage(dir){
  if(needBoard&&!News.busy())return rebuildBoard();
  if(dir<0&&page>0)page--;
  else if(dir<0&&page===0&&boardPages.length>1)page=boardPages.length-1;
  else if(dir>0&&page+1<boardPages.length)page++;
  else{
    var rows=rotation.page(settings.weights,settings.rows,News.rows);
    if(!rows.length){
      if(News.busy())showLoading();else render([]);
      arm();return;
    }
    if(dir<0&&page===0)boardPages.unshift(rows);
    else{boardPages.push(rows);if(boardPages.length>24)boardPages.shift();page=boardPages.length-1;}
  }
  render(boardPages[page]);arm();
}
function togglePause(){
  paused=!paused;$('pause').firstChild.innerHTML=icon(paused?'play':'pause');
  $('pause').lastChild.textContent=paused?'Wznów':'Wstrzymaj';
  $('pause').setAttribute('aria-pressed',String(paused));
  if(!paused&&needBoard)rebuildBoard();
  arm();
}
$('pause').onclick=togglePause;$('next').onclick=function(){changePage(1);};$('prev').onclick=function(){changePage(-1);};
function openStory(n,item){
  $('storyTitle').textContent=item.title;
  var detail=storyDescription({title:item.title,desc:item.detail||item.desc});
  $('description').textContent=detail||'Źródło nie udostępniło dodatkowego opisu. Pełną wiadomość można przeczytać u wydawcy.';
  $('byline').textContent=sourceLine(item)+'  •  '+newsStamp(item);
  $('article').href=secure(item.link);
  $('originalBlock').hidden=true;$('originalToggle').hidden=!(item.originalTitle&&item.readLang!==item.lang);
  $('originalToggle').textContent='Pokaż oryginał';$('originalTitle').textContent=item.originalTitle||'';$('originalText').textContent=item.originalDesc||'';
  $('storyCredit').textContent=item.credit||'';$('storyCredit').hidden=!item.credit;
  openDialog('story',categories[n].name,categories[n].icon);
  $('heading').className='c'+n;$('story').scrollTop=0;
  $('back').focus();
}
$('originalToggle').onclick=function(){var block=$('originalBlock');block.hidden=!block.hidden;this.textContent=block.hidden?'Pokaż oryginał':'Ukryj oryginał';};
// Some TV browsers convert the remote Back key directly to browser navigation.
var localEntry=false;
window.addEventListener('popstate',function(){
  localEntry=false;
  if(modal)closeDialog();
});
function openDialog(id,title,mark){
  if(!modal){
    returnTo=document.activeElement;
    try{history.pushState({lgNews:true},'');localEntry=true;}catch(e){}
  }
  modal=id;arm();$('toast').hidden=true;$('veil').hidden=false;
  $('dialog').classList.toggle('story-dialog',id==='story');
  $('screen').setAttribute('aria-hidden','true');
  $('heading').className='';$('heading').innerHTML=icon(mark);$('heading').appendChild(document.createTextNode(title));
  if(id==='radio'){$('veil').hidden=true;return;}
  ['story','config'].forEach(function(k){$(k).hidden=k!==id;});
  $('close').focus();
}
function closeDialog(){
  if(!modal)return;
  if(modal==='radio')Radio.close();
  if(modal==='config')applyNewsTheme(settings.theme);
  $('toast').hidden=true;modal='';$('veil').hidden=true;
  if(localEntry&&history.state&&history.state.lgNews){localEntry=false;history.back();}
  $('screen').removeAttribute('aria-hidden');
  if(needBoard&&(!paused||!boardPages.length))rebuildBoard();
  if(returnTo&&document.body.contains(returnTo))returnTo.focus();
  else if(document.body.classList.contains('keys'))$('settings').focus();
  arm();
}
$('veil').onclick=function(e){if(e.target===this)closeDialog();};
$('back').onclick=$('close').onclick=$('cancel').onclick=closeDialog;
function options(parent,title,choices,obj,key,category,change){
  var line=el('div','field'),tag=el('span');
  line.setAttribute('role','group');line.setAttribute('aria-label',title);
  if(category!==undefined){tag.className='c'+category;tag.innerHTML=icon(categories[category].icon);}
  tag.appendChild(document.createTextNode(title));line.appendChild(tag);
  choices.forEach(function(pair){
    var button=btn(pair[0],function(){
      obj[key]=pair[1];each(line.querySelectorAll('button'),function(b){if(b.id==='regionLink')return;b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});
      if(change)change();
    },obj[key]===pair[1]?'active':'');
    button.setAttribute('aria-pressed',String(obj[key]===pair[1]));
    line.appendChild(button);
  });
  $(parent).appendChild(line);return line;
}
function refreshPartnerPlan(){
  var box=$('partnerPlan');if(!box)return;
  box.textContent='';
  var country=draft.country||'PL',plan=Partners.plan(draft,draft.rows,0);
  box.appendChild(el('strong','','Przypisania – '+(IntlNews.countries[country]||country)));
  var grid=el('div','partner-plan-grid');
  plan.forEach(function(a,i){var line=el('div','partner-plan-item');line.appendChild(el('b','',String(i+1)));line.appendChild(el('span','',a?(a.name||a.slogan||a.website||'Logo partnera'):'Brak partnera'));grid.appendChild(line);});
  box.appendChild(grid);
  box.appendChild(el('p','partner-label','Podgląd dotyczy '+draft.rows+' ustawionych pasków. Przy mniejszej liczbie wiadomości wolne miejsca pozostają zarezerwowane. Loga partnerów na tej samej pozycji mogą się zmieniać.'));
}
function adCard(a,index){
  var card=el('div','partner-card'),head=el('div','partner-head'),heading=el('strong','','Partner '+(index+1)+(a.name?' · '+a.name:''));
  head.appendChild(heading);card.appendChild(head);
  function field(title,value,placeholder,max,handler,type){
    var lab=el('label','',title),input=el('input');input.type=type||'text';input.value=value||'';input.placeholder=placeholder;input.maxLength=max;input.autocomplete='off';
    input.oninput=function(){handler(this.value);};lab.appendChild(input);card.appendChild(lab);return input;
  }
  var name=field('Nazwa partnera (tylko ustawienia)',a.name,'Nazwa firmy',100,function(v){a.name=v;heading.textContent='Partner '+(index+1)+(v?' · '+v:'');refreshPartnerPlan();});
  var slogan=field('Tekst partnera (opcjonalny)',a.slogan,'Krótki slogan',42,function(v){a.slogan=v;preview();refreshPartnerPlan();});
  var logo=field('Adres logo lub grafiki',secure(a.logo),'https://…/logo.png',1500,function(v){a.logo=v.trim();},'url');
  logo.onchange=function(){preview();refreshPartnerPlan();};
  field('Adres strony po kliknięciu',a.website,'https://www.firma.pl/',1500,function(v){a.website=v.trim();refreshPartnerPlan();},'url');
  var localState=el('p','partner-label');card.appendChild(localState);
  function updateLocalState(){localState.textContent=/^data:image\//.test(a.logo)?'Logo zapisane lokalnie w tej przeglądarce.':a.logo?'Logo pobierane z podanego adresu. Możesz zapisać kopię lokalną.':'Wybierz plik lub podaj adres logo.';}
  var buttons=el('div','partner-actions');
  var file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.hidden=true;
  buttons.appendChild(btn('Wybierz plik logo',function(){file.click();}));
  buttons.appendChild(file);
  var copyLogo=btn('Zapisz logo lokalnie',function(){
    var url=secure(logo.value.trim());if(!url)return notify('Wpisz poprawny adres HTTPS grafiki.');
    var target=draft;copyLogo.disabled=true;localState.textContent='Pobieranie grafiki…';
    function failed(){copyLogo.disabled=false;updateLocalState();notify('Nie można pobrać kopii z tej strony. Pobierz plik samodzielnie i wybierz Wybierz plik logo.');}
    try{var xhr=new XMLHttpRequest();xhr.open('GET',url,true);xhr.responseType='blob';xhr.timeout=12000;
      xhr.onload=function(){var image=xhr.response;if(xhr.status<200||xhr.status>=300||!image||!/^image\/(png|jpeg|webp)$/.test(image.type)||image.size>1000000)return failed();
        var reader=new FileReader();reader.onload=function(){copyLogo.disabled=false;if(target!==draft||target.partners.indexOf(a)<0||secure(logo.value.trim())!==url)return;a.logo=reader.result;logo.value='';preview();refreshPartnerPlan();notify('Logo zapisane lokalnie po zatwierdzeniu ustawień.');};reader.onerror=failed;reader.readAsDataURL(image);};
      xhr.onerror=xhr.ontimeout=xhr.onabort=failed;xhr.send();
    }catch(e){failed();}
  });buttons.appendChild(copyLogo);
  buttons.appendChild(btn('Usuń logo',function(){a.logo='';logo.value='';preview();refreshPartnerPlan();}));
  file.onchange=function(){
    var image=this.files[0];this.value='';if(!image)return;
    if(!/^image\/(png|jpeg|webp)$/.test(image.type)||image.size>1000000)return notify('Wybierz PNG, JPG lub WebP do 1 MB.');
    var reader=new FileReader(),target=draft;
    reader.onload=function(){if(target!==draft||target.partners.indexOf(a)<0)return;a.logo=reader.result;logo.value='';preview();refreshPartnerPlan();};
    reader.onerror=function(){notify('Nie można odczytać obrazu.');};
    reader.readAsDataURL(image);
  };
  card.appendChild(buttons);
  var countries=el('div','partner-slots partner-countries');countries.setAttribute('role','group');countries.setAttribute('aria-label','Kraj wiadomości');
  card.appendChild(el('p','partner-label','Kraj wiadomości'));card.appendChild(countries);
  function countryButtons(){
    countries.textContent='';
    var codes=['ALL'].concat(IntlNews.countryCodes().filter(function(k){return ['PL','DE','ES','PT','GB','US','FR'].indexOf(k)>=0||IntlNews.availability(draft,k)>0||IntlNews.selectedCountries(draft).indexOf(k)>=0||k===a.country;}));if(codes.indexOf(a.country)<0)codes.push(a.country);
    codes.forEach(function(code){var b=btn(code==='ALL'?'Wszystkie kraje':IntlNews.countryLabel(code),function(){a.country=code;countryButtons();refreshPartnerPlan();var active=countries.querySelector('[aria-pressed="true"]');if(active)active.focus();},a.country===code?'active':'');b.setAttribute('aria-pressed',String(a.country===code));countries.appendChild(b);});
  }
  countryButtons();
  var slot=el('div','partner-slots');slot.setAttribute('role','group');slot.setAttribute('aria-label','Przypisanie do paska');
  card.appendChild(el('p','partner-label','Przypisanie do paska wiadomości'));card.appendChild(slot);
  function slotButtons(){
    slot.textContent='';
    for(var i=0;i<=8;i++)(function(n){
      var b=btn(n===0?'Wszystkie':String(n),function(){a.slot=n;slotButtons();refreshPartnerPlan();var chosen=slot.querySelector('[aria-pressed="true"]');if(chosen)chosen.focus();},a.slot===n?'active':'');
      b.setAttribute('aria-pressed',String(a.slot===n));if(n>draft.rows)b.title='Pasek dostępny po zwiększeniu ich liczby';
      slot.appendChild(b);
    })(i);
  }
  slotButtons();
  var bottom=el('div','partner-actions');
  var toggle=btn(a.enabled?'Włączona':'Wyłączona',function(){a.enabled=!a.enabled;this.textContent=a.enabled?'Włączona':'Wyłączona';this.setAttribute('aria-pressed',String(a.enabled));this.classList.toggle('active',a.enabled);refreshPartnerPlan();},a.enabled?'active':'');
  toggle.setAttribute('aria-pressed',String(a.enabled));bottom.appendChild(toggle);
  bottom.appendChild(btn('Usuń partnera',function(){draft.partners.splice(index,1);renderPartners();$('addPartner').focus();}));
  card.appendChild(bottom);
  var pv=el('div','partner-preview');card.appendChild(pv);
  function preview(){
    updateLocalState();
    pv.textContent='';
    var validLogo=Partners.logoUrl(a.logo);
    if(validLogo||a.slogan){
      pv.appendChild(partnerTile({partnerMode:2,name:a.name,logo:validLogo,slogan:a.slogan,website:a.website},false));
    }else pv.appendChild(el('span','','Brak logo lub tekstu'));
  }
  preview();return card;
}
function renderPartners(){
  $('partnerList').textContent='';
  draft.partners.forEach(function(a,index){$('partnerList').appendChild(adCard(a,index));});
  $('addPartner').disabled=draft.partners.length>=Partners.MAX;
  $('partnerCount').textContent=draft.partners.length+' / '+Partners.MAX;
  refreshPartnerPlan();
}
function updatePreview(){
  $('partnerFields').hidden=draft.partnerMode!==2;
  $('preview').parentNode.hidden=draft.partnerMode!==1;
  $('preview').textContent='';
  if(draft.partnerMode===1)$('preview').appendChild(partnerTile(draft,false));
  $('demoPositions').hidden=draft.partnerMode!==1;
  refreshPartnerPlan();
}
function partnerOptions(){
  $('partnerOptions').textContent='';
  options('partnerOptions','Rodzaj',[['Wył.',0],['Przykład',1],['Własne',2]],draft,'partnerMode',undefined,updatePreview);
  $('demoPositions').textContent='';
  var positions=[['Wszystkie',0]];
  for(var i=1;i<=draft.rows;i++)positions.push([String(i),i]);
  options('demoPositions','Numer paska',positions,draft,'partnerSlot');
  renderPartners();updatePreview();
}
function updateSelection(){
  var selected=IntlNews.selection(draft),count=selected.length;
  $('regionCountry').textContent=IntlNews.countries[draft.country];
  $('regionCount').textContent=count+' z '+IntlNews.regions(draft.country,draft).length;
  $('regionHint').textContent=!draft.weights[REGIONAL]?'Kategoria Regionalne jest wyłączona. Wybór regionu ją włączy.':count?(IntlNews.nativeMode(draft)?'Wiadomości z wybranych województw.':'Wiadomości z wybranych regionów, jeżeli są dostępne w bazie i w wybranym języku. '+IntlNews.info(draft)):'Zaznacz region lub wyłącz kategorię Regionalne.';
  each($('regionList').children,function(b){
    b.setAttribute('aria-pressed',String(selected.indexOf(b.dataset.region)>=0));
  });
  $('regionLink').textContent='Regiony ('+count+')';
}
function setRegions(keys){
  IntlNews.setSelection(draft,IntlNews.keys(draft.country,draft).filter(function(id){return keys.indexOf(id)>=0;}));
  if(IntlNews.selection(draft).length&&!draft.weights[REGIONAL]){
    $('topic-'+REGIONAL).children[3].click();
  }
  updateSelection();
}
function regionControls(){
  $('regionList').textContent='';
  IntlNews.regions(draft.country,draft).forEach(function(p){
    var b=btn('',function(){
      var keys=IntlNews.selection(draft).slice(),k=keys.indexOf(p.id);
      if(k<0)keys.push(p.id);else keys.splice(k,1);
      setRegions(keys);
    },'region');
    b.dataset.region=p.id;b.setAttribute('aria-label',p.name);
    var mark=el('span','tick'),words=el('span','regionName',p.name);
    mark.innerHTML=icon('check');
    words.appendChild(el('small','',p.cities.join(' · ')));
    b.appendChild(mark);b.appendChild(words);
    $('regionList').appendChild(b);
  });
  updateSelection();
}
$('allRegions').onclick=function(){setRegions(IntlNews.keys(draft.country,draft));};
$('noRegions').onclick=function(){setRegions([]);};
var geographyFocus='';
function internationalControls(){
  var zoneBox=$('worldChoices'),countryBox=$('countryChoices'),langBox=$('languageChoices'),zones=IntlNews.filters(draft),selected=IntlNews.selectedCountries(draft);
  zoneBox.textContent='';$('worldDetails').textContent='';countryBox.textContent='';langBox.textContent='';
  if(!zones.some(function(z){return z.id===geographyFocus;}))geographyFocus=(zones.filter(function(z){return selected.some(function(c){return z.codes.indexOf(c)>=0;});})[0]||zones[0]).id;
  function redraw(focusId){internationalControls();regionControls();var elmt=document.getElementById(focusId);if(elmt)elmt.focus();}
  function choose(values,focusId){if(!IntlNews.setCountries(draft,values)){notify('Zostaw przynajmniej jedno państwo.');return;}redraw(focusId);}
  zones.forEach(function(z){
    var n=z.codes.filter(function(c){return selected.indexOf(c)>=0;}).length;
    var b=btn(z.name+' ('+n+'/'+z.codes.length+')',function(){geographyFocus=z.id;if(!IntlNews.chooseArea(draft,z.codes,draft.geographyMultiple===true)){redraw('zone-'+z.id);notify('Zostaw przynajmniej jedno państwo.');return;}redraw('zone-'+z.id);},n===z.codes.length?'active':'');
    b.id='zone-'+z.id;b.setAttribute('aria-pressed',String(n===z.codes.length));b.title=n+' wybranych państw; '+(draft.geographyMultiple===true?'dodaj lub usuń obszar':'wybierz tylko ten obszar');zoneBox.appendChild(b);
    var detail=btn(z.name,function(){geographyFocus=z.id;redraw('detail-'+z.id);},z.id===geographyFocus?'active':'');detail.id='detail-'+z.id;detail.setAttribute('aria-pressed',String(z.id===geographyFocus));$('worldDetails').appendChild(detail);
  });
  var z=zones.filter(function(g){return g.id===geographyFocus;})[0];
  $('worldCountryLabel').textContent=z.name;
  var multi=$('worldMulti');multi.textContent=draft.geographyMultiple===true?'Łączenie obszarów: WŁ.':'Łączenie obszarów: WYŁ.';multi.classList.toggle('active',draft.geographyMultiple===true);multi.setAttribute('aria-pressed',String(draft.geographyMultiple===true));multi.onclick=function(){draft.geographyMultiple=draft.geographyMultiple!==true;redraw('worldMulti');};
  $('worldOnly').onclick=function(){choose(z.codes,'worldOnly');};
  $('worldAll').onclick=function(){choose(IntlNews.countryCodes(),'worldAll');};
  $('worldPoland').onclick=function(){geographyFocus='EU';choose(['PL'],'worldPoland');};
  z.codes.forEach(function(k){
    var count=IntlNews.availability(draft,k),checked=selected.indexOf(k)>=0;
    var b=btn(IntlNews.countryLabel(k)+(count===null?'':(' ('+count+')')),function(){if(!IntlNews.chooseArea(draft,[k],draft.geographyMultiple===true)){notify('Zostaw przynajmniej jedno państwo.');return;}redraw('country-'+k);},checked?'active':'');
    b.id='country-'+k;b.setAttribute('aria-pressed',String(checked));b.insertBefore(IntlNews.flag(k),b.firstChild);countryBox.appendChild(b);
  });
  Object.keys(IntlNews.languages).forEach(function(k){var b=btn(IntlNews.languages[k],function(){draft.readLang=k;redraw('language-'+k);},draft.readLang===k?'active':'');b.id='language-'+k;b.setAttribute('aria-pressed',String(draft.readLang===k));langBox.appendChild(b);});
  $('internationalInfo').textContent='Wybrane: '+(selected.length<=6?selected.map(IntlNews.countryLabel).join(', '):selected.length+' państw')+'. '+(draft.geographyMultiple===true?'Kliknięcie dodaje lub usuwa państwo. ':'Kliknięcie zastępuje wcześniejszy wybór. ')+(IntlNews.nativeMode(draft)?'Polskie źródła na żywo, jak dotychczas.':IntlNews.info(draft)+' Kategorie z danymi: '+(IntlNews.coverage(draft)||'brak')+'. Liczby przy państwach dotyczą wybranego języka; 0 oznacza brak aktualnych materiałów. Wybór wielu państw korzysta z międzynarodowego biuletynu.');
}
function updateCountryHeader(){var b=$('countryMenu');b.textContent='';b.appendChild(IntlNews.flag(settings.country));b.appendChild(document.createTextNode(' '+(settings.readLang==='original'?'ORYG':settings.readLang.toUpperCase())));b.title=IntlNews.countries[settings.country]+' / '+IntlNews.languages[settings.readLang];}
function controls(){
  $('choices').textContent='';$('appearance').textContent='';
  topicGroups.forEach(function(group){
    $('choices').appendChild(el('h3','topic-group',group.name));
    group.ids.forEach(function(n){var line=options('choices',categories[n].name,[['Wył.',0],['Rzadko',1],['Normalnie',2],['Często',4]],draft.weights,n,n,n===REGIONAL?updateSelection:null);line.id='topic-'+n;});
  });
  var link=btn('',function(){
    pane('regions');focusNode(document.querySelector('[data-pane="regions"]'));
  });
  link.id='regionLink';link.setAttribute('aria-label','Wybierz województwa');
  $('topic-'+REGIONAL).firstChild.appendChild(link);
  internationalControls();regionControls();
  options('appearance','Tryb korzystania',[['Home – bez reklam','home'],['Public – partnerzy','public']],draft,'usageMode');
  options('appearance','Kolorystyka',newsThemes,draft,'theme',undefined,function(){applyNewsTheme(draft.theme);});
  options('appearance','Liczba pasków',[4,5,6,7,8].map(function(x){return [String(x),x];}),draft,'rows',undefined,function(){
    draft.partnerSlot=Math.min(draft.rows,draft.partnerSlot);if(!CentralPartners.active())partnerOptions();
  });
  options('appearance','Zmiana co',[10,15,25,40,60].map(function(x){return [x+' s',x];}),draft,'delay');
  options('appearance','Grafiki kategorii',[['Pokaż',true],['Ukryj',false]],draft,'images');
  if(!CentralPartners.active())partnerOptions();News.status();
}
function centralUi(){
  var locked=CentralPartners.active(),tab=document.querySelector('[data-pane="partners"]');
  tab.hidden=locked;
  if(locked){$('partners').hidden=true;if(tab.classList.contains('active'))pane('topics');}
}
function refreshCentral(){CentralPartners.refresh(function(){centralUi();if(boardPages[page])render(boardPages[page]);else rebuildBoard();});}
function pane(id){
  if(id==='partners'&&CentralPartners.active())id='topics';
  if(id==='legal')SourceRights.directory();
  each($('config').querySelectorAll('[data-pane]'),function(b){
    b.classList.toggle('active',b.dataset.pane===id);$(b.dataset.pane).hidden=b.dataset.pane!==id;
  });
  $('config').querySelector('.scroll').scrollTop=0;
}
each($('config').querySelectorAll('[data-pane]'),function(b){b.onclick=function(){pane(b.dataset.pane);};});
function configure(initial){
  var first=typeof initial==='string'?initial:'topics';if(first==='partners'&&CentralPartners.active())first='topics';draft=JSON.parse(JSON.stringify(settings));controls();centralUi();pane(first);
  openDialog('config','Ustawienia','settings');document.querySelector('[data-pane="'+first+'"]').focus();
}
$('settings').onclick=configure;$('countryMenu').onclick=function(){configure('international');};
$('exportPartners').onclick=function(){
  if(CentralPartners.active())return;
  var data=JSON.stringify({schema:1,partnerMode:draft.partnerMode===0?0:2,partners:draft.partners},null,2);
  try{var blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='lg-news-partnerzy.json';document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(url);},1000);notify('Wyeksportowano dane partnerów do przeniesienia.');}catch(e){notify('Eksport wykonaj na komputerze.');}
};
$('addPartner').onclick=function(){
  if(CentralPartners.active()||draft.partners.length>=Partners.MAX)return;
  draft.partners.push(Partners.empty(draft.country==='MIX'?'ALL':draft.country));renderPartners();
  var card=$('partnerList').lastChild;if(card)focusNode(card.querySelector('input'));
};
$('reset').onclick=function(){draft=Partners.normalize(IntlNews.normalize(defaults()));applyNewsTheme(draft.theme);controls();notify('Przywrócono domyślne wartości. Zapisz, aby je zastosować.');};
$('save').onclick=function(){
  if(!draft.weights.some(Boolean)){pane('topics');return notify('Włącz przynajmniej jedną kategorię.');}
  if(draft.weights[REGIONAL]&&!IntlNews.selection(draft).length){
    pane('regions');focusNode($('regionList').firstChild);return notify('Zaznacz przynajmniej jeden region lub wyłącz kategorię Regionalne.');
  }
  if(!CentralPartners.active()&&draft.partnerMode===2){
    for(var i=0;i<draft.partners.length;i++){
      var ad=draft.partners[i];ad.name=ad.name.trim();ad.slogan=ad.slogan.trim();ad.logo=ad.logo.trim();ad.website=ad.website.trim();
      if(!ad.name)ad.name=ad.slogan||ad.website.replace(/^https:\/\//i,'').split('/')[0]||'Partner '+(i+1);
      var problem=Partners.validate(ad);
      if(problem){pane('partners');focusNode($('partnerList').children[i].querySelector('input'));return notify('Partner '+(i+1)+': '+problem);}
      if(ad.logo)ad.logo=Partners.logoUrl(ad.logo);
      if(ad.website)ad.website=secure(ad.website);
    }
    if(!draft.partners.some(function(ad){return ad.enabled;})){pane('partners');return notify('Dodaj lub włącz partnera albo wyłącz panel partnerów.');}
  }
  var previous=settings;
  settings=draft;
  applyNewsTheme(settings.theme);
  var internationalChange=IntlNews.selectedCountries(previous).join()!==IntlNews.selectedCountries(settings).join()||previous.readLang!==settings.readLang;
  var regionChange=settings.weights[REGIONAL]&&(!previous.weights[REGIONAL]||IntlNews.selection(previous).join()!==IntlNews.selection(settings).join());
  updateCountryHeader();
  var missing=settings.weights.some(function(w,i){return w&&!News.rows(i).length;});
  var persisted=saveLocal(prefKey,settings);closeDialog();
  if(!persisted)notify('Ustawienia działają w tej sesji. Pamięć przeglądarki jest pełna; zmniejsz rozmiar lokalnych logo.');
  if(missing||regionChange||internationalChange)News.refresh('preferences');
  rebuildBoard();News.status();
};
$('refresh').onclick=function(){News.refresh(true);refreshCentral();};
[['↑  ↓','Wybór paska lub przycisku'],['←  →','Zmiana zestawu wiadomości; → z paska z logo wybiera stronę partnera'],['OK','Otwórz wiadomość lub potwierdź wybór'],['Wstecz / Esc','Zamknij okno'],['Czerwony / R / 3','Radio Finder'],['6 / 7','Poprzednia / następna stacja'],['Zielony / P','Włącz lub zatrzymaj radio'],['Żółty / Spacja','Wstrzymaj lub wznów zmianę pasków'],['Niebieski / U','Ustawienia']].forEach(function(k){
  var line=el('div','key');line.appendChild(el('b','',k[0]));line.appendChild(el('span','',k[1]));$('keys').appendChild(line);
});
function inFull(){return document.fullscreenElement||document.webkitFullscreenElement;}
function fullState(){
  $('full').innerHTML=icon(inFull()?'shrink':'expand');label($('full'),inFull()?'Zakończ pełny ekran':'Pełny ekran');
}
function full(){
  var root=document.documentElement;
  function failed(){notify('Włącz pełny ekran w menu przeglądarki.');}
  try{
    var p=inFull()?(document.exitFullscreen||document.webkitExitFullscreen).call(document):(root.requestFullscreen||root.webkitRequestFullscreen).call(root);
    if(p&&p.catch)p.catch(failed);
  }catch(e){failed();}
}
document.addEventListener('fullscreenchange',fullState);document.addEventListener('webkitfullscreenchange',fullState);
$('full').onclick=full;
// Pick the nearest control in the same row, then the row above/below.
// Use layout positions within each scroll area so offscreen rows remain reachable.
function focusable(root){
  return Array.prototype.filter.call(root.querySelectorAll('button,a,input,textarea'),function(b){return !b.disabled&&b.offsetWidth&&b.offsetHeight;});
}
function focusNode(node){
  if(!node)return;
  node.focus();
  var scroll=node.closest('.scroll');
  if(scroll){
    var r=node.getBoundingClientRect(),box=scroll.getBoundingClientRect();
    if(r.top<box.top+4)scroll.scrollTop+=r.top-box.top-5;
    if(r.bottom>box.bottom-4)scroll.scrollTop+=r.bottom-box.bottom+5;
  }
}
function move(code){
  var active=document.activeElement,scope=modal?$('dialog'):$('screen'),list=focusable(scope);
  if(list.indexOf(active)<0)return focusNode($('board').querySelector('button:not(:disabled)')||list[0]);
  var vertical=code===38||code===40,sign=(code===37||code===38)?-1:1;
  if(modal==='config'&&active.classList.contains('region')&&code===40){
    var last=$('regionList').lastChild;
    if(active.offsetTop===last.offsetTop)return focusNode($('save'));
  }
  if(!modal&&(active.classList.contains('strip')||active.classList.contains('partner-link'))){
    var wrapper=active.closest('.news-slot'),isAd=active.classList.contains('partner-link');
    if(!vertical){
      if(wrapper&&sign>0&&!isAd&&wrapper.querySelector('.partner-link'))return focusNode(wrapper.querySelector('.partner-link'));
      if(wrapper&&sign<0&&isAd)return focusNode(wrapper.querySelector('.strip'));
      return changePage(sign);
    }
    var boardRow=wrapper||active,sibling=sign<0?boardRow.previousElementSibling:boardRow.nextElementSibling,target=null;
    while(sibling){target=sibling.classList.contains('news-slot')?(sibling.querySelector(isAd?'.partner-link':'.strip:not(:disabled)')||sibling.querySelector('.partner-link')||sibling.querySelector('.strip:not(:disabled)')):sibling;if(target&&!target.disabled)break;target=null;sibling=sign<0?sibling.previousElementSibling:sibling.nextElementSibling;}
    return focusNode(target||$(sign<0?'settings':'play'));
  }
  if(modal==='story'&&vertical&&$('story').scrollHeight>$('story').clientHeight){
    var old=$('story').scrollTop;$('story').scrollTop+=sign*70;
    if($('story').scrollTop!==old)return;
  }
  if(modal==='config'&&$('legal')&&!$('legal').hidden&&vertical&&active.dataset.pane==='legal'){
    var legalScroll=$('legal').parentNode,legalTop=legalScroll.scrollTop;
    legalScroll.scrollTop+=sign*80;if(legalScroll.scrollTop!==legalTop)return;
  }
  if(modal==='config'&&!$('help').hidden&&vertical){
    var help=$('help').parentNode,top=help.scrollTop;
    help.scrollTop+=sign*80;if(help.scrollTop!==top)return;
  }
  function point(node){
    var r=node.getBoundingClientRect(),s=node.closest('.scroll'),y=r.top+r.height/2;
    if(s){
      var b=s.getBoundingClientRect();
      y=b.top+(y-b.top+s.scrollTop)*b.height/Math.max(1,s.scrollHeight);
    }
    return {x:r.left+r.width/2,y:y,left:r.left,right:r.right};
  }
  var p=point(active),best,cost=Infinity;
  list.forEach(function(node){
    if(node===active)return;
    var q=point(node),dx=q.x-p.x,dy=q.y-p.y;
    if(vertical?dy*sign<=.4:dx*sign<=1||Math.abs(dy)>4)return;
    var score=vertical?Math.abs(dy)*12+Math.min(Math.abs(dx),Math.max(0,p.x-q.right,q.left-p.x))*.2:Math.abs(dx);
    if(score<cost){cost=score;best=node;}
  });
  if(!best&&!modal&&vertical)best=sign<0?$('play'):$('settings');
  focusNode(best);
}
document.addEventListener('keydown',function(e){
  var key=e.keyCode||e.which,active=document.activeElement;
  if(modal==='radio'){
    key=key||({Enter:13,ArrowLeft:37,ArrowRight:39,ArrowUp:38,ArrowDown:40,Escape:27,Backspace:8})[e.key]||0;
    Radio.keys(e,key,key===461||key===10009||key===27||key===8||e.key==='BrowserBack'||e.key==='GoBack');
    return;
  }
  if(key===13&&active===$('level')){e.preventDefault();focusNode($('prev'));return;}
  var typing=/^(INPUT|TEXTAREA)$/.test(active.tagName)&&active.type!=='range';
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(typing&&key!==27&&key!==461&&key!==38&&key!==40&&key!==9)return;
  if(key===461||key===27||key===8||e.key==='BrowserBack'||e.key==='GoBack'){
    if(modal){e.preventDefault();closeDialog();}
    else if(inFull()){e.preventDefault();full();}
    return;
  }
  document.body.classList.add('keys');
  if(key===9&&modal){
    var list=focusable($('dialog')),i=list.indexOf(active)+(e.shiftKey?-1:1);
    e.preventDefault();focusNode(list[(i+list.length)%list.length]);return;
  }
  if(key>=37&&key<=40){
    if(active===$('level')&&(key===37||key===39)){
      if((key===37&&+active.value>0)||(key===39&&+active.value<100))return;
    }
    e.preventDefault();idleUntil=Date.now()+6500;move(key);return;
  }
  if(key===13){
    if(!typing&&active.type!=='range'){
      e.preventDefault();if(!e.repeat)(active===document.body?$('board').querySelector('button:not(:disabled)')||$('settings'):active).click();
    }
    return;
  }
  if(modal||e.repeat)return;
  var action=({51:Radio.open,54:function(){Radio.step(-1)},55:function(){Radio.step(1)},403:Radio.open,82:Radio.open,404:Radio.toggle,80:Radio.toggle,405:togglePause,32:togglePause,406:configure,85:configure,70:full,415:Radio.toggle,19:Radio.toggle})[key];
  if(action){e.preventDefault();action();}
});
document.addEventListener('mousedown',function(){document.body.classList.remove('keys');});
document.addEventListener('visibilitychange',function(){arm();if(!document.hidden){tick();News.status();News.resume();refreshCentral();}});
window.addEventListener('resize',fit);
window.addEventListener('online',function(){News.refresh(false);refreshCentral();});
window.addEventListener('offline',News.status);
if(document.fonts)document.fonts.ready.then(fit);
applyNewsTheme(settings.theme);centralUi();updateCountryHeader();tick();setInterval(tick,1000);
rotation=new Rotation();
if(News.count())rebuildBoard();else showLoading();
News.refresh(false);refreshCentral();
setInterval(function(){if(!document.hidden)refreshCentral();},5*60000);
setInterval(function(){if(!document.hidden)News.refresh(false);},10*60000);
