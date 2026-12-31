// ARC-4 • Karma tutunma ve beklenmedik kot kaybı, gerçek çözücü üzerinden.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose}=require('../web/rough.js');
const ground=require('../web/ground.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const footMu=Object.freeze([.65,.25,.45,.55]);
const base=Object.freeze({terrain:'ridge',roughness:12,failedLeg:3,tripod:true,drive:true,paced:true,
  imu:true,autoStride:true,maxStride:36,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',
  impulse:.24,online:true,reflex:true,traction:true,adaptive:true,localControl:true,autoRescue:true,footMu});
const run=options=>simulate(4,C,{...base,...options});
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
const at=(trial,t)=>trial.frames.find(f=>Math.abs(f.t-t)<1e-10);
for(const bad of [{footMu:[.2,.3,.4]},{footMu:[.1,,.3,.4]},{footMu:[0,.5,NaN,1]},
  {footMu:[0,.5,.3,1.21]},{localControl:false},{localControl:1},{adaptive:false},{autoRescue:1},
  {surfaceLeg:1},{surfaceLeg:3,surfaceMu:.25},{surfaceLeg:1.5,surfaceMu:.3},
  {dropMM:-1},{dropMM:26},{dropAt:1},{dropMM:9,dropLeg:3},{dropMM:9,dropLeg:-1}])
  assert.throws(()=>run(bad),RangeError);

const drop={dropLeg:0,dropMM:9};
const on=run({...drop,cycles:3}),off=run({...drop,cycles:1,autoRescue:false});
const change=run({cycles:2,surfaceLeg:1,surfaceMu:.65});
assert.deepEqual(change.summary.rescue.events,[]);
assert.equal(change.summary.drop,undefined);
assert.equal(off.summary.rescue,undefined);

// Yalnız ikinci ayağın katsayısı değişir. Aynı katsayıya dönerken
// son yüzeyin tespitinden önce yeni bir tahmin kaydedilmemeli.
const g=change.summary.traction;
assert.deepEqual(g.perFoot.map(f=>f.changes),[0,2,0,0]);
assert.deepEqual(g.perFoot.map(f=>f.estimate),[.65,.25,.45,null]);
const history=g.updates.filter(e=>e.leg===1);
assert.deepEqual(history.map(e=>e.estimate),[.25,.65,.25]);
assert.deepEqual(g.surfaceEvents.map(e=>e.mu),[.65,.25]);
for(const [j,{t,mu}] of g.surfaceEvents.entries()){
  near(t,5.02+j*4);
  assert.equal(at(change,t).traction.perFoot[1].estimate,history[j].estimate);
  const confirmed=history[j+1].t;
  assert(confirmed>=t+.010&&confirmed<t+1);
  assert.equal(at(change,confirmed).traction.perFoot[1].estimate,mu);
}

// Dünya kuvvetlerini gerçek ayak konumundaki yüzey normaline yansıt.
// Eğik yüzeyde de her ayağın sürtünme konisi kendi katsayısıyla sınırlıdır.
const sample=ground.create(base.terrain,base.roughness),saturated=new Set();
for(const trial of [on,off,change]){
  assert.equal(trial.summary.stop,null);
  for(const f of trial.frames){
    const feet=pose(4,C,f);
    assert.equal(f.traction.actualMu,null);
    for(const [i,l] of f.legs.entries()){
      const inPatch=trial===change&&i===1&&f.t>=5.02-1e-10&&f.t<9.02-1e-10;
      const mu=inPatch ? .65 : footMu[i];
      assert.equal(l.mu,mu);
      if(l.disabled){assert.equal(l.normal,0);continue}
      const [x,,z]=feet[i].foot,h=sample(f.x+x*.001,f.z+z*.001);
      near(l.ground,h.height-(f.dropped&&i===0 ? .009 : 0));
      const n=(l.fy-h.dx*l.fx-h.dz*l.fz)/Math.hypot(1,h.dx,h.dz);
      near(n,l.normal);
      const tangent2=l.fx*l.fx+l.fy*l.fy+l.fz*l.fz-n*n;
      assert(tangent2<=(mu*n)**2+1e-8);
      if(l.slip&&n>.5){
        near(tangent2,(mu*n)**2);
        saturated.add(i);
      }
    }
  }
}
for(const leg of on.summary.order)assert(saturated.has(leg));

// Düşüşten önce yürüyüş, ölçümler ve komutlar üç koşuda da eşit.
// Düşüş anında kurtarma açıkken ve kapalıyken aynı fizik uygulanır.
const d=on.summary.drop;
near(d.t,4.82);
const physics=({rescue,dropped,...rest})=>rest;
// Çözücü her koşunun tepe değerlerini de saklar. Yalnız ortak IMU saatinde karşılaştır.
const prior=trial=>trial.frames.filter(f=>f.t<d.t-1e-10&&f.t===f.imu.t).map(physics);
const before=prior(on);
assert(before.length>900);
for(const trial of [off,change]){
  const other=prior(trial);
  assert.equal(other.length,before.length);
  before.forEach((f,i)=>assert.deepEqual(f,other[i]));
}
assert.deepEqual(physics(at(on,d.t)),physics(at(off,d.t)));
for(const trial of [on,off]){
  const loss=trial.summary.drop;
  assert(loss.applied&&loss.wasLoaded&&loss.lost);
  near(loss.t,d.t);
  assert.equal(at(trial,loss.t).legs[0].normal,0);
  assert(loss.touchAt>loss.t&&loss.restoredAt>=loss.touchAt+.020-1e-10);
  for(const f of trial.frames)if(f.t>=loss.touchAt&&f.t<=loss.restoredAt)assert(f.legs[0].normal>=.5);
  near(loss.unloaded,loss.touchAt-loss.t,.001);
}
const events=on.summary.rescue.events;
assert.equal(events.length,1);
const e=events[0];
assert.equal(e.leg,d.leg);
near(e.lostAt,d.t);
assert(e.detectedAt>=d.t+.001-1e-10&&e.detectedAt<d.touchAt);
assert.equal(at(on,e.detectedAt).rescue.stage,'searching');
assert(on.frames.some(f=>f.t>e.detectedAt&&f.t<d.touchAt&&f.rescue.x>0&&f.rescue.y<0));
near(e.restoredAt,d.restoredAt);
assert.equal(at(on,d.restoredAt).rescue.stage,'landed');
assert(d.restoredAt<off.summary.drop.restoredAt&&d.unloaded<off.summary.drop.unloaded);
assert(on.summary.walkMinContacts>=2&&on.summary.strides.length===3);
assert(on.summary.strides.every(c=>c.steps.length===3&&c.distance>0));
console.log('Karma temas kuvvetleri, tek ayakta yüzey değişimi ve otomatik kurtarma doğrulandı.');
