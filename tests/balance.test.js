// Node.js 18+. Denge çözümünü bağımsız dünya koordinatları ve momentum hesabı ile denetle.
const assert = require('node:assert/strict');
const {simulate,pose,defaults} = require('../web/balance.js');
const {leg,D} = require('../web/motion.js');
const {torques} = require('../web/loads.js');
const {footVelocity} = require('../web/walk.js');
const base = require('../examples/arc-8.json');
const near = (x,y,tol=1e-9) => assert(Math.abs(x-y)<=tol, x+' ≠ '+y);
let count=0, samples=0;
function verify(n,C,options={}) {
  const params={...defaults,...options};
  const result=simulate(n,C,options);
  const {frames,summary:r}=result;
  count++;
  samples+=frames.length;
  const end=frames.at(-1), alpha=params.slope*D;
  const c=Math.cos(alpha), s=Math.sin(alpha);
  assert(frames.length>=1 && frames.length<=408);
  if (!r.stop) {
    assert(frames.length>=401);
    assert.equal(end.t,C.period);
  }
  assert.equal(frames[0].x,0);
  assert.equal(frames[0].contacts,0);
  near(frames[0].pitch,alpha);
  near(frames[0].clearance,C.height*.001);
  assert.equal(r.distance,end.x);
  assert.equal(r.maxHeight,Math.max(...frames.map(f=>f.y)));
  assert.equal(r.minHeight,Math.min(...frames.map(f=>f.y)));
  assert.equal(r.maxClearance,Math.max(...frames.map(f=>f.clearance)));
  assert.equal(r.minClearance,Math.min(...frames.map(f=>f.clearance)));
  assert.equal(r.maxError,Math.max(...frames.map(f=>Math.abs(f.pitch-alpha))));
  assert.equal(r.maxForce,Math.max(...frames.map(f=>f.fy)));
  assert.equal(r.maxTorque,Math.max(...frames.map(f=>f.peak)));
  const at=t=>frames.find(f=>f.t===t);
  assert.equal(at(r.maxHeightTime).y,r.maxHeight);
  assert.equal(at(r.minHeightTime).y,r.minHeight);
  assert.equal(Math.abs(at(r.errorTime).pitch-alpha),r.maxError);
  assert.equal(at(r.peakTime).fy,r.maxForce);
  assert.equal(at(r.torqueTime).peak,r.maxTorque);
  for (const v of [r.limitTime,r.slipTime]) assert(v>=0 && v<=end.t+1e-10);
  let t=-1;
  for (const f of frames) {
    assert(f.t>t);
    t=f.t;
    near(f.t,f.phase*C.period);
    near(f.clearance,c*f.y-s*f.x);
    assert([f.x,f.y,f.vx,f.vy,f.pitch,f.omega,f.moment,f.fx,f.fy,f.peak].every(Number.isFinite));
    assert.equal(f.legs.length,n);
    assert.equal(f.contacts,f.legs.filter(l=>l.fy>0).length);
    assert.equal(f.limited,f.legs.filter(l=>l.limited).length);
    assert.equal(f.slip,f.legs.filter(l=>l.slip).length);
    assert.equal(f.peak,Math.max(...f.legs.map(l=>l.peak)));
    assert(f.peak<=params.torque);
    for (const key of ['fx','fy']) near(f[key],f.legs.reduce((sum,l)=>sum+l[key],0));

    const cp=Math.cos(f.pitch), sp=Math.sin(f.pitch);
    const positions=pose(n,C,f);
    let sum=0, passive=0;
    for (const [i,l] of f.legs.entries()) {
      const p=leg(n,i,f.phase,C), world=positions[i];
      for (const key of ['mount','hip','knee','foot']) {
        if (!p[key]) {assert.equal(world[key],undefined); continue;}
        const [x,y,z]=world[key];
        near(cp*x+sp*(y-f.y*1000),p[key][0]);
        near(-sp*x+cp*(y-f.y*1000),p[key][1]-C.height);
        near(z,p[key][2]);
      }
      if (!p.valid) {assert.equal(l.fy,0); continue;}
      const rx=world.foot[0]*.001, ry=world.foot[1]*.001-f.y;
      sum+=rx*l.fy-ry*l.fx;
      const normal=l.fy*c-l.fx*s, tangent=l.fx*c+l.fy*s;
      assert(normal>=0 && Math.abs(tangent)<=params.mu*normal+1e-10);
      near(torques(p,cp*l.fx+sp*l.fy,cp*l.fy-sp*l.fx).peak,l.peak);
      // Ayak hızı gövde ötelemesi, gövde dönüşü ve bacak hareketinin toplamıdır.
      const v=footVelocity(p,C);
      const vx=f.vx-ry*f.omega+cp*v.x-sp*v.y, vy=f.vy+rx*f.omega+sp*v.x+cp*v.y;
      const depth=(f.x+rx)*s-(f.y+ry)*c;
      if (normal>0) assert(depth>=-1e-10);
      assert(tangent*(vx*c+vy*s)<=1e-10);
      if (depth>0) passive+=Math.max(0,params.stiffness*depth-params.damping*(vy*c-vx*s));
    }
    near(f.moment,sum);
    // Geri besleme toplam desteği artıramaz. Yalnız tork sınırı desteği azaltabilir.
    if (!f.limited) near(f.fy*c-f.fx*s,passive,1e-8);
    else assert(f.fy*c-f.fx*s<=passive+1e-8);
  }
  return result;
}

