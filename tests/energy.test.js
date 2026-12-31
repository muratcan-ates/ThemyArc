'use strict';
const assert = require('node:assert/strict');
const {power, defaults} = require('../web/energy.js');
const {leg} = require('../web/motion.js');
const {torques} = require('../web/loads.js');
const C = require('../examples/arc-4.json');
const zero = Object.freeze({yaw:0, hip:0, knee:0});
const idle = 3 * defaults.idle;

function near(a, b, tol=1e-12) {
  assert(Math.abs(a-b) < tol, a+' ile '+b+' uyuşmuyor.');
}

// Havada tork yoktur. Duran eklemde yükü tutmak ise elektrik tüketir.
const rates = Object.freeze({yaw:2, hip:3, knee:-1});
assert.deepEqual(power(zero,rates), {mechanical:0, braking:0, electric:idle});
const load = Object.freeze({yaw:-.5, hip:1, knee:.25, peak:1});
const hold = power(load,zero);
assert.equal(hold.mechanical, 0);
assert.equal(hold.braking, 0);
near(hold.electric,idle+1.3125*defaults.loss);
near(power({...zero,yaw:-1},zero).electric-idle,
     4*(power({...zero,yaw:.5},zero).electric-idle));

// Kalça frenlerken diğer iki motor iş yapar. Güçler ayrı toplanır.
const p = power(load,rates);
near(p.mechanical,1.25);
near(p.braking,3);
near(p.electric,hold.electric+1.25/defaults.efficiency);
const reverse = power(load,{yaw:-2,hip:-3,knee:1});
near(reverse.mechanical,p.braking);
near(reverse.braking,p.mechanical);
near(power({...zero,hip:1},rates).electric,idle+defaults.loss);

// Dış yükün ayak ucunda yaptığı iş, motorların net işinin tersidir.
// Hızı bağımsız olarak, adımın iki komşu konumundan hesapla.
let samples=0;
const h=1e-6, dt=2*h*C.period, F=[-2.5,5.5,1.7];
for (let i=0;i<4;i++) for (let j=0;j<100;j++) {
  const t=(j+.5)/100;
  const a=leg(4,i,t-h,C), b=leg(4,i,t+h,C), s=leg(4,i,t,C);
  const q=power(torques(s,...F),{
    yaw:(b.yaw-a.yaw)/dt, hip:(b.q1-a.q1)/dt, knee:(b.q2-a.q2)/dt
  });
  const external=F.reduce((w,f,k)=>w+f*(b.foot[k]-a.foot[k])*.001/dt,0);
  near(q.mechanical-q.braking,-external,1e-8);
  assert(q.electric>=idle+q.mechanical && q.braking>=0 && q.mechanical>=0);
  samples++;
}
for(const bad of [null,{},...['yaw','hip','knee'].flatMap(k=>
  [undefined,null,'0',Infinity,-Infinity,NaN].map(v=>({...zero,[k]:v})))]) {
  assert.throws(()=>power(bad,zero),RangeError);
  assert.throws(()=>power(zero,bad),RangeError);
}
assert.throws(()=>power({...zero,yaw:1e250},rates),RangeError);
console.log('ARC-4 • boşta tüketim, tutma, frenleme ve '+samples+' pozda mekanik güç doğrulandı.');
