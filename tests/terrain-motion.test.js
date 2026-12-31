// Kalkış izni öncesinde yatay sıçrama olmamalı. Fazı büken polinom
// menzili değiştirmeden, komutla tutarlı analitik hız üretmeli.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/tripod.js');
const {create:controller}=require('../web/traction.js');
const C={...require('../examples/arc-4.json'),travel:30,duty:.84,lift:12};
const near=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<=tol,a+' ≠ '+b);
let count=0;
for(let failedLeg=0;failedLeg<4;failedLeg++)for(const h of [-8,-2,0,6]){
  const config={traction:true,adaptive:true,localControl:true,failedLeg,drive:true,paced:true};
  const gait=create(C,config);
  const heights=[0,0,0,0];
  heights[failedLeg^1]=h;
  const ctl=controller(config,gait,3,C.period,heights);
  const defaultGait=create(C,{...config,localControl:false});
  const loaded={normal:1,actualNormal:1,fx:failedLeg<2 ? .25 : .65,fy:1,fz:0,nx:0,ny:1,nz:0,slipSpeed:.1};
  ctl.advance(.011,[loaded,loaded,loaded,loaded]);
  ctl.update(1.1);
  if(failedLeg<2){
    const offset=t=>ctl.transfer(t,gait.offset(t-1));
    const target=t=>gait.path(failedLeg^1,t/C.period,offset(t));
    near(offset(3).extraCrouch,8+2*Math.min(1,Math.max(0,-h/4)));
    for(const dt of [1.1,1.45,1.78,2.20,2.5,2.9]){
      const eps=1e-6;
      near((target(dt+eps).q.foot[1]-target(dt-eps).q.foot[1])/(2000*eps),target(dt).v.y,.00001);
    }
  }
  const i=failedLeg^1,t=3+C.period/3;
  ctl.begin(t,i);
  const step=ctl.summary().steps[0];
  if(failedLeg>=2){
    near(step.peak,.5);
    const offset=t=>ctl.transfer(t,gait.offset(t-1));
    near(offset(3).x,gait.offset(2).x);
    const slick={...loaded,fx:.25};
    ctl.advance(.011,[slick,slick,slick,slick]);
    ctl.update(4.5);
    for(const t of [4.53,4.8,5.1,5.4]){
      const eps=1e-6;
      near((offset(t+eps).x-offset(t-eps).x)/(2*eps),offset(t).vx,.00001);
    }
    assert.notEqual(offset(5.4).x,gait.offset(4.4).x);
    // İki zayıf ön destek bilgisi olmadan ikinci kalkışı öne alma.
    for(const both of [false,true]){
      const feet=[slick,both?slick:{...loaded,fx:.45},{...loaded,fx:.45},{...loaded,fx:.45}];
      feet[failedLeg]={normal:0};
      ctl.advance(.011,feet);
      ctl.update(both?8:5.6);
      assert.equal(ctl.supportCut(i),3);
      ctl.begin(both?8.3:5.7,i);
      near(ctl.summary().steps.at(-1).peak,both ? .38 : .40);
    }
    continue;
  }
  assert.equal(step.swingEnd,.96);
  assert.equal(step.shape,(i<2?1:-1)*(2+.5*Math.min(1,Math.max(0,-h/4))));
  const feet=[loaded,loaded,loaded,loaded];
  feet[failedLeg]={normal:0};
  feet[i]={normal:0,clearance:.0003};
  ctl.observe(t+.015,feet);
  assert.equal(step.at,null);
  ctl.observe(t+.016,feet);
  near(step.at,t+.016);
  gait.retarget(i,27);
  defaultGait.waitForLift({...step,shape:0});
  defaultGait.retarget(i,27);
  const f=(g,dt)=>g.path(i,(t+dt)/C.period);
  const finish=step.swingEnd*gait.swing;
  for(const dt of [.002,.016,finish,.089,.14]){
    const p=f(gait,dt),q=f(defaultGait,dt);
    near(p.q.foot[0],q.q.foot[0]);
    near(p.v.x,q.v.x);
  }
  const eps=1e-7;
  for(let j=0;j<=100;j++){
    const dt=.016+(finish-.016)*j/100;
    const a=f(gait,dt-eps),b=f(gait,dt+eps),c=f(gait,dt);
    near((b.q.foot[0]-a.q.foot[0])/(2000*eps),c.v.x,.00001);
    count++;
  }
}
console.log(count+' yatay hız örneği ve iki sınırda süreklilik doğrulandı.');
