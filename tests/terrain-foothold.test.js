// ARC-4 • Her ayağın kendi X/Z basış ofseti, geçerli kalkış ve ulaşılabilir aday.
'use strict';
const assert=require('node:assert/strict');
const {create:route}=require('../web/route');
const {create:gait}=require('../web/tripod');
const {create:ground}=require('../web/ground');
const C={...require('../examples/arc-4.json'),travel:30,duty:.84,lift:12};
const P=C.period,start=.75*P;
const near=(a,b,e=1e-8)=>assert(Math.abs(a-b)<e,a+' ≠ '+b);
const opt={localControl:true,online:true,failedLeg:3,route:'clear',terrain:'cross',roughness:25,terrainPlan:true,avoid:true,adapt:true};
const slope=(x,z)=>({height:.005+2*x*x+2*z*z,dx:4*x,dz:4*z});
const off={x:0,z:0};
const r=route(opt,slope,24,C);
r.track(1,2,25,60);
let plan=r.decide(1.01,2,24,off);
assert(!plan.blocked&&plan.terrainCandidateCount>0);
assert(plan.xOffsetMM<0&&plan.side<0&&plan.terrainAdjusted);
assert.equal(plan.previousXOffsetMM,0);assert.equal(plan.previousSideMM,0);
near(plan.samples[12].x,25+24+plan.xOffsetMM);near(plan.samples[12].z,60+plan.side);
const first=plan;
for(let j=0;j<8;j++){
  if(j!==0)r.release(); // İlk denemede izin yok: eski başlangıç ofsetleri.
  r.track(2+j,2,25,60);
  plan=r.decide(2.01+j,2,24,off);
  if(j===0)assert.equal(plan.previousXOffsetMM,0);
  assert(!plan.blocked&&Math.abs(plan.xOffsetMM)<=18&&Math.abs(plan.side)<=12);
  assert(Math.abs(plan.xOffsetMM-plan.previousXOffsetMM)<=6);
  assert(Math.abs(plan.side-plan.previousSideMM)<=6);
}
r.track(30,1,25,60);
const other=r.decide(30.1,1,24,off);
assert.equal(other.previousXOffsetMM,0);assert.equal(other.previousSideMM,0);
const simulatePlan=(opts,g=slope)=>{
  const a=route(opts,g,24,C);a.track(1,2,25,60);return a.decide(1.01,2,24,off);
};
const legacy=p=>Object.fromEntries(Object.entries(p).filter(([k])=>!['xOffsetMM','previousXOffsetMM','previousSideMM','terrainCandidateCount','terrainScore','terrainAdjusted'].includes(k)));
for(const roughness of [0,12,18,22])assert.deepEqual(legacy(simulatePlan({...opt,roughness})),simulatePlan({...opt,roughness,terrainPlan:false}));
const obstacle={...opt,route:'custom',obstacles:[{x:43,z:65,r:4}]};
assert.deepEqual(legacy(simulatePlan(obstacle)),simulatePlan({...obstacle,terrainPlan:false}));
// Yüksek dalgalı zeminde keşif sırasında ölçülen kötüleşme nedeniyle
// yeni ayak ofseti yalnız sırt geometrilerinde kullanılabilir.
const ripple={...opt,terrain:'ripples'};
assert.deepEqual(legacy(simulatePlan(ripple)),simulatePlan({...ripple,terrainPlan:false}));
const flat=simulatePlan(opt,ground('flat'));
assert.equal(flat.xOffsetMM,0);assert.equal(flat.side,0);assert.equal(flat.terrainCandidateCount,0);
const g=gait(C,{failedLeg:3,shift:false,drive:true,paced:true,traction:true});
const b=gait(C,{failedLeg:3,shift:false,drive:true,paced:true,traction:true});
const leg=g.order[0],swing=g.swing;
const at=(ctl,t,i=leg)=>ctl.path(i,t/P,ctl.offset(t-.25*P));
function command(t,x,z){
  const a={leg,t,at:null,blockedAt:null,swingEnd:.96,shape:1};
  for(const ctl of [g,b])ctl.waitForLift(a);
  g.retarget(leg,24,z,0,x);b.retarget(leg,24);
  return a;
}
let a=command(start,-6,-6);
near(g.clearancePreview(leg).spanMM,21);
assert.deepEqual(at(g,start+.01),at(b,start+.01));a.at=start+.02;
for(const dt of [.04,.06,.085,.1]){
  const t=start+dt,p=at(g,t),left=at(g,t-1e-7),right=at(g,t+1e-7);
  near((right.q.foot[0]-left.q.foot[0])/(2e-4),p.v.x,1e-5);
  near((right.q.foot[2]-left.q.foot[2])/(2e-4),p.v.z,1e-5);
  for(const i of g.order.filter(i=>i!==leg))assert.deepEqual(at(g,t,i),at(b,t,i));
}
const delta=(t)=>[0,2].map(i=>at(g,t).q.foot[i]-at(b,t).q.foot[i]);
for(const d of delta(start+.1))near(d,-6);
a=command(start+P,0,0);a.blockedAt=a.t+.04;near(g.clearancePreview(leg).spanMM,30);
for(const d of delta(start+P+.2))near(d,-6);
a=command(start+2*P,0,0);near(g.clearancePreview(leg).spanMM,30);a.at=a.t+.02;
for(const d of delta(start+2*P+.2))near(d,0);
for(const invalid of [19,-19,Infinity,NaN,null,'0'])assert.throws(()=>g.retarget(leg,24,0,0,invalid),RangeError);
console.log('Bağımsız X/Z ayak hedefi, sınırlar, izin, analitik hız, eski rota ve düşük engebe koruması geçti.');
