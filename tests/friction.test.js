// Kuvvet oranı, yetersiz uyarım, tork sınırı ve birbirinden bağımsız ayaklar.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/friction.js');
const {leg}=require('../web/motion.js');
const {contact,defaults}=require('../web/walk.js');
const pose=leg(4,0,.25,require('../examples/arc-4.json'));
const feet=(...list)=>Array.from({length:4},(_,i)=>list[i]??{normal:0});
const empty={estimate:null,lower:0,samples:0};
const start=create();
assert.deepEqual(start.state(),empty);
for(const dt of [-.1,NaN,Infinity])assert.throws(()=>start.advance(dt,feet()),RangeError);
assert.throws(()=>start.advance(.01,[]),RangeError);

// Normal (0,36 / 0,8 / 0,48), teğet (0,8 / 0 / −0,6). İkisi de birim vektör.
const tilted=(n,r,extra={})=>({
  nx:.36,ny:.8,nz:.48,normal:2*n,actualNormal:n,slipSpeed:.03,
  fx:n*(.36+.8*r),fy:n*.8,fz:n*(.48-.6*r),...extra
});
const one=tilted(.5,.35),two=tilted(2,.35);
for(const key of ['slip','mu','disabled','target'])
  Object.defineProperty(one,key,{get(){throw Error('Yasak veri okundu '+key)}});
Object.freeze(one);
start.advance(0,feet(one));
start.advance(.2,feet(tilted(.499,.7),tilted(1,.25,{normal:0}),
  tilted(1,.25,{fy:Infinity}),tilted(1,.25,{nz:NaN})));
assert.deepEqual(start.state(),empty);
// Alt sınır gözlenir, yavaş sürüklenme ve tork kısıtı kestirim üretmez.
start.advance(.2,feet(tilted(1,.3,{slipSpeed:.029}),tilted(1,.35,{limited:true})));
assert.deepEqual(start.state(),{...empty,lower:.35});
// Her ayağın süresi bağımsız. Araya yüksüz an girdiğinde sayaç sıfırlanır.
start.advance(.009,feet(one,two));
start.advance(.001,feet());
start.advance(.006,feet(one,two));
start.advance(.0039,feet(one,two));
assert.equal(start.state().estimate,null);
start.advance(.0001,feet(one,two));
assert.deepEqual(start.state(),{estimate:.35,lower:.35,samples:2});
const snapshot=start.state();
start.advance(.02,feet(one));
start.advance(.04,feet());
assert.deepEqual(start.state(),{...snapshot,samples:4});
assert.equal(snapshot.samples,2);

// Kayma hızı tek başına yeterli olmaz. Yüksek yükte teğetsel kuvvet
// sönümleyicinin ürettiği doğrusal bölgede kalabilir.
const unsaturated=create();
unsaturated.advance(.02,feet(tilted(6,.4),tilted(6,.39)));
assert.deepEqual(unsaturated.state(),{...empty,lower:.4});

// Çözücünün gerçek temas modeli. Ölçüm girdilerinde katsayı yer almaz.
for(const mu of [0,.25,.35,.65,1.2])for(const direction of [-1,1]){
  const v=direction*.1;
  const {fx,fy,limited}=contact(pose,.001,v,0,{...defaults,mu});
  assert(!limited);
  const foot={fx,fy,fz:0,nx:0,ny:1,nz:0,actualNormal:fy,limited,slipSpeed:Math.abs(v)};
  for(const pieces of [1,9,200]){
    const meter=create();
    for(let i=0;i<pieces;i++)meter.advance(.04/pieces,feet(foot));
    assert.deepEqual(meter.state(),{estimate:mu,lower:mu,samples:4});
  }
}
console.log('Sürtünme alt sınırı, eğik yüzey, bağımsız süreler ve 30 temas deneyi geçti.');
