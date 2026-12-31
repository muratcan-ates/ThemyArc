// ARC-4 • IMU ölçüm geometrisi, nedensel filtre ve tekrarlanabilir gürültü.
'use strict';
const assert=require('node:assert/strict');
const {create,defaults,DT}=require('../web/imu.js');
const near=(a,b,tol=1e-12)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
assert.equal(DT,1/200);

// Birlikte dönen iki eksen. Kusursuz sensörde gövde eksenlerindeki açısal
// hızdan geri kazanılan pitch hızı roll ile küçülmemeli.
const clean=create({seed:0,noise:0}),other=create({seed:0xffffffff,noise:0});
for(let i=0;i<=400;i++){
  const t=i*DT,p=-.3+.27*t,r=.45-.39*t;
  const m=clean.sample(t,p,r,.27,-.39);
  assert.deepEqual(m,other.sample(t,p,r,.27,-.39));
  near(m.t,t);
  for(const k of ['pitch','accPitch'])near(m[k],p);
  for(const k of ['roll','accRoll'])near(m[k],r);
  for(const k of ['gyroPitch','pitchRate'])near(m[k],.27);
  for(const k of ['gyroRoll','rollRate'])near(m[k],-.39);
}

// İvmeölçer ani bir sıçrama görür, jiroskop dönüş görmez. Tahmin doğrudan
// gövde açısına geçemez. Dönen kareyi değiştirmek filtreye geri yazmamalı.
const sensor=create({noise:0});
const old=sensor.sample(0,0,0,0,0);
old.pitch=1;old.roll=1;old.gyroPitch=2;
const m=sensor.sample(DT,.2,-.1,0,0),a=1-Math.exp(-DT/.080);
near(m.accPitch,.2);near(m.accRoll,-.1);
near(m.pitch,.2*a);near(m.roll,-.1*a);
near(old.pitch,1);

// İç içe çalışan koşular aynı tohumla birebir eşleşir. Bir başkasının
// ölçümleri ya da başarısız bir çağrı rastgele diziyi ilerletmemeli.
const one=create(),two=create(defaults),third=create({seed:0});
for(let i=0;i<50;i++){
  const t=i*DT,first=one.sample(t,0,0,0,0);
  assert.notEqual(first.accPitch,third.sample(t,0,0,0,0).accPitch);
  assert.throws(()=>two.sample(t,NaN,0,0,0),RangeError);
  assert.deepEqual(first,two.sample(t,0,0,0,0));
}

// Sabit gövdede her iki eksenin ham standart sapması ve filtreli RMS.
const still=create({seed:17}),high=create({seed:17,noise:3});
const samples=Array.from({length:4000},(_,i)=>{
  const args=[i*DT,0,0,0,0],low=still.sample(...args),loud=high.sample(...args);
  near(loud.gyroRoll,3*low.gyroRoll);
  return low;
});
const mean=f=>samples.reduce((s,m)=>s+f(m),0)/samples.length;
const rms=k=>Math.sqrt(mean(m=>m[k]**2));
function sigma(k){
  const avg=mean(m=>m[k]);
  return Math.sqrt(mean(m=>(m[k]-avg)**2));
}
for(const [tilt,rate,acc,gyro] of [['pitch','pitchRate','accPitch','gyroPitch'],['roll','rollRate','accRoll','gyroRoll']]){
  near(sigma(acc),.0015,.0001);
  near(sigma(gyro)*180/Math.PI,.12,.008);
  assert(rms(tilt)<.35*rms(acc));
  assert(rms(rate)<.85*rms(gyro));
}

for(const seed of [-1,.1,4294967296,NaN,Infinity,'5',null])
  assert.throws(()=>create({seed}),RangeError);
for(const noise of [-1,3.001,NaN,Infinity,'0',null])
  assert.throws(()=>create({noise}),RangeError);
for(const t of [-1,0,DT,DT+.0001,DT*3,Infinity,NaN])
  assert.throws(()=>sensor.sample(t,0,0,0,0),RangeError);
for(let i=1;i<5;i++){
  const args=[DT*2,0,0,0,0];
  args[i]=Infinity;
  assert.throws(()=>sensor.sample(...args),RangeError);
}
sensor.sample(DT*2,0,0,0,0);
console.log('ARC-4 • 200 Hz IMU, iki eksen, tohum ve 4000 örnekte gürültü ile süzme doğrulandı.');
