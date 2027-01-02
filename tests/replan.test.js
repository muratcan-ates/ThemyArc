// ARC-4 • Destek geometrisi, nedensel salınım planı ve basış seçimi.
'use strict';
const assert=require('node:assert/strict');
const planner=require('../web/replan.js');
const tripod=require('../web/tripod.js');
const online=require('../web/online.js');
const ground=require('../web/ground.js');
const C=require('../examples/arc-4.json');
const near=(a,b,eps=1e-8)=>assert(Math.abs(a-b)<=eps,a+' != '+b);
const body={x:0,y:.148,z:0,vx:0,vy:0,vz:0,pitch:0,roll:0,pitchRate:0,rollRate:0};
const a={rx:.064,ry:-.145,rz:-.063,ground:.017,actualNormal:3.3,clearance:-.0015,target:{p:{down:true}}};
const b={rx:.056,ry:-.144,rz:.149,ground:.017,actualNormal:3.1,clearance:-.0015,target:{p:{down:true}}};
const f={rx:-.172,ry:-.150,rz:-.013,ground:0,actualNormal:3,clearance:-.0025,target:{p:{down:false}}};
const g=planner.geometry(f,[a,b]);
near(g.spreadMM,17);
assert(g.factor>.99&&g.factor<=1);
assert.equal(planner.geometry(f,[{...a,ground:.010},b]).factor,0);
assert.equal(planner.geometry(f,[{...a,rx:-.25},b]).factor,0);
assert.equal(planner.geometry({...f,clearance:null},[a,b]),null);
assert.equal(planner.geometry(f,[a,a]),null);
const forecast={predictedGapMM:1,desiredGapMM:2.1};
const choice={geometry:g,forecast,basePeak:.5,previousGapMM:null};
const retimed=planner.choose(choice);
assert(retimed.peak>=.4&&retimed.peak<.41);
assert.equal(retimed.reason,'terrain');
assert.equal(planner.choose({...choice,geometry:{...g,factor:0}}).peakAdvance,0);
assert.equal(planner.choose({...choice,geometry:{...g,minLoadN:.49}}).peakAdvance,0);
assert.equal(planner.choose({...choice,forecast:{...forecast,predictedGapMM:10}}).peakAdvance,0);
const retry=planner.choose({...choice,forecast:{...forecast,predictedGapMM:10},previousGapMM:0});
assert(retry.peakAdvance>0);
assert.equal(retry.reason,'retry');
near(planner.choose({...choice,basePeak:.32}).peak,.30);

// Tepe zamanının değişmesi salınım süresini veya uç konum/hızlarını
// değiştirmemeli; geçmişteki komutlara dokunmamalı.
const opts={failedLeg:3,faultAt:.25,shift:true,drive:true,paced:true,traction:true};
const gait=tripod.create(C,opts),reference=tripod.create(C,opts);
const start=(opts.faultAt+gait.transition)*C.period,leg=gait.order[0];
const command={leg,t:start,at:null,blockedAt:null,peak:.5};
for(const x of [gait,reference]){
  x.retarget(leg,30);
  x.waitForLift({...command});
}
const p=u=>start/C.period+u*gait.swing/C.period;
gait.replanPeak(leg,start,.4);
assert.equal(gait.clearancePreview(leg).peak,.4);
assert.equal(gait.swing,reference.swing);
for(const u of [0,1,1.1]){
  const q=gait.path(leg,p(u)),base=reference.path(leg,p(u));
  near(q.q.foot[1],base.q.foot[1]);near(q.v.y,base.v.y);
  assert.equal(q.q.down,base.q.down);
}
assert(gait.path(leg,p(.4)).q.foot[1]>reference.path(leg,p(.4)).q.foot[1]);
near(gait.path(leg,p(.4)).v.y,0);
for(const u of [.1,.3,.4,.5,.8]){
  const q=gait.path(leg,p(u)),h=1e-7;
  const dy=(gait.path(leg,p(u+h)).q.foot[1]-gait.path(leg,p(u-h)).q.foot[1])/(2000*h*gait.swing);
  near(q.v.y,dy,1e-5);
}
assert.throws(()=>gait.replanPeak(leg,start,.25),RangeError);
assert.throws(()=>gait.replanPeak(leg,start,.6),RangeError);
assert.throws(()=>gait.replanPeak(leg,start+.1,.4),RangeError);
const prior=gait.path(leg,p(.4));
gait.waitForLift({...command,t:start+C.period});
gait.replanPeak(leg,start+C.period,.42);
assert.deepEqual(gait.path(leg,p(.4)),prior);

