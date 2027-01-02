// ARC-4: exact substep event accounting and disabled-controller compatibility.
'use strict';
const assert=require('node:assert/strict');
const {createSupportAudit,simulate}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const near=(x,y,e=1e-9)=>assert(Math.abs(x-y)<=e,`${x} != ${y}`);
const a=createSupportAudit();
a.observe(1,3,7,1,0);a.advance(.001,3);
a.observe(1.001,1,2,1,0);a.advance(.0004,1);
a.observe(1.0014,0,0,1,0);a.advance(.0003,0);
a.observe(1.0017,2,3,1,0);a.advance(.0001,2);
a.observe(1.0018,1,1,2,1);a.advance(.0001,1);
a.observe(1.0019,1,1,2,1);
const u=a.finish();
assert.equal(u.count,2);near(u.totalLoss,.0008);near(u.totalFree,.0003);near(u.longest,.0007);
assert.equal(u.events[0].startMask,2);assert.equal(u.events[0].minMask,0);
assert.equal(u.events[0].minContacts,0);assert.equal(u.events[1].step,2);
near(u.events[1].end,1.0019);
const base={terrain:'ripples',roughness:25,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
 maxStride:36,cycles:6,delay:20,seed:99,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
 reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
 resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25,
 predictive:true,clearance:true,replan:true,terrainPlan:true};
const run=o=>simulate(4,C,{...base,...o});
assert.throws(()=>run({stabilityPlan:'on'}),RangeError);
assert.throws(()=>run({stabilityPlan:true,terrainPlan:false}),RangeError);
const old=run({}),off=run({stabilityPlan:false});
const {supportLossAudit:log,...summary}=off.summary;
assert.deepEqual(summary,old.summary);assert.deepEqual(off.frames,old.frames);
assert.equal(summary.stepAudit.confirmedSteps,18);
assert(log.count>0);near(log.totalLoss,summary.walkUnderTwo);near(log.totalFree,summary.walkFreeTime);
near(log.events.reduce((x,e)=>x+e.duration,0),log.totalLoss);
near(log.events.reduce((x,e)=>x+e.freeDuration,0),log.totalFree);
for(const e of log.events){
 near(e.end-e.start,e.duration);assert(e.minContacts<2);
 assert(off.frames.some(f=>f.t===e.start&&f.contacts<2));
 assert(off.frames.some(f=>f.t===e.end&&f.contacts>=2));
}
const on=run({stabilityPlan:true});
assert.equal(on.summary.stepAudit.confirmedSteps,18);
assert.equal(on.summary.walkMinContacts,2);
assert.equal(on.summary.walkUnderTwo,0);assert.equal(on.summary.walkFreeTime,0);
assert.equal(on.summary.supportLossAudit.count,0);
assert(on.summary.predictive.stabilityCushionedSteps>0);
assert(on.summary.stepAudit.steps.every(p=>p.confirmed&&p.maxGapMM>=1));
console.log('Exact support events, disabled-mode equivalence, and 18 clear steps on 25 mm ripples verified.');
