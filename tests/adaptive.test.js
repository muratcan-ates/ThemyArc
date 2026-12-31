// Sürtünme değişimini doğrula, yalnız sonraki hedefi değiştir, geçmişi koru.
'use strict';
const assert=require('node:assert/strict');
const {simulate,pose}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const {create}=require('../web/traction.js');
const tripod=require('../web/tripod.js');
const online=require('../web/online.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const options=Object.freeze({adaptive:true,traction:true,resilience:true,failedLeg:3,
  tripod:true,drive:true,paced:true,imu:true,autoStride:true,maxStride:36,terrain:'ridge',
  mu:.25,surfaceMu:.65,cycles:3,axis:'z',impulse:.24,delay:20,seed:42,noise:1});
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
for(const bad of [{adaptive:'on'},{traction:false},{surfaceMu:NaN},{surfaceMu:null},
    {surfaceMu:1.21},{surfaceMu:-.01},{surfaceMu:'0.25'}])
  assert.throws(()=>simulate(4,C,{...options,...bad}),RangeError);
assert.throws(()=>simulate(4,C,{surfaceMu:.5}),RangeError);

// İki tarafı da dene. Tek arka ayak ve diğer iki iz aynı geometriyle
// çizilmeli, ileri adım seçimi gerçek yanal ofsetten araziyi okumalı.
for(const k of [2,3]){
  const spec={...options,failedLeg:k,faultAt:.25},cfg={...C,travel:30};
  const gait=tripod.create(cfg,spec);
  const control=create(spec,gait,3,4,[12,12,0,0]);
  const measured=ratio=>[{normal:1,actualNormal:1,fx:ratio,fy:1,fz:0,nx:0,ny:1,nz:0,slipSpeed:.04},{},{},{}];
  control.advance(.010,measured(.25));
  control.update(1.1);
  const at=t=>control.transfer(t,gait.offset(t-1));
  const p=at(3),sign=k%2?1:-1;
  near(p.singleInset,sign*75);
  near(p.inset,sign*25);
  for(const t of [1.39,1.92,2.31,2.74,3.6]){
    const h=1e-6;
    near((at(t+h).singleInset-at(t-h).singleInset)/(2*h),at(t).singleRate,.0001);
    for(const leg of gait.order){
      const goal=r=>gait.path(leg,r/4,at(r));
      near((goal(t+h).q.foot[2]-goal(t-h).q.foot[2])/(2000*h),goal(t).v.z,.00001);
    }
  }
  const z=new Set();
  const plan=online.create(C,(x,v)=>{z.add(v);return {height:0,dx:0,dz:0}},30,30,k);
  plan.choose(0,0,gait.order[0],false,false,p);
  assert.equal(z.size,3);
  for(const i of gait.order){
    const target=gait.path(i,3/4,p).q.foot[2];
    assert([...z].some(v=>Math.abs(1000*v-target)<1e-8));
  }
  // Kanıt değişirken eski ayak konumlarını yana sürükleme.
  control.advance(.009,measured(.65));control.update(3.01);
  assert.equal(control.gripCut,0);
  assert.equal(control.frame().estimate,null);
  control.advance(.001,measured(.65));control.update(3.011);
  assert.equal(control.gripCut,3);
  near(at(4).singleInset,p.singleInset);
  control.begin(4,gait.order[0]);
  assert.equal(control.gripCut,0);
  control.advance(.011,measured(.25));control.update(4.05);
  assert.equal(control.gripCut,6);
  assert.equal(control.summary().changes,2);
}

