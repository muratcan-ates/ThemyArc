// ARC-4 • Elektrik sayacı ile eşlik, eklem bazında ısınma ve tükenme anı.
'use strict';
const assert=require('node:assert/strict');
const {create,defaults}=require('../web/power.js');
const {defaults:energy}=require('../web/energy.js');
const drive=require('../web/drive.js');
const C=require('../examples/arc-4.json');
const near=(a,b,eps=1e-10)=>assert(Math.abs(a-b)<eps,a+' ≠ '+b);
const meter=options=>create({power:true,...options});
const zero={yaw:0,hip:0,knee:0};
const foot=(load={},rates={})=>({load:{...zero,...load},motor:{rates:{...zero,...rates},error:0,limited:false}});
const off={motor:null},rest=[off,off,off,off];
const motors=drive.create(C,{});
assert.equal(create(),null);
assert.equal(create({power:false}),null);
for(const invalid of [{power:1},{power:null},{charge:-1},{charge:101},{charge:NaN},
    {capacityWh:.0009},{capacityWh:1001},{capacityWh:Infinity},{startTemp:-1},{startTemp:121},
    {startTemp:'25'}])assert.throws(()=>meter(invalid),RangeError);
const fresh=meter();
assert.deepEqual(fresh.frame(),{charge:80,temp:25,leg:0,axis:'yaw',usedWh:0});
assert.equal(fresh.summary().remainingWh,8);
assert.equal(fresh.stop,null);
const before=fresh.summary();
for(const args of [[-1,rest],[NaN,rest],[Infinity,rest],[1,[]],[1,[foot(),off,off,off]],
    [1,[{motor:{power:1,rates:zero},load:{...zero,hip:Infinity}},off,off,off]]])
  assert.throws(()=>fresh.advance(...args),RangeError);
assert.deepEqual(fresh.summary(),before);

// Kalça 1 W iş üretirken diz 2 W frenler. Yüksüz bacakta yalnızca boşta kayıp vardır.
const loaded=[off,foot(),foot({yaw:.1,hip:-.5,knee:1},{hip:2,knee:2}),off];
motors.sample(loaded);
const dt=8,watts=6*energy.idle+1.26*energy.loss+1/energy.efficiency;
assert.equal(fresh.advance(dt,loaded),dt);
motors.advance(dt);
const s=fresh.summary(),e=motors.summary();
near(e.energy,dt*watts);
near(s.usedWh*3600,e.energy);
near(s.remainingWh+s.usedWh,8);
near(s.charge,80-100*s.usedWh/10);
assert.equal(s.leg,2);
assert.equal(s.axis,'knee');
assert.equal(s.peakTime,dt);
const {ambient,heatCapacity,resistance}=defaults;
const decay=Math.exp(-dt/(heatCapacity*resistance));
const expected=w=>ambient+w*resistance*(1-decay);
near(s.temperatures[0].yaw,ambient);
near(s.temperatures[1].hip,expected(energy.idle));
near(s.temperatures[2].yaw,expected(energy.idle+.01*energy.loss));
near(s.temperatures[2].hip,expected(energy.idle+.25*energy.loss+1/energy.efficiency-1));
near(s.temperatures[2].knee,expected(energy.idle+energy.loss+2));
near(s.temp,s.temperatures[2].knee);
// Toplam ısı, elektrik tüketimi eksi dışarı verilen net mekanik iştir.
const heat=s.temperatures.flatMap(Object.values).reduce((sum,t)=>sum+t-ambient,0);
near(dt*heat/(resistance*(1-decay)),e.energy-e.work+e.braking);

// Aynı sabit yükte aralığı 8192 parçaya bölmek sonucu değiştirmemeli.
const split=meter();
for(let i=0;i<8192;i++)split.advance(dt/8192,loaded);
near(split.frame().temp,s.temp);
near(split.frame().usedWh,s.usedWh);
assert.equal(split.frame().leg,s.leg);
assert.equal(split.frame().axis,s.axis);
// Destek kesilince o bacağın ısısı azalır, önceki tepe kaybolmaz.
fresh.advance(dt,rest);
const cool=fresh.summary();
near(cool.temp,ambient+(s.temp-ambient)*decay);
assert.equal(cool.usedWh,s.usedWh);
assert.equal(cool.peakTemp,s.temp);
assert.equal(cool.peakLeg,2);
assert.equal(cool.peakAxis,'knee');
assert.equal(cool.peakTime,dt);
cool.temperatures[2].knee=0;
near(fresh.summary().temperatures[2].knee,cool.temp);
const warm=meter({startTemp:75});
warm.advance(dt,rest);
near(warm.frame().temp,ambient+50*decay);
assert.equal(warm.summary().peakTime,0);

// 0,9 J kalmışsa yalnızca bu enerjinin yettiği süre boyunca ilerle.
const pack=meter({capacityWh:.001,charge:25}),idle=[off,off,off,foot()];
const act=drive.create(C,{});
act.sample(idle);
act.advance(pack.advance(1,idle));
const last=pack.advance(9,idle);
near(1+last,.9/(3*energy.idle));
act.advance(last);
near(act.summary().energy,.9);
near(pack.frame().usedWh*3600,act.summary().energy);
assert(pack.stop&&pack.summary().depleted);
assert.equal(pack.frame().charge,0);
assert.equal(pack.summary().remainingWh,0);
const final=pack.summary();
assert.equal(pack.advance(1,loaded),0);
assert.deepEqual(pack.summary(),final);
const empty=meter({charge:0});
assert(empty.stop&&empty.summary().depleted);
assert.equal(empty.advance(dt,idle),0);
assert.equal(empty.frame().usedWh,0);
assert.equal(empty.frame().charge,0);

// Gövde, motor ve batarya saatleri tam tükenme anında birlikte durur.
const {simulate}=require('../web/rough.js');
const run=charge=>simulate(4,C,{drive:true,tripod:true,paced:true,failedLeg:0,
  power:true,charge,capacityWh:.001});
assert.throws(()=>simulate(4,C,{power:true}),RangeError);
const stopped=run(0);
assert.equal(stopped.frames.length,1);
assert.equal(stopped.frames[0].t,0);
assert.equal(stopped.summary.energy,0);
assert(stopped.summary.stop&&stopped.summary.battery.depleted);
const {frames,summary}=run(10);
assert(summary.stop&&summary.battery.depleted);
assert.equal(summary.battery.remainingWh,0);
near(summary.energy,.36);
near(frames.at(-1).energy,summary.energy);
assert(frames.length>1&&frames.at(-1).t<summary.faultTime);
for(const [i,f] of frames.entries()){
  near(f.battery.usedWh*3600,f.energy);
  assert(f.battery.charge>=0&&f.battery.charge<=10);
  if(i)assert(f.t>frames[i-1].t&&f.battery.charge<=frames[i-1].battery.charge);
}
console.log('Batarya, 12 eklemde ısı dengesi, 8192 alt adım, soğuma ve tükenme doğrulandı.');
