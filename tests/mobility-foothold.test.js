// ARC-4: measured same-phase progress, rear foothold bounds, safe fallback.
'use strict';
const assert=require('node:assert/strict');
const {create:route}=require('../web/route.js');
const {create:gait}=require('../web/tripod.js');
const C={...require('../examples/arc-4.json'),travel:30,duty:.84,lift:12};
const options={localControl:true,online:true,failedLeg:3,route:'clear',terrain:'ridge',roughness:30,
  terrainPlan:true,stabilityPlan:true,mobilityPlan:true,adapt:true,avoid:true};
const slope=(x,z)=>({height:.005+2*x*x,dx:4*x,dz:0});
const flat=()=>({height:0,dx:0,dz:0});
const off={x:0,z:0};
function decision(r,t,x,i=2,footX=50){
  r.track(t-.001,i,footX,60);return r.decide(t,i,24,off,x);
}
const r=route(options,slope,24,C);
let p;
for(let n=0;n<7;n++){
  p=decision(r,4+4*n,100+n);
  assert(!p.blocked);
  assert.equal(p.mobilityAdvanceMM,n?1:null);
  assert.equal(p.mobilityStalled,n>0);
  assert.equal(p.mobilityXLimitMM,n?30:18);
  assert(Math.abs(p.xOffsetMM-p.previousXOffsetMM)<=6);
  assert(p.xOffsetMM>=-30&&p.xOffsetMM<=18);
  r.release();
}
assert.equal(p.xOffsetMM,-30);assert.equal(p.mobilityAdjusted,true);
p=decision(r,32,126);assert.equal(p.mobilityAdvanceMM,20);
assert.equal(p.mobilityWide,false);assert.equal(p.mobilityXLimitMM,24);assert.equal(p.xOffsetMM,-24);
r.release();
p=decision(r,36,146);assert.equal(p.mobilityXLimitMM,18);assert.equal(p.xOffsetMM,-18);
assert.equal(p.mobilityAdjusted,false);
const stat=r.summary(50,.1,null);
assert(stat.mobility.stallDecisions>0&&stat.mobility.wideSteps>0&&stat.mobility.maxRearOffsetMM===30);
const m=route(options,slope,24,C);
assert.equal(decision(m,4,10).mobilityAdvanceMM,null);m.release();
assert.equal(decision(m,12,11).mobilityAdvanceMM,null);m.release(); // missed phase
assert.equal(decision(m,16,undefined).mobilityAdvanceMM,null);m.release();
assert.equal(decision(m,20,12).mobilityAdvanceMM,null);m.release(); // missing previous measurement
const backward=decision(m,24,6);
assert.equal(backward.mobilityAdvanceMM,-6);assert.equal(backward.mobilityStalled,false);
for(const [cfg,g,leg] of [
  [{terrain:'cross'},slope,2],[{terrain:'ripples'},slope,2],[{roughness:22},slope,2],
  [{failedLeg:1},slope,2],[{route:'pair'},slope,2],[{avoid:false},slope,2],[{},flat,2],[{},slope,1]
]){
 const a=route({...options,...cfg},g,24,C);decision(a,4,10,leg);a.release();
 const b=decision(a,8,11,leg);assert.equal(b.mobilityStalled,false);assert.equal(b.mobilityWide,false);
 assert.equal(b.mobilityAdjusted,false);assert.equal(b.mobilityXLimitMM,18);
}
const explicit=route({...options,mobilityPlan:false},slope,24,C),legacy=route({...options,mobilityPlan:undefined},slope,24,C);
for(let n=0;n<7;n++){const t=4+4*n;assert.deepEqual(decision(explicit,t,n),decision(legacy,t,n));explicit.release();legacy.release();}
assert.deepEqual(explicit.summary(50,.1,null),legacy.summary(50,.1,null));
assert.throws(()=>route({...options,stabilityPlan:false},slope,24,C),RangeError);
assert.throws(()=>route({...options,mobilityPlan:1},slope,24,C),RangeError);
const t=gait(C,{...options,drive:true,paced:true});
assert.doesNotThrow(()=>t.retarget(2,24,0,0,-30));
for(const [i,x] of [[2,-31],[2,19],[1,-19],[3,-19]])assert.throws(()=>t.retarget(i,24,0,0,x),RangeError);
assert.throws(()=>gait(C,{...options,failedLeg:1,drive:true,paced:true}).retarget(2,24,0,0,-19),RangeError);
assert.throws(()=>gait(C,{...options,mobilityPlan:false,drive:true,paced:true}).retarget(2,24,0,0,-19),RangeError);
console.log('Faz eşlemeli ilerleme, negatif ofset sınırı, geri dönüş, geçersiz ölçüm ve kapalı mod doğrulandı.');
