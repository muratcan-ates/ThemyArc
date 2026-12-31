// Node.js 18+. Zemin, tork sınırlaması ve iki eksenli öteleme denetimleri.
const assert = require('node:assert/strict');
const {leg} = require('../web/motion.js');
const {torques} = require('../web/loads.js');
const {simulate, defaults, contact, footVelocity} = require('../web/walk.js');
const base = require('../examples/arc-8.json');
const near = (x,y,tol=1e-9) => assert(Math.abs(x-y) <= tol, x + ' ≠ ' + y);
const pose = leg(8,0,.25,base);

// Temas yokken sönümleyici çekmemeli. Sınırda yalnız aşağı yönlü hız yük üretir.
for (const [depth,vy] of [[-.01,-1],[.001,2],[0,1]])
  assert.deepEqual(contact(pose,depth,.7,vy,defaults),{fx:0,fy:0,peak:0,slip:false,limited:false});
near(contact(pose,0,0,-.1,defaults).fy,1.2);
const linear = contact(pose,.002,.01,0,defaults);
near(linear.fy,3.6);
near(linear.fx,-.8);
assert(!linear.slip && !linear.limited);
for (const vx of [-2,2]) {
  const saturated = contact(pose,.003,vx,0,defaults);
  assert(saturated.slip && !saturated.limited);
  near(saturated.fx, -Math.sign(vx)*defaults.mu*saturated.fy);
  const limited = contact(pose,.003,vx,0,{...defaults,torque:.05});
  assert(limited.limited && limited.slip && limited.fy < saturated.fy);
  near(limited.fx / limited.fy, saturated.fx / saturated.fy);
  near(torques(pose,limited.fx,limited.fy).peak,.05);
}

let runs = 0, total = 0;
function verify(n, C, options={}) {
  const params = {...defaults, ...options};
  const {frames,summary:s} = simulate(n,C,options);
  runs++;
  total += frames.length;
  assert(frames.length >= 1 && frames.length <= 405);
  const end = frames.at(-1);
  assert.equal(s.distance,end.x);
  assert.equal(frames[0].t,0);
  assert.equal(frames[0].y,C.height*.001);
  assert.equal(frames[0].x,0);
  if (!s.stop) {
    assert(frames.length >= 401);
    assert.equal(end.t,C.period);
    assert.equal(end.phase,1);
  }
  for (const v of [s.limitTime,s.slipTime]) assert(v >= 0 && v <= end.t + 1e-10);
  assert.equal(Math.max(...frames.map(f=>f.fy)),s.maxForce);
  assert.equal(frames.find(f=>f.t===s.peakTime).fy,s.maxForce);
  assert.equal(frames.find(f=>f.t===s.torqueTime).peak,s.maxTorque);
  assert.equal(frames.find(f=>f.t===s.minHeightTime).y,s.minHeight);
  assert.equal(frames.find(f=>f.t===s.maxHeightTime).y,s.maxHeight);
  assert(s.maxTorque <= params.torque + 1e-10);
  let prev = -1;
  for (const f of frames) {
    assert(f.t>prev);
    prev = f.t;
    near(f.phase*C.period,f.t);
    assert(f.y >= s.minHeight && f.y <= s.maxHeight && f.peak <= s.maxTorque);
    assert([f.x,f.y,f.vx,f.vy,f.fx,f.fy,f.peak].every(Number.isFinite));
    assert.equal(f.legs.length,n);
    assert.equal(f.contacts, f.legs.filter(l=>l.fy>0).length);
    assert.equal(f.limited, f.legs.filter(l=>l.limited).length);
    assert.equal(f.slip, f.legs.filter(l=>l.slip).length);
    near(f.peak,Math.max(...f.legs.map(l=>l.peak)));
    for (const key of ['fx','fy']) near(f[key],f.legs.reduce((sum,l)=>sum+l[key],0));
    for (const [i,l] of f.legs.entries()) {
      const p = leg(n,i,f.phase,C);
      assert(l.fy>=0 && Math.abs(l.fx) <= params.mu*l.fy+1e-10);
      if (!p.valid) { assert.equal(l.fy,0); continue; }
      near(torques(p,l.fx,l.fy).peak,l.peak);
      if (l.fy > 0) assert(f.y + .001*(p.foot[1]-C.height) <= 1e-10);
      assert(l.fx*(f.vx+footVelocity(p,C).x) <= 1e-10);
    }
  }
  return {frames,summary:s};
}

