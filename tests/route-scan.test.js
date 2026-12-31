// ARC-4 • Tarama menzili, engel ile süpürülen ayak arası açıklık ve engelli adaylar.
'use strict';
const assert=require('node:assert/strict');
const {create,toe,margin,range}=require('../web/route.js');
const {create:ground}=require('../web/ground.js');
const C=require('../examples/arc-4.json');
const base={localControl:true,online:true,failedLeg:3,route:'custom',obstacles:[{x:30,z:4,r:4}]};
const offset={x:0,z:0};
const make=(options={},g=ground('flat'))=>create({...base,...options},g,30,C);
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' ≠ '+b);
for(const bad of [{avoid:1},{economy:1},{route:'missing'},{route:'toString'},{route:undefined},
  {route:'clear'},{localControl:false},{online:false},{obstacles:null},{obstacles:[]},{obstacles:Array(25).fill(base.obstacles[0])},
  ...[{x:1,z:0,r:0},{x:Infinity,z:0,r:5},{x:NaN,z:0,r:2},{x:0,z:550,r:2},{x:2,z:3,r:51},null].map(v=>({obstacles:[v]}))]){
  assert.throws(()=>make(bad),RangeError);
}
assert.equal(create({},ground('flat'),30,C),null);
const run=(o,g)=>{
  const r=make(o,g);
  r.startFrame();
  r.track(1,0,0,0);
  return [r,r.decide(1.01,0,30,offset)];
};
const [on,p]=run();
const [off,q]=run({avoid:false});
assert(p.side<0&&p.gap>=margin&&p.count>1&&p.seen===1);
near(p.baseGap,4-toe-4);
near(q.gap,p.baseGap);
assert.equal(q.side,0);
assert.equal(q.count,1);
assert.equal(p.samples.length,17);
near(p.samples[12].x,30);
near(p.samples[12].z,p.side);
assert(p.samples.at(-1).x>30&&p.samples.at(-1).x<=range);
assert.equal(on.hit,null);
// İki ucu açık bir parçanın ortası engelden geçer.
off.startFrame();
off.track(1.012,0,60,0);
near(off.frame().mm,4-toe-4);
assert.deepEqual(off.hit,{t:1.012,leg:0,post:0});
assert.equal(off.summary(8,.08,'durdu').perM,null);
near(on.summary(8,.08,null).perM,100);
assert.equal(on.summary(8,-.1,null).perM,null);
// Komut verilen yanal hareket sürüklenme sayılmaz. Ölçülmüş ek
// hareket yalnız aynı ayağın bir sonraki kararını etkiler.
on.release();
on.track(5,0,60,p.side);
const straight=on.decide(5.01,0,30,offset);
near(straight.drift,0);
near(straight.reserve,margin);
on.release();
on.track(9,0,90,straight.side+10);
const sliding=on.decide(9.01,0,30,offset);
near(sliding.drift,10);
assert(sliding.reserve>margin);
on.track(10,1,90,100);
const other=on.decide(10.01,1,30,offset);
near(other.drift,0);
near(other.reserve,margin);
// Tarama dışındaki engel aday yolunu etkilememeli.
const [,a]=run({obstacles:[{x:120,z:0,r:5}]});
const [,b]=run({obstacles:[{x:0,z:145,r:5}]});
assert.equal(a.seen,0);
assert.deepEqual(a,b);
assert.equal(a.gap,null);
const [,sloped]=run({},ground('ripples',12));
assert(sloped.slope>0&&sloped.relief>0);
const [wall,halt]=run({obstacles:[{x:42,z:0,r:23}]});
assert(halt.blocked&&wall.blocked);
assert.equal(wall.hit,null);
// Basışta aynı yönde 10 mm sürüklenirse düz yol engele değecekti.
// Ters yöndeki aynı büyüklükteki kayma için gereksiz sapma yapma.
function held(z){
  const r=make({priority:'auto',obstacles:[{x:95,z:20,r:4}]});
  r.track(0,0,0,z);
  r.decide(.1,0,30,offset);
  r.release();
  r.track(4,0,60,0);
  return r.decide(4.1,0,30,offset);
}
const toward=held(-10),away=held(10);
near(toward.drift,10);
near(toward.baseGap,7);
assert(toward.side<0&&toward.holdGap>=margin);
assert.equal(away.side,0);
near(away.holdGap,7);
// Neredeyse erişilemez bir zemin ve engel, komutu durdurur.
const [short,blocked]=run({adapt:true},()=>({height:-.1,dx:0,dz:0}));
assert(blocked.blocked&&short.blocked);
console.log('Yerel tarama, sürekli mesafe, yanal adaylar, erişim ve durma sınırları geçti.');
