// ARC-4 • Öngörü yalnız geçmiş ve mevcut yük örneklerini kullanır.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/predictive.js');
const params={mass:1,gravity:9.81,cycles:3,predictiveMax:7,predictiveGain:.5,predictiveLookahead:.42,predictiveCushion:.16};
const gait={order:[0,1,2],swing:.09};
const start=3.02,period=4;
const make=opts=>create({...params,...opts},gait,start,period);
function feet(load1=2,load2=3){
  return [
    {rx:.08,rz:-.09,normal:3,actualNormal:3,clearance:-.001,target:{}},
    {rx:.096,rz:.123,normal:load1,actualNormal:load1,clearance:-.001,target:{}},
    {rx:-.134,rz:-.039,normal:load2,actualNormal:load2,clearance:-.001,target:{}},
    {rx:0,rz:0,normal:0,actualNormal:0,clearance:null,target:{disabled:true}}
  ];
}
const body={vx:.021,vz:.030},zero=()=>({x:0,z:0,vx:0,vz:0});
const vec=w=>[w.x,w.z,w.vx,w.vz];
for(const opts of [{predictiveGain:NaN},{predictiveMax:-1},{predictiveLookahead:2},{predictiveCushion:.26}])
  assert.throws(()=>make(opts),RangeError);
const p=make();
p.observe(0,body,feet());
assert.deepEqual(vec(p.transfer(0,zero())),[0,0,0,0]);
for(let k=0;k<=80;k++){
  const t=start-.40+k*.005;
  p.observe(t,body,feet(2-k*.015));
  const frame=p.frame(),offset=p.transfer(t,zero());
  assert(Math.hypot(offset.x,offset.z)<=params.predictiveMax+1e-8);
  assert(Math.abs(frame.correctionX+offset.x)<1e-10);
  assert(Math.abs(frame.correctionZ+offset.z)<1e-10);
  assert.deepEqual(frame.anchors,[1,2]);
  assert.equal(frame.nextLeg,0);
  assert(frame.predictedMinLoad>=0);
}
assert.equal(p.frame().risk,true);
assert(p.frame().predictedMinLoad<1.0);
assert(p.frame().correctionX<0&&p.frame().correctionZ>0);
assert(p.summary().maxShiftMM>0&&p.summary().maxShiftMM<=params.predictiveMax+1e-8);
assert.equal(p.summary().riskSteps,1);
assert(p.frame().liftFactor<1&&p.frame().liftFactor>=1-params.predictiveCushion);
// Komutun hedefi güncellense de o andaki konum ve hız değişmemeli.
const before=p.transfer(start+.006,zero()),factor=p.frame().liftFactor;
p.observe(start+.006,{vx:-.05,vz:.02},feet(0,4));
const after=p.transfer(start+.006,zero());
for(const k of ['x','z','vx','vz'])assert(Math.abs(before[k]-after[k])<1e-8);
assert.equal(p.frame().liftFactor,factor); // Havada değişmez.
// İleri zaman türevi, fizik çözücünün aldığı hız ile eşleşmeli.
const d=1e-6;
const a=p.transfer(start+.026-d,zero()),m=p.transfer(start+.026,zero()),b=p.transfer(start+.026+d,zero());
assert(Math.abs((b.x-a.x)/(2*d)-m.vx)<1e-5);
assert(Math.abs((b.z-a.z)/(2*d)-m.vz)<1e-5);
// İleri ana ait hareket, daha önceki komutu değiştirmez.
const replay=make();
replay.observe(0,body,feet());
for(let k=0;k<=80;k++)replay.observe(start-.40+k*.005,body,feet(2-k*.015));
assert.deepEqual(vec(replay.transfer(start+.006,zero())),vec(before));
const off=make({predictiveGain:0,predictiveCushion:0});
for(let k=0;k<160;k++){
  const t=start-.4+k*.005;off.observe(t,body,feet());
  assert.deepEqual(vec(off.transfer(t,zero())),[0,0,0,0]);
  assert.equal(off.frame().liftFactor,1);
}
// Aynı doğrultudaki iki destek için mevcut yürüyüş planını koru.
const aligned=make();
for(let k=0;k<=80;k++){
  const observations=feet(.15,3);observations[1].rz=observations[2].rz;
  const t=start-.40+k*.005;
  aligned.observe(t,body,observations);
  assert.equal(aligned.frame().geometryFactor,0);
  assert.equal(aligned.frame().liftFactor,1);
  assert.equal(aligned.frame().correcting,false);
  assert(aligned.frame().risk);
  assert.deepEqual(vec(aligned.transfer(t,zero())),[0,0,0,0]);
}
assert.equal(aligned.summary().interventions,0);
assert.equal(aligned.summary().correctedSteps,0);
assert.equal(aligned.summary().riskSteps,1);
assert(p.summary().interventions>0&&p.summary().correctedSteps===1);
console.log('İki destek tahmini, geçmiş yük, öteleme sınırı, iniş hazırlığı ve konum/hız sürekliliği geçti.');
