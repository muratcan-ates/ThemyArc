// Node.js 18+. Her karede yerel ters kinematiği, 3B teması ve gövde momentlerini sına.
const assert=require('node:assert/strict');
const {simulate,pose,defaults}=require('../web/rough.js');
const {create,rotation}=require('../web/ground.js');
const {leg,pathAt,D}=require('../web/motion.js');
const {torques}=require('../web/loads.js');
const {footVelocity,tangent}=require('../web/walk.js');
const base=Object.freeze(require('../examples/arc-8.json'));
const near=(a,b,e=1e-9)=>assert(Math.abs(a-b)<=e,a+' ≠ '+b);
let runs=0,samples=0;

function verify(n,C,options={}) {
  const o={...defaults,...options};
  const sample=create(o.terrain,o.roughness);
  const result=simulate(n,C,options);
  const {summary:r,frames}=result;
  runs++; samples+=frames.length;
  assert(frames.length<=411);
  const end=frames.at(-1);
  near(frames[0].t,0);
  near(frames[0].contacts,0);
  near(end.x,r.distance);
  near(end.z,r.drift);
  if (!r.stop) {
    assert(frames.length>=401);
    near(end.t,C.period);
  }
  for (const key of ['slipTime','limitTime','saturationTime'])
    assert(r[key]>=0&&r[key]<=end.t+1e-9);
  for (const [key,field] of [['maxTilt','tilt'],['maxPitch','pitch'],['maxRoll','roll'],
    ['maxTorque','peak'],['maxForce','fy'],['maxAdjustment','adjustment']])
    near(r[key],Math.max(...frames.map(f=>Math.abs(f[field]))));
  for (const [key,field] of [['Height','y'],['Clearance','clearance']]) {
    near(r['min'+key],Math.min(...frames.map(f=>f[field])));
    near(r['max'+key],Math.max(...frames.map(f=>f[field])));
  }
  const at=t=>frames.find(f=>f.t===t);
  near(r.maxTilt,at(r.tiltTime).tilt);
  near(r.maxForce,at(r.peakTime).fy);
  near(r.maxTorque,at(r.torqueTime).peak);

  let t=-1;
  for (const f of frames) {
    assert(f.t>t);
    t=f.t;
    near(f.phase*C.period,t);
    near(f.clearance,f.y-sample(f.x,f.z).height);
    near(f.tilt,Math.acos(Math.cos(f.pitch)*Math.cos(f.roll)));
    assert.equal(f.legs.length,n);
    for (const key of ['fx','fy','fz']) near(f[key],f.legs.reduce((sum,l)=>sum+l[key],0));
    for (const key of ['slip','limited','saturated']) assert.equal(f[key],f.legs.filter(l=>l[key]).length);
    assert.equal(f.contacts,f.legs.filter(l=>l.fy>0).length);
    near(f.adjustment,Math.max(...f.legs.map(l=>Math.abs(l.adjustment))));
    near(f.peak,Math.max(...f.legs.map(l=>l.peak)));
    assert(f.peak<=o.torque);
    const positions=pose(n,C,f), {world,local}=rotation(f.pitch,f.roll);
    const cp=Math.cos(f.pitch),sp=Math.sin(f.pitch);
    let pitchMoment=0, rollMoment=0, pressure=0, passive=0;
    for (const [i,l] of f.legs.entries()) {
      const p=leg(n,i,f.phase,C,l.adjustment*1000), w=positions[i];
      for (const key of ['mount','hip','knee','foot']) {
        if (!p[key]) {assert.equal(w[key],undefined);continue;}
        const [x,y,z]=w[key];
        const localPoint=local([x,y-f.y*1000,z]);
        near(localPoint[0],p[key][0]);near(localPoint[1]+C.height,p[key][1]);near(localPoint[2],p[key][2]);
      }
      const rx=w.foot[0]*.001,ry=w.foot[1]*.001-f.y,rz=w.foot[2]*.001;
      const h=sample(f.x+rx,f.z+rz);
      near(l.ground,h.height);
      const q=pathAt(n,i,f.phase,C);
      const target=sample(f.x+q.foot[0]*.001,f.z+q.foot[2]*.001);
      if (!o.adapt) near(l.adjustment,0);
      else if (!l.saturated) near(l.adjustment,target.height);
      else {
        assert(p.valid);
        assert(Math.min(Math.abs(p.reach-C.upper-C.lower),Math.abs(p.reach-Math.abs(C.upper-C.lower)))<1e-5);
      }
      if (!p.valid) {near(l.peak,0); continue;}
      const ny=1/Math.hypot(h.dx,1,h.dz), nx=-ny*h.dx, nz=-ny*h.dz;
      const normal=l.fx*nx+l.fy*ny+l.fz*nz;
      const tx=l.fx-nx*normal,ty=l.fy-ny*normal,tz=l.fz-nz*normal;
      assert(normal>=-1e-10 && Math.hypot(tx,ty,tz)<=o.mu*normal+1e-9);
      pressure+=normal;
      if (normal>0) assert(w.foot[1]*.001<=l.ground+1e-9);
      near(l.peak,torques(p,...local([l.fx,l.fy,l.fz])).peak);
      pitchMoment+=rx*l.fy-ry*l.fx;
      rollMoment+=(ry*l.fz-rz*l.fy)*cp+(rz*l.fx-rx*l.fz)*sp;
      const v=footVelocity(q,C);
      if (l.saturated) v.y=q.dx*q.ax*v.x/(C.height-p.foot[1]);
      else if (o.adapt) v.y+=target.dx*(f.vx+v.x)+target.dz*f.vz;
      const [ux,uy,uz]=world([v.x,v.y,0]);
      const vx=f.vx+ux-f.pitchRate*ry+f.rollRate*sp*rz;
      const vy=f.vy+uy+f.pitchRate*rx-f.rollRate*cp*rz;
      const vz=f.vz+uz+f.rollRate*(cp*ry-sp*rx);
      const vn=vx*nx+vy*ny+vz*nz;
      assert(tx*vx+ty*vy+tz*vz<=1e-9);
      if (normal>0 && !l.limited && !l.slip) {
        near(tx,-tangent*(vx-vn*nx));near(ty,-tangent*(vy-vn*ny));near(tz,-tangent*(vz-vn*nz));
      }
      const depth=(l.ground-w.foot[1]*.001)*ny;
      if (t>0&&depth>0) passive+=Math.max(0,o.stiffness*depth-o.damping*vn);
    }
    near(pitchMoment,f.pitchMoment);
    near(rollMoment,f.rollMoment);
    if (f.limited) assert(pressure<=passive+1e-7);
    else near(pressure,passive,1e-7);
  }
  return result;
}

