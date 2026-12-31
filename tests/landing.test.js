// Node 18+ • Uçuş, ilk temas, salınım, yükler ve son geçerli konum.
const assert = require('node:assert/strict');
const {simulate} = require('../web/landing.js');
const {defaults} = require('../web/walk.js');
const {compare} = require('../web/launch.js');
const model = require('../web/motion.js');
const {torques} = require('../web/loads.js');
const cfg = Object.freeze(require('../examples/arc-8.json'));
const base = Object.freeze({...defaults,energy:1,angle:45});
function near(actual,expected,eps=1e-9) {
  assert(Math.abs(actual-expected)<=eps, actual+' ≠ '+expected+' (±'+eps+')');
}

const run = simulate(8,cfg,base);
assert.deepEqual(run,simulate(8,cfg));
const {summary:s,frames} = run;
const launch = compare({energy:1.8,mass:1,power:10,milliseconds:100,angle:45}).fast;
assert.equal(s.stop,null);
near(s.airtime,launch.duration);
near(s.range,launch.range);
near(s.maxHeight,.16+launch.height);
near(s.impactSpeed,1);
assert(s.distance > s.range && s.slipTime > 0 && s.limitTime > 0);
near(s.maxTorque,base.torque);
assert(s.maxForce > 9*base.gravity);
for (const f of frames.filter(f=>f.t<s.airtime)) {
  near(f.x,f.t);
  near(f.y,.16+f.t-.5*base.gravity*f.t*f.t);
  near(f.vy,1-base.gravity*f.t);
  near(f.fx,0);
  near(f.fy,0);
}
const hit = frames.find(f=>f.t===s.airtime);
assert.equal(hit.contacts,8);
near(hit.vy,-s.impactSpeed);
near(hit.y,.16);
near(hit.x,s.range);
const settled = frames.at(-1);
near(settled.fy,base.mass*base.gravity);
near(settled.y,.16-base.mass*base.gravity/(8*base.stiffness));
near(settled.vx,0);
near(settled.vy,0);

// Sürtünmesiz yüzeyde yatay momentum sabit kalır.
const ice = simulate(4,cfg,{mu:0});
for (const f of ice.frames) {
  near(f.vx,1);
  near(f.x,f.t);
  near(f.fx,0);
}
assert(ice.summary.distance>s.distance);
assert(ice.summary.slipTime>0);
const vertical = simulate(4,cfg,{angle:90});
near(vertical.summary.distance,0);
near(vertical.summary.slipTime,0);
const released = simulate(8,cfg,{energy:0});
near(released.summary.airtime,0);
near(released.summary.range,0);
near(released.summary.distance,0);
assert(released.summary.maxCompression>0);

// Sönümsüz düşey yay için ½Kδ² = E + mgδ. Tork tavanı devreye girmemeli.
const elastic = simulate(8,cfg,{angle:90,damping:0,torque:4,stiffness:2000});
const k = 8*2000, mg = base.mass*base.gravity;
near(elastic.summary.limitTime,0);
near(elastic.summary.maxCompression,(mg+Math.sqrt(mg*mg+2*k*base.energy))/k,.00001);
assert(elastic.frames.some(f=>f.t>elastic.summary.airtime && f.y>.20 && f.vy>0));
for (const f of elastic.frames) {
  const total = .5*base.mass*f.vy**2 + mg*(f.y-.16) + .5*k*Math.max(0,.16-f.y)**2;
  near(total,base.energy,.002);
}

// Ulaşılamayan başlangıç, sıkışmada diz çarpışması ve yetersiz tork.
const invalid = simulate(8,{...cfg,height:205});
assert.equal(invalid.frames.length,1);
assert.match(invalid.summary.stop,/erişim/);
near(invalid.summary.airtime,0);
near(invalid.summary.maxForce,0);
const knee = simulate(1,{...cfg,height:145,upper:145,lower:85},{torque:.05});
assert.match(knee.summary.stop,/diz/);
assert(knee.summary.maxCompression>0);
const collapse = simulate(8,cfg,{mass:5,torque:.05});
assert.match(collapse.summary.stop,/zemine/);
assert(collapse.summary.minHeight>0 && collapse.summary.limitTime>0);
for(const input of [{mass:0},{mu:-1},{angle:91},{energy:-1},{gravity:0},
                    {torque:NaN},{damping:-1},{stiffness:Infinity}])
  assert.throws(()=>simulate(8,cfg,input),RangeError);
assert.throws(()=>simulate(3,cfg),RangeError);
assert.throws(()=>simulate(2,{...cfg,lower:0}),RangeError);

// Her parametrenin alt ve üst sınırlarını farklı kütle ve yer çekimlerinde sınar.
let count=0;
for (const n of [1,2,4,8])
for (const mass of [.5,5])
for (const gravity of [1.62,12])
for (const [mu,stiffness,damping,torque,energy,angle] of [
  [0,500,2,.05,.05,5], [1.2,4000,50,4,8,85], [.65,1800,12,1.2,1,45],
  [0,4000,2,4,8,5], [1.2,500,50,.05,8,85], [.3,4000,50,4,.05,5]
]) {
  const {frames:F,summary:S} = simulate(n,cfg,{mass,gravity,mu,stiffness,damping,torque,energy,angle});
  for(const [name,value] of Object.entries(S))if(name!=='stop')assert(Number.isFinite(value),name);
  const first = F.find(f=>f.t===S.airtime);
  near(first.x,S.range);
  near(first.vy,-S.impactSpeed);
  near(.5*mass*(first.vx**2+first.vy**2),energy);
  near(S.maxForce,F.find(f=>f.t===S.peakTime).fy);
  near(S.maxForce,Math.max(...F.map(f=>f.fy)));
  near(S.maxTorque,Math.max(...F.map(f=>f.peak)));
  near(S.minHeight,Math.min(...F.map(f=>f.y)));
  near(S.maxHeight,Math.max(...F.map(f=>f.y)));
  near(S.maxCompression,.16-S.minHeight);
  if(!S.stop)near(F.at(-1).t,S.airtime+1.2);
  for (const [i,f] of F.entries()) {
    if(i)assert(f.t>F[i-1].t);
    for(const key of ['t','x','y','vx','vy','fx','fy','peak','contacts','slip','limited'])
      assert(Number.isFinite(f[key]),key);
    assert(f.vx>=0 && f.y>0 && f.fy>=0 && f.fx<=0);
    assert.equal(f.legs.length,n);
    near(f.fy,f.legs.reduce((sum,l)=>sum+l.fy,0));
    near(f.fx,f.legs.reduce((sum,l)=>sum+l.fx,0));
    assert.equal(f.contacts,f.legs.filter(l=>l.fy>0).length);
    assert.equal(f.slip,f.legs.filter(l=>l.slip).length);
    assert.equal(f.limited,f.legs.filter(l=>l.limited).length);
    if(f.y>.16)assert.equal(f.contacts,0);
    for (const [j,l] of f.legs.entries()) {
      assert(l.peak<=torque && l.fy>=0 && Math.abs(l.fx)<=mu*l.fy+1e-9);
      if(l.fy>0) {
        const pose=model.leg(n,j,0,{...cfg,height:f.y*1000,travel:0,duty:.8});
        near(l.peak,torques(pose,l.fx,l.fy).peak);
      }
    }
  }
  count++;
}
console.log(count+' iniş senaryosu, analitik uçuş, sönümsüz yay, sekme, yük ve durma kontrolleri geçti.');
