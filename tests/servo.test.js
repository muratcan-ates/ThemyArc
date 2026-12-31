// ARC-4 konum takibi, gerçek ayak geometrisi, hız ve sanal iş.
'use strict';
const assert=require('node:assert/strict');
const model=require('../web/motion.js');
const servo=require('../web/servo.js');
const {torques}=require('../web/loads.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const axes=['yaw','hip','knee'];
const angles=p=>({yaw:p.yaw,hip:p.q1,knee:p.q2});
const near=(a,b,tol=1e-10)=>assert(Math.abs(a-b)<=tol,a+' ≠ '+b);
const distance=(p,q)=>Math.hypot(...p.map((x,j)=>x-q[j]));
const limits={speed:320,accel:6000};
let checked=0,tracked=0;

// Ters kinematiğe geri dönüş ve hızın merkezi farkla bağımsız kontrolü.
for(const cfg of [C,{...C,upper:115,lower:95,height:150}]){
  for(let i=0;i<4;i++)for(let j=0;j<=100;j++){
    const a=2*Math.PI*j/100;
    const target=model.solve(model.pathXY(4,i,23*Math.cos(a),12+12*Math.sin(a),cfg,14*Math.sin(2*a)),cfg);
    assert(target.valid);
    const q=angles(target),p=servo.pose(target,cfg,q);
    for(const key of ['mount','hip','knee','foot'])near(distance(target[key],p[key]),0);
    for(const key of ['ax','az','reach'])near(target[key],p[key]);
    const rates={yaw:-2.1*Math.cos(a),hip:.71,knee:1.3*Math.sin(a)};
    const v=servo.velocity(p,rates);
    const h=1e-5;
    const shifted=t=>servo.pose(target,cfg,{
      yaw:q.yaw+t*rates.yaw,hip:q.hip+t*rates.hip,knee:q.knee+t*rates.knee
    }).foot;
    const before=shifted(-h),after=shifted(h);
    for(const [k,axis] of ['x','y','z'].entries())near((after[k]-before[k])/(2000*h),v[axis]);
    const m=torques(p,-1.7,4.8,2.1);
    near(axes.reduce((sum,k)=>sum+rates[k]*m[k],0),-1.7*v.x+4.8*v.y+2.1*v.z);
    checked++;
  }
}

function step(track,last,target,dt){
  const a=track(target,dt);
  const current=angles(a.p),prev=angles(last.p),goal=angles(target);
  near(distance(a.p.hip,a.p.knee),C.upper);
  near(distance(a.p.knee,a.p.foot),C.lower);
  near(a.error,Math.max(...axes.map(k=>Math.abs(goal[k]-current[k]))));
  for(const k of axes){
    assert(Math.abs(a.rates[k])<=limits.speed*model.D+1e-12);
    assert(Math.abs(a.rates[k]-last.rates[k])<=limits.accel*model.D*dt+1e-12);
    near(current[k]-prev[k],dt*a.rates[k]);
  }
  tracked++;
  return a;
}

// Aynı takipçinin dört ayrı bacak hafızası ve kaydedilen karelerin değişmezliği.
const {track}=servo.create(C,limits);
const first=Array.from({length:4},(_,i)=>track(model.leg(4,i,0,C),0));
const snapshot=structuredClone(first);
const last=first.slice();
const targets=last.map(({p},i)=>({...p,yaw:p.yaw+(i%2?.7:-.7),q1:p.q1-.6,q2:p.q2+.5}));
let limited=0,fullSpeed=false;
for(let j=0;j<1300;j++){
  const dt=[.0005,.00028,.00005,.00032,.0004][j%5];
  for(let i=0;i<4;i++){
    const prev=last[i],a=step(track,prev,targets[i],dt);
    const anglesNow=angles(a.p),goal=angles(targets[i]);
    for(const k of axes){
      const s=Math.sign(goal[k]-angles(first[i].p)[k]);
      assert(a.rates[k]*s>=-1e-12 && (goal[k]-anglesNow[k])*s>=-1e-12);
    }
    if(a.limited)limited++;
    fullSpeed ||= Math.abs(a.rates.yaw)===limits.speed*model.D;
    last[i]=a;
  }
}
assert.deepEqual(first,snapshot);
assert(limited>0&&fullSpeed);
for(const a of last){
  near(a.error,0);
  for(const k of axes)near(a.rates[k],0);
  assert(!a.limited);
}

// Sabit zamanlı yeni komut anında konum veya hızı değiştirmez.
const other=model.leg(4,0,0,C);
const zero=step(track,last[0],other,0);
assert(zero.error>0);
assert.deepEqual(zero.rates,last[0].rates);

// Düşük hızlı sürekli bir hedefte kalıcı gecikme olmamalı.
const gentle=servo.create(C,limits);
let previous=gentle.track(other,0);
for(let j=1;j<=2000;j++){
  previous=step(gentle.track,previous,model.leg(4,0,j/2000,C),C.period/2000);
  near(previous.error,0,1e-9);
}
for(const bad of [0,-1,NaN,Infinity,'300']){
  for(const key of ['speed','accel'])assert.throws(()=>servo.create(C,{...limits,[key]:bad}),RangeError);
}
for(const dt of [-.001,NaN,Infinity])assert.throws(()=>track(other,dt),RangeError);
for(const bad of [{valid:false},{i:4},{q1:NaN},{yaw:Infinity}]){
  assert.throws(()=>track({...other,...bad},.0002),RangeError);
}
console.log(checked+' pozda servo geometrisi ve hız, '+tracked+' adımda hız ve ivme sınırları doğrulandı.');