// Analitik bağıl hızı kinematiğin merkezi farkıyla karşılaştır.
for (const id of ['1','2','4','8','4-wave','8-wave']) {
  const C = require('../examples/arc-'+id+'.json');
  const n = C.count;
  const {summary} = verify(n,C);
  assert.equal(summary.stop,null);
  for (let i=0; i<n; i++) for (const p of [.043,.287,.528,.694,.813,.983]) {
    const h=1e-6;
    const a=leg(n,i,p-h,C), b=leg(n,i,p+h,C);
    const v=footVelocity(leg(n,i,p,C),C);
    near((b.foot[0]-a.foot[0])*.001/(2*h*C.period),v.x,1e-7);
    near((b.foot[1]-a.foot[1])*.001/(2*h*C.period),v.y,1e-7);
  }
}

// Sabit ayaklarla denge sıkışması mg/(n·k) olur. Zeminde yatay itiş kaynağı yoktur.
for (const gravity of [1.62,9.81,12]) {
  const {frames,summary} = verify(4,{...base,travel:0,lift:0},{gravity});
  const last = frames.at(-1);
  near(last.y, .16-defaults.mass*gravity/(4*defaults.stiffness));
  near(last.fy,defaults.mass*gravity);
  near(last.vy,0);
  near(summary.distance,0);
}
const icy = verify(8,base,{mu:0});
assert(icy.frames.every(f=>!f.fx && !f.vx && !f.x));
assert(icy.summary.slipTime > 0);
assert(verify(8,base).summary.distance > .05);

// Bu profilin 400 aralığında çıktı ve integrasyon adımı aynıdır.
// Serbest uçuş dahil her birinde ∆v = F·∆t/m ve ∆x = v_yeni·∆t sağlanmalı.
const fast = verify(8,{...base,period:.25,duty:.2}).frames;
assert.equal(fast.length,401);
assert(fast.filter(f=>!f.contacts).length > 10);
for (let i=1;i<fast.length;i++) {
  const a=fast[i-1], b=fast[i], dt=b.t-a.t;
  near(b.vx-a.vx,dt*a.fx/defaults.mass);
  near(b.vy-a.vy,dt*(a.fy/defaults.mass-defaults.gravity));
  near(b.x-a.x,b.vx*dt);
  near(b.y-a.y,b.vy*dt);
}

const weak = verify(8,base,{torque:.05});
assert.match(weak.summary.stop,/Destek/);
assert(weak.frames.at(-1).t < base.period && weak.summary.limitTime>0);
near(weak.summary.maxTorque,.05);
const far = verify(1,{...base,height:215});
assert.equal(far.frames.length,1);
assert.match(far.summary.stop,/erişim/);
assert.match(verify(1,{...base,height:110,upper:145,lower:65}).summary.stop,/dizi/);
verify(8,{...base,period:15,duty:.99},{mass:.5,damping:50,stiffness:4000,mu:1.2,gravity:12,torque:4});
verify(8,{...base,period:.1,duty:.01},{mass:5,damping:2,stiffness:500,gravity:1.62});
// 1 ms'lik salınımda kısa yük tepesi düzenli örneklerin arasına düşer.
const brief = verify(8,{...base,period:.1,duty:.99});
assert(brief.frames.length>401);
assert(!Number.isInteger(brief.summary.peakTime * 400 / .1));
for (const change of [{duty:0},{period:Infinity},{period:0},{upper:NaN},{gait:'unknown'}])
  assert.throws(()=>simulate(8,{...base,...change}),RangeError);
for (const key of Object.keys(defaults))
  assert.throws(()=>simulate(8,base,{[key]:NaN}),RangeError);
assert.throws(()=>simulate(3,base),RangeError);
assert.throws(()=>simulate(2,{...base,gait:'wave'}),RangeError);
console.log(runs+' yürüyüşte '+total+' kare, temas, tork, momentum, yer çekimi ve durma koşulları geçti.');
