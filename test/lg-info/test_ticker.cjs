const assert=require('node:assert/strict'),T=require('./ticker.js'),d=require('./content.json');
assert.equal(T.cityFor(d,{name:'Widok na most Andrzeja w Głuchołazach',group:'Miasta'},{name:'Głuchołazy',country:'PL'}),'glucholazy');
assert.equal(T.cityFor(d,{name:'Supraśl - Widok na Pałac Buchholtzów',group:'Miasta'},null),'suprasl');
assert.equal(T.cityFor(d,{name:'Praga',group:'Miasta'},null),'');
assert.equal(T.messages(d,'opole',{name:'Opole - Ratusz'},'events','2026-11-30').length,1);
assert.equal(T.messages(d,'opole',{name:'Opole - Ratusz'},'events','2027-01-01').length,0);
assert.ok(T.messages(d,'opole',{name:'Opole - Ratusz'},'auto','2026-11-30')[0].label.startsWith('MIEJSCE'));
console.log('Ticker tests OK');
