// ARC-4 • Gerçek çevrim ilerlemesinden sınırlı, sürekli ileri ağırlık aktarımı.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/predictive.js');
const params={mass:1,gravity:9.81,cycles:10,predictiveGain:0,
  terrain:'ridge',roughness:30,failedLeg:3,route:'clear',avoid:true,
  replan:true,terrainPlan:true,stabilityPlan:true,mobilityPlan:true,traversePlan:true};
const gait={order:[0,1,2],swing:.09},start=3.02,period=4,dt=.005;
const make=cfg=>create({...params,...cfg},gait,start,period);
const body=x=>({x,vx:0,vz:0}),zero=()=>({x:0,z:0,vx:0,vz:0});
const feet=(failed=3,disableRear=false)=>[
  {rx:.09,rz:-.09,ground:.01,normal:3,actualNormal:3,clearance:-.001,target:{}},
  {rx:.08,rz:.09,ground:.01,normal:3,actualNormal:3,clearance:-.001,target:{}},
  {rx:-.12,rz:-.09,ground:.01,normal:3,actualNormal:3,clearance:-.001,target:{disabled:failed===2||(disableRear&&failed===3)}},
  {rx:-.12,rz:.09,ground:.01,normal:3,actualNormal:3,clearance:-.001,target:{disabled:failed===3||(disableRear&&failed===2)}}
];
const near=(a,b,eps=1e-9)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`);
for(const cfg of [{traversePlan:1},{mobilityPlan:false},{stabilityPlan:false}])
  assert.throws(()=>make(cfg),RangeError);
// Both rear fault sides use the remaining rear leg's measured world X.
for(const failedLeg of [2,3]){
  const p=make({failedLeg});
  for(let k=0;k<=2400;k++){
    const t=start+k*dt,x=k<800?.10:k<1600?.11:k<1800?.113:.26;
    const before=p.transfer(t,zero());
    p.observe(t,body(x),feet(failedLeg));
    const frame=p.frame(),after=p.transfer(t,zero());
    // Both command and speed must remain continuous while a goal changes.
    for(const key of ['x','z','vx','vz'])near(before[key],after[key]);
    assert(frame.traverseEligible);
    if(k<1600){
      assert.equal(frame.traverseLatched,false);
      assert.equal(frame.traverseGoalX,0);
      near(frame.traverseCorrectionX,0);
    }else{
      assert(frame.traverseLatched);
      assert.equal(frame.traverseGoalX,k<1800?6:0);
      assert(frame.traverseCorrectionX>=-1e-9&&frame.traverseCorrectionX<=6+1e-9);
      assert(Math.abs(frame.traverseCorrectionVX)<=6*4/Math.E+1e-8);
    }
    near(after.x,-frame.traverseCorrectionX);
    near(after.vx,-frame.traverseCorrectionVX);
    const d=1e-5;
    near((p.transfer(t+2*d,zero()).x-p.transfer(t,zero()).x)/(2*d),
      p.transfer(t+d,zero()).vx,1e-7);
  }
  const s=p.summary();
  assert(s.maxTraverseShiftMM>5&&s.maxTraverseShiftMM<=6+1e-9);
  assert(s.maxTraverseRateMMs>0&&s.maxTraverseRateMMs<=6*4/Math.E+1e-8);
  near(s.traverseFirstAt,start+2*period);
  assert(s.traverseActiveSec>0);
  assert(p.frame().traverseCorrectionX<.001);
}
// Ineligible terrain / route / faults keep optional diagnostics but no command.
for(const cfg of [{terrain:'ripples'},{terrain:'cross'},{roughness:22},{route:'pair'},{failedLeg:1},{avoid:false}]){
  const p=make(cfg);
  for(let k=0;k<5;k++)p.observe(start+k*period,body(.10),feet());
  assert.equal(p.frame().traverseEligible,false);
  assert.equal(p.summary().maxTraverseShiftMM,0);
  near(p.transfer(start+5*period,zero()).x,0);
}
// Missing previous cycle or invalid / retreating body samples cannot create a new latch.
for(const [samples,expected] of [
  [[.10,NaN,.10],false], [[.10,.097,.094],false], [[.10,.1061],false],
  [[.10,.0981],true], [[.10,.105],true]
]){
  const p=make({});
  samples.forEach((x,i)=>p.observe(start+i*period,body(x),feet()));
  assert.equal(p.frame().traverseLatched,expected);
}
{
  const p=make({});
  p.observe(start,body(.10),feet());
  p.observe(start+2*period,body(.101),feet()); // Missing intervening cycle.
  assert.equal(p.frame().traverseLatched,false);
  p.observe(start+3*period,body(.102),feet(3,true)); // Disabled surviving rear.
  assert.equal(p.frame().traverseLatched,true);
  assert.equal(p.frame().traverseGoalX,0);
}
// Opt-in off has byte-equivalent legacy summaries, frames and transfers.
const legacy=make({traversePlan:undefined}),off=make({traversePlan:false});
for(let k=0;k<1800;k++){
  const t=start+k*dt;
  for(const p of [legacy,off])p.observe(t,body(.1),feet());
  assert.deepEqual(off.transfer(t,zero()),legacy.transfer(t,zero()));
  assert.deepEqual(off.frame(),legacy.frame());
}
assert.deepEqual(off.summary(),legacy.summary());
console.log('İlerleme eşiği, iki arka arıza yönü, tepeye kadar 6 mm/8.83 mm/s aktarım, konum-hız sürekliliği ve eski mod doğrulandı.');
