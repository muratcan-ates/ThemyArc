// ARC-4 • Ayak açıklığı ve fizik alt adımıyla doğrulanan uzun yürüyüş.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={terrain:'ridge',roughness:18,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:30,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
  resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25,
  predictive:true};
const run=o=>simulate(4,C,{...base,...o});
const near=(a,b,e=1e-8)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=e,a+' ≠ '+b);
const steps=s=>s.strides.reduce((n,c)=>n+c.steps.length,0);
const minGap=s=>Math.min(...s.stepAudit.steps.map(p=>p.maxGapMM));
assert.throws(()=>run({clearance:'yes'}),RangeError);
assert.throws(()=>run({clearance:true,predictive:false}),RangeError);

// v0.17'nin fizik yörüngesi korunuyor. Eski örneklemeli ölçüm 89 adım
// raporlarken alt adımlarımız gerçek 90. adımın ayrılışını doğruluyor.
const {summary:before,frames:off}=run({clearance:false});
assert.equal(before.clearanceControl,undefined);
assert(off.every(f=>f.clearanceControl===undefined));
assert.equal(before.stop,null);
assert.equal(before.stepAudit.sampledSteps,89);
assert.equal(before.stepAudit.confirmedSteps,90);
assert.equal(steps(before),90);
assert.equal(before.walkMinContacts,2);
assert.equal(before.walkUnderTwo,0);
near(before.walkDistance,.6019528195278366,1e-9);
near(minGap(before),1.0401436496111856,1e-7);
const missed=before.stepAudit.steps[4];
assert.equal(missed.leg,2);
assert(missed.confirmed);
assert(missed.aboveThresholdSec>0&&missed.aboveThresholdSec<.01);
assert(off.every(f=>f.t!==missed.clearAt));

// Ayar açılırsa gerçek plan ve fizik olayları ayrı ayrı kaydedilir.
const {frames,summary:s}=run({clearance:true});
assert.equal(s.stop,null);
assert.equal(steps(s),90);
assert.equal(s.stepAudit.confirmedSteps,90);
assert.equal(s.stepAudit.skippedSteps,0);
assert.equal(s.walkMinContacts,2);
assert.equal(s.walkUnderTwo,0);
assert.equal(s.walkFreeTime,0);
assert.equal(s.strides.length,30);
assert(s.walkDistance>0);
assert(minGap(s)>minGap(before)+.2,'En dar ayak açıklığında iyileşme olmadan yalnız örnekleme düzeltmesi yeterli değil.');
near(frames.at(-1).t,s.transitionEnd+30*C.period);
const ctl=s.clearanceControl;
assert.equal(ctl.confirmedSteps,90);
assert.equal(ctl.skippedSteps,0);
assert.equal(ctl.steps.length,90);
assert(ctl.adjustedSteps>0);
const byTime=new Map(frames.map(f=>[f.t,f]));
const profiled={...C,travel:s.initialTravel,lift:s.initialLift,duty:s.initialDuty};
for(const [i,p] of ctl.steps.entries()){
  assert.equal(p.step,i);
  assert.equal(p.leg,s.order[i%3]);
  near(p.t,s.transitionEnd+i*C.period/3);
  assert(p.confirmed&&p.maxGapMM>=1&&p.aboveThresholdSec>0);
  assert(p.t<=p.clearAt&&p.t<=p.releasedAt&&p.clearAt<=p.landAt&&p.releasedAt<=p.landAt);
  assert(p.maxGapAt>=p.t&&p.maxGapAt<p.t+C.period/3);
  const release=byTime.get(p.releasedAt),clear=byTime.get(p.clearAt),land=byTime.get(p.landAt);
  assert(release&&clear&&land,'Fizik olayları gerçek gösterim karelerinde bulunmalı.');
  assert.equal(release.traction.stage,'released');
  assert.equal(clear.legs[p.leg].normal,0);
  assert(pose(4,profiled,clear)[p.leg].foot[1]-1000*clear.legs[p.leg].ground>=1-1e-6);
  assert(land.legs[p.leg].normal>0);
}
for(const [i,f] of frames.entries()){
  if(i)assert(f.t>frames[i-1].t);
  if(f.t>=s.transitionEnd)assert(f.contacts>=2);
  assert(f.clearanceControl);
  near(f.energy+3600*f.battery.lossWh,3600*f.battery.drawWh,1e-7);
  for(const l of f.legs)if(l.load&&l.caps)
    for(const axis of ['yaw','hip','knee'])assert(Math.abs(l.load[axis])<=l.caps[axis]+1e-8);
}
// Zorlama kontrolü: yavaş servo ve 25 mm arazi, komutların tümünü
// fiziksel adıma dönüştüremez. İzin veya gerçek açıklık yoksa sayma.
const {summary:hard}=run({clearance:true,cycles:1,roughness:25,speed:100});
assert.equal(hard.strides.length,1);
assert(hard.stepAudit.skippedSteps>0&&steps(hard)<3);
assert.equal(steps(hard),hard.stepAudit.steps.filter(p=>p.confirmed).length);
for(const p of hard.stepAudit.steps.filter(p=>!p.confirmed))
  assert(p.releasedAt===null||p.clearAt===null||p.landAt===null||p.releasedAt>p.landAt);
console.log('18 mm tümsekte fizik alt adımı denetimi, 90 gerçek adım, açıklık iyileşmesi, 0 destek kaybı ve elektrik/tork sınırları doğrulandı.');
