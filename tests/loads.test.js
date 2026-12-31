// JᵀF için bağımsız sanal iş testi. Konumu ters kinematik çözücüsündeki
// eksen ve mafsal koordinatlarını kullanmadan doğrudan açılardan hesaplar.
const assert = require('node:assert/strict');
const {leg} = require('../web/motion.js');
const {torques} = require('../web/loads.js');
const defaults = require('../examples/arc-1.json');
let worst = 0, checked = 0;

function near(a, b, tolerance=1e-8) {
  assert(Math.abs(a-b)<tolerance, a+' ile '+b+' uyuşmuyor.');
}

function position(n, i, cfg, q1, q2, yaw) {
  const row = Math.floor(i / 2);
  const theta = n===4 ? 38*(1-2*row) : 57*(1-2*row/3);
  const axisX = n<4 ? 1 : Math.sin(theta*Math.PI/180 + yaw);
  const axisZ = n<4 ? 0 : (i%2 ? 1 : -1)*Math.cos(theta*Math.PI/180 + yaw);
  const radius = (n<4 ? 0 : 28) + cfg.upper*Math.sin(q1) + cfg.lower*Math.sin(q1+q2);
  return [
    axisX*radius/1000,
    (cfg.height - cfg.upper*Math.cos(q1) - cfg.lower*Math.cos(q1+q2))/1000,
    axisZ*radius/1000
  ];
}

const h = 1e-5;
for (const n of [1,2,4,8])
for (const gait of (n<4 ? ['paired'] : ['paired','wave']))
for (const dimensions of [{}, {upper:125,lower:90,travel:80,lift:55,height:150}])
for (let i=0; i<n; i++)
for (let j=0; j<=100; j++) {
  const cfg = {...defaults,...dimensions,gait,count:n};
  const s = leg(n,i,j/100,cfg);
  assert(s.valid);
  const angles=[s.q1,s.q2,s.yaw];
  const [x,y,z] = position(n,i,cfg,...angles);
  near(x, (s.foot[0]-s.mount[0])/1000);
  near(y, s.foot[1]/1000);
  near(z, (s.foot[2]-s.mount[2])/1000);
  for (const [fx,fy,fz] of [[0,0],[-5,0],[0,9.81],[7.25,19.625],[0,0,4],[-3.1,7,-5.7]]) {
    const m = torques(s,fx,fy,fz);
    const virtualWork = (k,delta) => {
      const q=angles.slice();
      q[k]+=delta;
      const [x,y,z]=position(n,i,cfg,...q);
      return x*fx+y*fy+z*(fz??0);
    };
    for (const [k,key] of ['hip','knee','yaw'].entries()) {
      const reference=(virtualWork(k,h)-virtualWork(k,-h))/(2*h);
      near(m[key],reference);
      worst=Math.max(worst,Math.abs(m[key]-reference));
      checked++;
    }
    near(m.peak, Math.max(Math.abs(m.hip),Math.abs(m.knee),Math.abs(m.yaw)));
  }
}

const mid = leg(1,0,.3,defaults);
near(torques(mid,0,9.81).knee,.5886);
near(torques(mid,0,9.81).hip,0);
near(torques(mid,5,0).hip,.8);
near(torques(mid,5,0).yaw,0);
assert.throws(()=>torques(leg(1,0,0,{...defaults,height:215}),0,1),RangeError);
for (const f of [undefined,'10',NaN,Infinity,-Infinity]) {
  assert.throws(()=>torques(mid,f,0),RangeError);
  assert.throws(()=>torques(mid,0,f),RangeError);
  if (f!==undefined) assert.throws(()=>torques(mid,0,0,f),RangeError);
}
console.log(checked + ' eklem momenti sonlu farkla doğrulandı. En büyük fark ' +
            worst.toExponential(3) + ' N·m.');
