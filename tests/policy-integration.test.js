// ARC-4 • Aynı parkurda öncelik, ölçüm zamanı ve gerçek adım komutları.
'use strict';
const assert=require('node:assert/strict');
const {simulate}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const {limits}=require('../web/priority.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const base={terrain:'ridge',roughness:12,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,
  autoStride:true,maxStride:36,cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',
  impulse:.24,online:true,reflex:true,traction:true,adaptive:true,localControl:true,route:'pair',
  avoid:true,tracking:false};
const run=extra=>simulate(4,C,{...base,...extra});
const auto={power:true,priority:'auto'};
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' ≠ '+b);
for(const bad of [{power:'true'},{priority:'auto'},{...auto,route:undefined},{...auto,charge:101},
    {...auto,capacityWh:0},{...auto,startTemp:NaN},{...auto,priority:'fast'}])
  assert.throws(()=>run(bad),RangeError);

function verify({frames,summary:s}){
  assert.equal(s.stop,null);
  assert(s.walkMinContacts>=2&&s.walkUnderTwo===0&&s.route.nearest.mm>0);
  assert(s.strides.length===3&&s.strides.every(c=>c.steps.length===3&&c.distance>0));
  assert.equal(s.resilience.decisions.length,9);
  near(s.battery.usedWh*3600,s.energy);
  let j=0;
  for(const d of s.resilience.decisions){
    // Yalnız bazı fizik örnekleri kare olarak saklanır. Önceki karar dahil,
    // bu karar hariç kaydedilmiş hatalar aralığın tepesini aşamaz.
    let recorded=0;
    const start=frames[j].t;
    while(frames[j].t<d.t)recorded=Math.max(recorded,frames[j++].error/D);
    const f=frames[j],p=d.priority;
    assert.equal(f.t,d.t);
    assert(f.imu.t<=d.t);
    near(p.tilt,Math.hypot(f.imu.pitch,f.imu.roll)/D);
    near(p.temp,f.battery.temp);
    near(p.charge,f.battery.charge);
    near(p.charge,s.battery.startCharge-100*f.energy/(3600*s.battery.capacityWh));
    assert(p.error>=recorded-1e-8&&p.error<=s.maxError/D+1e-8);
    // En yüksek servo hatasının tam karesi her zaman saklanır.
    if(start<=s.errorTime&&s.errorTime<d.t)near(p.error,s.maxError/D);
    assert.equal(f.resilience.stride,d.stride);
  }
}

// Sabit denge önceliği ve batarya ölçümü eski arazi planını korumalı.
function checkLegacy(){
  const legacy=run({}),manual=run({power:true,priority:'balance'});
  verify(manual);
  assert.equal(legacy.summary.battery,undefined);
  assert(legacy.summary.resilience.decisions.every(d=>!('priority' in d)));
  const {battery,resilience,...rest}=manual.summary;
  const decisions=resilience.decisions.map(({priority,...d})=>{
    assert.equal(priority.mode,'balance');
    assert.equal(priority.reason,'manual');
    return d;
  });
  assert.deepEqual({...rest,resilience:{...resilience,decisions}},legacy.summary);
  assert.equal(manual.frames.length,legacy.frames.length);
  manual.frames.forEach(({battery,...f},i)=>assert.deepEqual(f,legacy.frames[i]));
}
checkLegacy();

// Düşük şarjlı koşu eşiği yürüyüş sırasında geçer. Karar anına kadar
// iki koşunun konumları, IMU okumaları ve servo komutları aynı kalır.
const normal=run(auto),low=run({...auto,charge:20.04});
verify(normal);
verify(low);
const a=normal.summary.resilience.decisions,b=low.summary.resilience.decisions;
const k=b.findIndex(d=>d.priority.charge<=limits.charge);
assert(k>0&&a[k].priority.mode==='pace'&&b[k].priority.mode==='economy');
assert.equal(b[k].priority.reason,'charge');
assert(b[k].stride<a[k].stride);
assert.notEqual(low.summary.walkDistance,normal.summary.walkDistance);
assert(b.slice(0,k).some(d=>d.slip&&d.priority.mode==='balance'));
assert(b.slice(0,k).every((d,i)=>d.priority.mode===a[i].priority.mode&&d.stride===a[i].stride));
const before=trial=>trial.frames.filter(f=>f.t<b[k].t&&f.imu.t===f.t)
  .map(({battery,...f})=>f);
const prior=before(low);
assert(prior.length>0);
assert.deepEqual(prior,before(normal));

// Büyük hata önceden bilinmez. Yalnızca izleyen kalkış dengeye geçer.
// Düşük şarjda daha kısa adımla bu hata eşiği aşılmıyor.
assert(low.summary.maxError/D<limits.error);
assert(b.slice(k).every(d=>d.priority.reason==='charge'));
{
  const s=normal.summary;
  const ds=s.resilience.decisions;
  const i=ds.findIndex(d=>d.t>s.errorTime);
  assert(i>0&&s.maxError/D>=limits.error);
  assert(ds[i-1].priority.error<limits.error&&ds[i-1].priority.mode!=='balance');
  assert.equal(ds[i].priority.reason,'tracking');
  assert.equal(ds[i].priority.mode,'balance');
  assert(ds.slice(i+1).some(d=>d.priority.error<limits.error));
}
console.log('Öncelik ve güç seçenekleri, eski planla uyum, ölçüm sırası ve şarja göre adım değişimi geçti.');
