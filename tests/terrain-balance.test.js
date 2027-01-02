// ARC-4 • Arazi planında yüksek aynı sıra desteğine ölçülü, daha yumuşak aktarım.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/predictive.js');
const start=3.02,period=4;
const params={mass:1,gravity:9.81,cycles:1,replan:true};
const gait={order:[0,1,2],swing:.09};
const make=opts=>create({...params,...opts},gait,start,period);
const body={vx:0,vz:0},zero=()=>({x:0,z:0,vx:0,vz:0});
const observations=(ground=.001,known=true)=>[
  {rx:-.17,rz:.010,normal:3,actualNormal:3,clearance:-.001,ground,target:{}},
  {rx:.071,rz:-.10,normal:.2,actualNormal:.2,clearance:-.001,ground:.020,target:{}},
  {rx:.071,rz:.11,normal:3,actualNormal:3,clearance:-.001,ground:known ? .020 : null,target:{}},
  {rx:0,rz:0,normal:0,actualNormal:0,clearance:null,target:{disabled:true}}
];
const old=make(),off=make({terrainPlan:false}),on=make({terrainPlan:true});
assert.throws(()=>make({terrainPlan:true,replan:false}),RangeError);
assert.throws(()=>make({terrainPlan:1}),RangeError);
let early=false;
for(let k=0;k<=80;k++){
  const t=start-.40+k*.005;
  for(const c of [old,off,on])c.observe(t,body,observations());
  assert.deepEqual(off.frame(),old.frame());
  assert.deepEqual(off.transfer(t,zero()),old.transfer(t,zero()));
  assert.deepEqual(off.summary(),old.summary());
  assert(!('terrainTransferReductionMM' in off.frame()));
  const report=on.frame(),prior=old.frame(),v=on.transfer(t,zero());
  assert(Math.abs(report.supportFactor-1)<1e-9);
  assert(Math.abs(report.supportCapMM-15)<1e-9);
  assert(Math.abs(prior.supportCapMM-23)<1e-9);
  assert.equal(report.geometryFactor,0);
  assert.equal(report.liftFactor,prior.liftFactor);
  assert(report.terrainTransferEntry>=0&&report.terrainTransferEntry<=1);
  assert(report.terrainTransferReductionMM>=0);
  assert(Math.hypot(v.x,v.z)<=15+1e-9);
  assert(Math.hypot(report.goalX,report.goalZ)<=15+1e-9);
  if(report.terrainTransferEntry>0&&report.terrainTransferEntry<1&&report.terrainTransferReductionMM>.05){
    assert(Math.hypot(report.goalX,report.goalZ)<Math.hypot(prior.goalX,prior.goalZ));
    early=true;
  }
}
assert(early);
assert.equal(on.summary().maxRecoveryShift,15);
assert.equal(on.summary().terrainTransferLimitedSteps,1);
assert(on.summary().terrainTransferMaxReductionMM>.05);
assert.equal(on.frame().terrainTransferEntry,1);
assert.equal(old.summary().maxRecoveryShift,23);

// Ölçüm bir anda kaybolduğunda aktarım hız/konum sıçraması yaratmamalı.
const t=start+.008,before=on.transfer(t,zero());
on.observe(t,body,observations(.001,false));
const after=on.transfer(t,zero());
for(const f of ['x','z','vx','vz'])assert(Math.abs(before[f]-after[f])<1e-9);
assert.equal(on.frame().supportCapMM,7);
assert.equal(on.frame().terrainTransferReductionMM,0);
assert.equal(on.frame().terrainTransferEntry,0);

// Kotu benzer iki ayakta yeni ek destek kapısı açılmaz; nominal eşleşme.
const flat=make({terrainPlan:true}),fLegacy=make();
for(let k=0;k<=80;k++){
  const t=start-.40+k*.005;
  for(const c of [flat,fLegacy])c.observe(t,body,observations(.020));
  assert.equal(flat.frame().supportFactor,0);
  assert.equal(flat.frame().terrainTransferReductionMM,0);
  assert.deepEqual(flat.transfer(t,zero()),fLegacy.transfer(t,zero()));
}
assert.equal(flat.summary().terrainTransferLimitedSteps,0);
// Kullanıcı temel aktarım sınırını değiştirirse yeni ek pay yine 8 mm'dir.
const custom=make({terrainPlan:true,predictiveMax:11,predictiveLookahead:.24});
custom.observe(start-.12,body,observations());
assert(Math.abs(custom.frame().supportCapMM-19)<1e-9);
assert.equal(custom.summary().maxRecoveryShift,19);
console.log('Arazi planında ölçülü destek aktarımı: giriş, sınırlar, telemetri, opt-in ve filtre sürekliliği geçti.');
