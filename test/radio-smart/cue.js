/* Experimental, opt-in opening-jingle recognition; no PCM retained, saved or uploaded.
   Operates only on already decoded LG-INFO audio; station-specific non-waveform features. */
(function(root){
 'use strict';
 var STEP=.1,N=512,RATE=8000,SPAN=32,CAP=51,MIN=29,WIN=N/RATE;
 var bands=[90,150,210,280,360,450,560,680,820,980,1160,1360,1580,1820,2100,2400,2740,3100,3500,3950],D=bands.length-1;
 var hann=new Float64Array(N),rev=new Uint16Array(N),cs=new Float64Array(N/2),sn=new Float64Array(N/2);
 for(var i=0;i<N;i++){hann[i]=.5-.5*Math.cos(2*Math.PI*i/(N-1));var v=i,b=0;for(var j=0;j<9;j++){b=(b<<1)|(v&1);v>>=1}rev[i]=b}
 for(i=0;i<N/2;i++){cs[i]=Math.cos(-2*Math.PI*i/N);sn[i]=Math.sin(-2*Math.PI*i/N)}
 function feature(channels,rate,offset){
  // FFT on a short, windowed, downsampled transient vector. Only the resulting relative band energies escape.
  var re=new Float64Array(N),im=new Float64Array(N),energy=0,mean=0,i,j,k,v,ix;
  for(i=0;i<N;i++){
   ix=Math.floor(offset+i*rate/RATE);v=0;for(j=0;j<channels.length;j++)v+=channels[j][ix]||0;v/=channels.length;
   energy+=v*v;mean+=v;re[rev[i]]=v*hann[i]
  }
  if(energy/N<.000006||Math.abs(mean/N)>.4)return null;
  for(var size=2;size<=N;size*=2){var half=size/2,stride=N/size;
   for(i=0;i<N;i+=size)for(j=0;j<half;j++){
    k=j*stride;var a=i+j,t=a+half,tr=cs[k]*re[t]-sn[k]*im[t],ti=cs[k]*im[t]+sn[k]*re[t];
    re[t]=re[a]-tr;im[t]=im[a]-ti;re[a]+=tr;im[a]+=ti
   }
  }
  var p=[],sum=0;for(i=0;i<D;i++){var lo=Math.ceil(bands[i]*N/RATE),hi=Math.ceil(bands[i+1]*N/RATE),e=0;for(j=lo;j<hi;j++)e+=re[j]*re[j]+im[j]*im[j];p.push(e);sum+=e}
  if(!isFinite(sum)||sum<1e-9)return null;
  var avg=0;for(i=0;i<D;i++){p[i]=Math.log(.0005+p[i]/sum);avg+=p[i]}avg/=D;
  var norm=0;for(i=0;i<D;i++){p[i]-=avg;norm+=p[i]*p[i]}if(norm<.2)return null;norm=Math.sqrt(norm);
  for(i=0;i<D;i++)p[i]=Math.round(100*p[i]/norm);return p
 }
 function cos(a,b){if(!a||!b)return null;var dot=0,aa=0,bb=0;for(var i=0;i<D;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}return aa&&bb?dot/Math.sqrt(aa*bb):null}
 function windowOf(ring,end,len){var x=[];for(var i=end-len+1;i<=end;i++)x.push(ring[i]||null);return x}
 function dynamic(a){var total=0,n=0,valid=0;for(var i=0;i<a.length;i++){if(a[i])valid++;if(i&&a[i]&&a[i-1]){total+=1-cos(a[i],a[i-1]);n++}}return valid>=MIN&&n>=MIN-4&&total/n>=.045}
 function compare(a,b){
  var count=0,total=0,strong=0;
  if(a.length!==SPAN||b.length!==SPAN)return 0;
  for(var i=0;i<SPAN;i++){var c=cos(a[i],b[i]);if(c!==null){count++;total+=c;if(c>=.89)strong++}}
  // Conservative match: enough overlapping frames, high overall agreement and few weak frames.
  return count>=MIN&&strong>=Math.ceil(count*.93)&&total/count>=.965?total/count:0
 }
 function learn(first,second){
  var best=0,result=null;
  for(var a=0;a<=first.length-SPAN;a++){
   var x=first.slice(a,a+SPAN);if(!dynamic(x))continue;
   for(var b=0;b<=second.length-SPAN;b++){
    var y=second.slice(b,b+SPAN);if(!dynamic(y))continue;
    var c=compare(x,y);if(c>best){best=c;result={frames:x,score:c}}
   }
  }
  return result
 }
 function lab(opts){
  var enabled=false,profiles=Object.create(null),order=[],station='',session=null,ring=Object.create(null),lastTick=-1,lastScanned=-1,notice='Wyłączono lokalne rozpoznawanie.',match=null;
  function msg(t){notice=t;if(opts.status)opts.status(t)}
  function reset(newSession,st){session=newSession;station=st||'';if(station&&profiles[station])profiles[station].lastMatch=-Infinity;ring=Object.create(null);lastTick=-1;lastScanned=-1;match=null}
  function toggle(){enabled=!enabled;if(!enabled){Object.keys(profiles).forEach(function(k){profiles[k].auto=false})}reset(null,'');msg(enabled?'Nauka aktywna. Po usłyszeniu końca charakterystycznego sygnału reklamy naciśnij „Ucz wzorca”.':'Wyłączono lokalne rozpoznawanie.');return enabled}
  function profile(st){if(!profiles[st]){
   if(order.length>=4)delete profiles[order.shift()];order.push(st);profiles[st]={first:null,pattern:null,auto:false,lastCaptureAt:null,lastMatch:-Infinity}
  }return profiles[st]}
  function capture(st,sid,clock,wall){
   if(!enabled||station!==st||session!==sid||!st||!isFinite(clock)){msg('Najpierw włącz naukę oraz zgodne radio MP3 (Web Audio).');return false}
   var end=Math.floor((clock-WIN)/STEP),x=windowOf(ring,end,CAP),n=x.filter(Boolean).length;
   if(n<45){msg('Za mało danych dźwiękowych. Poczekaj na około 6 sekund płynnego odtwarzania.');return false}
   var p=profile(st);
   if(p.pattern){msg('Wzorzec już wyuczony. Użyj „Wyczyść” tylko jeśli chcesz go uczyć od nowa.');return false}
   if(!p.first){p.first=x;p.lastCaptureAt=wall;msg('Pierwsze wystąpienie zapamiętane jako cechy. Przy kolejnym rzeczywistym wystąpieniu tego samego sygnału naciśnij „Ucz wzorca”.');return true}
   if(wall-p.lastCaptureAt<20000){msg('Potrzebne osobne wystąpienie, co najmniej 20 sekund później.');return false}
   var learned=learn(p.first,x);
   if(!learned){msg('Wystąpienia nie są dostatecznie podobne. Nie aktywowano wzorca; spróbuj przy następnym sygnale.');return false}
   p.pattern=learned.frames;p.first=null;p.auto=false;p.lastMatch=clock;lastScanned=end;match=null;
   msg('Wzorzec wyuczony. Następne dopasowanie będzie tylko informacją; przełączenie wymaga potwierdzenia.');return true
  }
  function confirm(st,sid,clock){
   var p=profiles[st];
   if(!enabled||station!==st||session!==sid||!p||!p.pattern||!match||match.station!==st||clock<match.clock||clock-match.clock>20){msg('Najpierw poczekaj na nowe, niezależne wykrycie i potwierdź, że to naprawdę początek reklam.');return false}
   p.auto=true;match=null;msg('Automatyczne przełączanie dla tego sygnału jest uzbrojone wyłącznie w trybie inteligentnym.');return true
  }
  function clear(st){if(st&&profiles[st]){delete profiles[st];order=order.filter(function(x){return x!==st})}match=null;msg('Wzorzec bieżącej stacji usunięty.')}
  function scan(clock){
   var p=profiles[station];if(!enabled||!p||!p.pattern||!isFinite(clock))return;
   var end=Math.floor((clock-WIN)/STEP),from=Math.max(lastScanned+1,end-50);lastScanned=end;
   for(var i=from;i<=end;i++){
    var t=i*STEP+WIN;if(t-p.lastMatch<20)continue;
    var v=windowOf(ring,i,SPAN),score=compare(p.pattern,v);
    if(score&&dynamic(v)){
     p.lastMatch=t;match={station:station,clock:clock};
     msg('Zgodność z wyuczonym sygnałem: '+(score*100).toFixed(1)+'% (podobieństwo, nie pewność reklamy). '+(p.auto?'Próba zmiany w trybie inteligentnym.':'Potwierdź tylko, jeśli naprawdę rozpoczął się blok reklamowy.'));
     if(p.auto&&opts.detect)opts.detect(station);
     break
    }
   }
  }
  function feed(audio,offset,len,start,clock,st,sid){
   if(!enabled||!audio||!st||!sid)return;
   if(session!==sid||station!==st)reset(sid,st);
   var rate=audio.sampleRate;if(!rate||rate<8000||len<WIN)return;
   var channels=[];for(var i=0;i<Math.min(2,audio.numberOfChannels);i++)channels.push(audio.getChannelData(i));if(!channels.length)return;
   var first=Math.max(lastTick+1,Math.ceil((start-.00001)/STEP)),end=Math.floor((start+len-WIN+.00001)/STEP);
   for(var tick=first;tick<=end;tick++){
    var off=Math.max(0,Math.round((offset+tick*STEP-start)*rate));if(off+Math.ceil(N*rate/RATE)>channels[0].length)continue;
    ring[tick]=feature(channels,rate,off);lastTick=tick;delete ring[tick-130]
   }
   Object.keys(ring).forEach(function(k){if(+k<lastTick-130)delete ring[k]});
   scan(clock)
  }
  return {toggle:toggle,enabled:function(){return enabled},status:function(){return notice},reset:reset,feed:feed,scan:scan,capture:capture,confirm:confirm,clear:clear}
 }
 root.LGRadioCue={lab:lab,feature:feature,compare:compare,learn:learn,step:STEP,window:WIN};
})(typeof window!=='undefined'?window:globalThis);