const {frames,summary:s}=simulate(4,C,options);
const {updates,surfaceEvents,changes}=s.traction;
assert(!s.stop&&s.walkMinContacts===2&&s.walkUnderTwo===0);
assert(s.strides.length===3&&s.strides.every(c=>c.distance>0&&c.steps.length===3));
near(s.maxError,Math.max(...frames.map(f=>f.error)));
assert(s.maxError/D<6&&s.maxSpeed/D<=600+1e-8);
assert.equal(changes,2);
assert.deepEqual(updates.map(e=>e.estimate),[.25,.65,.25]);
assert.deepEqual(surfaceEvents.map(e=>e.mu),[.65,.25]);
for(const [i,e] of surfaceEvents.entries()){
  near(e.t,5.02+4*i);
  const hit=updates[i+1],cross=frames.find(f=>Math.abs(f.t-e.t)<1e-8);
  assert(hit.t-e.t>=.01&&hit.t-e.t<1);
  assert.equal(cross.traction.actualMu,e.mu);
  assert.equal(cross.traction.estimate,updates[i].estimate);
  assert(frames.some(f=>f.t>e.t&&f.t<hit.t&&f.traction.estimate===null));
  assert(frames.some(f=>f.t===hit.t&&f.traction.estimate===e.mu));
  const d=s.resilience.decisions.find(d=>d.t>=hit.t);
  assert.equal(d.gripCut,i?6:3);
}
assert.deepEqual(s.resilience.decisions.map(d=>d.gripCut),[0,0,0,3,0,0,6,0,0]);
for(const f of frames){
  assert(f.underTwo===0);
  if(f.t<s.transitionEnd)continue;
  const legs=pose(4,C,f);
  for(const i of s.order){
    assert(legs[i].valid);
    const l=f.legs[i];
    for(const key of ['hip','knee','yaw'])assert(Math.abs(l.goal[key]-l.actual[key])<=f.error+1e-9);
  }
}

// Gelecekteki yüzey, ilk darbenin ve önceki tüm hareketlerin sonucunu etkileyemez.
const steady=simulate(4,C,{...options,surfaceMu:options.mu,cycles:1});
assert.equal(steady.summary.traction.changes,0);
assert.deepEqual(steady.summary.traction.surfaceEvents,[]);
const before=f=>f.t<surfaceEvents[0].t-1e-9;
assert.deepEqual(frames.filter(before),steady.frames.filter(before));
const legacy=simulate(4,C,{...options,adaptive:false,cycles:1}).summary;
assert.equal(legacy.traction.surfaceEvents.length,1);
assert.equal(legacy.walkMinContacts,1);
assert(legacy.walkUnderTwo>.001&&legacy.walkUnderTwo<.002);
console.log('İki yönlü yüzey değişimi, ölçüm gecikmesi, iz geometrisi ve yanal destek doğrulandı.');

// İkinci yüzeye girişte ve çıkışta katsayı değişimini yalnızca kanıtla
// kabul et. Üçüncü ayağın çukurda olduğu izde desteği kaybetme.
for(const mu of [.25,.65]){
  const {summary:r}=simulate(4,C,{...options,terrain:'ripples',axis:'x',mu,surfaceMu:mu===.25 ? .65 : .25});
  assert.equal(r.traction.changes,2);
  assert.equal(r.walkUnderTwo,0);
  assert(!r.stop&&r.strides.length===3&&r.strides.every(c=>c.steps.length===3&&c.distance>0));
  assert(r.maxError/D<6);
  assert.deepEqual(r.traction.steps.filter(step=>step.leg===r.order[1]).map(step=>step.peak),
    mu===.25?[.4,.46,.4]:[.46,.4,.46]);
}
const wide=simulate(4,C,{...options,terrain:'ripples',axis:'x',failedLeg:1,mu:.65,surfaceMu:undefined}).summary;
assert.equal(wide.traction.changes,0);
assert.equal(wide.walkUnderTwo,0);
assert(wide.maxError/D<4&&wide.strides.every(c=>c.steps.length===3));
console.log('Dalgalı zeminde iki yönde yüzey geçişi ve geniş duruş doğrulandı.');
const front=simulate(4,C,{...options,terrain:'flat',roughness:0,axis:'x',failedLeg:0,surfaceMu:undefined}).summary;
assert.equal(front.traction.changes,0);
assert.equal(front.walkUnderTwo,0);
assert.equal(front.traction.steps.filter(s=>s.swingEnd===.96).length,3);
assert(front.maxError/D<10&&front.strides.length===3&&front.strides.every(c=>c.steps.length===3));
console.log('Ön ayak kaybında uzatılan yatay hareket doğrulandı.');
