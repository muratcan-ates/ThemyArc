// Node 18+ • İtiş sırasında sabit ayaklar, enerjinin paylaşımı ve inişle süreklilik.
const assert=require('node:assert/strict');
const push=require('../web/push.js');
const landing=require('../web/landing.js');
const {defaults}=require('../web/walk.js');
const {torques}=require('../web/loads.js');
const C=Object.freeze(require('../examples/arc-8.json'));
const near=(a,b,eps=1e-9)=>assert(Math.abs(a-b)<=eps,a+' ≠ '+b);
const base=Object.freeze({...defaults,energy:1,angle:45,compression:30});
let runs=0, launches=0;

function verify(n,input={}) {
  runs++;
  const options={...base,...input};
  const {mass,gravity,compression,energy,torque,mu,angle}=options;
  const {summary:s,frames}=push.simulate(n,C,options);
  for (const [k,v] of Object.entries(s)) {
    if (k.endsWith('Bound')) assert.equal(typeof v,'boolean');
    else if (k!=='stop') assert(Number.isFinite(v),k);
  }
  assert(!(s.reachBound && s.frictionBound));
  const start=frames[0], end=frames.at(-1);
  near(start.t,0);
  near(start.x,0);
  near(start.y,(C.height-compression)/1000);
  near(start.vx,0);
  near(start.vy,0);
  near(s.distance,end.x);
  near(s.maxForce,Math.max(...frames.map(f=>f.fy)));
  near(s.maxTorque,Math.max(...frames.map(f=>f.peak)));
  near(s.maxForce,frames.find(f=>f.t===s.peakTime).fy);
  near(s.minHeight,Math.min(...frames.map(f=>f.y)));
  near(s.maxHeight,Math.max(...frames.map(f=>f.y)));
  assert(s.limitTime>=0 && s.limitTime<=end.t+1e-9);
  assert(s.slipTime>=0 && s.slipTime<=end.t+1e-9);
  if (!s.takeoffTime) {
    assert(s.stop && !s.reachBound && !s.frictionBound && !s.torqueBound);
    assert.equal(frames.length,1);
    near(s.takeoffEnergy,0);
    near(s.airtime,0);
    near(s.work,0);
    near(s.maxForce,0);
    return s;
  }
  launches++;
  const launch=frames.find(f=>f.t===s.takeoffTime);
  const hit=frames.find(f=>f.t===s.impactTime);
  assert.equal(launch.stage,'flight');
  assert.equal(hit.stage,'landing');
  assert(s.takeoffEnergy>0 && s.work<=energy+1e-9);
  assert(s.takeoffAngle>=angle-1e-9 && s.takeoffAngle<=90);
  assert(s.takeoffX>=0 && s.takeoffX<=.05+1e-9);
  near(s.work,s.takeoffEnergy+mass*gravity*compression/1000);
  if (!s.torqueBound) near(s.work,energy);
  if (s.reachBound) near(s.takeoffX,.05);
  if (!s.reachBound && !s.frictionBound) near(s.takeoffAngle,angle);
  near(s.work,start.fx*launch.x+start.fy*(launch.y-start.y));
  near(s.takeoffEnergy,.5*mass*(launch.vx**2+launch.vy**2));
  near(s.takeoffAngle,Math.atan2(launch.vy,launch.vx)*180/Math.PI);
  near(launch.x,s.takeoffX);
  near(launch.y,C.height/1000);
  near(hit.x,s.impactX);
  near(hit.y,launch.y);
  near(hit.vx,launch.vx);
  near(hit.vy,-launch.vy);
  near(s.impactSpeed,launch.vy);
  near(s.impactTime,s.takeoffTime+s.airtime);
  near(s.impactX,s.takeoffX+s.range);
  near(s.range,launch.vx*s.airtime);
  near(s.airtime,2*launch.vy/gravity);
  near(s.maxCompression,launch.y-Math.min(...frames.filter(f=>f.stage==='landing').map(f=>f.y)));
  near(s.maxPushForce,frames.find(f=>f.t===s.pushPeakTime).fy);
  if (!s.stop) near(end.t,s.impactTime+1.2);

  const planted=push.pose(n,C,start);
  for (const [i,f] of frames.entries()) {
    if (i) assert(f.t>frames[i-1].t);
    const legs=push.pose(n,C,f);
    assert.equal(legs.length,n);
    for (const key of ['fx','fy']) near(f[key],f.legs.reduce((sum,l)=>sum+l[key],0));
    for (const key of ['slip','limited']) assert.equal(f[key],f.legs.filter(l=>l[key]).length);
    assert.equal(f.contacts,f.legs.filter(l=>l.fy>0).length);
    near(f.peak,Math.max(...f.legs.map(l=>l.peak)));
    for (const [j,p] of legs.entries()) {
      const l=f.legs[j];
      assert(p.valid && p.knee[1]>=-.001);
      near(p.hip[1],1000*f.y);
      near(p.foot[1],Math.max(0,1000*f.y-C.height));
      assert(l.fy>=0 && Math.abs(l.fx)<=mu*l.fy+1e-9 && l.peak<=torque);
      near(l.peak,torques(p,l.fx,l.fy).peak);
      if (f.t<=s.takeoffTime) {
        near(1000*f.x+p.foot[0],planted[j].foot[0]);
        near(p.foot[2],planted[j].foot[2]);
      }
    }
    if (f.t<s.takeoffTime) {
      assert.equal(f.stage,'push');
      assert.equal(f.contacts,n);
      near(f.fy,s.maxPushForce);
      near(f.vx,f.fx*f.t/mass);
      near(f.vy,(f.fy/mass-gravity)*f.t);
      near(f.x,.5*f.t*f.vx);
      near(f.y,start.y+.5*f.t*f.vy);
    } else if (f.t<s.impactTime) {
      assert.equal(f.stage,'flight');
      assert.equal(f.contacts,0);
      near(.5*mass*(f.vx**2+f.vy**2)+mass*gravity*(f.y-launch.y),s.takeoffEnergy);
    } else assert.equal(f.stage,'landing');
  }
  return s;
}

