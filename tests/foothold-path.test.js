// ARC-4 • Ayak başına yanal yerleşim, geçici yay ve kalkış izni.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/tripod.js');
const {pathXY}=require('../web/motion.js');
const C={...require('../examples/arc-4.json'),travel:30,duty:.84,lift:12};
const P=C.period, start=.75*P;
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<=tol,a+' ≠ '+b);
let checked=0;
for(let failedLeg=0;failedLeg<4;failedLeg++)for(let j=0;j<3;j++){
  const opts={failedLeg,drive:true,paced:true,traction:true};
  const gait=create(C,opts),base=create(C,opts);
  const i=gait.order[j],t=start+j*P/3,delay=.016,end=.96*gait.swing;
  const origin=pathXY(4,i,0,0,C).foot[2],sign=i%2?1:-1;
  const target=sign*15,arc=sign*3,shape=(j-1)*2.5;
  const path=(g,dt,leg=i)=>{
    const w=g.offset(t+dt-.25*P);
    // Eğimli duruşun ek içe kayması ile türevi de korunmalı.
    w.inset=4*Math.sin(dt);w.insetRate=4*Math.cos(dt);
    w.singleInset=2*w.inset;w.singleRate=2*w.insetRate;
    return g.path(leg,(t+dt)/P,w);
  };
  const side=dt=>path(gait,dt).q.foot[2]-path(base,dt).q.foot[2];
  const command=cycle=>{
    const step={leg:i,t:t+cycle*P,at:null,blockedAt:null,swingEnd:.96,shape};
    for(const g of [gait,base])g.waitForLift(step);
    return step;
  };
  for(const invalid of [31,-30.01,NaN,Infinity,null,'0']){
    assert.throws(()=>gait.retarget(i,27,invalid),RangeError);
    assert.throws(()=>gait.retarget(i,27,0,invalid),RangeError);
  }
  const first=command(0);
  gait.retarget(i,27,target,arc);
  base.retarget(i,27);
  for(const dt of [0,.016,.02])assert.deepEqual(path(gait,dt),path(base,dt));
  first.at=t+delay;
  for(const dt of [-.010,.001,delay])near(side(dt),0);
  near(side((delay+end)/2),target*(.5+shape/16)+arc);
  for(const dt of [end,gait.swing,.3,P-.02])near(side(dt),target);
  for(const other of gait.order.filter(leg=>leg!==i))
    assert.deepEqual(path(gait,.065,other),path(base,.065,other));

  // Bir sonraki kalkış iptal edilir. Sonraki izin gelene dek önceki
  // yanal konum korunmalı. İptal edilen yayın etkisi de sıfır olmalı.
  const blocked=command(1);
  gait.retarget(i,24,-target,-arc);
  base.retarget(i,24);
  blocked.blockedAt=blocked.t+.037;
  const back=command(2);
  gait.retarget(i,27);
  base.retarget(i,27);
  for(const dt of [P,P+.01,P+.04,P+.12,2*P-.01,2*P+.02])near(side(dt),target);
  back.at=back.t+delay;
  for(const dt of [2*P,2*P+delay])near(side(dt),target);
  for(const dt of [2*P+end,2*P+.1,3*P])near(side(dt),0);

  // Geçmiş kararlar yeniden oynatıldığında aynı yol ve analitik hız.
  for(const cycle of [0,1,2])for(let k=0;k<=100;k++){
    const dt=cycle*P+delay+(end-delay)*k/100,eps=1e-7;
    const a=path(gait,dt-eps),b=path(gait,dt+eps),p=path(gait,dt),ref=path(base,dt);
    near((b.q.foot[2]-a.q.foot[2])/(2000*eps),p.v.z,.00001);
    if(Math.abs(side(dt))>1e-8)near(p.zMM,p.q.foot[2]-origin);
    if(k===0||k===100||cycle===1)near(p.v.z,ref.v.z);
    near(p.q.foot[0],ref.q.foot[0]);near(p.q.foot[1],ref.q.foot[1]);
    checked++;
  }
}
// İlk karar düz. Sonraki salınım yalnızca yanal yay çizip eski ize döner.
const gait=create(C,{failedLeg:3,drive:true,paced:true,shift:false});
const z=dt=>gait.path(0,(start+dt)/P).q.foot[2]-pathXY(4,0,0,0,C).foot[2];
gait.retarget(0,27);
gait.retarget(0,27,0,-12);
near(z(gait.swing/2),0);
near(z(P+gait.swing/2),-12);
near(z(P+gait.swing),0);
console.log(checked+' yanal hız örneği, engellenen kalkış, ayak belleği ve salınım yayı doğrulandı.');
