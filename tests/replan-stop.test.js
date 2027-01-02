// ARC-4 • Batarya bitince plan, yalnız doğrulanan fizik olayları kadar ilerler.
'use strict';
const assert=require('node:assert/strict');
const {simulate}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={terrain:'ridge',roughness:25,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
  resistanceOhm:.25,avoid:true,power:true,tracking:true,priority:'auto',charge:80,startTemp:25,
  predictive:true,clearance:true,replan:true};
const run=capacityWh=>simulate(4,C,{...base,capacityWh});

// Arızadan sonra nominal yürüyüş başlamadan batarya biter: gelecekteki
// adımların hiçbiri plan ya da başarı kaydı olarak oluşturulamaz.
const before=run(.001);
assert(before.summary.battery.depleted&&before.summary.stop);
assert(before.frames.at(-1).t<before.summary.transitionEnd);
assert.equal(before.summary.strides.length,0);
assert.equal(before.summary.stepAudit.confirmedSteps,0);
assert.equal(before.summary.replanControl.plannedSteps,0);
assert.deepEqual(before.summary.replanControl.steps,[]);

// İkinci adım gerçekten kalktıktan sonra ama yere yeniden yüklenmeden
// batarya biter. Adım komut edilmiş ve ≥1 mm açıklık gözlenmiş olsa da
// yeniden yüklenme yokken tamamlanma olarak sayılamaz.
const {summary:s,frames}=run(.00292);
assert(s.battery.depleted&&s.stop);
assert(frames.at(-1).t<s.transitionEnd+C.period);
assert.equal(s.strides.length,0);
assert.equal(s.replanControl.plannedSteps,2);
assert.equal(s.stepAudit.confirmedSteps,1);
assert.equal(s.stepAudit.skippedSteps,1);
assert.equal(s.replanControl.confirmedSteps,1);
assert.equal(s.replanControl.skippedSteps,1);
assert.equal(s.replanControl.steps.length,2);
const [first,last]=s.replanControl.steps;
assert(first.confirmed&&first.landAt!==null);
assert(last.maxGapMM>=1&&last.clearAt!==null&&last.releasedAt!==null);
assert.equal(last.landAt,null);
assert.equal(last.confirmed,false);
assert(last.t<last.clearAt&&last.clearAt<=frames.at(-1).t);
assert.equal(frames.find(f=>f.t===last.clearAt).legs[last.leg].normal,0);
assert.equal(s.replanControl.confirmedSteps,s.replanControl.steps.filter(p=>p.confirmed).length);
console.log('Erken batarya duruşu: gelecekteki adım kaydı yok; havadaki eksik adım başarı sayılmadı.');