const on=verify(8,base), fixed=verify(8,base,{adapt:false}), unbalanced=verify(8,base,{stabilize:false});
assert(!on.summary.stop && !fixed.summary.stop && !unbalanced.summary.stop);
assert(on.summary.maxTilt<.2*fixed.summary.maxTilt && on.summary.maxTilt<.5*unbalanced.summary.maxTilt);
assert(on.summary.distance>.1 && on.summary.distance<.12);
assert(Math.abs(on.summary.drift)<Math.abs(fixed.summary.drift));
assert(new Set(on.frames[0].legs.map(l=>l.adjustment)).size===8);
assert(on.summary.maxAdjustment>.01 && on.summary.maxAdjustment<=.012);
assert(on.summary.maxPitch>0 && on.summary.maxRoll>0 && on.summary.maxTilt>on.summary.maxPitch);
assert(on.frames.some(f=>f.legs.some(l=>Math.abs(l.fz)>.01)));
assert.equal(fixed.summary.maxAdjustment,0);

const still={...base,travel:0,lift:0,period:.5};
const flat=verify(8,still,{terrain:'flat'});
assert.deepEqual(flat,verify(8,still,{roughness:0,adapt:false,slope:10}));
const rest=flat.frames.at(-1);
near(rest.fy,defaults.mass*defaults.gravity,1e-6);
near(rest.y,still.height*.001-defaults.mass*defaults.gravity/(8*defaults.stiffness));
for (const k of ['x','z','pitch','roll','tilt']) near(rest[k],0);
assert(verify(8,{...base,period:.6},{roughness:25}).summary.saturationTime>0);
for (const [n,terrain] of [[8,'cross'],[4,'ridge']]) {
  const r=verify(n,{...base,period:1,duty:1-1/n,gait:'wave'},{terrain});
  assert(!r.summary.stop && r.summary.distance>0);
}

// Bu koşuda her 0,25 ms örnek arasında tek adım var. İki açının eşlenik
// momentumlarını dış momentlerle karşılaştır. Boşta da dönme devam etmeli.
const mass=5;
const fast=verify(4,{...base,period:.1,duty:.1},{mass,torque:4}).frames;
assert(fast.filter(f=>f.contacts===0).length>10);
const ix=mass*(.078**2+.04**2)/12, iy=mass*(.124**2+.078**2)/12, iz=mass*(.124**2+.04**2)/12;
const momentum=f=>f.pitchRate*(iy*Math.sin(f.roll)**2+iz*Math.cos(f.roll)**2);
for (let i=1;i<fast.length;i++) {
  const a=fast[i-1],b=fast[i],dt=b.t-a.t;
  near(b.vx-a.vx,dt*a.fx/mass);
  near(b.vy-a.vy,dt*(a.fy/mass-defaults.gravity));
  near(b.vz-a.vz,dt*a.fz/mass);
  near(momentum(b)-momentum(a),dt*a.pitchMoment);
  near(ix*(b.rollRate-a.rollRate),dt*(a.rollMoment+(iy-iz)*Math.sin(a.roll)*Math.cos(a.roll)*a.pitchRate**2));
}
for (const n of [1,2]) {
  const r=verify(n,base).summary;
  assert.match(r.stop,/Devrilme/);
  assert(r.maxTilt>=45*D);
}
assert.match(verify(8,base,{torque:.05}).summary.stop,/Destek/);
assert.match(verify(8,{...base,height:215}).summary.stop,/erişim/);
verify(4,{...base,period:.35},{mu:0,terrain:'cross'});
verify(8,{...base,period:.3},{mass:.5,damping:50,stiffness:4000,mu:1.2,roughness:25});
for (const bad of [{terrain:'dirt'},{roughness:-1},{roughness:31},{roughness:NaN},{adapt:1},{stabilize:null}])
  assert.throws(()=>simulate(8,base,bad),RangeError);
assert.throws(()=>simulate(3,base),RangeError);
console.log(runs+' engebeli zemin koşusu, '+samples+' kare, bağımsız ayaklar, üç eksenli yükler ve gövde dengesi geçti.');
