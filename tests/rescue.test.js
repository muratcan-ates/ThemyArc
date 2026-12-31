// Kurtarma adımı yalnız yük, ölçülen açıklık ve salınım takvimini kullanır.
'use strict';
const assert=require('node:assert/strict');
const {create,limits}=require('../web/rescue.js');
const controller=()=>create([0,2,1],3,4,.09);
const load=()=>({normal:1,actualNormal:1,clearance:-.002});
const unloaded=(gap=.007)=>({normal:0,actualNormal:9,clearance:gap});
const feet=(a=load(),b=load())=>[a,b,load(),unloaded()];
const near=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,a+' ≠ '+b);
function prime(c,t=4.8){
  c.observe(t,feet());
  c.observe(t+.015,feet());
}
function start(c,gap=.007){
  prime(c);
  const air=feet(unloaded(gap));
  c.observe(4.82,air);
  assert.equal(c.offset(4.8205,0),null);
  assert.equal(c.frame().stage,'idle');
  c.observe(4.821,air);
  assert.equal(c.frame().stage,'searching');
}
for(const [at,f] of [
  [3.005,feet(unloaded())], // planlı salınım
  [4.8,feet(unloaded(0))], // zemin ayrılması yok
  [4.8,feet(unloaded(),unloaded())], // iki destek yok
  [4.8,feet(load(),{...load(),actualNormal:0})] // gerçek dik yük sıfır ama açıklık yok
]){
  const c=controller();
  prime(c,at);
  c.observe(at+.02,f);
  c.observe(at+.025,f);
  assert.equal(c.summary().events.length,0);
}
// Arama adayı beklerken diğer desteklerden biri de kesilebilir.
const lostSupport=controller();
prime(lostSupport);
lostSupport.observe(4.82,feet(unloaded()));
lostSupport.observe(4.821,feet(unloaded(),unloaded()));
assert.equal(lostSupport.summary().events.length,0);
// Zayıf temas güçlenene kadar komut verme. İki yükü 1 ms yeniden doğrula.
const weak=feet(unloaded(),{...load(),actualNormal:.41});
for(const wait of [.004,.014]){
  const c=controller();
  prime(c);
  c.observe(4.820,weak);
  c.observe(4.822,weak);
  c.observe(4.820+wait,feet(unloaded()));
  c.observe(4.8205+wait,feet(unloaded()));
  assert.equal(c.frame().stage,'idle');
  c.observe(4.821+wait,feet(unloaded()));
  assert.equal(c.frame().stage,wait<limits.wait?'searching':'idle');
}
const jitter=controller();
prime(jitter);
jitter.observe(4.82,feet(unloaded()));
jitter.observe(4.8205,feet());
jitter.observe(4.822,feet());
assert.equal(jitter.summary().events.length,0);
const active=controller();
start(active,.0072);
const ev=active.summary().events[0];
near(ev.lostAt,4.82);
near(ev.detectedAt,4.821);
near(ev.y,-9);
assert.equal(ev.leg,0);
active.observe(4.840,feet());
active.observe(4.859,feet(unloaded()));
active.observe(4.860,feet());
active.observe(4.879,feet());
assert.equal(ev.restoredAt,null);
active.observe(4.880,feet());
near(ev.landedAt,4.86);
near(ev.restoredAt,4.88);
assert.equal(active.frame().stage,'landed');
assert.equal(ev.failedAt,null);
assert.equal(active.offset(4.82,0),null);
for(const i of [0,1,2])for(const dt of [.005,.013,.022,.032,.046,.06,.12,.22,.35,.51,.61,.68]){
  const t=ev.detectedAt+dt,h=1e-7;
  const a=active.offset(t-h,i),p=active.offset(t,i),b=active.offset(t+h,i);
  near((b.x-a.x)/(2*h),p.vx,.0001);
  near((b.y-a.y)/(2*h),p.vy,.0001);
  assert(p.x>=0&&p.x<=limits.advance);
  assert(Math.abs(p.y)<=limits.reach);
}
near(active.offset(5.7,0).y-active.offset(5.7,1).y,-9);
// Tek ön destek ve son sıradaki ayak için daha yavaş iniş.
for(const [order,i] of [[[0,2,1],1],[[3,1,2],1],[[0,2,1],2]]){
  const c=create(order,3,4,.09);
  const f=Array.from({length:4},(_,j)=>order.includes(j)?load():unloaded());
  c.observe(4.8,f);
  f[i]=unloaded();
  c.observe(4.82,f);
  c.observe(4.821,f);
  const duration=i===1?limits.softDown:limits.down;
  near(c.offset(4.821+duration/2,i).y,-4.5);
  near(c.offset(4.821+duration,i).y,-9);
  c.observe(4.875,[load(),load(),load(),load()]);
  c.observe(4.896,[load(),load(),load(),load()]);
  assert.equal(c.frame().stage,'landed');
  near(c.offset(5.25,i).y,0);
  near(c.offset(5.25,order[0]).y,9);
}
const failure=controller();
start(failure,.02);
failure.observe(5.0,feet(unloaded(.02)));
assert.equal(failure.frame().stage,'failed');
assert(failure.summary().events[0].failedAt!==null);
near(failure.offset(5.8,0).y,-limits.reach);
assert.equal(failure.summary().events[0].restoredAt,null);
console.log('Kurtarma adımı, yanlış alarm, yük doğrulaması, hız ve arama sınırları geçti.');
