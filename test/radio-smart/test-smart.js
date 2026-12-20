'use strict';
// Run: node test/radio-smart/test-smart.js
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx={URL,Date,console,setTimeout,clearTimeout,location:{search:'?radioTest=1'}};ctx.window=ctx;vm.createContext(ctx);
for(const filename of ['policy.js','smart.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,filename),'utf8'),ctx);
const smart=ctx.LGRadioSmart;
let n=0;function test(name,fn){fn();n++;console.log('PASS',name)}
const s=(name,slug,genre='jazz smooth',code='PL')=>({name,url:'https://radio-example.net/'+slug,genre,code});
const a=s('Test A','a'),b=s('Test B','b'),c=s('Test C','c'),d=s('Test D','d'),e=s('Test E','e'),f=s('Test F','f'),other=s('HipHop','hip','hip hop');
test('Eurozet PL: nazwa, odmiana znaków, granica słowa, domena i ścieżka',()=>{
 assert.equal(smart.allowed(s('Radio ZET – Gold','z')),false);
 assert.equal(smart.allowed(s('Złote Przeboje 100,1','zp')),false);
 assert.equal(smart.allowed(s('Radio ZETon','zeta')),true);
 assert.equal(smart.allowed({name:'Moje radio',url:'https://www.radiozet.pl/player'}),false);
 assert.equal(smart.allowed({name:'Moje radio',url:'https://fake-radiozet.pl/player'}),true);
 assert.equal(smart.allowed({name:'Inne',url:'https://r.dcs.redcdn.pl/sc/o2/Eurozet/live/audio.livx?audio=5'}),false);
 assert.equal(smart.allowed({name:'Inne',url:'https://r.dcs.redcdn.pl/sc/o2/elsewhere/live/audio.livx'}),true);
});
test('Niezależna stacja Radio Plus oraz zagraniczne KISS FM nie podlegają automatycznej blokadzie',()=>{
 assert.equal(smart.allowed(s('Radio Plus Gdańsk','plus')),true);
 assert.equal(smart.allowed(s('Radio KISS FM','gb','pop','GB')),true);
 assert.equal(smart.allowed(s('Radio KISS FM','pl','pop','PL')),false);
});
test('Reguła indywidualna, okres ważności i przywracanie',()=>{
 const r={rule:{kind:'url',value:a.url},blocked:true,until:'2027-01-01T00:00:00Z'};smart.config.stations.push(r);
 assert.equal(smart.allowed(a,Date.parse('2026-12-20')),false);
 assert.equal(smart.allowed(a,Date.parse('2027-01-01')),true);
 r.blocked=false;assert.equal(smart.allowed(a),true);smart.config.stations.pop();
});
test('Dokładna stacja bez reklam — nie przez nazwę, cudzą domenę ani inne alternatywne adresy',()=>{
 const r=smart.adFreeStations()[0];assert.ok(smart.adFree(r));assert.equal(smart.adFree({name:r.name,url:a.url,streams:[r.url]}),false);assert.equal(smart.adFreeStations().length,3);
});
test('Pula do 5, deduplikacja, profil i ręczny wybór',()=>{
 let p=smart.pool(a,[a,b,c,d,e,f,other,s('Radio ZET','zet')],false);
 assert.equal(p.length,5);assert.equal(p.filter(x=>x.url===a.url).length,1);assert.ok(!p.includes(other));assert.ok(!p.some(x=>x.name==='Radio ZET'));
 assert.equal(smart.pool(a,[other],true).length,2);
});
test('Sygnał: tylko jawna flaga i świeży czas, nie tytuł/mowa',()=>{
 const t=Date.parse('2026-12-20T12:00:00Z');
 assert.equal(smart.approvedSignal({title:'Advertisement',observedAt:new Date(t).toISOString()},t),null);
 assert.equal(smart.approvedSignal({advertisement:true,observedAt:new Date(t-60000).toISOString()},t),null);
 assert.equal(smart.approvedSignal({advertisement:true,observedAt:new Date(t+10000).toISOString()},t),null);
 assert.equal(smart.approvedSignal({advertisement:false,observedAt:new Date(t).toISOString()},t).ad,false);
});
test('Normalny tryb nie przełącza, dwa świeże sygnały przełączają, brak powrotu przez 5 minut',()=>{
 let time=Date.parse('2026-12-20T12:00:00Z'),played=[],ctl;
 let signal=()=>({advertisement:true,observedAt:new Date(time).toISOString()});
 ctl=smart.controller({now:()=>time,isPlaying:()=>true,switchStation:r=>{played.push(r.url);ctl.start(r,[a,b,c],true)}});
 ctl.start(a,[a,b,c],true);ctl.observe(signal());time+=15000;ctl.observe(signal());assert.equal(played.length,0);
 ctl.setMode('smart');ctl.observe(signal());ctl.observe(signal());assert.equal(played.length,0);
 time+=15000;assert.equal(ctl.observe(signal()),true);assert.deepEqual(played,[b.url]);
 time+=20000;ctl.observe(signal());time+=15000;ctl.observe(signal());assert.deepEqual(played,[b.url,c.url]);
 time+=20000;ctl.observe(signal());time+=15000;ctl.observe(signal());assert.equal(played.length,2);
 ctl.stop();assert.equal(ctl.simulate(),false);
});
test('Sygnał niejednoznaczny przerywa serię potwierdzeń',()=>{
 let time=Date.now(),count=0,ctl=smart.controller({now:()=>time,isPlaying:()=>true,switchStation:()=>count++});
 ctl.start(a,[b,c],true);ctl.setMode('smart');ctl.observe({advertisement:true,observedAt:new Date(time).toISOString()});
 time+=15000;ctl.observe({advertisement:false,observedAt:new Date(time).toISOString()});time+=15000;
 ctl.observe({advertisement:true,observedAt:new Date(time).toISOString()});assert.equal(count,0);
});
test('Testowa symulacja nie odtwarza drugiego strumienia bez zgody hosta i nie wybiera blokowanej stacji',()=>{
 let calls=0,ctl=smart.controller({isPlaying:()=>true,switchStation:()=>calls++});
 ctl.start(a,[s('Antyradio','blocked')],true);ctl.setMode('smart');assert.equal(ctl.simulate(),false);assert.equal(calls,0);
});
test('Adapter metadanych: wymaga włączonej konfiguracji, dowodu i dokładnego URL',()=>{
 const feed={enabled:true,evidence:'https://radio-example.net/terms',endpoint:'https://radio-example.net/meta',rule:{kind:'url',value:a.url},intervalMs:15000};smart.config.metadata.push(feed);
 assert.equal(smart.metadata(a).endpoint,feed.endpoint);assert.equal(smart.metadata(b),null);assert.equal(smart.metadata({...b,streams:[a.url]}),null);
 feed.enabled=false;assert.equal(smart.metadata(a),null);smart.config.metadata.pop();
});
test('Wyuczony sygnał może przełączyć tylko tę aktualną stację, w trybie inteligentnym',()=>{
 let called=0,ctl=smart.controller({isPlaying:()=>true,switchStation:()=>called++});
 ctl.start(a,[a,b],true);assert.equal(ctl.recognizeCue(a.url),false);
 ctl.setMode('smart');assert.equal(ctl.recognizeCue(b.url),false);
 assert.equal(ctl.recognizeCue(a.url),true);assert.equal(called,1);
});
console.log('OK: '+n+' testów.');
