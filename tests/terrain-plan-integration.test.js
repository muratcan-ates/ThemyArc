// ARC-4 • 30 mm yeni deney: alt adım kanıtı, bağımsız basış geçmişi ve enerji.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={terrain:'ridge',roughness:30,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:30,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
  resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25,
  predictive:true,clearance:true,replan:true};
const run=o=>simulate(4,C,{...base,...o});
const near=(a,b,e=1e-8)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=e,a+' ≠ '+b);
assert.throws(()=>run({terrainPlan:'on'}),RangeError);
assert.throws(()=>run({terrainPlan:true,replan:false}),RangeError);
assert.throws(()=>run({terrainPlan:true,roughness:31}),RangeError);
const old=run({cycles:3,terrainPlan:false});
assert.equal(old.summary.stepAudit.confirmedSteps,9);
assert.equal(old.summary.walkMinContacts,1);
near(old.summary.walkUnderTwo*1000,4.042589,1e-6);
near(old.summary.walkTilt*180/Math.PI,4.024208,1e-6);
assert(old.frames.every(f=>f.predictive.terrainTransferReductionMM===undefined));
assert(old.summary.route.plans.every(p=>p.xOffsetMM===undefined));
const {summary:s,frames}=run({terrainPlan:true});
assert.equal(s.stop,null);
assert.equal(s.strides.length,30);assert.equal(s.stepAudit.confirmedSteps,90);assert.equal(s.stepAudit.skippedSteps,0);
assert.equal(s.walkUnderTwo,0);assert.equal(s.walkFreeTime,0);assert.equal(s.walkMinContacts,2);
assert(s.walkDistance>.15&&s.walkTilt*180/Math.PI<3);
assert.equal(s.predictive.maxRecoveryShift,15);
assert(s.predictive.terrainTransferLimitedSteps>0&&s.predictive.terrainTransferMaxReductionMM>0);
assert(s.predictive.maxShiftMM<=15+1e-6);
const plans=s.route.plans;
assert.equal(plans.length,90);
assert(plans.some(p=>Math.abs(p.xOffsetMM)>0));
const prior=Array.from({length:4},()=>[0,0]);
for(const [i,p] of plans.entries()){
  assert(!p.blocked);assert.equal(p.leg,s.order[i%3]);assert.equal(p.samples.length,17);
  const [x,z]=prior[p.leg];
  assert.equal(p.previousXOffsetMM,x);assert.equal(p.previousSideMM,z);
  assert(Math.abs(p.xOffsetMM)<=18&&Math.abs(p.side)<=12);
  assert(Math.abs(p.xOffsetMM-x)<=6&&Math.abs(p.side-z)<=6);
  prior[p.leg]=[p.xOffsetMM,p.side];
  const q=s.stepAudit.steps[i];assert(q.confirmed&&q.maxGapMM>=1);
  assert(q.releasedAt<=q.landAt&&q.clearAt<=q.landAt);
}
const events=new Map(frames.map(f=>[f.t,f]));
const profiled={...C,travel:s.initialTravel,lift:s.initialLift,duty:s.initialDuty};
for(const p of s.stepAudit.steps){
  const a=events.get(p.releasedAt),b=events.get(p.clearAt),c=events.get(p.landAt);
  assert(a&&b&&c);
  assert.equal(a.traction.stage,'released');
  assert.equal(b.legs[p.leg].normal,0);
  assert(pose(4,profiled,b)[p.leg].foot[1]-1000*b.legs[p.leg].ground>=1-1e-6);
  assert(c.legs[p.leg].normal>0);
}
for(const f of frames){
  if(f.t>=s.transitionEnd)assert(f.contacts>=2);
  near(f.energy+3600*f.battery.lossWh,3600*f.battery.drawWh,1e-7);
  const p=f.predictive;
  assert(p.terrainTransferEntry>=0&&p.terrainTransferEntry<=1&&p.terrainTransferReductionMM>=0);
  assert(Math.hypot(p.goalX,p.goalZ)<=p.supportCapMM+1e-6);
  for(const l of f.legs)if(l.load&&l.caps)
    for(const axis of ['yaw','hip','knee'])assert(Math.abs(l.load[axis])<=l.caps[axis]+1e-8);
}
console.log('30 mm: geçmiş denetleyici, 90 fiziksel adım, sıfır destek kaybı, bağımsız hedefler, aktarım, olaylar, tork ve enerji doğrulandı.');
