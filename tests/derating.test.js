// ARC-4 • Gerçek temas kuvvetleri, gerilim ve ısı kaynaklı eklem sınırları.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose}=require('../web/rough.js');
const {torques}=require('../web/loads.js');
const {rotation}=require('../web/ground.js');
const C=require('../examples/arc-4.json');
const near=(a,b,e=1e-8)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<e,a+' ≠ '+b);
const axes=['yaw','hip','knee'];
const base={terrain:'flat',roughness:0,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:1,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',avoid:true,power:true,capacityWh:10,
  tracking:true,priority:'auto',charge:80,startTemp:80,torque:1.05};
const run=o=>simulate(4,C,{...base,...o});
const legacy=run({}),ideal=run({endurance:true,thermal:false,sag:false}),
  warm=run({endurance:true,thermal:true,sag:false}),
  real=run({endurance:true,thermal:true,sag:true});
const startJ=base.capacityWh*3600*base.charge/100;
const zero=ideal.summary,hot=warm.summary,s=real.summary;
for(const v of [legacy,ideal,warm,real]){
  const {summary:s,frames}=v;
  assert(!s.stop);
  assert(s.strides.length===1&&s.strides[0].steps.length===3);
  near(frames.at(-1).t,s.transitionEnd+C.period);
}
for(const r of [ideal,warm,real]){
  const {summary:s,frames}=r,b=s.battery;
  let prev;
  for(const f of frames){
    const v=f.battery,p=pose(4,C,f),{local}=rotation(f.pitch,f.roll);
    if(prev){
      assert(f.t>prev.t);
      assert(v.drawWh>=prev.battery.drawWh);
    }
    near(f.energy,v.usedWh*3600);
    near(v.usedWh+v.lossWh,v.drawWh);
    near(v.drawWh*3600+base.capacityWh*36*v.charge,startJ);
    near(v.voltage*v.current,f.power);
    near(v.openV-v.voltage,v.current*(b.sag?b.resistanceOhm:0));
    assert(v.openV>=v.voltage);
    for(const [i,l] of f.legs.entries()){
      if(l.disabled){
        assert.equal(l.caps,undefined);
        assert.equal(l.fy,0);
        continue;
      }
      for(const key of ['hip','knee','mount','foot']){
        const [x,y,z]=p[i][key];
        p[i][key]=local([x,y-f.y*1000,z]);
      }
      const load=torques(p[i],...local([l.fx,l.fy,l.fz]));
      near(l.peak,load.peak);
      for(const k of axes){
        near(l.load[k],load[k]);
        assert(Math.abs(l.load[k])<=l.caps[k]+1e-9);
        assert(l.caps[k]<=base.torque+1e-12&&l.caps[k]>0);
      }
    }
    prev=f;
  }
  const voltage=frames.find(f=>f.t===b.minVoltageTime);
  const current=frames.find(f=>f.t===b.peakCurrentTime);
  const weakest=frames.find(f=>f.t===s.minLimitTime);
  assert(voltage&&current&&weakest);
  near(voltage.battery.voltage,b.minVoltage);
  near(current.battery.current,b.peakCurrent);
  near(weakest.legs[s.lowLeg].caps[s.lowAxis],s.minLimit);
  near(b.drawWh*3600+s.battery.remainingWh*3600,startJ);
}
for(const key of ['energy','distance','walkDistance','drift','limitTime','maxTilt','walkUnderTwo'])
  near(legacy.summary[key],zero[key]);
assert.deepEqual(legacy.summary.battery.temperatures,zero.battery.temperatures);
const byTime=new Map(ideal.frames.map(f=>[f.t,f]));
let matched=0;
for(const f of legacy.frames){
  const g=byTime.get(f.t);
  if(!g||g.regular===false)continue;
  for(const k of ['x','y','z','vx','vy','vz','pitch','roll','fx','fy','fz','peak','power','energy'])near(f[k],g[k]);
  matched++;
}
assert(matched>100);
for(const a of axes)near(ideal.frames[0].legs[0].caps[a],base.torque);
assert(hot.minLimit<zero.minLimit&&s.minLimit<hot.minLimit);
assert(hot.maxTorque<zero.maxTorque&&s.maxTorque<hot.maxTorque);
assert(hot.limitTime>zero.limitTime&&s.limitTime>hot.limitTime);
near(zero.battery.lossWh,0);
near(hot.battery.lossWh,0);
assert(s.battery.lossWh>0&&s.battery.minVoltage<hot.battery.minVoltage);
console.log('Isı ve gerilim sınırları, temas torkları ve enerji eşliği doğrulandı. Tepe torklar (N·m):',
  ...[zero,hot,s].map(r=>r.maxTorque.toFixed(5)));
