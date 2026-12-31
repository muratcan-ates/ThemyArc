// Temas çözücüsü, arıza anı ve gerçek ayak hareketi. Süre s, uzaklık m.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose,defaults}=require('../web/rough.js');
const {analyze}=require('../web/support.js');
const {measure}=require('../web/tripod.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const near=(a,b,tol=1e-10)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
const base={tripod:true,failedLeg:0};
const run=(p={})=>simulate(4,C,{...base,...p});

for(const bad of [{cycles:0},{cycles:4},{cycles:1.5},{tripod:1},{shift:'true'}])
  assert.throws(()=>run(bad),RangeError);

function checkWalk({frames,summary:s},k,n){
  assert.equal(s.stop,null);
  near(frames.at(-1).t,s.transitionEnd+n*C.period);
  assert.equal(s.strides.length,n);
  const order=[k^3,k^1,k^2];
  for(const cycle of s.strides){
    assert.deepEqual(cycle.steps,order);
    assert(cycle.distance>0);
  }
  const joined=frames.find(f=>f.t===s.transitionEnd);
  near(s.walkDistance,frames.at(-1).x-joined.x);
  near(s.walkDistance,s.strides.reduce((d,c)=>d+c.distance,0));
  assert.equal(s.walkFreeTime,0);
  assert.equal(s.walkMinContacts,2);
  assert(s.walkTilt<.03 && s.postTilt<Math.PI/4);
  let two=false,three=false;
  for(const f of frames){
    if(f.t<s.faultTime){
      assert(!f.legs[k].disabled && f.shiftX===0 && f.shiftZ===0);
      continue;
    }
    const lost=f.legs[k];
    assert(lost.disabled);
    for(const key of ['fx','fy','fz','peak'])assert.equal(lost[key],0);
    assert(f.peak<=defaults.torque);
    for(const key of ['fx','fy','fz'])near(f[key],f.legs.reduce((v,l)=>v+l[key],0));
    const p=pose(4,C,f);
    const loaded=p.filter((l,i)=>f.legs[i].fy>0);
    assert.equal(f.contacts,loaded.length);
    let pitch=0,roll=0;
    for(const {foot,i} of loaded){
      const {ground,fx,fy,fz}=f.legs[i];
      assert(foot[1]<=ground*1000+1e-6);
      const x=foot[0]/1000,y=foot[1]/1000-f.y,z=foot[2]/1000;
      pitch+=x*fy-y*fx;
      roll+=Math.cos(f.pitch)*(y*fz-z*fy)+Math.sin(f.pitch)*(z*fx-x*fz);
    }
    near(pitch,f.pitchMoment);
    near(roll,f.rollMoment);
    const {margin}=analyze(loaded.map(l=>({...l,down:true})),[0,0]);
    if(margin===null)assert.equal(f.margin,null);
    else near(f.margin,margin/1000);
    if(f.t<s.transitionEnd)continue;
    assert(f.shiftX*(k<2?1:-1)<0 && f.shiftZ*(k%2?1:-1)<0);
    two ||= f.contacts===2;
    three ||= f.contacts===3&&f.margin>0;
  }
  assert(two&&three);
}

const legacy=simulate(4,C,{failedLeg:0});
assert(legacy.summary.stop.includes('45°'));
for(let k=0;k<4;k++){
  const on=run({failedLeg:k}), off=run({failedLeg:k,shift:false});
  checkWalk(on,k,1);
  assert.equal(on.summary.freeTime,0);
  assert(off.summary.stop.includes('45°'));
  assert.equal(off.summary.walkDistance,null);
  assert.deepEqual(off.summary.strides,[]);
  assert(off.frames.every(f=>f.shiftX===0 && f.shiftZ===0));
  const atFault=r=>r.frames.find(f=>f.t===r.summary.faultTime);
  for(const key of ['x','y','z','vx','vy','vz','pitch','roll','pitchRate','rollRate']){
    near(atFault(on)[key],atFault(off)[key]);
    if(!k)near(atFault(on)[key],atFault(legacy)[key]);
  }
  if(k)continue;
  near(on.summary.walkDistance,.038480577,1e-7);
  // Yalnızca salınım komutu veya kısa süre yükün sıfırlanması adım sayılmamalı.
  const recount=mm=>measure(on.frames,on.summary.order,3,4,1,f=>
    f.legs.map(l=>({foot:[0,l.ground*1000+mm,0]})))[0].steps;
  assert.deepEqual(recount(.9),[]);
  assert.deepEqual(recount(1.1),[3,1,2]);
}
checkWalk(run({cycles:3,terrain:'cross',failedLeg:2}),2,3);
checkWalk(run({faultAt:.5}),0,1);
// Arızalı köşeye hızla gidiş, gövde henüz o tarafa yatmadan da başlayabilir.
for(const faultAt of [.4,.45])checkWalk(run({faultAt,failedLeg:1}),1,1);
const early=simulate(4,{...C,height:215},base);
assert(early.summary.stop && early.summary.freeTime===null && early.summary.walkDistance===null);
assert.deepEqual(early.summary.strides,[]);
console.log('ARC-4 • dört arıza, yük ve açıklık, sıfır kuvvet, kenar payı, zamanlama ve üç çevrim geçti.');
