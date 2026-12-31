// Aynı yürüyüşte örnekleme, denge komutu, gerçekleşen yük ve ayak hareketi.
'use strict';
const assert=require('node:assert/strict');
const C=Object.freeze(require('../examples/arc-4.json'));
const {simulate}=require('../web/rough.js');
const {create}=require('../web/feedback.js');
const {DT}=require('../web/imu.js');
const {D}=require('../web/motion.js');
const near=(a,b,tol=1e-10)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
const run=(options={},cfg=C)=>simulate(4,cfg,{terrain:'ridge',failedLeg:3,drive:true,
  tripod:true,paced:true,imu:true,autoStride:true,...options});
for(const bad of [{drive:false},{paced:false},{imu:1},{autoStride:1},{seed:-1},{noise:4},{maxStride:37}])
  assert.throws(()=>run(bad),RangeError);

// Pozitif pitch ön yükü azaltmalı, sağa yatma sağ yükü artırmalı.
// Açı sıfırken bile tek başına jiroskop düzeltme üretir.
for(const [p,r,dp,dr] of [[.001,0,0,0],[0,.001,0,0],[0,0,.01,0],[0,0,0,.01]]){
  const loop=create({noise:0,stabilize:true},24);
  loop.measure(0,p,r,dp,dr);
  const x=loop.bias([100,0,0]),z=loop.bias([0,0,100]);
  assert(p||dp?x>0&&z===0:z<0&&x===0);
  near(x,-loop.bias([-100,0,0]));
  near(z,-loop.bias([0,0,-100]));
}
const saturated=create({noise:0,stabilize:true},24);
saturated.measure(0,.5,0,0,0);
assert.equal(saturated.bias([100,0,0]),.45);
assert.equal(saturated.bias([-100,0,0]),-.45);

// Zaman damgası sensör saatine denk gelmediğinde bir önceki okuma korunmalı.
const {frames,summary:s}=run({cycles:3});
assert.equal(s.stop,null);
assert(s.strides.length===3&&s.strides.every(c=>c.steps.length===3&&c.distance>0));
assert.equal(s.initialTravel,30);
assert.equal(s.stridePlan.stride,s.stride);
assert(s.walkDistance>.03&&s.walkMinContacts>=2&&s.walkFreeTime===0);
assert(s.postTilt<8*D&&s.imu.feedback&&s.imu.peakControl===.45);
assert(s.imu.rmse<s.imu.rawRmse/3);
let count=0,err=0,raw=0,prev=-1,held;
for(const f of frames){
  const m=f.imu;
  assert(f.t>prev&&m.t<=f.t&&f.t-m.t<DT+1e-12);
  prev=f.t;
  if(f.t===m.t){
    near(m.t,count++*DT);
    err+=(m.pitch-f.pitch)**2+(m.roll-f.roll)**2;
    raw+=(m.accPitch-f.pitch)**2+(m.accRoll-f.roll)**2;
    held=m;
  }else assert.deepEqual(m,held);
  assert(f.control>=0&&f.control<=.45);
  assert(f.transfer>=0&&f.transfer<=.225+1e-12);
  if(f.contacts<2)assert.equal(f.transfer,0);
  if(!f.contacts)assert.equal(f.control,0);
  if(f.t>=s.faultTime)assert.equal(f.legs[3].fy,0);
}
assert.equal(count,3005);
assert.equal(count,s.imu.samples);
assert(frames.some(f=>f.transfer>.05));
near(Math.sqrt(err/(2*count))/D,s.imu.rmse);
near(Math.sqrt(raw/(2*count))/D,s.imu.rawRmse);
const irregular=run({delay:23,cycles:1,autoStride:false,maxStride:24});
const event=irregular.frames.find(f=>f.t===irregular.summary.detectTime);
near(event.t,1.023);
near(event.imu.t,1.020);
assert.equal(irregular.summary.initialTravel,24);
assert.equal(irregular.summary.imu.autoStride,false);
const manual=run({cycles:3,autoStride:false,maxStride:24});
assert.equal(manual.summary.stop,null);
assert(s.walkDistance>manual.summary.walkDistance);
assert(s.walkDistance>s.strides[0].distance);

// Aynı tohum, bozuk temas ve erken durma dahil aynı sonucu üretir.
// Geri besleme kapalıyken ölçüm değişse de fizik aynı kalır.
const short={faultAt:.01,delay:7,torque:.05};
const a=run(short),b=run({...short,seed:43});
assert(a.summary.stop&&a.frames.length>5);
assert.deepEqual(run(short),a);
assert.notEqual(a.summary.distance,b.summary.distance);
const off=run({...short,stabilize:false}),other=run({...short,stabilize:false,seed:43});
assert.notEqual(off.summary.imu.rmse,other.summary.imu.rmse);
assert.equal(off.summary.imu.peakControl,0);
assert(off.frames.every(f=>f.transfer===0));
assert.deepEqual(off.frames.map(({imu,...f})=>f),other.frames.map(({imu,...f})=>f));
const zero=run({},{...C,height:215});
assert(zero.summary.stop&&zero.summary.imu.samples===1&&zero.summary.imu.peakControl===0);
const standalone=run({...short,imu:false,maxStride:19});
assert(!standalone.summary.imu&&standalone.summary.initialTravel===19);
console.log('IMU ve kapalı çevrim geçti. '+count+' zaman damgası, düzensiz olaylar ve bağımsız adım seçimi doğrulandı.');
