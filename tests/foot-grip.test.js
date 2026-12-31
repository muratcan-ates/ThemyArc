// Farklı yüzeylerde eşzamanlı temaslar, geçersiz kılma ve yeniden doğrulama.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/foot-grip.js');
const {contact,defaults}=require('../web/walk.js');
const {leg}=require('../web/motion.js');
const C=require('../examples/arc-4.json');
const empty={estimate:null,lower:0,samples:0,changes:0};
const foot=(r,extra={})=>({normal:1,actualNormal:1,nx:0,ny:1,nz:0,
  fx:r,fy:1,fz:0,slipSpeed:.04,...extra});
const m=create();
const mixed=Object.freeze([.25,.65,0,1.2].map((mu,i)=>{
  const vx=i%2 ? .1 : -.1;
  const {fx,fy,limited}=contact(leg(4,i,.25,C),.001,vx,0,{...defaults,mu});
  const f=foot(fx,{fy,actualNormal:fy,slipSpeed:Math.abs(vx),limited});
  for(const key of ['mu','surface','surfaceMu','slip','target','disabled','t'])
    Object.defineProperty(f,key,{get(){throw Error('Ölçüm dışı veri okundu '+key)}});
  return Object.freeze(f);
}));
for(const dt of [-1,Infinity,NaN])assert.throws(()=>m.advance(dt,mixed),RangeError);
for(const input of [null,{},[],mixed.slice(1)])assert.throws(()=>m.advance(.01,input),RangeError);
for(const i of [-1,.5,4,NaN,'1'])assert.throws(()=>m.reading(i),RangeError);
m.advance(0,mixed);
assert.deepEqual(m.state(),Array(4).fill(empty));
m.advance(.009,mixed);
assert.deepEqual(m.state().map(x=>x.lower),[.25,.65,0,1.2]);
assert.deepEqual(m.state().map(x=>x.estimate),[null,null,null,null]);
m.advance(.001,mixed);
const snapshot=m.state();
assert.deepEqual(snapshot,[.25,.65,0,1.2].map(estimate=>({estimate,lower:estimate,samples:1,changes:0})));

// Yalnız ilk iki ayakta zemin değişsin. Üçüncü ayakta son yük ve hız
// bellekte kalsa da normal=0 iken hiçbir yeni ölçüm alınamaz.
const swap=[mixed[1],mixed[0],foot(.8,{normal:0}),mixed[3]];
m.advance(.009,swap);
assert.deepEqual([0,1,2,3].map(m.reading),[null,null,0,1.2]);
m.advance(.001,swap);
assert.deepEqual([0,1,2,3].map(m.reading),[.65,.25,0,1.2]);
assert.deepEqual(m.state().map(x=>x.changes),[1,1,0,0]);
assert.deepEqual(m.state().map(x=>x.samples),[2,2,1,2]);
assert.equal(snapshot[0].estimate,.25);
snapshot[1].estimate=.01;
assert.equal(m.reading(1),.25);

// Aynı ayağın ayrı temasları ve farklı ayakların süreleri birleşmez.
const interrupted=create(),stale=foot(.25,{normal:0});
interrupted.advance(.006,[mixed[0],null,mixed[0],mixed[1]]);
interrupted.advance(.006,[stale,mixed[0],mixed[0],foot(.65,{limited:true})]);
interrupted.advance(.006,[mixed[0],null,mixed[0],mixed[1]]);
assert.deepEqual([0,1,2,3].map(interrupted.reading),[null,null,.25,null]);
interrupted.advance(.004,[mixed[0],null,foot(.65,{fy:NaN}),mixed[1]]);
assert.deepEqual([0,1,2,3].map(interrupted.reading),[.25,null,.25,.65]);

// Eğimli düzlemde teğetsel kuvvet Z yönündedir. Diğer ayağın
// tork sınırlı yükü yalnız kendi alt sınırını yükseltebilir.
const incline=create();
incline.advance(.02,[foot(.6,{fy:.8,nx:.6,ny:.8,fz:-.4}),foot(.9,{limited:true}),null,{}]);
assert.deepEqual(incline.state(),[
  {estimate:.4,lower:.4,samples:2,changes:0},{...empty,lower:.9},empty,empty
]);
console.log('Bağımsız dört sürtünme tahmini, zemin geçişi, temas kesintisi ve eğim doğrulandı.');
