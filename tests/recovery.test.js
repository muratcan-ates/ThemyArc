// Desteğin kaybolduğu anda ve yeni adım düzeninde hedef ile hızın tutarlılığı.
const assert=require('node:assert/strict');
const {create}=require('../web/recovery.js');
const {pathAt,pathXY,solve}=require('../web/motion.js');
const {footVelocity}=require('../web/walk.js');
const base=Object.freeze(require('../examples/arc-8.json'));
const near=(a,b,e=1e-9)=>assert(Math.abs(a-b)<=e,a+' ≠ '+b);
let plans=0,samples=0;

function nominal(n,i,phase,C){
  const q=pathAt(n,i,phase,C);
  return {q,v:footVelocity(q,C),disabled:false};
}
function sameTarget(a,b){
  assert.equal(a.disabled,b.disabled);
  assert.equal(a.q.down,b.q.down);
  a.q.foot.forEach((x,k)=>near(x,b.q.foot[k]));
  near(a.v.x,b.v.x);
  near(a.v.y,b.v.y);
}

// Telafi kapalıysa veya yeterli bacak yoksa sağlam bacaklara dokunulmaz.
for(const n of [1,2,4,8])for(const recover of [false,true]){
  if(recover&&n>=4)continue;
  const failedLeg=n-1;
  const {path,order,duty,transition}=create(n,base,{failedLeg,recover});
  assert.deepEqual(order,[]);
  assert.equal(duty,base.duty);
  assert.equal(transition,0);
  for(const phase of [.15,.25,.2501,1.6])for(let i=0;i<n;i++){
    const target=path(i,phase);
    if(i!==failedLeg||phase<.25)assert.deepEqual(target,nominal(n,i,phase,base));
    else{
      assert(target.disabled);
      assert.deepEqual(target.v,{x:0,y:0});
      assert(target.q.foot.every(Number.isFinite));
    }
  }
}

function verify(n,C,failedLeg,faultAt){
  const {path,order,duty,transition}=create(n,C,{failedLeg,faultAt});
  plans++;
  const m=n-1, start=faultAt+transition;
  const healthy=Array.from({length:n},(_,i)=>i).filter(i=>i!==failedLeg);
  assert.deepEqual([...order].sort((a,b)=>a-b),healthy);
  assert(transition>0&&transition<=.5);
  assert(1-duty>0&&1-duty<1/m);
  for(let i=0;i<n;i++){
    const before=faultAt-1e-6;
    assert.deepEqual(path(i,before),nominal(n,i,before,C));
    if(i===failedLeg){
      for(const phase of [faultAt,start,start+1])assert(path(i,phase).disabled);
      continue;
    }
    sameTarget(path(i,faultAt),nominal(n,i,faultAt,C));
    sameTarget(path(i,start),path(i,start+1));
  }
  // Her sağlıklı bacak bir kez kalkar. Zirvede diğer tüm hedefler yerde.
  for(const [rank,i] of order.entries()){
    const lift=start+rank/m, land=lift+1-duty, apex=(lift+land)/2;
    assert(path(i,lift-1e-6).q.down);
    assert(!path(i,lift).q.down);
    assert(!path(i,land-1e-6).q.down);
    assert(path(i,land).q.down);
    near(path(i,apex).q.foot[1],C.lift);
    assert.deepEqual(order.filter(j=>!path(j,apex).q.down),[i]);
  }
  // İki tek taraflı farkla hem hız birimini hem ani sıçramaları denetle.
  // Geçiş uçları ve sonraki bir tam çevrim dahil.
  for(let k=0;k<=300;k++){
    const phase=faultAt+k/200, h=1e-8;
    let swings=0;
    for(const i of healthy){
      const {q,v,disabled}=path(i,phase);
      assert(!disabled&&q.i===i&&q.n===n&&q.p>=0&&q.p<1);
      if(!q.down)swings++;
      else near(q.foot[1],0);
      const x0=pathXY(n,i,0,0,C).foot[0];
      assert(Math.abs(q.foot[0]-x0)<=C.travel/2+1e-9);
      assert(q.foot[1]>=0&&q.foot[1]<=C.lift+1e-9);
      for(const dt of [-h,h]){
        const next=path(i,phase+dt).q.foot;
        near((next[0]-q.foot[0])/(1000*C.period*dt),v.x,2e-5);
        near((next[1]-q.foot[1])/(1000*C.period*dt),v.y,2e-5);
      }
      assert(solve(q,C).valid);
      samples++;
    }
    // İlk salınımlar indikten sonra yeni salınımlar çakışmamalı.
    if(phase>=faultAt+.14)assert(swings<=1);
  }
}

for(const n of [4,8])for(let i=0;i<n;i++){
  for(const fault of [0,.1,.25,.5,.6,.8]) verify(n,base,i,fault);
  for(const fault of [.125,.273,.625,.8])
    verify(n,{...base,gait:'wave',duty:.875,period:.7},i,fault);
}
for(const options of [{},{failedLeg:-1},{failedLeg:8},{failedLeg:2.5},
  {failedLeg:0,faultAt:-.01},{failedLeg:0,faultAt:.81},{failedLeg:1,recover:0}])
  assert.throws(()=>create(8,base,options),RangeError);
console.log('Tek destek kaybı • '+plans+' yürüyüş planı, '+samples+' hedef ve hız örneği geçti.');
