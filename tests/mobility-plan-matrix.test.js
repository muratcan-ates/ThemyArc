// v0.22: gerçek ilerleme, fiziksel adımlar, destek, enerji ve arıza sınırları.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const groups={terrain:['flat','ridge','ripples','cross'],stress:['ridge-noise','ridge-friction','ridge-impact','ridge-height'],
 exploratory:['ridge-22','ridge-25','cross-18','ripples-18','ridge-30','cross-24'],ripple:['ripples-25'],
 fault:['ridge-25-rear-left','ridge-30-rear-left'],front:['ripples-25-front-1','ripples-25-front-2']};
const strings=new Set(['case','terrain','axis','status','progress_final_status']);
const primary=new Set(['ridge-25','ridge-30','ridge-25-rear-left','ridge-30-rear-left']);
function read(name){
 const lines=fs.readFileSync(path.join(__dirname,'../examples/'+name+'.csv'),'utf8').trim().split(/\r?\n/);
 const keys=lines.shift().split(',');assert.equal(new Set(keys).size,keys.length);
 return lines.map(line=>{const cells=line.split(',');assert.equal(cells.length,keys.length);return Object.fromEntries(keys.map((k,i)=>[k,cells[i]===''?null:strings.has(k)?cells[i]:Number(cells[i])]));});
}
const pairs={};let steps=0;
for(const [group,names] of Object.entries(groups)){
 const rows=read('mobility-plan-'+group);assert.equal(rows.length,names.length*2);
 const prior=group==='front'?null:read('stability-plan-'+group).filter(r=>r.stability_plan_enabled===1);
 for(const name of names){
  const pair=rows.filter(r=>r.case===name);assert.equal(pair.length,2);pairs[name]=pair;
  const [off,on]=pair;assert.equal(off.mobility_plan_enabled,0);assert.equal(on.mobility_plan_enabled,1);
  for(const key of ['case','terrain','roughness_mm','cycles','seed','noise_scale','mu','axis','impulse_ns','failed_leg'])assert.equal(off[key],on[key],name+': '+key);
  const old=prior?.find(r=>r.case===name);
  if(old){for(const [k,v] of Object.entries(old))if(k!=='stability_plan_enabled'){
    assert.equal(off[k],v,name+' v0.21 '+k);
    if(!primary.has(name))assert.equal(on[k],v,name+' unchanged '+k);
  }}
  for(const r of pair){
   for(const [k,v] of Object.entries(r))if(!strings.has(k))assert(v===null||Number.isFinite(v),name+' '+k);
   assert.equal(r.cycles,30);assert.equal(r.full_cycles,30);
   assert(r.under_two_ms>=r.free_ms&&r.free_ms>=0);assert(Math.abs(r.motor_j+r.loss_j-r.draw_j)<=2e-6);
   assert(r.min_peak_gap_mm>=1&&r.mean_peak_gap_mm>=r.min_peak_gap_mm);
   if(r.progress_net_mm!==null)assert.equal(r.progress_net_mm,r.walk_mm,name+' exact world net');
  }
  assert.equal(on.progress_observed_cycles,30,name);assert.equal(on.progress_completed_cycles,30,name);
  if(group!=='front'){
   assert.equal(on.status,'complete',name);assert.equal(on.confirmed_steps,90,name);assert.equal(on.saved_frame_steps,90,name);
   assert.equal(on.min_contacts,2,name);assert.equal(on.under_two_ms,0,name);assert.equal(on.free_ms,0,name);assert.equal(on.support_loss_events,0,name);
   assert(on.walk_mm>0);steps+=on.confirmed_steps;
  }
  if(primary.has(name)){
   assert(on.walk_mm>off.walk_mm*1.06&&on.walk_mm<off.walk_mm*1.08);
   assert(on.draw_j>off.draw_j&&on.draw_j<off.draw_j*1.03);
   assert(on.draw_j/on.walk_mm<off.draw_j/off.walk_mm);
   assert.equal(on.walk_tilt_deg,off.walk_tilt_deg);
   assert.equal(on.terrain_max_x_offset_mm,30);assert.equal(off.terrain_max_x_offset_mm,18);
   assert.equal(on.progress_adjusted_plans,24);
   assert(on.progress_stalled_cycles<off.progress_stalled_cycles);
   assert(on.progress_first_stall_cycle>off.progress_first_stall_cycle);
   assert.equal(on.progress_final_status,'stalled');
   assert.equal(on.ridge_crest_x_mm,120);
   assert(on.rear_min_max_x_mm<on.ridge_crest_x_mm); // no traversal claim
   assert(on.rear_min_last_x_mm<=on.rear_min_max_x_mm);
  }else assert.equal(on.progress_adjusted_plans,0);
  if(group==='front'){
   const ignored=new Set(['mobility_plan_enabled']);
   for(const [k,v] of Object.entries(off))if(!ignored.has(k))assert.equal(on[k],v,name+' no new front intervention '+k);
   assert(on.under_two_ms>0&&on.status!=='complete');
  }
 }
}
assert.equal(steps,1530);
assert.equal(pairs['ripples-25-front-1'][1].confirmed_steps,90);
assert.equal(pairs['ripples-25-front-2'][1].confirmed_steps,75);
console.log('17 retained long scenarios: 1,530 physical steps, zero support loss; four gains and two known front-fault limits verified.');
