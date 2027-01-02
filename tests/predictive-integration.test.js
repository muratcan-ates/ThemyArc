// ARC-4 • Modeller aynı zeminde üç sağlam bacakla tek kesintisiz koşuyu çözer.
'use strict';
const assert=require('node:assert/strict');
const {simulate}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={terrain:'ridge',roughness:12,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:30,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
  resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25};
const near=(a,b,e=1e-8)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<e,a+' ≠ '+b);
const steps=s=>s.strides.reduce((n,c)=>n+c.steps.length,0);
const run=opts=>simulate(4,C,{...base,...opts});

assert.throws(()=>run({predictive:'yes'}),RangeError);
for(const prerequisite of ['endurance','shift','imu','autoStride','traction','adaptive','recover'])
  assert.throws(()=>run({predictive:true,[prerequisite]:false}),RangeError);

// Kapalı denetleyici v0.16 ile aynı temas anlarını ve ilerlemeyi verir.
const baseline=run({predictive:false}).summary;
assert.equal(baseline.predictive,undefined);
assert.equal(baseline.stop,null);
assert.equal(steps(baseline),90);
assert.equal(baseline.walkMinContacts,1);
near(baseline.walkUnderTwo,.06421785887266657);
near(baseline.walkDistance,.705395037,1e-6);

// Gerçek çözüm adımıyla izlenen destek süresi örnekleme hızına bağlı değildir.
const {frames,summary:s}=run({predictive:true});
assert.equal(s.stop,null);
assert.equal(steps(s),90);
assert.equal(s.walkMinContacts,2);
assert.equal(s.walkUnderTwo,0);
assert(s.strides.every(c=>c.distance>0&&c.steps.length===3));
const p=s.predictive;
assert(p.riskSteps>0&&p.maxShiftMM>0&&p.maxShiftMM<=p.maxShift+1e-8);
assert.equal(p.firstLossTime,null);
assert.equal(p.supportHistory.length,30);
near(frames.at(-1).t,s.transitionEnd+30*C.period);
for(const [i,c] of p.supportHistory.entries()){
  near(c.t,s.transitionEnd+i*C.period);
  near(c.duration,C.period);
  assert(c.minContacts>=2);
  assert.equal(c.underTwo,0);
}
for(const [i,f] of frames.entries()){
  if(i)assert(f.t>frames[i-1].t);
  assert(f.predictive&&Number.isFinite(f.predictive.correctionX)&&Number.isFinite(f.predictive.correctionZ));
  assert(Math.hypot(f.predictive.correctionX,f.predictive.correctionZ)<=p.maxShift+1e-7);
  if(f.t>=s.transitionEnd)assert(f.contacts>=2);
  const b=f.battery;
  near(f.energy+3600*b.lossWh,3600*b.drawWh,1e-7);
  for(const l of f.legs)if(l.load&&l.caps)for(const axis of ['yaw','hip','knee'])
    assert(Math.abs(l.load[axis])<=l.caps[axis]+1e-8);
}
console.log('30 çevrim, 90/90 fiziksel adım, kesintisiz destek, sınırlı kaydırma, enerji ve eski sürüm doğrulandı.');
