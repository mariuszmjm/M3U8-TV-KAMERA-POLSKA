'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx={Float64Array,Uint16Array,Object,Math,Date};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'cue.js'),'utf8'),ctx);
const cue=ctx.LGRadioCue,rate=8000,st='https://radio-example.net/a',other='https://radio-example.net/b';
let n=0;function test(name,fn){fn();n++;console.log('PASS',name)}
function sample(seed,gain=1,stationary=false){
 // Original synthetic signals with rapidly alternating spectral patterns. No recorded material.
 let buf=new Float32Array(rate*6);
 for(let i=0;i<buf.length;i++){let t=i/rate,k=Math.floor(t*5),x=stationary?0:(k+seed*3)%17;
  let f=180+x*83,h=440+((x*7+seed)%13)*181;
  buf[i]=gain*(.25*Math.sin(2*Math.PI*f*t)+.18*Math.sin(2*Math.PI*h*t)+.06*Math.sin(2*Math.PI*(h+230)*t))
 }return {sampleRate:rate,numberOfChannels:1,getChannelData:()=>buf}
}
function seq(audio){let a=[];for(let i=0;i<51;i++)a.push(cue.feature([audio.getChannelData(0)],rate,Math.round(i*.1*rate)));return a}
test('Zmiana głośności nie zmienia wyuczonego sygnału',()=>{let m=cue.learn(seq(sample(1)),seq(sample(1,.5)));assert.ok(m&&m.score>.98)});
test('Inne sygnały, cisza i stały ton nie tworzą wzorca',()=>{
 assert.equal(cue.learn(seq(sample(1)),seq(sample(8))),null);
 assert.equal(cue.learn(seq(sample(1,1,true)),seq(sample(1,.5,true))),null);
 const zero={sampleRate:rate,numberOfChannels:1,getChannelData:()=>new Float32Array(48000)};assert.equal(cue.learn(seq(zero),seq(zero)),null)
});
test('Nauka wymaga dwóch odrębnych wystąpień, rozpoznanie pozostaje diagnostyczne do potwierdzenia',()=>{
 let detections=[],statuses=[],sid={},l=cue.lab({status:t=>statuses.push(t),detect:s=>detections.push(s)}),t=Date.now();
 l.toggle();l.feed(sample(1),0,6,0,6,st,sid);assert.equal(l.capture(st,sid,6,t),true);
 assert.equal(l.capture(st,sid,6,t+5000),false);
 l.feed(sample(1,.7),0,6,30,36,st,sid);assert.equal(l.capture(st,sid,36,t+30000),true);
 assert.equal(l.confirm(st,sid,36),false);l.feed(sample(1),0,6,60,66,st,sid);
 assert.ok(statuses.some(s=>s.includes('Zgodność z wyuczonym')));assert.equal(detections.length,0);
 assert.equal(l.confirm(st,sid,66),true);
 l.feed(sample(1,.6),0,6,90,96,st,sid);assert.deepEqual(detections,[st])
});
test('Wzorzec nie obowiązuje innego URL; wyłączenie zatrzymuje analizę',()=>{
 const sid={},t=Date.now();let detections=[],l=cue.lab({detect:s=>detections.push(s)});
 l.toggle();l.feed(sample(2),0,6,0,6,st,sid);l.capture(st,sid,6,t);
 l.feed(sample(2),0,6,30,36,st,sid);l.capture(st,sid,36,t+30000);
 l.feed(sample(2),0,6,60,66,st,sid);assert.equal(l.confirm(st,sid,66),true);
 l.feed(sample(2),0,6,0,6,other,{});assert.equal(detections.length,0);
 l.toggle();l.feed(sample(2),0,6,90,96,st,{});assert.equal(detections.length,0)
});
console.log('OK: '+n+' testy lokalnych cech.');
