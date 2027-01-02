// ARC-4 • Arka-sol arızada düşük açıklıklı sırt basışına nedensel tepe düzeltmesi.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={terrain:'ridge',roughness:25,failedLeg:2,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
  resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25,
  predictive:true,clearance:true,replan:true,terrainPlan:true};
for(const roughness of [25,30]){
  const off=simulate(4,C,{...base,roughness,stabilityPlan:false}).summary;
  const {summary:on,frames}=simulate(4,C,{...base,roughness,stabilityPlan:true});
  assert.equal(off.stepAudit.confirmedSteps,8);
  assert(off.replanControl.steps.every(p=>p.reason!=='stability'));
  assert.equal(on.stepAudit.confirmedSteps,9);
  assert.equal(on.strides.length,3);
  assert.equal(on.stop,null);
  assert.equal(on.walkUnderTwo,0);
  assert.equal(on.walkFreeTime,0);
  assert.equal(on.walkMinContacts,2);
  assert(on.walkDistance>off.walkDistance*.98);
  assert(on.walkTilt<=off.walkTilt+1e-8);
  assert.equal(off.replanControl.stabilityRetimedSteps,undefined);
  assert(on.replanControl.stabilityRetimedSteps>0);
  assert.equal(on.replanControl.stabilityRetimedSteps,on.replanControl.steps.filter(p=>p.reason==='stability').length);
  for(const p of on.replanControl.steps){
    assert(p.peakAdvance>=0&&p.peakAdvance<=.12+1e-9);
    if(p.reason==='stability'){
      assert(p.minLoadN>=.5&&p.spreadMM>=8&&p.predictedGapMM<2);
      assert(p.peak>=.30&&p.peak<=p.basePeak);
    }
  }
  const events=new Map(frames.map(f=>[f.t,f]));
  const profiled={...C,travel:on.initialTravel,lift:on.initialLift,duty:on.initialDuty};
  for(const p of on.stepAudit.steps){
    assert(p.confirmed&&p.maxGapMM>=1);
    assert(p.releasedAt<=p.clearAt&&p.clearAt<=p.landAt);
    const a=events.get(p.releasedAt),b=events.get(p.clearAt),c=events.get(p.landAt);
    assert(a&&b&&c);
    assert.equal(a.traction.stage,'released');
    assert.equal(b.legs[p.leg].normal,0);
    assert(pose(4,profiled,b)[p.leg].foot[1]-1000*b.legs[p.leg].ground>=1-1e-6);
    assert(c.legs[p.leg].normal>0);
  }
  for(const f of frames){
    if(f.t>=on.transitionEnd)assert(f.contacts>=2);
    assert(Math.abs(f.energy+3600*f.battery.lossWh-3600*f.battery.drawWh)<=1e-7);
    for(const l of f.legs)if(l.load&&l.caps)
      for(const axis of ['yaw','hip','knee'])assert(Math.abs(l.load[axis])<=l.caps[axis]+1e-8);
  }
}
console.log('Arka-sol arızada iki sırt yüksekliği: 18/18 ölçülen adım, sıfır destek kaybı ve sınırlı erken tepe doğrulandı.');
