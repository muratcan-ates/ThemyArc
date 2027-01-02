// ARC-4 • measured forward progress, hysteresis, and explicit partial cycles.
'use strict';
const assert=require('node:assert/strict');
const {createProgressAudit,simulate}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const near=(x,y,e=1e-8)=>assert(Math.abs(x-y)<=e,`${x} != ${y}`);
const p=createProgressAudit({start:10,period:3,cycles:11,order:[0,1,2],enabled:true,ridgeCrestXMM:120});
let x=.100,z=0,t=10;
const steps=[],deltas=[12,3,2,7,9,8,-1,2,1,3];
p.observe(t,x,z,[{}, {},{actualNormal:1,rx:-.070}]);p.boundary(t,x,z,steps);
for(const [k,advance] of deltas.entries()){
 for(let j=0;j<3;j++){
  t++;x+=advance/3000;z+=.0002;
  steps.push({step:3*k+j,confirmed:k!==8||j!==1});
  p.observe(t,x,z,[{}, {},{actualNormal:j===1?0:1,rx:-.070}]);
  p.boundary(t,x,z,steps);
 }
}
assert.equal(p.frame().cycle,10);assert.equal(p.frame().status,'slow');
p.observe(t+.25,x+.0003,z,[{},{},{actualNormal:1,rx:-.070}]);
p.seal(t+.25,x+.0003,z,steps);
const a=p.finish();
assert.equal(a.enabled,true);assert.equal(a.completedCycles,10);assert.equal(a.verifiedCycles,9);assert.equal(a.observedCycles,11);
assert.equal(a.stepSamples.length,31);assert.equal(a.cycleSamples.at(-1).complete,false);
assert.equal(a.stepSamples.at(-1).complete,false);assert.equal(a.finalStatus,'partial');assert.equal(a.finalStall,null);
assert.equal(a.firstStallCycle,3);assert.equal(a.stalledCycles,4);
assert.deepEqual(a.events,[{type:'stall',cycle:3,t:19},{type:'recovery',cycle:6,t:28},{type:'stall',cycle:8,t:34},{type:'unverified',cycle:9,t:37}]);
assert.deepEqual(a.cycleSamples.map(c=>c.status),['moving','slow','stalled','stalled','recovering','moving','slow','stalled','unverified','slow','partial']);
near(a.cycleSamples[6].advanceMM,-1);near(a.cycleSamples[5].driftMM,.6);
assert.equal(a.lastThreeCycles,1);near(a.lastThreeAdvanceMM,3);near(a.lastThreeMeanMM,3);near(a.finalCycleAdvanceMM,3);
near(a.netAdvanceMM,deltas.reduce((s,d)=>s+d,0)+.3);
assert(a.rearContacts[0].maxContactXMM<120);assert.equal(a.rearContacts[0].leg,2);
near(a.rearContacts[0].lastContactXMM,(x+.0003-.070)*1000);
assert.equal(a.rearContacts[0].lastContactAt,t+.25);
// No extrapolated progress before the post-transition walk.
const early=createProgressAudit({start:3,period:4,cycles:3,order:[0,1,2]});
early.observe(2,0,0,[]);early.seal(2,0,0,[]);
assert.equal(early.finish().netAdvanceMM,null);assert.equal(early.finish().finalStatus,'unavailable');
assert.equal(early.finish().completedCycles,0);assert.equal(early.finish().ridgeCrestXMM,null);
// A skipped edge cannot fabricate an entire step's displacement.
const gap=createProgressAudit({start:0,period:3,cycles:2,order:[0,1,2]});
gap.observe(0,0,0);gap.boundary(0,0,0,[]);
gap.observe(2,.01,0);gap.boundary(2,.01,0,[{step:0,confirmed:true},{step:1,confirmed:true}]);
gap.seal(3,.013,0,[{step:0,confirmed:true},{step:1,confirmed:true},{step:2,confirmed:true}]);
assert.equal(gap.finish().stepSamples.length,1);assert.equal(gap.finish().stepSamples[0].step,3);
assert.equal(gap.finish().cycleSamples.length,1);near(gap.finish().netAdvanceMM,13);
const base={terrain:'ridge',roughness:30,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
 maxStride:36,cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
 reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
 resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25,
 predictive:true,clearance:true,replan:true,terrainPlan:true,stabilityPlan:true};
