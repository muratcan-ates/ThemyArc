'use strict';
const assert=require('node:assert/strict');
const {create,limits,strideLimit}=require('../web/traction.js');
const tripod=require('../web/tripod.js');
const {simulate,pose}=require('../web/rough.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
const options={traction:true,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,
  autoStride:true,maxStride:36,resilience:true,terrain:'ridge',mu:.25};
const unloaded={normal:0,actualNormal:4,clearance:.0003};
const loaded={normal:1,actualNormal:1,clearance:-.001,fx:.25,fy:1,fz:0,nx:0,ny:1,nz:0,slipSpeed:.05};
const feet=[unloaded,loaded,loaded,{normal:0}];
const phase=tripod.create({...C,travel:30},options);
for(const x of [11,36.1,NaN,Infinity])assert.throws(()=>strideLimit(x),RangeError);
for(const x of [12,22.5,30,36])assert.equal(strideLimit(x),Math.min(x,30));
for(const [heights,wanted] of [[[10,11,0,0],17],[[0,0,-8,0],7],[[0,0,0,0],12]]){
  near(create(options,phase,3,4,heights).summary().pushMM,wanted);
}
const dormant=create(options,phase,3,4);
const flat=phase.offset(2);
assert.deepEqual(dormant.transfer(3,{...flat}),flat);
const grippy={...loaded,fx:.65};
dormant.advance(.01,[unloaded,grippy,grippy,unloaded]);
assert(dormant.update(2));
assert.deepEqual(dormant.transfer(3,{...flat}),flat);
const control=create(options,phase,3,4);
assert.equal(control.frame().estimate,null);
control.advance(.009,feet);
assert.equal(control.update(1.1),false);
control.advance(.001,feet);
assert.equal(control.update(1.101),true);
near(control.summary().firstEstimate,1.101);
near(control.frame().estimate,.25);
const shifted=t=>control.transfer(t,phase.offset(t-1));
near(shifted(3).inset,25);
for(const t of [1.1,1.24,1.8,2.64,3,4.2,4.38,5.61,6.98]){
  const h=1e-6,a=shifted(t-h),b=shifted(t+h),p=shifted(t);
  for(const [key,speed] of [['x','vx'],['z','vz'],['inset','insetRate']])
    near((b[key]-a[key])/(2*h),p[speed],.0002);
}
// İzin için aynı anda boşluk, sıfır yük, iki destek ve kesintisiz bekleme gerekir.
phase.retarget(0,27);
control.begin(3,0);
control.observe(3,feet);
control.observe(3.001,[unloaded,loaded,{...loaded,actualNormal:.49},feet[3]]);
control.observe(3.002,[{...unloaded,clearance:.0001},...feet.slice(1)]);
control.observe(3.003,[{...unloaded,normal:1,actualNormal:.01},...feet.slice(1)]);
assert.equal(control.frame().stage,'waiting');
control.observe(3.004,feet);
control.observe(3.0049,feet);
assert.equal(control.frame().stage,'waiting');
control.observe(3.005,feet);
assert.equal(control.frame().stage,'released');
near(control.summary().steps[0].at,3.005);
phase.retarget(2,27);
const second=3+4/3;
control.begin(second,2);
control.observe(second,feet);
control.observe(second+.037,feet);
control.observe(second+.05,[loaded,loaded,unloaded,{normal:0}]);
assert.equal(control.frame().stage,'blocked');
const denied=control.summary().steps[1];
assert.equal(denied.at,null);
assert(denied.blockedAt>=second+limits.deadline*phase.swing);
// İzin gelmeden ortak ağırlık kaydırmasının dışında hızlı ileri hareket başlamaz.
// İzin, ret ve çevrim sınırlarında konum ve hız süreklidir.
for(const [leg,at] of [[0,3.004],[0,3.005],[0,3.04],[2,second+.037],[2,second+.07],[2,second+4]]){
  const h=1e-7;
  const target=t=>phase.path(leg,t/4,shifted(t));
  const p=target(at),a=target(at-h),b=target(at+h);
  for(const [j,key] of ['x','y','z'].entries())near((b.q.foot[j]-a.q.foot[j])/(2000*h),p.v[key],.00005);
  if(at===3.004)near(p.v.x*1000,shifted(at).vx-30/4);
}
// Dikey kaldırıp aynı yere basmak, izin verilmediğinde yürüyüşe yazılmaz.
const sample=(t,load,stage)=>({t,x:t,legs:Array.from({length:4},()=>({fy:load,step:{down:!!load},ground:0})),
  traction:{leg:0,stage}});
const frames=[sample(0,1,'waiting'),sample(.04,0,'blocked'),sample(.1,1,'stance'),sample(3,1,'stance')];
const count=()=>tripod.measure(frames,[0,1,2],0,3,1,()=>[{foot:[0,2,0]}])[0].steps;
assert.deepEqual(count(),[]);
frames[1].traction.stage='released';
assert.deepEqual(count(),[0]);

for(const bad of [{resilience:false},{traction:1},{traction:'true'}])
  assert.throws(()=>simulate(4,C,{...options,...bad}),RangeError);
const {frames:trace,summary:s}=simulate(4,C,{...options,cycles:3});
assert.equal(s.stop,null);
assert(s.resilience.decisions.every(d=>d.stride<=limits.stride));
assert.equal(options.maxStride,36);
assert(s.walkMinContacts>=2&&s.strides.length===3&&s.strides.every(c=>c.steps.length===3&&c.distance>0));
assert(s.traction.firstEstimate<s.transitionEnd&&s.traction.steps.length===9);
near(s.traction.estimate,.25);
assert(trace.every(f=>f.t>=s.traction.firstEstimate||f.traction.estimate===null));
for(const {t,leg,at,blockedAt} of s.traction.steps){
  assert(at>t&&at-t<=s.swing*limits.deadline&&blockedAt===null);
  const f=trace.find(p=>p.t===at),a=f.traction;
  assert.equal(a.stage,'released');
  assert.equal(a.leg,leg);
  near(a.normal,0);near(a.share,1);
  assert(a.clearance>=limits.gap&&f.legs.filter(l=>l.normal>=limits.load).length===2);
  near(a.clearance,pose(4,C,f)[leg].foot[1]*.001-f.legs[leg].ground);
}
const before=simulate(4,C,{...options,traction:false,cycles:3}).summary;
assert.equal(before.traction.steps.length,0);
assert(before.walkDistance<0&&before.strides.every(c=>c.steps.length===2));
assert(s.resilience.slip.distance<before.resilience.slip.distance);
const invalid=simulate(4,{...C,height:215},options);
assert(invalid.summary.stop&&invalid.summary.traction.steps.length===0);
// Sol ön desteğin kaybında geciktirilmiş aktarım gövdeyi öne düşürüyordu.
const front=simulate(4,C,{...options,failedLeg:0}).summary;
assert.equal(front.stop,null);
assert.equal(front.strides[0].steps.length,3);
console.log('Yük izni, engellenen salınım, açıklık, hız sürekliliği ve kaygan tümsekte üç çevrim geçti.');