const on=verify(8,base), off=verify(8,base,{stabilize:false});
assert(!on.summary.stop && !off.summary.stop);
assert(on.summary.maxError < .5*off.summary.maxError);
assert(on.summary.distance>.09 && on.summary.distance<.1);
assert(verify(8,base,{slope:0}).summary.distance>on.summary.distance);
for (const id of ['4','4-wave','8-wave']) {
  const C=require('../examples/arc-'+id+'.json');
  const {summary:r}=verify(C.count,C,{slope:-6});
  assert(!r.stop && r.distance>0);
}

// Durgun ve simetrik bacaklarda düz zeminde mg/(nk), ters eğimlerde aynalanan çözüm.
const fixed={...base,travel:0,lift:0,period:1.3};
const flat=verify(8,fixed,{slope:0}).frames.at(-1);
near(flat.y,.16-defaults.mass*defaults.gravity/(8*defaults.stiffness));
near(flat.pitch,0);
near(flat.x,0);
near(flat.fy,defaults.mass*defaults.gravity);
const up=verify(8,fixed,{slope:12}).frames.at(-1);
const down=verify(8,fixed,{slope:-12}).frames.at(-1);
near(up.y,down.y);
near(up.x,-down.x);
near(up.pitch,-down.pitch);

// Sürtünme yokken teğetsel ivmenin tek kaynağı yer çekimidir.
const ice=verify(8,base,{mu:0});
assert(ice.summary.distance<0 && ice.summary.minHeight<0 && ice.summary.minClearance>0);
const alpha=defaults.slope*D;
for (const f of ice.frames)
  near(f.vx*Math.cos(alpha)+f.vy*Math.sin(alpha),-defaults.gravity*f.t*Math.sin(alpha));

// Bu hızlı profilde her integrasyon adımı saklanır. Havada açısal hız korunmalı.
const fast=verify(8,{...base,period:.1,duty:.2},{mass:5,torque:4}).frames;
const inertia=5*(.184**2+.04**2)/12;
assert.equal(fast.length,401);
assert(fast.filter(f=>!f.contacts).length>10);
for (let i=1;i<fast.length;i++) {
  const a=fast[i-1], b=fast[i], dt=b.t-a.t;
  near(b.vx-a.vx,dt*a.fx/5);
  near(b.vy-a.vy,dt*(a.fy/5-defaults.gravity));
  near(b.omega-a.omega,dt*a.moment/inertia);
  near(b.x-a.x,dt*b.vx);
  near(b.y-a.y,dt*b.vy);
  near(b.pitch-a.pitch,dt*b.omega);
  if (!a.contacts) near(b.omega,a.omega);
}

for (const n of [1,2]) {
  const r=verify(n,base).summary;
  assert.match(r.stop,/Devrilme/);
  assert(r.maxError>=Math.PI/4);
}
const weak=verify(8,base,{torque:.05}).summary;
assert.match(weak.stop,/Destek/);
assert(weak.limitTime>0);
near(weak.maxTorque,.05);
assert.match(verify(8,{...base,height:215}).summary.stop,/erişim/);
assert.match(verify(1,{...base,height:110,upper:145,lower:65}).summary.stop,/dizi/);
verify(8,{...base,period:.3},{mass:.5,damping:50,stiffness:4000,mu:1.2,slope:12});
for (const bad of [{slope:12.01},{slope:-13},{slope:NaN},{stabilize:1},{stabilize:'false'},{mass:0}])
  assert.throws(()=>simulate(8,base,bad),RangeError);
assert.throws(()=>simulate(4,{...base,duty:1}),RangeError);
assert.throws(()=>simulate(3,base),RangeError);
console.log(count+' denge koşusunda '+samples+' kare, zemin, gövde dönüşü, yük dağıtımı ve devrilme denetimleri geçti.');
