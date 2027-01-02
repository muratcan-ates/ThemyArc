// ARC-4: active v0.21 runs vs prior v0.20 records and rerun controls.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const groups={terrain:['flat','ridge','ripples','cross'],stress:['ridge-noise','ridge-friction','ridge-impact','ridge-height'],exploratory:['ridge-22','ridge-25','cross-18','ripples-18','ridge-30','cross-24'],ripple:['ripples-25'],fault:['ridge-25-rear-left','ridge-30-rear-left']};
const strings=new Set(['case','terrain','axis','status']);
function read(name){
 const lines=fs.readFileSync(path.join(__dirname,'../examples/'+name+'.csv'),'utf8').trim().split(/\r?\n/);
 const keys=lines.shift().split(',');assert.equal(new Set(keys).size,keys.length);
 return lines.map(line=>{const cells=line.split(',');assert.equal(cells.length,keys.length);return Object.fromEntries(keys.map((k,i)=>[k,strings.has(k)?cells[i]:cells[i]===''?null:Number(cells[i])]));});
}
const pairs={},identity=['case','terrain','roughness_mm','cycles','seed','noise_scale','mu','axis','impulse_ns','failed_leg'];
for(const [group,names] of Object.entries(groups)){
 const rows=read('stability-plan-'+group);assert.equal(rows.length,names.length*2);
 const historic=['terrain','stress','exploratory'].includes(group)?read('terrain-plan-'+group).filter(r=>r.terrain_plan_enabled===1):null;
 for(const name of names){
  const pair=rows.filter(r=>r.case===name);assert.equal(pair.length,2);pairs[name]=pair;
  const [off,on]=pair;assert.equal(off.stability_plan_enabled,0);assert.equal(on.stability_plan_enabled,1);
  for(const field of identity)assert.equal(on[field],off[field],name+': '+field);
  if(historic){const prior=historic.find(r=>r.case===name);assert(prior);
   for(const [k,v] of Object.entries(prior))if(k!=='terrain_plan_enabled')assert.equal(off[k],v,name+' prior '+k);
   assert.equal(off.support_loss_events,null);
   // Outside the narrow correction gates, v0.20 records remain byte-equivalent at CSV precision.
   if(!['ridge-25','ridge-30'].includes(name))for(const [k,v] of Object.entries(prior))if(k!=='terrain_plan_enabled')assert.equal(on[k],v,name+' unchanged '+k);
  }
  for(const r of pair){
   for(const [k,v] of Object.entries(r))if(!strings.has(k))assert(v===null||Number.isFinite(v),name+' '+k);
   assert.equal(r.cycles,30);assert.equal(r.full_cycles,30);assert.equal(r.failed_leg,group==='fault'?3:4);
   assert(r.under_two_ms>=r.free_ms&&r.free_ms>=0);
   assert(Math.abs(r.motor_j+r.loss_j-r.draw_j)<=2e-6);
   assert(r.min_peak_gap_mm>=1&&r.mean_peak_gap_mm>=r.min_peak_gap_mm);
   assert(r.walk_mm>0);
  }
  assert.equal(on.confirmed_steps,90,name);assert.equal(on.saved_frame_steps,90,name);assert.equal(on.status,'complete',name);
  assert.equal(on.min_contacts,2,name);assert.equal(on.under_two_ms,0,name);assert.equal(on.free_ms,0,name);
  assert.equal(on.support_loss_events,0,name);assert.equal(on.longest_loss_ms,0,name);
  assert(on.replan_max_peak_advance<=.120001);
  assert(on.max_stability_cushion<=.300001&&on.max_stability_cushion>=0);
  assert(Number.isInteger(on.stability_cushioned_steps)&&on.stability_cushioned_steps>=0&&on.stability_cushioned_steps<=90);
 }
}
const [r0,r1]=pairs['ripples-25'];
assert.equal(r0.confirmed_steps,90);assert.equal(r0.support_loss_events,7);assert.equal(r0.under_two_ms,67.808693);assert.equal(r0.free_ms,44.402509);
assert.equal(r1.stability_cushioned_steps,17);assert.equal(r1.max_stability_cushion,.3);
for(const h of [25,30]){const [off,on]=pairs['ridge-'+h+'-rear-left'];assert.equal(off.confirmed_steps,89);assert.equal(on.replan_max_peak_advance,.12);}
assert.equal(pairs['ridge-25-rear-left'][0].under_two_ms,14.794706);
console.log('17 full paired records: 14 historical controls, 3 fresh controls, 17 active runs; support, step, gap, and energy invariants passed.');
