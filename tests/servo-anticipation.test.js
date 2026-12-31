// ARC-4 • Hedefin yavaşlamasını izlerken fiziksel servo sınırlarını koru.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/servo.js');
const {leg,D}=require('../web/motion.js');
const C=require('../examples/arc-4.json');
const start={...leg(4,0,0,C),down:false};
const near=(x,y)=>assert(Math.abs(x-y)<1e-9,x+' ≠ '+y);

// İlk 10 ms'de hedef hızı 100°/s, mafsal hızı 10°/s ve geride kalan
// açı 0,9°. İkinci 30 ms'de hedef 4°/s'ye iner. İki hızın örnek
// merkezleri 20 ms aralıklıdır. İkinci bir bacağın geçmişi karışmamalı.
function slowDown(options,down=false,reset=false){
  const {track}=create(C,{speed:100,accel:1000,...options});
  const target=degrees=>({...start,down,q2:start.q2+degrees*D});
  track(target(0),0);
  const first=track(target(1),.01);
  near(first.rates.knee/D,10);
  near(first.error/D,.9);
  const saved=structuredClone(first);
  track(leg(4,1,0,C),0);
  if(reset)assert.deepEqual(track(target(1),0).rates,first.rates);
  const second=track(target(1.12),.03);
  assert.deepEqual(first,saved);
  return second.rates.knee/D;
}
// Pozitif kök üzerinden bağımsız hız hesabı (°/s).
const expected=b=>4+Math.sqrt((.03*b)**2+2*b*.9)-.03*b;
const on={anticipate:true};
near(slowDown(on),expected(1000-(100-4)/.02*10/100));
near(slowDown({}),expected(1000));
near(slowDown({anticipate:false}),expected(1000));
near(slowDown(on,true),expected(1000));
near(slowDown(on,false,true),expected(1000));

// Hızla yön değiştiren 80 ms'lik salınımı değişen zaman adımlarıyla izle.
// Her örnekte hatayı doğrudan üç komut ve gerçekleşen açıdan yeniden ölç.
function pulse({speed,accel},intervals,anticipate){
  const {track}=create(C,{speed,accel,anticipate});
  let previous=track(start,0),peak=0,time=0;
  for(let j=0;time<.4;j++){
    const dt=intervals[j%intervals.length];
    time+=dt;
    const turn=time<.08?18*D*Math.sin(Math.PI*time/.08)**2:0;
    const goal={...start,yaw:start.yaw+turn/5,q1:start.q1+turn/2,q2:start.q2-turn};
    const current=track(goal,dt);
    let measured=0;
    for(const [axis,key] of [['yaw','yaw'],['hip','q1'],['knee','q2']]){
      const rate=current.rates[axis];
      assert(Math.abs(rate)<=speed*D+1e-12);
      assert(Math.abs(rate-previous.rates[axis])<=accel*D*dt+1e-12);
      near(current.p[key]-previous.p[key],rate*dt);
      measured=Math.max(measured,Math.abs(goal[key]-current.p[key]));
    }
    near(current.error,measured);
    peak=Math.max(peak,measured/D);
    previous=current;
  }
  near(previous.error,0);
  return peak;
}
const nominal={speed:600,accel:24000};
const baseline=pulse(nominal,[.0005],false);
const improved=pulse(nominal,[.0005],true);
assert(baseline>18&&improved<12);
for(const limits of [{speed:320,accel:6000},{speed:820,accel:36000}]){
  const peak=pulse(limits,[.0005,.00018,.00028,.00004,.00041],true);
  assert(peak>0);
}
console.log('Servo frenlemesi, örnek geçmişi, gerçek takip hatası ve mafsal sınırları doğrulandı.');
