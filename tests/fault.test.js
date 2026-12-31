// Node.js 18+. Temas çözümünün, çizimin ve özetin aynı arıza anını kullandığını sına.
const assert=require('node:assert/strict');
const {simulate,pose,defaults}=require('../web/rough.js');
const {create}=require('../web/recovery.js');
const {rotation}=require('../web/ground.js');
const {solve}=require('../web/motion.js');
const {torques}=require('../web/loads.js');
const base=Object.freeze(require('../examples/arc-8.json'));
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' ≠ '+b);
let runs=0,samples=0;

function verify(n,C,options) {
  const {failedLeg,faultAt=.25}=options;
  const plan=create(n,C,options);
  const {frames,summary:s}=simulate(n,C,options);
  const end=frames.at(-1), post=frames.filter(f=>f.t>=s.faultTime);
  runs++; samples+=frames.length;
  assert.equal(s.faultTime,faultAt*C.period);
  assert.equal(s.transitionEnd,(faultAt+plan.transition)*C.period);
  assert.deepEqual(s.order,plan.order);
  assert.equal(s.recoveryDuty,plan.duty);
  if (!s.stop) assert.equal(end.t,(faultAt+1.5)*C.period);
  for (const t of [s.faultTime,s.transitionEnd]) {
    if (end.t<t) continue;
    const event=frames.filter(f=>Math.abs(f.t-t)<1e-12);
    assert.equal(event.length,1);
    assert.equal(event[0].t,t);
  }
  if (post.length) {
    assert.equal(post[0].phase,faultAt);
    near(s.postDistance,end.x-post[0].x);
    near(s.postDrift,end.z-post[0].z);
    near(s.postTilt,Math.max(...post.map(f=>f.tilt)));
    near(s.postTilt,post.find(f=>f.t===s.postTiltTime).tilt);
    near(s.postTorque,Math.max(...post.map(f=>f.peak)));
    near(s.postPeakForce,Math.max(...post.map(f=>f.fy)));
    assert.equal(s.postMinContacts,Math.min(...post.map(f=>f.contacts)));
    assert(s.postSlipTime>=0 && s.postSlipTime<=end.t-s.faultTime+1e-9 && s.postSlipTime<=s.slipTime);
    if (s.faultTime===0) near(s.postSlipTime,s.slipTime);
  } else {
    assert(s.stop && end.t<s.faultTime);
    for (const key of ['postDistance','postDrift','postTilt','postTiltTime',
      'postTorque','postPeakForce','postMinContacts','postSlipTime']) assert.equal(s[key],null);
  }
  let last=-1;
  for (const f of frames) {
    assert(f.t>last);
    last=f.t;
    near(f.phase*C.period,f.t);
    const positions=pose(n,C,f), {local}=rotation(f.pitch,f.roll);
    const cp=Math.cos(f.pitch),sp=Math.sin(f.pitch);
    let pitch=0,roll=0;
    for (const [i,l] of f.legs.entries()) {
      const w=positions[i], disabled=i===failedLeg && f.t>=s.faultTime;
      assert.equal(l.disabled,disabled);
      assert.equal(!!w.disabled,disabled);
      assert.equal(w.i,i);
      assert(w.mount.every(Number.isFinite));
      if (disabled) {
        assert.equal(w.down,false);
        for (const k of ['fx','fy','fz','peak','adjustment']) assert.equal(l[k],0);
        for (const k of ['slip','limited','saturated']) assert.equal(l[k],false);
        continue;
      }
      // Kayıttan çizilen ayağı planın o andaki yerel hedefine geri dönüştür.
      const p=solve(plan.path(i,f.phase).q,C,l.adjustment*1000);
      assert.equal(w.down,p.down);
      near(w.p,p.p);
      const [x,y,z]=w.foot, point=local([x,y-f.y*1000,z]);
      near(point[0],p.foot[0]); near(point[1]+C.height,p.foot[1]); near(point[2],p.foot[2]);
      if (p.valid) near(l.peak,torques(p,...local([l.fx,l.fy,l.fz])).peak);
      const rx=x*.001,ry=y*.001-f.y,rz=z*.001;
      pitch+=rx*l.fy-ry*l.fx;
      roll+=cp*(ry*l.fz-rz*l.fy)+sp*(rz*l.fx-rx*l.fz);
    }
    near(pitch,f.pitchMoment); near(roll,f.rollMoment);
    for (const k of ['fx','fy','fz']) near(f[k],f.legs.reduce((sum,l)=>sum+l[k],0));
    assert.equal(f.contacts,f.legs.filter(l=>l.fy>0).length);
    near(f.peak,Math.max(...f.legs.map(l=>l.peak)));
  }
  return {frames,summary:s,lost:post[0],end};
}

