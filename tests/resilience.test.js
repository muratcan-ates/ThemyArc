'use strict';
const assert=require('node:assert/strict');
const C=Object.freeze(require('../examples/arc-4.json'));
const {simulate}=require('../web/rough.js');
const {create}=require('../web/resilience.js');
const {D}=require('../web/motion.js');
const near=(a,b,eps=1e-9)=>assert(Math.abs(a-b)<eps,a+' ≠ '+b);
const run=(options={},cfg=C)=>simulate(4,cfg,{tripod:true,drive:true,paced:true,imu:true,
  autoStride:true,resilience:true,terrain:'ridge',failedLeg:3,...options});
for(const bad of [{resilience:1},{imu:false},{autoStride:false},{recover:false},{online:1},
  {reflex:0},{impulse:NaN},{impulse:.61},{axis:'y'},{impactAt:1},{impactAt:-.01}])
  assert.throws(()=>run(bad),RangeError);

// Fizik darbesi bir kez uygulanır. Denetleyici yalnız ölçümden tetiklenir.
const trial=create(C,null,{axis:'z',impulse:-.2,impactAt:.1,online:false,stabilize:true},null,3,30);
const sample=(t,w=0)=>({t,gyroPitch:w,gyroRoll:0,pitch:0,roll:0,pitchRate:w,rollRate:0});
assert.equal(trial.kick(3.39,1),null);
assert(!trial.response(sample(2.99,5)));
const kick=trial.kick(3.4,.9);
near(kick.x,0);near(kick.pitch,0);near(kick.z,-.2);near(kick.roll,-.0036);
assert.equal(trial.kick(3.4,1),null);
assert(!trial.response(sample(3.4)));
assert(trial.response(sample(3.405,1.7)));
trial.observe(3.405,0,3,sample(3.405,1.7));
trial.observe(3.410,0,2,sample(3.410));
trial.observe(3.495,0,1,null); // Tek destek 100 ms sayacını sıfırlar.
trial.observe(3.510,0,2,sample(3.510));
assert.equal(trial.summary().impact.recoveredAt,null);
trial.observe(3.610,0,2,sample(3.610));
assert(!trial.response(sample(3.610)));
near(trial.summary().impact.recoveredAt,3.610);

// İki örnek arasında sönmüş darbe, yalnızca sakin bir dönemden sonra
// düşük hız eşiğiyle tetiklenir. İlk 200 ms ve kısa sessizlik yetmemeli.
for(const [at,samples,expected] of [[3.15,8,false],[3.25,7,false],[3.25,8,true]]){
  const sensor=create(C,null,{online:false,stabilize:true,impulse:0},null,3,30);
  for(let i=samples;i>0;i--)assert(!sensor.response(sample(at-i*.005,.1)));
  assert.equal(sensor.response(sample(at,.75)),expected);
  assert(!sensor.response(sample(at+.205,.1)));
}

const {frames,summary:s}=run({cycles:3});
const {impact:a,decisions,slip}=s.resilience;
assert.equal(s.stop,null);
assert.equal(decisions.length,9);
assert.equal(s.strides.length,3);
assert(s.strides.every(c=>c.steps.length===3&&c.distance>0));
assert(s.walkMinContacts>=2);
assert(a.applied&&a.detectedAt>=a.t&&a.recoveredAt>=a.detectedAt+.1);
near(a.t,4.10);
assert(decisions[1].disturbed&&decisions[1].stride<decisions[0].stride);
assert(new Set(decisions.map(d=>d.stride)).size>=3);
for(const [i,d] of decisions.entries()){
  near(d.t,s.transitionEnd+i*C.period/3);
  assert.equal(d.leg,s.order[i%3]);
  const f=frames.find(f=>f.t===d.t);
  assert.equal(f.resilience.step,i+1);
  assert.equal(f.resilience.stride,d.stride);
}
let previous=-1,path=0;
for(const f of frames){
  assert(f.t>previous);previous=f.t;
  assert(f.resilience.distance>=path);path=f.resilience.distance;
  assert(f.legs.every(l=>l.normal>=0&&l.slipSpeed>=0));
  assert(!(f.resilience.active&8));
  if(f.t<a.t)assert(!f.resilience.reacting);
  if(f.t>=a.t&&f.t-a.t<=.5)assert(f.tilt<=a.peakTilt+1e-10);
  if(f.t>=a.recoveredAt-.1&&f.t<=a.recoveredAt){
    assert(f.contacts>=2);
    if(f.imu.t===f.t){
      assert(Math.hypot(f.imu.pitch,f.imu.roll)<=D);
      assert(Math.hypot(f.imu.pitchRate,f.imu.rollRate)<=.25);
    }
  }
}
near(path,slip.distance);
const at=(list,t)=>list.find(f=>Math.abs(f.t-t)<1e-10);
const quiet=run({impulse:0});
assert(!quiet.summary.resilience.impact.applied&&!quiet.summary.resilience.signals);
const hit=at(frames,a.t),noHit=at(quiet.frames,a.t);
for(const k of ['x','y','z','pitch','roll','vy','vz','rollRate'])near(hit[k],noHit[k]);
near(hit.vx-noHit.vx,.24);
const sr=Math.sin(hit.roll),cr=Math.cos(hit.roll);
const ip=((.124**2+.078**2)*sr**2+(.124**2+.04**2)*cr**2)/12;
near(ip*(hit.pitchRate-noHit.pitchRate),-.02*.24);
const normal=run({reflex:false});
assert(!normal.frames.some(f=>f.resilience.reacting));
assert(a.recoveredAt<normal.summary.resilience.impact.recoveredAt);
const slick=run({mu:.25});
const r=slick.summary.resilience;
assert(r.slip.events>0&&r.slip.duration>0&&r.decisions.some(d=>d.slip));
assert.equal(r.slip.perFoot[3].events,0);
near(r.slip.distance,r.slip.perFoot.reduce((n,f)=>n+f.distance,0));
const irregular=run({delay:22,online:false,axis:'z',impulse:-.24});
const side=irregular.summary.resilience;
assert(side.decisions.every(d=>d.stride===side.initialStride));
near(side.impact.t,4.102);
const event=at(irregular.frames,4.102);
near(event.imu.t,4.10);
assert(!event.resilience.reacting);
near(side.impact.detectedAt,4.105);
const early=run({},{...C,height:215}).summary;
assert(early.stop&&!early.resilience.impact.applied&&!early.resilience.decisions.length);
console.log('Darbe momenti, IMU saati, kayma, dokuz ayrı adım ve toparlanma doğrulandı.');
