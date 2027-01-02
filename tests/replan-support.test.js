// ARC-4 • Yüksek aynı sıra desteğine öngörülü aktarım, gerçek kot ölçümüne bağlı.
'use strict';
const assert=require('node:assert/strict');
const {create,supportProjection}=require('../web/predictive.js');
const a={x:.071,z:-.100,ground:.020},b={x:.071,z:.110,ground:.018},foot={ground:.001};
const result=supportProjection(a,b,foot);
assert(Math.abs(result.factor-1)<1e-9);
assert(Math.abs(result.spreadMM-17)<1e-9);
assert.equal(supportProjection(a,b,{ground:.018}).factor,0);
assert(Math.abs(supportProjection(a,b,{ground:.0045}).factor-.5)<1e-9);
assert.equal(supportProjection(a,{...b,x:.3,z:a.z},foot).factor,0);
assert.equal(supportProjection(a,{...b,x:.281,z:.11},foot).factor,0);
assert.deepEqual(supportProjection(a,a,foot),{factor:0,spreadMM:null});
assert.deepEqual(supportProjection(a,b,{ground:null}),{factor:0,spreadMM:null});
const params={mass:1,gravity:9.81,cycles:1,predictiveMax:7,predictiveGain:.5,predictiveLookahead:.42,predictiveCushion:.16};
const gait={order:[0,1,2],swing:.09},start=3.02,period=4;
const make=opts=>create({...params,...opts},gait,start,period);
const zero=()=>({x:0,z:0,vx:0,vz:0}),body={vx:0,vz:0};
const observations=(ground=.001,available=true)=>[
  {rx:-.17,rz:.010,normal:3,actualNormal:3,clearance:-.001,ground,target:{}},
  {rx:a.x,rz:a.z,normal:.2,actualNormal:.2,clearance:-.001,ground:a.ground,target:{}},
  {rx:b.x,rz:b.z,normal:3,actualNormal:3,clearance:-.001,ground:available?b.ground:null,target:{}},
  {rx:0,rz:0,normal:0,actualNormal:0,clearance:null,target:{disabled:true}}
];
const off=make({replan:false}),legacy=make(),on=make({replan:true});
assert.throws(()=>make({replan:1}),RangeError);
for(let k=0;k<=80;k++){
  const t=start-.40+k*.005;
  for(const controller of [on,off,legacy])controller.observe(t,body,observations());
  assert.deepEqual(off.transfer(t,zero()),legacy.transfer(t,zero()));
  assert.deepEqual(off.frame(),legacy.frame());
  assert.deepEqual(off.summary(),legacy.summary());
  const report=on.frame();
  assert.equal(report.geometryFactor,0);
  assert.equal(report.liftFactor,1); // yalnız XY aktarımı
  assert(Math.abs(report.supportFactor-1)<1e-9);
  assert(Math.abs(report.supportCapMM-23)<1e-9);
  const v=on.transfer(t,zero());
  assert(Math.hypot(v.x,v.z)<=23+1e-8);
}
assert(on.frame().supportActive);
assert(on.frame().supportExtraGoalMM>7);
assert(on.frame().correctionX>7);
assert.equal(on.summary().supportSteps,1);
assert(on.summary().supportActiveSec>0);
assert(on.summary().supportInterventions>=1);
assert(Math.abs(on.summary().maxSupportFactor-1)<1e-9);
assert.equal(on.summary().maxRecoveryShift,23);
// Ölçüm bir anda geçerli kot farkını kaybetse de konum ve hız sürekli.
const t=start+.006,before=on.transfer(t,zero());
on.observe(t,body,observations(.018));
const after=on.transfer(t,zero());
for(const field of ['x','z','vx','vz'])assert(Math.abs(before[field]-after[field])<1e-8);
assert.equal(on.frame().supportFactor,0);
assert.equal(on.frame().supportCapMM,7);
assert(!on.frame().supportActive);
const low=make({replan:true}),missing=make({replan:true});
for(let k=0;k<=80;k++){
  const t=start-.40+k*.005;
  low.observe(t,body,observations(.018));
  missing.observe(t,body,observations(.001,false));
  assert.equal(low.frame().supportFactor,0);
  assert.equal(missing.frame().supportFactor,0);
  for(const ctl of [low,missing]){
    const v=ctl.transfer(t,zero());
    assert.equal(v.x,0);assert.equal(v.z,0);
  }
}
assert.equal(low.summary().supportSteps,0);
assert.equal(missing.summary().supportSteps,0);
// Aynı taraftaki boyuna iki destek: kot farkı büyükse kalkıştan
// önce iniş yastıklaması artar; havada aynı komut geçerli kalır.
const sideObservations=(spread=.026,missing=false)=>{
  const feet=observations(.009);
  Object.assign(feet[1],{rx:-.10,rz:.10,ground:0});
  Object.assign(feet[2],{rx:.10,rz:.10,ground:missing?null:spread});
  return feet;
};
const side=make({replan:true}),sideOff=make({replan:false}),sideLegacy=make(),
  sideLow=make({replan:true}),sidePartial=make({replan:true}),sideMissing=make({replan:true}),
  sideZero=make({replan:true,predictiveCushion:0});
for(let k=0;k<=79;k++){
  const t=start-.40+k*.005;
  for(const ctl of [side,sideOff,sideLegacy,sideZero])ctl.observe(t,body,sideObservations());
  sideLow.observe(t,body,sideObservations(.012));
  sidePartial.observe(t,body,sideObservations(.018));
  sideMissing.observe(t,body,sideObservations(.026,true));
  assert.deepEqual(sideOff.transfer(t,zero()),sideLegacy.transfer(t,zero()));
  assert.deepEqual(sideOff.frame(),sideLegacy.frame());
  assert.deepEqual(sideOff.summary(),sideLegacy.summary());
  assert.equal(sideOff.frame().liftFactor,1);
  assert(Math.abs(side.frame().liftFactor-.84)<1e-9);
  assert(Math.abs(side.frame().landingExtraCushion-.16)<1e-9);
  assert(Math.abs(sidePartial.frame().liftFactor-.92)<1e-9);
  assert.equal(sideLow.frame().liftFactor,1);
  assert.equal(sideMissing.frame().liftFactor,1);
  assert.equal(sideZero.frame().liftFactor,1);
  assert.equal(side.frame().supportFactor,0); // yalnız Z yastıklaması
}
const landingAt=start+.012;
side.observe(landingAt,body,sideObservations(.012)); // kalkış sonrasında komut sabit
assert(Math.abs(side.frame().liftFactor-.84)<1e-9);
assert.equal(side.summary().landingSupportSteps,1);
assert(Math.abs(side.summary().maxLandingExtraCushion-.16)<1e-9);
assert.equal(side.summary().softenedSteps,1);
assert.equal(sideZero.summary().maxLandingExtraCushion,0);
console.log('Yüksek aynı sıra aktarımı ve boyuna iniş yastıklaması: kot/geometri kapısı, sınırlar, opt-in ve sürekli yörünge geçti.');