const normal=verify(8);
assert.equal(normal.stop,null);
near(normal.takeoffEnergy,.7057);
near(normal.takeoffAngle,45);
near(normal.range,2*.7057/base.gravity);
near(normal.work,1);
const run=push.simulate(8,C);
assert.deepEqual(run,push.simulate(8,{...C,gait:'wave',lift:55,travel:10},base));
const reference=landing.simulate(8,C,{energy:normal.takeoffEnergy,angle:normal.takeoffAngle});
assert.deepEqual(run.frames.filter(f=>f.stage!=='push'),reference.frames.map(f=>({
  ...f,x:f.x+normal.takeoffX,t:f.t+normal.takeoffTime,stage:f.t<normal.airtime?'flight':'landing'
})));
near(verify(8,{mu:0}).distance,0);
near(verify(8,{angle:90}).distance,0);
assert(!normal.torqueBound && !normal.reachBound && !normal.frictionBound);
assert(verify(8,{angle:5}).reachBound);
const icy=verify(8,{angle:5,mu:.1});
assert(icy.frictionBound && !icy.reachBound && icy.takeoffAngle>80);
const weak=verify(8,{torque:.2});
assert(weak.torqueBound && weak.takeoffEnergy<normal.takeoffEnergy);
assert.match(verify(8,{torque:.05}).stop,/Tork/);
assert.match(verify(8,{energy:0}).stop,/bütçe/);
assert.match(verify(8,{energy:base.gravity*.03}).stop,/bütçe/);
assert.match(push.simulate(4,{...C,height:205}).summary.stop,/erişim/);
assert.match(push.simulate(1,{...C,height:145,upper:145,lower:85},{angle:90,compression:60}).summary.stop,/diz/);
for (const input of [{mass:0},{gravity:NaN},{torque:-1},{mu:1.3},{angle:91},{energy:9},
                    {compression:4},{compression:61},{compression:NaN},{stiffness:0},{damping:-1}])
  assert.throws(()=>push.simulate(8,C,input),RangeError);
assert.throws(()=>push.simulate(0,C),RangeError);
assert.throws(()=>push.simulate(1,{...C,upper:NaN}),RangeError);

for (const n of [1,2,4,8])
for (const mass of [.5,5])
for (const gravity of [1.62,12])
for (const [mu,torque,energy,angle,compression] of [
  [0,4,8,0,60],[1.2,4,8,90,5],[.65,1.2,1,45,30],[.2,4,8,5,5],[0,.05,.05,85,60]
]) verify(n,{mass,gravity,mu,torque,energy,angle,compression});
assert(launches>40);
console.log(runs+' itiş senaryosu, '+launches+' kalkış, enerji, sabit ayak, tork ve iniş geçişi doğrulandı.');
