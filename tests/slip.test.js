// Eşik, süreklilik, destek kaybı ve ayak başına kayma ölçümü.
'use strict';
const assert=require('node:assert/strict');
const {create,limits}=require('../web/slip.js');
const near=(a,b)=>assert(Math.abs(a-b)<1e-11,a+' ≠ '+b);
const foot=(slipSpeed,extra={})=>({normal:2,actualNormal:1,slipSpeed,...extra});
const feet=(...inputs)=>Array.from({length:4},(_,i)=>inputs[i]??foot(2,{normal:0}));
const fast=foot(.1),empty=feet();

const s=create();
const initial={active:0,recent:false,events:0,distance:0,duration:0};
assert.deepEqual(s.state(),initial);
for(const dt of [-1,Infinity,NaN])assert.throws(()=>s.advance(dt,empty),RangeError);
assert.throws(()=>s.advance(.01,[fast]),RangeError);
s.advance(0,feet(fast));
// Yüksüz ayakta önceki ölçüm kalabilir. Tek başına sürtünme sınırına
// ulaşmak veya kısa darbe almak bir olay üretmemeli.
s.advance(.2,feet(foot(.8,{disabled:true}),foot(.8,{target:{disabled:true}}),
  foot(.8,{actualNormal:.499}),foot(.029,{slip:true})));
for(let j=0;j<10;j++){
  s.advance(.049,feet(fast,fast));
  s.advance(.001,feet(foot(.020)));
}
assert.deepEqual(s.state(),initial);

// Ayak 1 hız eşiğinde, 3 yük eşiğinde. İkisinde de doğrulama tam
// örnek sonunda olur. İlk 50 ms için geriye dönük yol eklenmez.
const pair=feet(undefined,foot(.03),undefined,foot(.12,{actualNormal:.5,slip:false}));
s.advance(.05,pair);
assert.deepEqual(s.state(),{...initial,active:10,recent:true,events:2});
s.advance(.1,pair);
near(s.state().distance,.015);
near(s.state().duration,.1);
const snapshot=s.summary();
near(snapshot.perFoot[1].distance,.003);
near(snapshot.perFoot[3].distance,.012);
assert.deepEqual(snapshot.perFoot[0],{events:0,distance:0,duration:0});
// Hız düşse de 15 mm/s'de doğrulama sürer. Yük kesilince anında biter.
s.advance(.02,feet(undefined,foot(.015),undefined,foot(.014)));
assert.equal(s.state().active,2);
near(s.state().distance,.0153);
s.advance(.01,empty);
assert.equal(s.state().active,0);
assert.equal(s.state().recent,true);
s.advance(.439,empty);
assert(s.state().recent);
s.advance(.001,empty);
assert(!s.state().recent);
s.advance(.06,pair);
assert.equal(s.state().events,4);
near(s.state().duration,.13);
near(s.state().distance,.0168);
near(snapshot.perFoot[1].duration,.1);
snapshot.perFoot[1].duration=0;
near(s.summary().perFoot[1].duration,.13);

// Örtüşen iki aralık ve değişken fizik adımı. Birlik süresi 100 ms,
// ayak süreleri 100 ve 80 ms. Dört farklı bölümlendirmede sonuç aynı.
for(const parts of [1,7,40,500]){
  const meter=create();
  for(const [dt,input] of [[.02,feet(fast)],[.13,feet(fast,foot(.5))]])
    for(let i=0;i<parts;i++)meter.advance(dt/parts,input);
  const o=meter.summary();
  assert.equal(o.active,3);
  assert.equal(o.events,2);
  near(o.duration,.1);
  near(o.perFoot[0].duration,.1);
  near(o.perFoot[1].duration,.08);
  near(o.distance,.05);
  near(o.distance,o.perFoot.reduce((d,f)=>d+f.distance,0));
}
assert(Object.isFrozen(limits));
console.log('ARC-4 kayma ölçümünde yük, süre, çift hız eşiği ve eşzamanlı ayaklar doğrulandı.');
