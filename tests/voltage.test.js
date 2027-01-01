// ARC-4 • Gerilim düşümü, bağımsız eklem sınırı ve batarya enerji hesabı.
'use strict';
const assert=require('node:assert/strict');
const {create,defaults}=require('../web/power.js');
const {power}=require('../web/energy.js');
const axes=['yaw','hip','knee'];
const zero={yaw:0,hip:0,knee:0};
const near=(a,b,e=1e-9)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<e,a+' ≠ '+b);
const pack=o=>create({power:true,endurance:true,...o});
const foot=(load={},rates={})=>{
  const l={...zero,...load},r={...zero,...rates};
  return {load:l,motor:{power:power(l,r).electric,rates:r}};
};
const off={motor:null},rest=[off,off,off,off];
const loaded=[off,foot({yaw:1.5,hip:-.6,knee:.4},{yaw:1,hip:2,knee:1}),off,foot()];
const watts=loaded.reduce((a,f)=>a+(f.motor?.power??0),0);

assert.throws(()=>create({endurance:true}),RangeError);
for(const o of [{endurance:1},{sag:'true'},{thermal:null},{resistanceOhm:NaN},{resistanceOhm:1.01},
  {resistanceOhm:-1},{resistanceOhm:Infinity}])assert.throws(()=>pack(o),RangeError);

// Açık devre gerilimi ve termal eğim.
for(const [temp,scale] of [[0,1],[55,1],[70,.725],[85,.45],[120,.45]]){
  const meter=pack({startTemp:temp,sag:false});
  for(let i=0;i<4;i++)for(const a of axes)near(meter.limits(i,2)[a],scale*2);
}
const high=pack({charge:100,thermal:false});
near(high.frame().openV,12.6);
near(high.limits(0,1.2).hip,1.2);
for(const args of [[-1,1],[4,1],[1.5,1],[0,-1],[0,Infinity],[0,'1']])
  assert.throws(()=>high.limits(...args),RangeError);

// P = V·I, V = V₀ − I·R ve bir sonraki fizik adımının tork sınırı.
const meter=pack({charge:50,resistanceOhm:.25,startTemp:70});
const initial=5*3600,V0=10.8,R=.25;
const V=.5*(V0+Math.sqrt(V0*V0-4*R*watts)),I=watts/V;
near(meter.limits(1,2).yaw,2*.725*V0/12);
assert(meter.sample(0,loaded));
const first=meter.frame();
near(first.openV,V0);
near(first.voltage,V);
near(first.current,I);
near(first.current*first.voltage,watts);
near(first.openV-first.voltage,first.current*R);
near(meter.limits(1,2).yaw,2*.725*V0/12); // Henüz fizik adımı ilerlemedi.
const reused={};
assert.equal(meter.limits(1,2,reused),reused);
assert.equal(meter.advance(12,loaded),12);
const after=meter.summary();
near(after.voltageFactor,V/12);
near(after.usedWh*3600,12*watts);
near(after.lossWh*3600,12*I*I*R);
near(after.drawWh*3600,12*V0*I);
near(after.remainingWh*3600+after.drawWh*3600,initial);
near(after.charge,50*(1-after.drawWh/5));
for(const a of axes){
  const T=after.temperatures[1][a],factor=1-.55*Math.min(1,Math.max(0,(T-55)/30));
  near(meter.limits(1,2)[a],factor*2*V/12);
}
assert(after.temperatures[1].yaw>after.temperatures[1].hip);
assert(meter.limits(1,2).yaw<meter.limits(1,2).hip);
const expectedOpen=9+3.6*after.charge/100;
meter.sample(12,loaded);
assert(meter.frame().voltage<first.voltage&&meter.frame().current>first.current);
near(meter.frame().openV,expectedOpen);
near(meter.minVoltageTime,12);
near(meter.peakCurrentTime,12);
near(meter.summary().minVoltage,meter.frame().voltage);

// Gerilim etkisi kapalıyken ideal 12 V ve önceki elektrik/ısı modeli.
const legacy=create({power:true,charge:65,startTemp:70}),disabled=pack({charge:65,startTemp:70,thermal:false,sag:false});
for(let i=0;i<5;i++){
  disabled.sample(i,loaded);
  disabled.advance(1,loaded);
  legacy.advance(1,loaded);
  for(const k of Object.keys(legacy.frame()))assert.equal(disabled.frame()[k],legacy.frame()[k]);
}
near(disabled.frame().openV,12);
near(disabled.frame().voltage,12);
near(disabled.frame().lossWh,0);
near(disabled.limits(1,2).yaw,2);
assert.deepEqual(disabled.summary().temperatures,legacy.summary().temperatures);
const noR=pack({charge:0.3,resistanceOhm:0});
noR.sample(0,loaded);
near(noR.frame().voltage,9+3.6*.003);
noR.advance(1,loaded);
near(noR.frame().drawWh,noR.frame().usedWh);

// Sürenin güç talebine göre kısalması ve tam enerji bütçesi.
const small=pack({capacityWh:.001,charge:50});
small.sample(0,loaded);
const old=small.frame(),duration=1.8/(old.openV*old.current);
near(small.advance(10,loaded),duration);
assert(small.summary().depleted);
near(small.frame().drawWh*3600,1.8);
near(small.frame().usedWh*3600,duration*watts);
near(small.summary().remainingWh,0);
assert.equal(small.advance(10,loaded),0);
small.sample(duration,loaded);
near(small.frame().current,0);
near(small.frame().openV,9);
near(small.frame().voltage,9);
const empty=pack({charge:0});
empty.sample(0,loaded);
near(empty.frame().current,0);
assert(empty.summary().depleted&&empty.stop);

// Anlık talep karşılanamıyorsa fizik adımı durur, yanlış bir güç
// sağlama iddiası veya NaN ile enerji integrasyonu gerçekleşmez.
const over=pack({charge:0.01,resistanceOhm:1});
const heavy=[foot({yaw:10}),off,off,off];
over.sample(0,heavy);
assert(over.summary().overload&&over.stop&&!over.summary().depleted);
near(over.advance(10,heavy),0);
near(over.summary().drawWh,0);
near(over.summary().remainingWh,.001);
near(over.frame().voltage,over.frame().openV);
near(over.frame().current,0);
near(pack({thermal:false}).limits(1,1).yaw,.99); // %80 doluluk: tork sınırı .99 veya üstü.
console.log('Gerilim denklemi, enerji kaybı, bağımsız ısı sınırları, doğrudan tükenme ve güç kesintisi doğrulandı.');
