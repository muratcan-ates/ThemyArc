// Araziye göre açıklık seçimi, nedensellik ve salınım birleşim sınırları.
'use strict';
const assert=require('node:assert/strict');
const plan=require('../web/clearance.js');
const tripod=require('../web/tripod.js');
const C=require('../examples/arc-4.json');
const approx=(a,b,e=1e-8)=>assert(Math.abs(a-b)<=e,`${a} != ${b}`);
const body={x:0,y:.148,z:0,vx:0,vy:0,vz:0,pitch:0,roll:0,pitchRate:0,rollRate:0};
const a={rx:.064,ry:-.145,rz:-.063,ground:.013,actualNormal:3.3,clearance:-.0015,target:{p:{down:true}}};
const b={rx:.056,ry:-.144,rz:.149,ground:.013,actualNormal:3.1,clearance:-.0015,target:{p:{down:true}}};
const f={rx:-.172,ry:-.150,rz:-.013,ground:0,actualNormal:3.0,clearance:-.0025,target:{p:{down:false}}};
const path={peak:.5,spanMM:28,sideMM:0,arcMM:0};
const swing=.09;
assert(plan.sag(body,f,a,b,.027,9.81)>0);
approx(plan.sag(body,f,{...a,rx:0},{...b,rx:0},.027,9.81),0);
approx(plan.sag(body,f,a,{...a},.027,9.81),0);
assert(plan.sag({...body,vy:-.05},f,a,b,.027,9.81)>plan.sag(body,f,a,b,.027,9.81));

let samples=0;
const ground=(x,z)=>{samples++;return {height:x*.1}};
const scan=plan.scan(ground,body,f,path,swing);
assert.equal(samples,13);
approx(scan.reliefMM,2.8);
approx(scan.riseMM,2.8);
const nominal={body,foot:f,anchors:[a,b],path,baseLift:8,swing,gravity:9.81,
  previousGapMM:null,terrain:scan};
const rough=plan.choose(nominal);
assert(rough.boostMM>0&&rough.boostMM<=2);
assert.equal(rough.reason,'forecast');
assert(rough.desiredGapMM>1.35);
assert(rough.predictedGapMM<rough.desiredGapMM);
const flat=plan.choose({...nominal,anchors:[{...a,ground:0},{...b,ground:0}],terrain:{reliefMM:0,riseMM:0}});
assert.equal(flat.boostMM,0);
const weak=plan.choose({...nominal,anchors:[a,{...b,actualNormal:.1}]});
assert.equal(weak.boostMM,0);assert.equal(weak.reason,'support');
const low=plan.choose({...nominal,previousGapMM:0,baseLift:8,liftLimit:8.2});
approx(low.boostMM,.2);
const learned=plan.choose({...nominal,foot:{...f,clearance:-.0005},previousGapMM:0});
assert(learned.boostMM>=rough.boostMM);
assert.equal(learned.reason,'measured');

// Öngörü yalnız yeni karar anındaki örneği okur; sonradan gelen
// gözlem önceki komutun yüksekliğini değiştiremez.
const opts={failedLeg:3,faultAt:.25,shift:true,drive:true,paced:true,traction:true};
const cfg={...C,lift:12,travel:30};
const gait=tripod.create(cfg,opts);
const start=(opts.faultAt+gait.transition)*cfg.period;
const order=gait.order,step={leg:order[0],t:start,at:null,blockedAt:null,peak:.5};
gait.retarget(step.leg,28);
gait.waitForLift(step);
const base=tripod.create(cfg,opts);
base.retarget(step.leg,28);
base.waitForLift({...step});
const info=gait.clearancePreview(step.leg);
approx(info.spanMM,29);
gait.clearancePlan(step.leg,start,1.2,.6);
const p=u=>opts.faultAt+gait.transition+u*gait.swing/cfg.period;
for(const u of [0,.6,.8,1]){
  const active=gait.path(step.leg,p(u)),original=base.path(step.leg,p(u));
  approx(active.q.foot[1],original.q.foot[1]);
  approx(active.v.y,original.v.y);
}
const active=gait.path(step.leg,p(.3)),original=base.path(step.leg,p(.3));
approx(active.q.foot[1]-original.q.foot[1],1.2);
approx(active.v.y,original.v.y);
assert.throws(()=>gait.clearancePlan(step.leg,start,3),RangeError);
step.at=start+.02;
assert.throws(()=>gait.clearancePlan(step.leg,start,1),RangeError);

let scheduled,done=[];
const stub={order:[0,2,1],swing:.09,lift:8,clearancePreview:()=>scheduled,
  clearancePlan:(leg,t,boostMM)=>done.push({leg,t,boostMM})};
const ctl=plan.create({gravity:9.81,cycles:2},stub,start,cfg,()=>({height:0}));
const feet=[f,a,b,{actualNormal:0}];
function enter(i){
  const t=start+i*cfg.period/3;
  scheduled={...path,t};
  assert(ctl.prepare(t,body,feet,{}));return t;
}
const t=enter(0),early=done[0].boostMM;
ctl.observe(t+.02,body,[{...f,actualNormal:0,clearance:.0009},a,b,{}]);
ctl.observe(t+.04,body,[{...f,actualNormal:0,clearance:.0011},a,b,{}]);
ctl.observe(t+.10,body,feet);
assert.equal(done[0].boostMM,early);
enter(1);enter(2);enter(3);
assert.equal(ctl.frame().previousGapMM,1.1);
assert.equal(ctl.summary().steps[0].observedGapMM,1.1);
assert.equal(ctl.summary().plannedSteps,4);
// Eksik ölçüm nominal komutta kalır, bir sonraki adımı engellemez.
const ng=plan.create({gravity:9.81,cycles:1},stub,start,cfg,()=>({height:0}));
scheduled={...path,t:start};
assert(ng.prepare(start,body,[{...f,clearance:null},a,b,{}],{}));
assert.equal(ng.frame().reason,'unavailable');
const tn=start+cfg.period/3;
scheduled={...path,t:tn};
assert(ng.prepare(tn,body,feet,{}));
assert.equal(ng.summary().plannedSteps,2);
// Ayağın yükünün hiç kesilmediği geçerli bir ölçüm sonraki aynı
// ayağın kaldırma planında ölçülmüş 0 mm olarak kullanılır.
const retry=plan.create({gravity:9.81,cycles:2},stub,start,cfg,()=>({height:0}));
scheduled={...path,t:start};
retry.prepare(start,body,feet,{});
retry.observe(start+.02,body,feet);
retry.observe(start+.10,body,feet);
for(let i=1;i<=3;i++){
  const t=start+i*cfg.period/3;
  scheduled={...path,t};
  retry.prepare(t,body,feet,{});
}
assert.equal(retry.frame().previousGapMM,0);
assert(retry.frame().boostMM>0);
console.log('Arazi taraması, destek ekseni tahmini, geçmiş ölçüm, kaldırma sınırı ve salınım sürekliliği geçti.');
