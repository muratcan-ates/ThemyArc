// ARC-4 • Karar anı, erişilen izler, hız sürekliliği ve geçmişin korunması.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/online.js');
const {plan}=require('../web/stride.js');
const ground=require('../web/ground.js');
const tripod=require('../web/tripod.js');
const {profile}=require('../web/drive.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const flat=ground.create('flat');
const near=(a,b,eps=1e-9)=>assert(Math.abs(a-b)<=eps,a+' ≠ '+b);

// Başlangıç seçiminde dört ayak taranır, çevrimiçi seçim yalnızca üç
// sağlam ayağın konumlarını kullanır. Kayıp ayağın altı çok dik.
const seen=[];
const ramp=(x,z)=>{
  seen.push([x,z]);
  return x>0&&z<0?{height:x*.7,dx:.7,dz:0}:flat(x,z);
};
assert.equal(plan(C,ramp,36).stride,12);
assert.equal(seen.length,4*13*9);
seen.length=0;
const sensor=create(C,ramp,36,30,0);
assert.equal(seen.length,0);
const q=sensor.choose(.01,.02,3,false,false,{x:15,z:-10});
assert.deepEqual(q,{stride:33,terrainStride:36,relief:0,slope:0});
assert.equal(seen.length,3*13*9);
assert(seen.every(([x,z])=>x<0||z>0));
const xList=seen.map(a=>a[0]),zList=seen.map(a=>a[1]);
near((Math.min(...xList)+Math.max(...xList))/2,.025);
near((Math.min(...zList)+Math.max(...zList))/2,.010);
const ridge=ground.create('ridge');
const moving=create(C,ridge,36,30,3);
assert.equal(moving.choose(0,0,0).terrainStride,30);
assert.equal(moving.choose(.06,0,2).terrainStride,24);
assert.equal(moving.choose(1,0,1).terrainStride,36);

// Tek alarm 3 mm, birlikte iki alarm 6 mm pay bırakır. Kalıcı
// uyarıda aynı düz zeminde adım daha da kısalmamalı.
const order=[3,1,2],walk=create(C,flat,36,36,0);
const alerts=[[true,false],[true,false],[true,true],[true,true],[false,true],[false,false]];
assert.deepEqual(alerts.map(([s,d],j)=>walk.choose(0,0,order[j%3],s,d).stride),
  [33,33,30,30,30,33]);
const interrupted=create(C,flat,36,12,0);
for(let n=0;n<10;n++)assert(interrupted.choose(0,0,1).stride<=18);
assert.equal(interrupted.choose(0,0,2).stride,18);
for(const limit of [12,25.5,36]){
  const cap=create(C,flat,limit,limit,0),last=Array(4).fill(limit);
  let previous=limit;
  for(let i=0;i<24;i++){
    const leg=order[i%3],{stride}=cap.choose(0,0,leg,i%4<2,i%3===1);
    assert(stride>=12&&stride<=limit);
    assert(Math.abs(stride-previous)<=3&&Math.abs(stride-last[leg])<=6);
    last[leg]=previous=stride;
  }
}
for(const travel of [0,7.5,12]){
  const a=create({...C,travel},flat,36,travel,0);
  assert.equal(a.choose(0,0,3,true,true).stride,travel);
}
for(const bad of [[NaN,0,3],[0,NaN,3],[0,0,0],[0,0,4],[0,0,3,1],[0,0,3,false,true,null]])
  assert.throws(()=>walk.choose(...bad),RangeError);
for(const bad of [[11,11,0],[37,36,0],[36,37,0],[36,21,5]])
  assert.throws(()=>create(C,flat,...bad),RangeError);

// Hedef her ayağın kalkışında değiştirilir. Soldan ve sağdan konumun
// sayısal türevini denetle. Diğer iki ayak hareketini değiştirmemeli.
let swings=0;
for(const period of [.1,.71,4,15])for(let failedLeg=0;failedLeg<4;failedLeg++){
  const cfg=profile({...C,period},30),faultAt=.25+.023/period;
  const opts={failedLeg,faultAt,drive:true,paced:true};
  const gait=tripod.create(cfg,opts),legacy=tripod.create(cfg,opts);
  const start=faultAt+gait.transition,span=gait.swing/period;
  const saved=[];
  for(let n=0;n<9;n++){
    const i=gait.order[n%3],rise=start+n/3;
    const targets=gait.order.map(j=>gait.path(j,rise));
    const mm=[33,30,27,27,33,24,30,36,27][n];
    gait.retarget(i,mm);
    const after=gait.order.map(j=>gait.path(j,rise));
    for(let j=0;j<3;j++){
      near(after[j].q.foot[0],targets[j].q.foot[0]);
      near(after[j].v.x,targets[j].v.x);
      if(n===0)assert.deepEqual(targets[j],legacy.path(gait.order[j],rise));
    }
    for(const eps of [-1e-14,0,1e-14]){
      const at=gait.path(i,rise+eps);
      near(at.q.foot[0],targets[n%3].q.foot[0]);
      near(at.v.x,targets[n%3].v.x);
      assert(!at.q.down);
    }
    for(const u of [0,.16,.28,.47,.64,.84,1,1.2]){
      const phase=rise+u*span,p=gait.path(i,phase);
      for(const h of [-1e-7*span,1e-7*span]){
        const b=gait.path(i,phase+h),c=gait.path(i,phase+2*h);
        const dx=(4*(b.q.foot[0]-p.q.foot[0])-(c.q.foot[0]-p.q.foot[0]))/(2000*period*h);
        near(p.v.x,dx,1e-4);
      }
      saved.push({i,phase,p});
    }
    const stance=rise+.25,w=gait.offset((stance-faultAt)*period);
    near(gait.path(i,stance).v.x*1000,w.vx-mm/period);
    swings++;
  }
  for(const {i,phase,p} of saved)assert.deepEqual(gait.path(i,phase),p);
  // Son karede bir sonraki çevrimin ilk anı var, onuncu karar henüz yok.
  const first=gait.order[0],end=start+3;
  near(gait.path(first,end-1e-10).q.foot[0],gait.path(first,end).q.foot[0],1e-6);
  assert.throws(()=>gait.retarget(failedLeg,30),RangeError);
  assert.throws(()=>gait.retarget(first,37),RangeError);
}
console.log(swings+' salınımda güncel zemin, kayma ve darbe yanıtı, konum ve hız sürekliliği doğrulandı.');
