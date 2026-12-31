// ARC-4 • Tahmin, arazi sınırları, alarm ve gerçek komut arasındaki ayrım.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/economy.js');
const online=require('../web/online.js');
const ground=require('../web/ground.js');
const model=require('../web/motion.js');
const energy=require('../web/energy.js');
const loads=require('../web/loads.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const zero={x:0,z:0};
const q=(stride,relief=0,slope=0)=>({stride,relief,slope});
const plan=(...candidates)=>({...candidates[0],candidates});
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' ≠ '+b);
for(const physics of [{mass:0},{gravity:Infinity},{mass:NaN}]){
  assert.throws(()=>create(C,3,physics),RangeError);
}
assert.throws(()=>create(C,-1),RangeError);
assert.throws(()=>online.create(C,ground.create('flat'),30,30,0,1),RangeError);
const grid=plan(q(18),q(21),q(24),q(27),q(30));
const meter=create(C,3);
const choice=meter.choose(grid,zero);
assert.equal(choice.target,24);
assert.equal(choice.candidates,3);
assert(choice.expectedJPerM<choice.baseJPerM);
// Toplam çıkışa dokunmadan servo güç modelini bağımsız hesapla.
const still={hip:0,knee:0,yaw:0};
let watts=0;
for(const i of [0,1,2])for(const x of [-12,0,12]){
  const pose=model.solve(model.pathXY(4,i,x,10,C),C);
  watts+=energy.power(loads.torques(pose,0,9.81/3),still).electric/3;
}
near(choice.expectedJPerM,watts*C.period/.024);
const heavy=create(C,3,{mass:1.5,gravity:9.81});
assert(heavy.choose(grid,zero).expectedJPerM>choice.expectedJPerM);
const oneFront=create(C,1).choose(grid,zero);
assert.equal(oneFront.limited,true);
assert.equal(oneFront.target,grid.stride);
assert.equal(oneFront.candidates,1);
const rise=meter.choose(plan(q(24,5)),zero);
near(rise.expectedJPerM-choice.expectedJPerM,9.81*.005/energy.defaults.efficiency/.024);
// Kısa çevrimde fazladan yükselmenin maliyeti mesafe kazancını aşar.
const short=create({...C,period:.1},3).choose(plan(q(24),q(27,7)),zero);
assert.equal(short.candidates,2);
assert.equal(short.target,24);
assert.equal(meter.choose(plan(q(18),q(21,8),q(24,3,.41)),zero).target,18);
assert.equal(create({...C,lift:0},3).choose(grid,zero).target,18);
const none={target:18,candidates:0,expectedJPerM:null,baseJPerM:null};
assert.deepEqual(meter.choose(grid,{x:500,z:0}),none);
assert.deepEqual(meter.choose(plan(q(0)),zero),{...none,target:0});
// Aynı izde standart mod değişmemeli. Enerji modunda yalnız hedef değişir.
// Geçmiş ve uyarı koşulları önceliklidir.
const terrain=ground.create('ridge'),flat=ground.create('flat');
const plain=online.create(C,terrain,30,24,3).choose(.06,0,0);
const eco=online.create(C,terrain,30,24,3,true).choose(.06,0,0);
assert(!('eco' in plain));
assert.equal(eco.terrainStride,plain.terrainStride);
assert(eco.eco.target>plain.terrainStride);
assert(eco.stride>plain.stride&&eco.stride<=27);
for(let failed=0;failed<4;failed++){
  const controller=online.create(C,flat,30,30,failed,true);
  const gait=[failed^3,failed^1,failed^2],last=Array(4).fill(30);
  let prev=30;
  for(let i=0;i<12;i++){
    const leg=gait[i%3],slip=i%4===1,disturbed=i%4===2;
    const cut=i%4===3?6:0;
    const {stride,eco:e}=controller.choose(0,0,leg,slip,disturbed,zero,cut);
    assert.equal(e.target,30);
    assert(stride<=30&&stride>=12&&Math.abs(stride-prev)<=3&&Math.abs(stride-last[leg])<=6);
    if(slip||disturbed||cut)assert(stride<=prev);
    last[leg]=prev=stride;
  }
}
console.log('Tahmini J/m, tutma gücü, arazi sınırları ve 48 uyarılı adım kararı doğrulandı.');
