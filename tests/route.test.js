// ARC-4 • Dünya koordinatında gerçek ayak ucu, temas ve hareket enerjisi.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose}=require('../web/rough.js');
const {toe,margin}=require('../web/route.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const base={terrain:'ridge',roughness:12,failedLeg:3,tripod:true,drive:true,paced:true,
  imu:true,autoStride:true,maxStride:36,delay:20,seed:42,noise:1,mu:.65,resilience:true,
  axis:'x',impulse:.24,online:true,reflex:true,traction:true,adaptive:true,localControl:true};
const run=extra=>simulate(4,C,{...base,...extra});
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
const physics=({route,...rest})=>rest;

// Kullanıcı ilk konumdaki ayağın üzerine engel yerleştirebilir.
// Henüz bir kalkış veya yürüyüş enerjisi yoktur.
const initial=run({route:'custom',obstacles:[{x:110,z:-118,r:25}]});
assert.equal(initial.frames.length,1);
assert.equal(initial.summary.route.hit.t,0);
assert.equal(initial.summary.route.plans.length,0);
assert.equal(initial.summary.route.walkJ,null);
assert.equal(initial.summary.route.perM,null);

// Engeller ve ekonomi kapalıyken tarama tek başına fizik sonuçlarını değiştirmemeli.
const legacy=run({cycles:1});
const clear=run({cycles:1,route:'clear',avoid:true,economy:false});
assert.equal(legacy.summary.route,undefined);
assert.deepEqual(physics(clear.summary),legacy.summary);
assert.equal(legacy.frames.length,clear.frames.length);
clear.frames.forEach((f,i)=>{
  assert.equal(f.route.mm,null);
  assert.deepEqual(physics(f),legacy.frames[i]);
});
assert.equal(clear.summary.route.nearest,null);
assert(clear.summary.route.plans.every(p=>!p.side&&!p.arc&&!p.seen));

// Aynı engel ve aynı tohum. Tek fark yanal kaçınma kararı.
const post={cycles:3,route:'post',economy:false};
const on=run({...post,avoid:true}),off=run({...post,avoid:false});
const s=on.summary,r=s.route,b=off.summary.route;
assert.deepEqual(r.posts,b.posts);
assert.equal(s.stop,null);
assert.equal(r.hit,null);
assert.equal(r.blocked,null);
assert.equal(r.plans.length,9);
assert(s.walkMinContacts>=2&&s.walkUnderTwo===0);
assert.equal(s.strides.length,3);
assert(s.strides.every(c=>c.distance>0&&c.steps.length===3));
assert(off.summary.stop&&b.hit&&!b.blocked);
assert.equal(off.frames.at(-1).t,b.hit.t);
assert(off.frames.at(-1).route.mm<=0);
assert.equal(b.perM,null);
assert(b.plans.every(p=>p.side===0&&p.arc===0));

// Tüketim arıza ve geçiş sonrasındaki gerçek sayaç farkıdır.
// Durdurulan koşuda yürünemeyen bölüm için J/m üretme.
for(const {summary,frames} of [clear,on,off]){
  const join=frames.find(f=>f.t===summary.transitionEnd),end=frames.at(-1);
  const energy=end.energy-join.energy,distance=end.x-join.x;
  assert(energy>0&&energy<end.energy);
  near(summary.route.walkJ,energy);
  near(summary.walkDistance,distance);
  if(!summary.stop)near(summary.route.perM,energy/distance);
}

const turn=r.plans.findIndex(p=>p.side!==0||p.arc!==0);
assert(turn>0&&turn<b.plans.length);
const p=r.plans[turn],lift=s.traction.steps[turn];
assert.equal(p.leg,lift.leg);
assert.equal(p.leg,b.hit.leg);
assert.equal(p.t,lift.t);
assert(p.seen>0&&p.count>1&&p.baseGap<margin&&p.gap>=margin);
assert(Math.abs(p.side)<=24&&Math.abs(p.arc)<=10);
assert(lift.at>p.t&&lift.at<b.hit.t);
assert.deepEqual(r.plans.slice(0,turn),b.plans.slice(0,turn));
near(p.baseGap,b.plans[turn].gap);

// İlk sapmanın kalkış iznine dek aynı fizik ve aynı sensör okumaları.
// İki koşunun tepe kareleri farklı olabilir, ortak IMU saatini kullan.
const prior=trial=>trial.frames.filter(f=>f.t<=lift.at&&f.t===f.imu.t);
const same=prior(off);
assert(same.length>500);
const other=prior(on);
assert.equal(same.length,other.length);
same.forEach((f,i)=>assert.deepEqual(f,other[i]));

// Haritadaki uzaklığı servo açılarından üretilen dünya iziyle bağımsız denetle.
// Çözücü iki konum arasını da taradığı için kayıtlı kareler daha uzak olabilir.
const obstacle=r.posts[b.hit.post];
const world=f=>{
  const foot=pose(4,C,f)[p.leg].foot;
  return [f.x*1000+foot[0],f.z*1000+foot[2]];
};
const gap=f=>{
  const [x,z]=world(f);
  return Math.hypot(x-obstacle.x,z-obstacle.z)-obstacle.r-toe;
};
const nearest=Math.min(...on.frames.map(gap));
assert(nearest>0&&r.nearest.mm>0&&r.nearest.mm<=nearest+1e-6);
assert(gap(off.frames.at(-1))<.1);
const landed=on.frames.find(f=>f.t>=p.t+s.swing&&f.legs[p.leg].normal>.5);
assert(landed);
const dz=world(landed)[1]-p.samples[0].z;
assert(Math.sign(dz)===Math.sign(p.side)&&Math.abs(dz)>5);
console.log('Açık yol eşliği, gerçek ayak izi, engelde duruş, kalkış izni ve yürüyüş enerjisi doğrulandı.');
