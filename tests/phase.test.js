'use strict';
const assert=require('node:assert/strict');
const {create,scale}=require('../web/endurance.js');
const near=(a,b)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8,a+' ≠ '+b);
function run(rem=5,tailX=25,tail=true,{supportLoss=false,kick=false,neg=false}={}){
  const start=2,period=4,capacityWh=(26+rem)/3600;
  // İkinci çevrim 8 J ve 4 m; üçüncü 12 J ve 6 m.
  // 5 J kaldığında ortalama tam çevrimin (%50) yarısı beklenir.
  const data=[[2,0,4],[6,10,6],[8,neg?0:11,8],[10,14,14],[12,neg?0:18,18],[14,20,26]];
  if(tail)data.push([16,tailX,26+rem]);
  const frames=data.map(([t,x,j])=>({t,x,battery:{charge:100*(26+rem-j)/(26+rem),drawWh:j/3600}}));
  const meter={summary:()=>({capacityWh,remainingWh:tail?0:rem/3600,depleted:tail})};
  const run=create(meter,1.2,start,period,4);
  for(const f of frames)run.watch(f.t,f.t===16&&supportLoss?1:2,f.t===2||f.t===16&&kick);
  const strides=Array.from({length:3},()=>({steps:[0,1,2]}));
  return run.finish(frames,strides,tail?'Pil bitti':null).range;
}
const result=run(),p=result.forecast;
near(p.remainingM,2.5);
near(p.phaseM,3.25);
near(result.actualM,5);
near(result.errorPct,-50);
near(result.phaseErrorPct,-35);
assert.equal(run(5,50).forecast.phaseM,p.phaseM);
assert.equal(run(5,0,false).forecast.phaseM,p.phaseM);
assert.equal(run(5,0,false).actualM,null);
near(run(10).forecast.phaseM,5);
near(run(15).forecast.phaseM,8.25);
assert.equal(run(5,25,true,{supportLoss:true}).actualM,null);
assert.equal(run(5,25,true,{kick:true}).phaseErrorPct,null);
assert.equal(run(5,25,true,{neg:true}).forecast.phaseM,null);
near(scale({yaw:0,hip:3,knee:-2},{yaw:1,hip:1.2,knee:.5}),.25);
near(scale({yaw:1,hip:-1,knee:0},{yaw:1,hip:1,knee:0}),1);
console.log('Faz tahmini geçmiş çevrimlerden sızdırmaz hesaplanıyor; negatif hareket ve destek kaybı ayrıştırıldı.');