assert.throws(()=>simulate(4,C,{...base,mobilityPlan:'on'}),RangeError);
assert.throws(()=>simulate(4,C,{...base,mobilityPlan:true,stabilityPlan:false}),RangeError);
const disabledBase={...base,cycles:1,stabilityPlan:false};
assert.deepEqual(simulate(4,C,disabledBase),simulate(4,C,{...disabledBase,mobilityPlan:false}));
const old=simulate(4,C,base),off=simulate(4,C,{...base,mobilityPlan:false});
const {progressAudit:q,...oldSummary}=off.summary;
assert.deepEqual(oldSummary,old.summary);
assert.deepEqual(off.frames.map(({progressAudit,...f})=>f),old.frames);
assert.equal(q.enabled,false);assert.equal(q.completedCycles,3);assert.equal(q.verifiedCycles,3);assert.equal(q.observedCycles,3);
assert.equal(q.stepSamples.length,9);assert.equal(q.cycleSamples.length,3);
assert(q.cycleSamples.every(c=>c.complete&&c.confirmedSteps===3));
assert(q.stepSamples.every(s=>s.complete&&s.confirmed));
near(q.netAdvanceMM,1000*off.summary.walkDistance);near(q.lastThreeAdvanceMM,q.netAdvanceMM);
for(const [i,c] of q.cycleSamples.entries()){
 const f1=off.frames.find(f=>Math.abs(f.t-c.start)<1e-9);
 const f2=off.frames.find(f=>Math.abs(f.t-c.end)<1e-9);
 assert(f1&&f2);near(c.advanceMM,1000*(f2.x-f1.x));near(c.advanceMM,1000*off.summary.strides[i].distance);
 assert.equal(f2.progressAudit.completedCycles,i+1);
}
assert.equal(q.ridgeCrestXMM,120);assert.equal(q.rearContacts.length,1);
assert(q.rearContacts[0].maxContactXMM<q.ridgeCrestXMM);
// Physical battery termination: no completed cycle before its end boundary.
const small={...base,roughness:25,mobilityPlan:false};
const before=simulate(4,C,{...small,capacityWh:.001}),b=before.summary.progressAudit;
assert(before.summary.battery.depleted&&before.frames.at(-1).t<before.summary.transitionEnd);
assert.equal(b.finalStatus,'unavailable');assert.equal(b.netAdvanceMM,null);assert.equal(b.observedCycles,0);
assert.deepEqual(b.stepSamples,[]);assert.equal(b.verifiedCycles,0);
const cut=simulate(4,C,{...small,capacityWh:.00292}),u=cut.summary.progressAudit;
assert(cut.summary.battery.depleted&&cut.frames.at(-1).t<cut.summary.transitionEnd+C.period);
assert.equal(u.finalStatus,'partial');assert.equal(u.completedCycles,0);assert.equal(u.verifiedCycles,0);
assert.equal(u.cycleSamples.length,1);assert.equal(u.cycleSamples[0].complete,false);
assert(u.stepSamples.at(-1).end===cut.frames.at(-1).t&&!u.stepSamples.at(-1).complete);
assert.equal(u.cycleSamples[0].confirmedSteps,cut.summary.stepAudit.confirmedSteps);
assert.equal(u.lastThreeMeanMM,null);near(u.netAdvanceMM,1000*cut.summary.walkDistance);
assert.equal(u.events.length,0);
console.log('Measured step/cycle edges, signed deltas, stall hysteresis, partial runs, crest reference and disabled compatibility passed.');
