// ARC-4 fizik ve servo bağını dışarıdan doğrula. Zaman s, açı rad.
'use strict';
const assert=require('node:assert/strict');
const C=Object.freeze(require('../examples/arc-4.json'));
const {D}=require('../web/motion.js');
const {simulate,pose}=require('../web/rough.js');
const {rotation,create:surface}=require('../web/ground.js');
const {defaults}=require('../web/drive.js');
const {power}=require('../web/energy.js');
const {torques}=require('../web/loads.js');
const near=(a,b,eps=1e-9)=>assert(Math.abs(a-b)<eps,a+' ≠ '+b);
const run=(options={},cfg=C)=>simulate(4,cfg,{failedLeg:0,tripod:true,drive:true,paced:true,...options});
const axes=['yaw','hip','knee'];
for(const bad of [{drive:1},{paced:1},{speed:0},{accel:Infinity},{delay:NaN},{delay:-1},{maxStride:37},
                  {delay:201},{tripod:false},{failedLeg:undefined}])assert.throws(()=>run(bad),RangeError);
const early=run({},{...C,height:215});
assert(early.summary.stop && early.summary.energy===0 && early.summary.postTilt===null);
const {frames,summary:s}=run();
assert.equal(s.stop,null);
near(s.detectTime,1.02);
near(s.transitionEnd,3.02);
near(frames.at(-1).t,7.02);
assert(s.walkDistance>.01 && s.walkMinContacts>=2);
assert.deepEqual(s.strides[0].steps,[3,1,2]);
assert(s.energy>s.work && s.work>0 && s.braking>0 && s.limitDuration>0);
assert(C.duty===.6 && s.initialDuty===.84 && s.initialTravel===24 && s.initialLift===12);
assert(frames.some(f=>f.t===s.faultTime) && frames.some(f=>f.t===s.detectTime));
const ground=surface('ripples',12);
let prev,waiting=0,miss=0;
for(const f of frames){
  const dt=prev?f.t-prev.t:0;
  if(prev){
    assert(dt>0);
    assert(f.energy>=prev.energy && f.work>=prev.work && f.braking>=prev.braking);
    assert(f.energy-prev.energy<=s.maxPower*dt+1e-9);
  }
  const positions=pose(4,C,f),{local}=rotation(f.pitch,f.roll);
  let watts=0,rate=0,error=0;
  if(f.t>=s.faultTime&&f.t<s.detectTime){
    waiting++;
    assert(f.shiftX===0&&f.shiftZ===0);
  }
  for(const [i,l] of f.legs.entries()){
    assert.equal(l.disabled,i===0&&f.t>=s.faultTime);
    if(l.disabled){
      assert(l.power===0 && l.peak===0 && l.fx===0 && l.fy===0 && l.fz===0 && !l.actual);
      continue;
    }
    const p=positions[i], foot=p.foot;
    near(ground(f.x+foot[0]/1000,f.z+foot[2]/1000).height,l.ground);
    if(l.fy>0)assert(foot[1]/1000<=l.ground+1e-10);
    // Ölçülen konumu gövdeye geri döndür. Kuvvet ve tork, komutun
    // değil, gerçekleşen ayağın kaldıraç koluyla tutarlı olmalı.
    for(const key of ['hip','knee','mount','foot']){
      const [x,y,z]=p[key];p[key]=local([x,y-f.y*1000,z]);
    }
    const tau=torques(p,...local([l.fx,l.fy,l.fz]));
    const err=Math.max(...axes.map(k=>Math.abs(l.goal[k]-l.actual[k])));
    near(tau.peak,l.peak);
    near(l.error,err);
    if(err>.005)miss++;
    for(const k of axes){
      near(tau[k],l.load[k]);
      const speed=Math.abs(l.rates[k]);
      rate=Math.max(rate,speed);
      assert(speed<=defaults.speed*D+1e-9);
      if(prev){
        const a=prev.legs[i];
        assert(Math.abs(l.rates[k]-a.rates[k])<=defaults.accel*dt*D+1e-8);
        assert(Math.abs(l.actual[k]-a.actual[k])<=defaults.speed*dt*D+1e-8);
      }
    }
    near(power(l.load,l.rates).electric,l.power);
    watts+=l.power;error=Math.max(error,err);
  }
  near(watts,f.power);near(rate,f.speed);near(error,f.error);
  prev=f;
}
assert(waiting>=2 && miss>0);
for(const key of ['energy','braking','work'])near(s[key],prev[key]);
for(const [k,v] of [['power','maxPower'],['speed','maxSpeed'],['error','maxError']])
  near(Math.max(...frames.map(f=>f[k])),s[v]);
const raw=run({paced:false});
assert(raw.summary.stop.includes('45°') && raw.summary.initialDuty===C.duty);
assert(raw.summary.maxError>s.maxError && raw.summary.walkDistance===null);
const late=run({delay:137,cycles:2});
assert(late.frames.some(f=>f.t===late.summary.detectTime));
near(late.summary.detectTime,1.137);
assert(late.frames.filter(f=>f.t<1.137).every(f=>f.shiftX===0 && f.shiftZ===0));
assert.deepEqual(late.frames.filter(f=>f.t<1),frames.filter(f=>f.t<1));
if(!late.summary.stop){
  assert.equal(late.summary.strides.length,2);
  near(late.summary.walkDistance,late.summary.strides.reduce((d,c)=>d+c.distance,0));
}
const instant=run({delay:0,faultAt:0,speed:240,accel:5000});
assert(instant.frames[0].legs[0].disabled && instant.summary.maxSpeed<=240*D+1e-9);
assert(instant.summary.detectTime===0 && instant.frames[0].energy===0);
// Yük alıp vermek tek başına ileri yönde bir yürüyüşü kanıtlamaz.
const ridge={failedLeg:3,terrain:'ridge'};
const short=run(ridge).summary;
assert(!short.stop && short.strides[0].steps.length===3 && short.walkDistance<0);
const longer=run({...ridge,maxStride:30,cycles:3}).summary;
assert(!longer.stop && longer.initialTravel===30 && longer.stride===30);
assert(longer.strides.length===3 && longer.strides.every(c=>c.steps.length===3 && c.distance>0));
near(longer.walkDistance,.032048,1e-6);
console.log('ARC-4 servo, gecikme, temas geometrisi, tork, güç ve enerji denetimleri geçti.');
