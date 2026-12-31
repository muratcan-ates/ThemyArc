// ARC-4 yürüyüş planının bağımsız denetimi. Temas çözücüsü kullanılmaz.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/recovery.js');
const {pathAt}=require('../web/motion.js');
const {footVelocity}=require('../web/walk.js');
const base=Object.freeze(require('../examples/arc-4.json'));
const axes=['x','y','z'];
let plans=0, samples=0;

function near(a,b,tol=1e-8) {
  assert(Math.abs(a-b)<=tol,a+' ≠ '+b);
}

function sameTarget(a,b) {
  for (const [j,key] of axes.entries()) {
    near(a.q.foot[j],b.q.foot[j]);
    near(a.v[key]??0,b.v[key]??0);
  }
}

// Konum mm, hız m/s, phase ise çevrimin kesri. Sol ve sağ türevi ayrı
// sınayarak birleşim noktasında hız sıçramasının ortalamada kaybolmasını önle.
function checkVelocity(plan,C,i,phase) {
  const {q,v,disabled}=plan.path(i,phase);
  assert(!disabled && q.i===i && q.n===4);
  assert(q.p>=0 && q.p<1);
  assert([...q.foot,...q.hip,q.dx,q.ax,q.az,q.yaw,v.x,v.y,v.z].every(Number.isFinite));
  for (const h of [-5e-8,5e-8]) {
    const b=plan.path(i,phase+h).q.foot, c=plan.path(i,phase+2*h).q.foot;
    for (const [j,key] of axes.entries()) {
      const rate=(4*(b[j]-q.foot[j])-(c[j]-q.foot[j]))/(2000*C.period*h);
      near(rate,v[key],2e-5*(1+Math.abs(v[key])));
    }
  }
  samples++;
}

function verify(C,failedLeg,faultAt,pitch,roll) {
  const options={tripod:true,failedLeg,faultAt};
  const fixed=create(4,C,{...options,shift:false});
  const active=create(4,C,{...options,shift:true});
  const {order,transition,swing,duty}=active;
  const start=faultAt+transition, air=swing/C.period;
  const healthy=[0,1,2,3].filter(i=>i!==failedLeg);
  assert.deepEqual([...order].sort(),healthy);
  assert.deepEqual(fixed.order,order);
  assert(air>0 && air<1/order.length);
  near(air,1-duty);
  const phases=new Set([faultAt,start,start+1]);
  for (let s=1;s<32;s++) {
    phases.add(faultAt+s*transition/32);
    phases.add(start+s/32);
  }
  for (const plan of [fixed,active]) {
    plan.start(pitch,roll);
    plans++;
    for (let i=0;i<4;i++) {
      const before=faultAt-1e-6, q=pathAt(4,i,before,C);
      sameTarget(plan.path(i,before),{q,v:footVelocity(q,C)});
      assert(!plan.path(i,before).disabled);
      if (i===failedLeg) {
        for (const t of [faultAt,start,start+.5,start+1]) {
          const lost=plan.path(i,t);
          assert(lost.disabled);
          for (const axis of axes) near(lost.v[axis],0);
        }
      } else {
        const a=pathAt(4,i,faultAt,C);
        sameTarget(plan.path(i,faultAt),{q:a,v:footVelocity(a,C)});
      }
    }
    for (const [rank,i] of order.entries()) {
      const rise=start+rank/3, land=rise+air, apex=rise+air/2;
      for (const u of [0,.1,.25,.5,.75,.9,1]) phases.add(rise+air*u);
      assert(!plan.path(i,rise).q.down);
      assert(!plan.path(i,land-1e-6).q.down);
      assert(plan.path(i,land).q.down);
      assert(plan.path(i,rise+1-1e-6).q.down);
      assert.deepEqual(order.filter(k=>!plan.path(k,apex).q.down),[i]);
      near(plan.path(i,apex).q.foot[1]-plan.path(i,land).q.foot[1],plan.lift);
    }
  }

  // Ortak X/Z ötelemesi hiçbir ayağın kaldırma profilini değiştirmemeli.
  const shifts=[];
  for (const phase of phases) {
    const time=(phase-faultAt)*C.period;
    const w=active.offset(time);
    for (const x of Object.values(fixed.offset(time))) near(x,0);
    if (phase>=start) shifts.push(w);
    for (const i of healthy) {
      const a=fixed.path(i,phase), b=active.path(i,phase,w);
      sameTarget(b,active.path(i,phase));
      assert.equal(a.q.down,b.q.down);
      for (const [j,key] of axes.entries()) {
        near(b.q.foot[j]-a.q.foot[j],key==='y'?0:w[key]);
        near(b.v[key]-a.v[key],key==='y'?0:w['v'+key]/1000);
      }
      for (const plan of [fixed,active]) {
        checkVelocity(plan,C,i,phase);
        if (phase>=start) {
          const now=plan.path(i,phase), later=plan.path(i,phase+1);
          sameTarget(now,later);
          assert.equal(now.q.down,later.q.down);
        }
      }
    }
  }
  // Sabit bir kayma yeterli olmaz. Her iki eksende de zamanla değişim olmalı.
  for (const key of ['x','z']) {
    const values=shifts.map(w=>w[key]);
    assert(Math.max(...values)>Math.min(...values)+1e-6);
    const direction=key==='x'?(failedLeg<2?1:-1):(failedLeg%2?1:-1);
    assert(values.reduce((sum,v)=>sum+v,0)*direction>0);
  }
}

for (let leg=0;leg<4;leg++) {
  for (const gait of ['paired','wave']) {
    for (const [period,duty] of [[.1,.01],[.7,.875],[base.period,base.duty],[15,.99]]) {
      for (const [phase,pitch,roll] of [[0,0,0],[.2,.21,-.03],[.25,-.15,.08],[.273,.02,.23],[.8,-.02,-.19]]) {
        verify({...base,gait,period,duty},leg,phase,pitch,roll);
      }
    }
  }
}

// Aynı ölçümü yeniden vermek deterministik olmalı. Alçalan köşe ile yükselen
// köşe ilk geçişte farklı zamanlama alır, kararlı çevrim yine aynı kalır.
const plan=create(4,base,{tripod:true,shift:true,failedLeg:0,faultAt:.25});
function observe(pitch,roll) {
  plan.start(pitch,roll);
  return Array.from({length:40},(_,j)=>plan.path(1,.25+j*plan.transition/40).q.foot);
}
const down=observe(-.2,-.1), after=plan.path(1,.25+plan.transition+.2);
assert.notDeepEqual(observe(.2,.1),down);
sameTarget(after,plan.path(1,.25+plan.transition+.2));
assert.deepEqual(observe(-.2,-.1),down);

// İlk kaydırma, hızın yalnızca kayıp köşeye doğru olan bileşenine tepki verir.
function firstMotion(vx,vz){
  plan.start(.2,.1,vx,vz);
  sameTarget(after,plan.path(1,.25+plan.transition+.2));
  return plan.offset(.018).x;
}
const slow=firstMotion(0,0);
near(firstMotion(-.1,.1),slow);
near(firstMotion(.1,.1),slow);
const normal=firstMotion(.09*Math.SQRT1_2,-.09*Math.SQRT1_2);
assert(slow<normal && normal<firstMotion(.1,-.1));
console.log(plans+' üç ayaklı plan, '+samples+' hedefte X/Y/Z hızı, geçiş, kayma ve salınım sırası geçti.');