// Kısaltma talebi erişim sınırını veya ayaklar arası basış farkını
// delmez; sabit risk her adımda birikimli kısalmaya dönüşmez.
const flat=ground.create('flat');
const stepper=online.create(C,flat,36,36,3);
let previous=36,last=Array(4).fill(36);
for(let n=0;n<12;n++){
  const i=[0,2,1][n%3];
  const q=stepper.choose(0,0,i,false,false,{x:0,z:0},0,undefined,3);
  assert.equal(q.stride,33);
  assert.equal(q.nominalStride,36);
  assert.equal(q.terrainCut,3);
  assert(Math.abs(q.stride-previous)<=3&&Math.abs(q.stride-last[i])<=6);
  previous=last[i]=q.stride;
}
assert.throws(()=>stepper.choose(0,0,0,false,false,{x:0,z:0},0,undefined,6),RangeError);

// Gözlem öncekini değiştirmez. Ayrılamayan aynı ayağın 0 mm değeri
// yalnızca sonraki kendi kalkışında kullanılır (anında yeniden deneme değil).
let scheduled;
const commands=[];
const stub={order:[0,2,1],swing:.09,lift:8,clearancePreview:()=>scheduled,
  replanPeak:(leg,t,peak)=>commands.push({leg,t,peak})};
const ctl=planner.create({gravity:9.81,cycles:2},stub,start,C,()=>({height:0}));
const feet=[f,a,b,{}],base={peak:.5,spanMM:29,sideMM:0,arcMM:0,beforeMM:30,afterMM:28};
function enter(i,decision){
  const t=start+i*C.period/3;
  scheduled={...base,t};
  assert(ctl.prepare(t,body,feet,{},decision));
  assert(!ctl.prepare(t,body,feet,{},decision));
  return t;
}
assert.equal(ctl.caution(0,feet),3);
assert.equal(ctl.caution(1,feet),0);
const t=enter(0,{terrainCut:3,nominalStride:30});
const e=commands[0].peak;
ctl.observe(t+.02,body,feet);
ctl.observe(t+.04,body,[{...f,actualNormal:1,clearance:.0012},a,b,{}]);
ctl.observe(t+.10,body,feet);
assert.equal(commands[0].peak,e);
assert.equal(ctl.frame().observedGapMM,0);
enter(1);assert.equal(ctl.frame().previousGapMM,null);
enter(2);assert.equal(ctl.frame().previousGapMM,null);
enter(3);assert.equal(ctl.frame().previousGapMM,0);
assert.equal(ctl.frame().reason,'retry');
const summary=ctl.summary();
assert.equal(summary.steps[0].strideMM,28);
assert.equal(summary.steps[0].strideReductionMM,2);
assert.equal(summary.shortenedSteps,1);
assert(summary.maxPeakAdvance<=.10);
assert.equal(summary.retimedSteps,2);
assert.equal(summary.adjustedSteps,2);
// Eksik ölçümde yeni plan üretilmez.
const bad=planner.create({gravity:9.81,cycles:1},stub,start,C,()=>({height:0}));
scheduled={...base,t:start};
assert(bad.prepare(start,body,[{...f,actualNormal:null},a,b,{}],{}));
assert.equal(bad.frame().reason,'unavailable');
assert.equal(bad.frame().peakAdvance,0);
console.log('Geometri, yük güvenliği, salınım tepe sürekliliği, sınırlı basış ve aynı ayağın ölçüm belleği geçti.');
