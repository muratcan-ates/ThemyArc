// ARC-4 • Çukurda ölçülü iniş: boyuna destek ve ölçülen kot farkı.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/predictive.js');
const start=3.02,period=4,gait={order:[0,1,2],swing:.09};
const params={mass:1,gravity:9.81,cycles:1,replan:true,terrainPlan:true,terrain:'ripples',roughness:25};
const make=opts=>create({...params,...opts},gait,start,period);
const body={vx:0,vz:0},zero=()=>({x:0,z:0,vx:0,vz:0});
const observations=(ownGround=-.017)=>[
  {rx:.05,rz:.09,normal:3,actualNormal:3,clearance:-.001,ground:ownGround,target:{}},
  {rx:-.071,rz:-.09,normal:3,actualNormal:3,clearance:-.001,ground:.014,target:{}},
  {rx:.071,rz:-.09,normal:3,actualNormal:3,clearance:-.001,ground:-.002,target:{}},
  {rx:0,rz:0,normal:0,actualNormal:0,clearance:null,target:{disabled:true}}
];
const on=make({stabilityPlan:true}),legacy=make(),off=make({stabilityPlan:false}),
  ridge=make({stabilityPlan:true,terrain:'ridge'}),
  low=make({stabilityPlan:true,roughness:18}),
  flat=make({stabilityPlan:true}),
  unmeasured=make({stabilityPlan:true}),
  cross=make({stabilityPlan:true}),custom=make({stabilityPlan:true,predictiveCushion:.25});
assert.throws(()=>make({stabilityPlan:true,terrainPlan:false}),RangeError);
assert.throws(()=>make({stabilityPlan:1}),RangeError);
const t=start-.03;
for(const c of [on,off,legacy,ridge,low,custom])c.observe(t,body,observations());
assert.deepEqual(off.frame(),legacy.frame());assert.deepEqual(off.summary(),legacy.summary());
assert(!('stabilityCushion' in off.frame()));assert(!('stabilityCushionedSteps' in off.summary()));
for(const c of [ridge,low]){assert.equal(c.frame().stabilityCushion,0);assert.equal(c.frame().liftFactor,legacy.frame().liftFactor)}
assert(Math.abs(on.frame().stabilityCushion-.30)<1e-12);
assert(Math.abs(on.frame().liftFactor-.54)<1e-12);
assert(Math.abs(custom.frame().liftFactor-.50)<1e-12);
assert(Math.abs(custom.frame().stabilityCushion-.25)<1e-12);
assert.equal(on.summary().stabilityCushionedSteps,0);
const lower=observations(-.002);
flat.observe(t,body,lower);
assert.equal(flat.frame().stabilityCushion,0); // çukur yok
const missing=observations(null);
unmeasured.observe(t,body,missing);
assert.equal(unmeasured.frame().stabilityCushion,0);
const rotated=observations();
rotated[2].rx=rotated[1].rx;rotated[2].rz=.09;
cross.observe(t,body,rotated);
assert.equal(cross.frame().stabilityCushion,0);
// Havadayken kot değişse de kaldırma komutu yeniden yazılmaz.
on.observe(start+.01,body,lower);
assert(Math.abs(on.frame().liftFactor-.54)<1e-12);
assert.equal(on.summary().stabilityCushionedSteps,1);
assert(Math.abs(on.summary().maxStabilityCushion-.30)<1e-12);
on.observe(start+.02,body,lower);
assert.equal(on.summary().stabilityCushionedSteps,1);
const shared=on.transfer(start+.021,zero());
assert(Math.abs(shared.predictiveLift[0]-.54)<1e-12);
assert.equal(shared.predictiveLift[1],1);
console.log('Dengeli iniş: çukur/boyuna destek, sınırlar, kapalı eşitlik ve kalkış öncesi sabitleme geçti.');
