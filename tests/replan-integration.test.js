// ARC-4 • Yeniden planlama: gerçek yüklenme/ayrılma, elektrik ve tork sınırları.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={
  terrain:'ridge',roughness:25,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:30,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,
  online:true,reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,
  thermal:true,sag:true,resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,
  priority:'auto',charge:80,startTemp:25,predictive:true,clearance:true
};
const run=o=>simulate(4,C,{...base,...o});
const count=s=>s.strides.reduce((n,c)=>n+c.steps.length,0);
const near=(a,b,e=1e-8)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=e,a+' ≠ '+b);
assert.throws(()=>run({replan:'yes'}),/yeniden planlama/i);
assert.throws(()=>run({clearance:false,replan:true}),/ayak açıklığı/i);

// Devre dışı denetleyici v0.18'in yörüngesini ve örnekleme sayısını
// değiştirmez. Tarihsel üç çevrimlik 18 mm yürüyüşün kaydı.
const old=run({roughness:18,cycles:3,replan:false});
assert.equal(old.summary.replanControl,undefined);
assert(old.frames.every(f=>f.replanControl===undefined));
assert.equal(old.summary.stop,null);
assert.equal(old.summary.stepAudit.confirmedSteps,9);
assert.equal(count(old.summary),9);
assert.equal(old.summary.walkMinContacts,2);
assert.equal(old.summary.walkUnderTwo,0);
near(old.summary.walkDistance,.11917628691039221,1e-9);
near(Math.min(...old.summary.stepAudit.steps.map(p=>p.maxGapMM)),1.5286165746616107,1e-7);
near(old.summary.battery.drawWh*3600,26.826694023153237,1e-7);
assert.equal(old.frames.length,3088);

// 25 mm tümsek: sonuç ekrandan değil gerçek fizik temaslarından doğrulanır.
const {summary:s,frames}=run({replan:true});
assert.equal(s.stop,null);
assert.equal(s.strides.length,30);
assert.equal(s.stepAudit.confirmedSteps,90);
assert.equal(s.stepAudit.skippedSteps,0);
assert.equal(count(s),90);
assert.equal(s.walkMinContacts,2);
assert.equal(s.walkUnderTwo,0);
assert.equal(s.walkFreeTime,0);
assert(s.walkDistance>0);
near(frames.at(-1).t,s.transitionEnd+30*C.period);
const ctl=s.replanControl;
assert.equal(ctl.confirmedSteps,90);
assert.equal(ctl.skippedSteps,0);
assert.equal(ctl.steps.length,90);
assert.equal(ctl.plannedSteps,90);
assert(s.predictive.supportSteps>0&&s.predictive.supportInterventions>0);
assert(s.predictive.supportActiveSec>0&&s.predictive.maxSupportExtraGoalMM>0);
assert(s.predictive.maxSupportFactor>0&&s.predictive.maxSupportFactor<=1);
assert(s.predictive.maxRecoveryShift>=s.predictive.maxShift);
assert(frames.some(f=>f.predictive.supportActive));
const events=new Map(frames.map(f=>[f.t,f]));
const profiled={...C,travel:s.initialTravel,lift:s.initialLift,duty:s.initialDuty};
for(const [i,p] of ctl.steps.entries()){
  assert.equal(p.step,i);
  assert.equal(p.leg,s.order[i%3]);
  near(p.t,s.transitionEnd+i*C.period/3);
  assert(p.confirmed&&p.maxGapMM>=1&&p.aboveThresholdSec>0);
  assert(p.t<=p.clearAt&&p.t<=p.releasedAt&&p.clearAt<=p.landAt&&p.releasedAt<=p.landAt);
  const release=events.get(p.releasedAt),clear=events.get(p.clearAt),land=events.get(p.landAt);
  assert(release&&clear&&land,'Ayrılma izni, gerçek açıklık ve yeniden yüklenme olayı saklanmalı.');
  assert.equal(release.traction.stage,'released');
  assert.equal(clear.legs[p.leg].normal,0);
  assert(pose(4,profiled,clear)[p.leg].foot[1]-1000*clear.legs[p.leg].ground>=1-1e-6);
  assert(land.legs[p.leg].normal>0);
}
for(const [i,f] of frames.entries()){
  if(i)assert(f.t>frames[i-1].t);
  assert(f.replanControl);
  const p=f.predictive;
  assert(p.supportFactor>=0&&p.supportFactor<=1);
  assert(p.supportCapMM>=s.predictive.maxShift-1e-8&&p.supportCapMM<=s.predictive.maxRecoveryShift+1e-8);
  assert(Math.hypot(p.goalX,p.goalZ)<=p.supportCapMM+1e-6);
  if(p.supportActive)assert(p.supportFactor>0&&p.supportExtraGoalMM>.05);
  if(f.t>=s.transitionEnd)assert(f.contacts>=2);
  near(f.energy+3600*f.battery.lossWh,3600*f.battery.drawWh,1e-7);
  for(const l of f.legs)if(l.load&&l.caps)
    for(const axis of ['yaw','hip','knee'])assert(Math.abs(l.load[axis])<=l.caps[axis]+1e-8);
}
// Bilerek düşük servo hızı: komutlar gerçek kalkış/iniş yerine sayılmaz.
const {summary:hard}=run({replan:true,cycles:1,speed:100});
assert.equal(hard.strides.length,1);
assert(hard.stepAudit.skippedSteps>0&&count(hard)<3);
assert.equal(hard.replanControl.confirmedSteps,hard.stepAudit.confirmedSteps);
assert.equal(count(hard),hard.stepAudit.steps.filter(p=>p.confirmed).length);
for(const p of hard.stepAudit.steps.filter(p=>!p.confirmed))
  assert(p.releasedAt===null||p.clearAt===null||p.landAt===null||p.releasedAt>p.landAt);
console.log('v0.18 kapalı eşleşmesi, 25 mm tümsekte 90 fiziksel adım, 0 destek kaybı, olay kanıtları ve başarısızlık denetimi geçti.');
