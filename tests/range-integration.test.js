// ARC-4 • Üçüncü çevrimden sonra deney sürse de o andaki tahmin sabit kalır.
'use strict';
const assert=require('node:assert/strict');
const {simulate}=require('../web/rough.js');
const {create}=require('../web/endurance.js');
const C=require('../examples/arc-4.json');
const base={terrain:'flat',roughness:0,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,
  autoStride:true,maxStride:36,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,
  online:true,reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',avoid:true,
  power:true,capacityWh:10,tracking:true,priority:'auto',charge:.10,startTemp:25,endurance:true};
const initialJ=base.capacityWh*36*base.charge;
const near=(a,b)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8,a+' ≠ '+b);

function check(cycles){
  const {frames,summary:s}=simulate(4,C,{...base,cycles});
  const r=s.range,edges=[];
  assert.equal(r.cycles,s.strides.length);
  assert.equal(r.history.length,r.cycles);
  assert(s.walkMinContacts>=2&&s.walkUnderTwo===0);
  for(let i=0;i<=r.cycles;i++){
    const t=s.transitionEnd+i*C.period;
    const at=frames.filter(f=>Math.abs(f.t-t)<1e-10);
    assert.equal(at.length,1);
    const f=at[0];
    edges.push(f);
    if(!i)continue;
    const c=r.history[i-1];
    near(c.t,t);
    near(c.x,f.x);
    near(c.distance,f.x-edges[i-1].x);
    near(c.joules,(f.battery.drawWh-edges[i-1].battery.drawWh)*3600);
    assert(c.complete&&c.minContacts>=2);
    assert.equal(c.disturbed,i===1);
    assert.equal(c.accepted,i!==1);
    assert.equal(c.count,Math.min(3,i-1));
  }
  const p=r.forecast;
  assert.equal(p.count,2);
  near(p.t,edges[3].t);
  near(p.x,edges[3].x);
  near(p.remainingJ,initialJ-edges[3].battery.drawWh*3600);
  // İlk çevrimde dışarıdan darbe verildi. Tahmin yalnız 2. ve 3. çevrimden gelir.
  const cost=3600*(edges[3].battery.drawWh-edges[1].battery.drawWh)/(edges[3].x-edges[1].x);
  near(p.jPerM,cost);
  near(p.remainingM,p.remainingJ/cost);
  for(const [i,f] of frames.entries()){
    if(i)assert(f.t>frames[i-1].t);
    const b=f.battery;
    near(f.energy+3600*b.lossWh,3600*b.drawWh);
    near(3600*b.drawWh+base.capacityWh*36*b.charge,initialJ);
    if(f.t<p.t){
      assert.equal(f.range.remainingM,null);
      assert.equal(f.range.jPerM,null);
    }else{
      const cycle=r.history.findLast(c=>c.t<=f.t);
      near(f.range.jPerM,cycle.jPerM);
      near(f.range.remainingM,(initialJ-b.drawWh*3600)/cycle.jPerM);
    }
  }
  return {frames,s};
}
const brief=check(3).s;
assert.equal(brief.stop,null);
assert.equal(brief.range.actualM,null);
assert.equal(brief.range.errorPct,null);
const {frames,s}=check(5);
const r=s.range,p=r.forecast,last=frames.at(-1);
for(const key of ['t','x','count','remainingJ','jPerM','remainingM','spread','phaseM'])
  near(p[key],brief.range.forecast[key]);
assert(s.stop&&s.battery.depleted&&s.battery.lossWh>0);
assert.equal(s.battery.remainingWh,0);
near(initialJ,s.energy+3600*s.battery.lossWh);
assert(r.cycles>=3&&r.cycles<5);
assert(last.t>r.history.at(-1).t&&last.t<r.history.at(-1).t+C.period);
near(r.remainingM,0);
near(r.actualM,last.x-p.x);
near(r.errorPct,100*(p.remainingM-r.actualM)/r.actualM);
near(r.phaseErrorPct,100*(p.phaseM-r.actualM)/r.actualM);

// Aynı kayıt tekrar değerlendirildiğinde geçersiz destek, kıyas sonucunu gizler.
const replay=create({summary:()=>s.battery},1.2,s.transitionEnd,C.period,5);
replay.watch(s.transitionEnd,3,true);
replay.watch(last.t,1,false);
const invalid=replay.finish(frames,s.strides,s.stop).range;
near(invalid.forecast.remainingM,p.remainingM);
near(invalid.forecast.phaseM,p.phaseM);
assert.equal(invalid.actualM,null);
assert.equal(invalid.errorPct,null);
assert.equal(invalid.phaseErrorPct,null);
const empty=simulate(4,C,{...base,cycles:5,charge:0}).summary.range;
for(const k of ['forecast','remainingM','actualM','errorPct','phaseErrorPct'])assert.equal(empty[k],null);
console.log('Çevrim sınırları, sabit menzil tahmini, batarya tükenmesi ve destek kaybı doğrulandı.');
