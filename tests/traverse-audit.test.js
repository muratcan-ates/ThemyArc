// ARC-4 • loaded-contact crest and persistent Gaussian ridge exit evidence.
'use strict';
const assert=require('node:assert/strict');
const {createTraverseAudit,simulate}=require('../web/rough.js');
const {create,ridgeBounds}=require('../web/ground.js');
const C=require('../examples/arc-4.json');
const near=(a,b,e=1e-8)=>assert(Math.abs(a-b)<=e,`${a} != ${b}`);
const b=ridgeBounds(),exit=b.exitXMM/1000;
near(b.crestXMM,120);near(b.exitXMM,249.81137869517138);
for(const h of [1,12,30]){
 const f=create('ridge',h);
 near(f(exit,0).height,.001*h*b.descentFraction,1e-12);
 assert(f(exit,0).dx<0&&f(b.entryXMM*.001,0).dx>0);
}
assert.throws(()=>ridgeBounds(0),RangeError);
const opt={terrain:'ridge',roughness:30,start:10,period:2,maxStepSec:.5,order:[0,1,2],enabled:true};
const mk=(x,positions)=>Array.from({length:4},(_,i)=>positions[i]==null?{actualNormal:0,rx:0}:{actualNormal:1,rx:positions[i]-x});
const p=createTraverseAudit(opt);
const step=(t,x,positions)=>p.observe(t,x,mk(x,positions));
step(9.5,.3,[.3,.3,.3]); // before transition, no evidence
step(10,.1,[.2,.2,.05]);
assert.equal(p.frame().status,'approach');near(p.frame().remainingRearMM,70);
step(10.5,.14,[.24,.24,.125]);
assert.equal(p.frame().status,'crest');assert.equal(p.frame().firstAllCrestAt,10.5);
assert(p.frame().allRearCrestReached);
step(11,.27,[.35,.35,null]); // body beyond, rear not yet loaded beyond exit
assert.equal(p.frame().status,'crest');
step(11.5,.28,[null,.35,.26]);
assert.equal(p.frame().status,'holding');assert.equal(p.frame().exitCandidateSince,11.5);
step(12,.29,[.35,null,.26]);
step(12.5,.29,[.35,.35,null]);
step(13,.29,[null,.35,.27]);
assert.equal(p.frame().status,'holding');
step(13.5,.29,[.35,.35,null]);
assert.equal(p.frame().status,'traversed');assert.equal(p.frame().confirmedExitAt,13.5);
step(14,.24,[.34,.34,null]); // body retreat revokes current proof
assert.equal(p.frame().status,'crest');assert.equal(p.frame().confirmedExitAt,null);
step(14.5,.27,[.35,.35,null]); // no rear load in this renewed hold
for(const t of [15,15.5,16,16.5,17])step(t,.28,[.35,.35,null]);
assert.equal(p.frame().status,'holding');
p.seal(17,true);
const q=p.finish({allSteps:true,safeSupport:true});
assert.equal(q.safeFullTraversal,false);
assert.equal(q.firstConfirmedExitAt,13.5);assert.equal(q.firstExitCandidateAt,11.5);
assert.deepEqual(q.events,[{type:'crest',t:10.5},{type:'exitCandidate',t:11.5},
 {type:'exitConfirmed',t:13.5},{type:'exitReset',t:14,reason:'body-retreat'},{type:'exitCandidate',t:14.5}]);
assert.equal(q.feet[2].firstCrestAt,10.5);assert.equal(q.feet[2].firstExitAt,11.5);near(q.feet[2].maxLoadedXMM,270);
assert.equal(q.feet[2].maxLoadedAt,13);
const g=createTraverseAudit(opt);
const obs=(t,x,feet)=>g.observe(t,x,mk(x,feet));
obs(10,.1,[.2,.2,.05]);obs(10.5,.27,[.3,.3,.26]);
obs(11,.27,[.3,.3,null]);obs(12,.27,[.3,.3,null]); // too-large observation gap
assert.equal(g.frame().confirmedExitAt,null);assert.equal(g.frame().status,'approach');
obs(12.5,.27,[.3,.3,.26]);obs(13,.27,[null,null,.26]); // <2 actual loaded
assert.equal(g.frame().status,'crest');assert.equal(g.frame().confirmedExitAt,null);
obs(13.5,.27,[.3,.3,.26]);for(const t of [14,14.5,15,15.5])obs(t,.27,[.3,.3,.26]);
assert.equal(g.frame().confirmedExitAt,15.5);g.seal(15.5,false);
assert.equal(g.finish({allSteps:false,safeSupport:true}).safeFullTraversal,false); // early stop independent of geometry
const bad=createTraverseAudit(opt);
bad.observe(10,.2,mk(.2,[.3,.3,.1]));
assert.equal(bad.finish().reason,'start-beyond-crest');assert.equal(bad.finish().applicable,false);
const unsupported=createTraverseAudit({...opt,terrain:'cross'});
unsupported.observe(10,.3,mk(.3,[.4,.4,.35]));
assert.equal(unsupported.finish().status,'inapplicable');assert.equal(unsupported.finish().exitXMM,null);
assert.deepEqual(unsupported.finish().feet,[]);
const early=createTraverseAudit(opt);early.seal(9,false);
assert.equal(early.finish().status,'unavailable');assert.equal(early.finish().reason,'before-walk');
const base={terrain:'ridge',roughness:30,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
 maxStride:36,cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
 reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
 resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25,
 predictive:true,clearance:true,replan:true,terrainPlan:true,stabilityPlan:true,mobilityPlan:true};
assert.throws(()=>simulate(4,C,{...base,traversePlan:'on'}),RangeError);
assert.throws(()=>simulate(4,C,{...base,mobilityPlan:false,traversePlan:true}),RangeError);
const disabled={...base,cycles:1,mobilityPlan:false};
assert.deepEqual(simulate(4,C,disabled),simulate(4,C,{...disabled,traversePlan:false}));
const old=simulate(4,C,base),off=simulate(4,C,{...base,traversePlan:false});
const {traverseAudit:a,...oldSummary}=off.summary;
assert.deepEqual(oldSummary,old.summary);assert.deepEqual(off.frames.map(({traverseAudit,...f})=>f),old.frames);
assert.equal(a.enabled,false);assert.equal(a.applicable,true);assert.equal(a.completedHorizon,true);
assert.equal(a.allSteps,true);assert.equal(a.safeSupport,true);assert.equal(a.safeFullTraversal,false);
assert.equal(a.allRearCrestReached,false);assert.equal(a.firstAllCrestAt,null);assert.equal(a.confirmedExitAt,null);
near(a.bodyLastXMM,off.frames.at(-1).x*1000);
near(a.feet.find(f=>f.leg===2).lastLoadedXMM,off.summary.progressAudit.rearContacts[0].lastContactXMM);
near(a.feet.find(f=>f.leg===2).maxLoadedXMM,off.summary.progressAudit.rearContacts[0].maxContactXMM);
console.log('Sırt geometrisi, gerçek yüklü temas, tam çevrim tutma/geri çekilme, erken bitiş ve kapalı uyum geçti.');