// Temas eden ayağı bırak. O anda kuvvet değişir, gövdenin konumu ve hızı korunur.
const original=simulate(8,base), on=verify(8,base,{failedLeg:0}), off=verify(8,base,{failedLeg:0,recover:false});
const at=original.frames.find(f=>f.t===on.summary.faultTime);
assert(at.legs[0].fy>0);
assert(!('faultTime' in original.summary) && !('disabled' in at.legs[0]));
for (const run of [on,off]) {
  assert.equal(run.summary.stop,null);
  assert(run.end.phase>1 && run.summary.postDistance>0);
  for (const k of ['x','y','z','vx','vy','vz','pitch','roll','pitchRate','rollRate'])
    assert.equal(run.lost[k],at[k]);
  assert.equal(run.lost.contacts,at.contacts-1);
}
assert.equal(on.summary.order.length,7);
assert.deepEqual(off.summary.order,[]);
assert.equal(off.summary.transitionEnd,off.summary.faultTime);
assert(on.summary.postTilt<off.summary.postTilt);
assert(Math.abs(on.summary.postDrift)<Math.abs(off.summary.postDrift));

// Düz zeminde dururken kayıptan sonra tüm ağırlığı yedi sağlam ayak taşımalı.
const still=verify(8,{...base,period:.5,travel:0,lift:0},{failedLeg:0,terrain:'flat'});
assert.equal(still.summary.postMinContacts,7);
assert(Math.abs(still.end.fy-defaults.mass*defaults.gravity)<1e-6);

// Bu ayarlarda her 0,25 ms kayda bir integrasyon adımı düşüyor.
const fast=verify(4,{...base,period:.1,duty:.1},
  {failedLeg:1,recover:false,mass:5,torque:4,mu:0,adapt:false,stabilize:false});
let slipTime=0;
for (let i=1;i<fast.frames.length;i++) {
  const a=fast.frames[i-1],b=fast.frames[i],dt=b.t-a.t;
  if (a.t<fast.lost.t) continue;
  if (a.slip) slipTime+=dt;
  near(b.vx-a.vx,dt*a.fx/5);
  near(b.vy-a.vy,dt*(a.fy/5-defaults.gravity));
  near(b.vz-a.vz,dt*a.fz/5);
}
near(fast.summary.postSlipTime,slipTime);
assert(slipTime>0 && slipTime<fast.summary.slipTime);

// Örnekler arası arıza, kayan nokta yuvarlaması ve izin verilen iki uç zaman.
assert(!verify(8,{...base,period:.7,duty:.875,gait:'wave'},
  {failedLeg:6,faultAt:.273,terrain:'ridge'}).summary.stop);
assert(!verify(8,{...base,period:.6},{failedLeg:1,faultAt:.2675,terrain:'flat'}).summary.stop);
assert(!verify(8,{...base,period:.6},{failedLeg:7,faultAt:.8,terrain:'flat'}).summary.stop);
const gone=verify(1,base,{failedLeg:0,faultAt:0});
assert.match(gone.summary.stop,/ayak kalmadı/);
assert.equal(gone.end.t,0);
assert.match(verify(2,base,{failedLeg:0,faultAt:.1}).summary.stop,/Devrilme/);
assert.match(verify(4,base,{failedLeg:0}).summary.stop,/Devrilme/);
assert.match(verify(8,base,{failedLeg:0,torque:.05}).summary.stop,/Destek/);

// İlk hedefi erişim dışındaki bacak, kaybedilmişse duruşa sebep olmamalı.
const tall={...base,height:173,period:.6};
assert.match(verify(8,tall,{failedLeg:0,terrain:'flat'}).summary.stop,/1\. bacağın/);
assert(verify(8,tall,{failedLeg:0,terrain:'flat',faultAt:0}).end.t>0);
for (const bad of [{failedLeg:-1},{failedLeg:8},{failedLeg:.5},{failedLeg:null},{failedLeg:'1'},
  {faultAt:-.1},{faultAt:.81},{faultAt:NaN},{recover:1}])
  assert.throws(()=>simulate(8,base,{failedLeg:0,...bad}),RangeError);
console.log(runs+' arıza koşusu, '+samples+' kare, temas kaybı, geçiş, çizim ve arıza sonrası ölçümler geçti.');
