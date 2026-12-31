// ARC-4 • Diz frenlemesi ve v0.14 ile aynı iki engelli parkur.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/servo.js');
const {leg,D}=require('../web/motion.js');
const {simulate}=require('../web/rough.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const near=(a,b,tol=1e-9)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
const limits={speed:100,accel:1000,anticipate:true};
assert.throws(()=>create(C,{...limits,tracking:1}),RangeError);

// Hedef 100°/s'den 4°/s'ye iner. İkinci örneğin başında 10°/s
// hızla giden mafsalda 0,9° hata var. Fren süresi 10 ms ve tahmin
// edilen hız azalışı 48°/s. Öngörü 4°/s ile sınırlandırılmalı.
function pulse(tracking,sign,down=false,lateral=true){
  const {track}=create(C,{...limits,tracking});
  const p=leg(4,0,0,C);
  const point=x=>({...p,q1:p.q1+sign*x*D,q2:p.q2+sign*x*D,down});
  track(point(0),0);
  const a=track(point(1),.01);
  near(a.rates.knee/D,sign*10);
  near(a.error/D,.9);
  const b=track(point(1.12),.03,true,lateral);
  assert(Math.abs(b.rates.knee-a.rates.knee)<=limits.accel*.03*D+1e-9);
  near((b.p.q2-a.p.q2),b.rates.knee*.03);
  return b;
}
for(const sign of [-1,1]){
  const base=pulse(false,sign),assisted=pulse(true,sign);
  assert.deepEqual(pulse(undefined,sign),base);
  near((base.rates.knee-assisted.rates.knee)/D,4*sign);
  near(assisted.rates.hip,base.rates.hip);
  assert.deepEqual(pulse(false,sign,true),pulse(true,sign,true));
  assert.deepEqual(base,pulse(true,sign,false,false));
}

// İki koşu arasında yalnızca frenleme seçimi değişir. En büyük hatayı
// gerçekleşen ve istenen açılardan, tüm eklemler üzerinden yeniden ölç.
function course(tracking){
  const {frames,summary:s}=simulate(4,C,{terrain:'ridge',roughness:12,failedLeg:3,
    tripod:true,drive:true,paced:true,imu:true,autoStride:true,maxStride:36,cycles:3,
    delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
    reflex:true,traction:true,adaptive:true,localControl:true,route:'pair',avoid:true,
    economy:true,tracking});
  let max=0;
  for(const f of frames)for(const l of f.legs)if(l.actual){
    for(const axis of ['hip','knee','yaw']){
      max=Math.max(max,Math.abs(l.goal[axis]-l.actual[axis]));
      assert(Math.abs(l.rates[axis])<=600*D+1e-9);
    }
  }
  near(max,s.maxError);
  assert.equal(s.stop,null);
  assert(s.walkMinContacts>=2&&s.walkUnderTwo===0&&s.route.nearest.mm>=2);
  assert(s.strides.length===3&&s.strides.every(c=>c.steps.length===3&&c.distance>0));
  return s;
}
const off=course(false),on=course(true);
near(off.maxError/D,6.720705,1e-6);
assert(on.maxError<off.maxError*.6);
assert(on.walkDistance>=off.walkDistance*.99);
assert.deepEqual(on.route.plans.map(p=>[p.leg,p.side,p.arc]),off.route.plans.map(p=>[p.leg,p.side,p.arc]));
console.log('Diz frenlemesi, hareket sınırları ve iki engelde dokuz adım doğrulandı.');
