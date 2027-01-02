// ARC-4: bounded rear advance, complementary front retraction and legacy fallback.
'use strict';
const assert=require('node:assert/strict');
const {create:route}=require('../web/route.js');
const {create:gait}=require('../web/tripod.js');
const C={...require('../examples/arc-4.json'),travel:30,duty:.84,lift:12};
const options={localControl:true,online:true,failedLeg:3,route:'clear',terrain:'ridge',roughness:30,
  terrainPlan:true,stabilityPlan:true,mobilityPlan:true,traversePlan:true,adapt:true,avoid:true};
const slope=x=>({height:.005+.25*x,dx:.25,dz:0});
const flat=()=>({height:0,dx:0,dz:0});
const off={x:0,z:0};
function decision(r,t,x,i=2){r.track(t-.001,i,50,60);return r.decide(t,i,24,off,x);}
const r=route(options,slope,24,C);let rear,front;
for(let n=0;n<8;n++){
  rear=decision(r,4+4*n,100+n);r.release();
  front=decision(r,5+4*n,100+n,0);r.release();
  assert(!rear.blocked&&!front.blocked);
  assert.equal(rear.traverseEligible,true);
  assert.equal(rear.traverseActive,n>0);
  assert.equal(front.traverseActive,n>0);
  for(const p of [rear,front])assert(Math.abs(p.xOffsetMM-p.previousXOffsetMM)<=6);
}
assert.equal(rear.xOffsetMM,30);assert.equal(front.xOffsetMM,-30);
assert.equal(rear.traverseAdjusted,true);assert.equal(front.traverseAdjusted,true);
assert.equal(rear.traverseUpperMM,30);assert.equal(front.traverseLowerMM,-30);
rear=decision(r,36,150);r.release();front=decision(r,37,150,0);r.release();
assert.equal(rear.traverseActive,false);assert.equal(rear.traverseState,'restore');
assert.equal(front.traverseState,'restore');assert.equal(rear.xOffsetMM,24);assert.equal(front.xOffsetMM,-24);
rear=decision(r,40,170);r.release();front=decision(r,41,170,0);r.release();
assert.equal(rear.xOffsetMM,18);assert.equal(front.xOffsetMM,-18);
const summary=r.summary(50,.1,null).traverse;
assert(summary.activeDecisions>0&&summary.restoreDecisions>0&&summary.adjustedPlans>0);
assert.equal(summary.maxFrontRetractionMM,30);assert.equal(summary.maxRearProtractionMM,30);
for(const [cfg,g] of [[{route:'pair'},slope],[{terrain:'cross'},slope],[{terrain:'ripples'},slope],[{roughness:22},slope],[{failedLeg:1},slope],[{avoid:false},slope],[{},flat]]){
  const a=route({...options,...cfg},g,24,C);decision(a,4,100);a.release();
  assert.equal(decision(a,8,101).traverseActive,false);
}
const m=route(options,slope,24,C);decision(m,4,100);m.release();
assert.equal(decision(m,8,101).traverseActive,true);m.release();
assert.equal(decision(m,12,undefined).traverseActive,false);
const explicit=route({...options,traversePlan:false},slope,24,C),legacy=route({...options,traversePlan:undefined},slope,24,C);
for(let n=0;n<7;n++){const t=4+4*n;assert.deepEqual(decision(explicit,t,n),decision(legacy,t,n));explicit.release();legacy.release();}
assert.deepEqual(explicit.summary(50,.1,null),legacy.summary(50,.1,null));
assert.throws(()=>route({...options,mobilityPlan:false},slope,24,C),RangeError);
assert.throws(()=>route({...options,traversePlan:1},slope,24,C),RangeError);
const makeGait=cfg=>gait(C,{...options,drive:true,paced:true,...cfg});
assert.doesNotThrow(()=>makeGait({}).retarget(2,24,0,0,30));
assert.doesNotThrow(()=>makeGait({}).retarget(0,24,0,0,-30));
for(const [i,x] of [[2,31],[2,-31],[0,19],[0,-31]])assert.throws(()=>makeGait({}).retarget(i,24,0,0,x),RangeError);
for(const cfg of [{traversePlan:false},{terrain:'cross'},{roughness:22},{route:'pair'},{avoid:false},{failedLeg:1},{mobilityPlan:false}]){
 assert.throws(()=>makeGait(cfg).retarget(2,24,0,0,19),RangeError);
 assert.throws(()=>makeGait(cfg).retarget(0,24,0,0,-19),RangeError);
}
console.log('Arka ileri +30 mm, ön geri −30 mm, 6 mm/karar geri dönüş, geçersiz ölçüm ve kapalı mod doğrulandı.');
