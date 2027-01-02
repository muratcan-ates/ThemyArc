// Eşlenik nominal/stres/yüksek arazi deneyleri, v0.19 tarihsel uyum ve sınırlar.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const strings=new Set(['case','terrain','axis','status']);
const groups={terrain:['flat','ridge','ripples','cross'],
  stress:['ridge-noise','ridge-friction','ridge-impact','ridge-height'],
  exploratory:['ridge-22','ridge-25','cross-18','ripples-18','ridge-30','cross-24']};
function read(name){
  const lines=fs.readFileSync(path.join(__dirname,'../examples/'+name+'.csv'),'utf8').trim().split(/\r?\n/);
  const keys=lines.shift().split(',');assert.equal(new Set(keys).size,keys.length);
  return lines.map(line=>{
    const cells=line.split(',');assert.equal(keys.length,cells.length);
    return Object.fromEntries(keys.map((k,i)=>[k,strings.has(k)?cells[i]:cells[i]===''?null:Number(cells[i])]));
  });
}
const identity=['case','terrain','roughness_mm','cycles','seed','noise_scale','mu','axis','impulse_ns','failed_leg'];
const newFields=['terrain_adjusted_plans','terrain_max_x_offset_mm','terrain_max_z_offset_mm','terrain_transfer_limited_steps','terrain_transfer_max_reduction_mm'];
const pairs={};
for(const [group,names] of Object.entries(groups)){
  const rows=read('terrain-plan-'+group);
  const historical=read('replan-'+group).filter(r=>r.replan_enabled===1);
  assert.equal(rows.length,2*names.length);
  for(const name of names){
    const pair=rows.filter(r=>r.case===name);assert.equal(pair.length,2);pairs[name]=pair;
    const [off,on]=pair;
    assert.equal(off.terrain_plan_enabled,0);assert.equal(on.terrain_plan_enabled,1);
    for(const k of identity)assert.equal(off[k],on[k],name+': '+k);
    const prior=historical.find(r=>r.case===name);
    if(prior){for(const [k,v] of Object.entries(prior))if(k!=='replan_enabled')assert.equal(off[k],v,name+': v0.19 '+k);}
    else assert(['ridge-30','cross-24'].includes(name));
    for(const k of newFields)assert.equal(off[k],null,name+': '+k);
    for(const r of pair){
      for(const [k,v] of Object.entries(r))if(!strings.has(k))assert(v===null||Number.isFinite(v),name+': '+k);
      assert.equal(r.cycles,30);assert.equal(r.failed_leg,4);
      assert.equal(r.full_cycles,30);assert.equal(r.confirmed_steps,90);
      assert(r.min_contacts>=0&&r.under_two_ms>=r.free_ms&&r.under_two_ms>=0);
      assert(r.draw_j>=0&&r.motor_j>=0&&r.loss_j>=0);
      assert(Math.abs(r.motor_j+r.loss_j-r.draw_j)<=2e-6);
      assert(r.min_peak_gap_mm>=1&&r.mean_peak_gap_mm>=r.min_peak_gap_mm);
      assert(r.walk_mm>0&&r.elapsed_s<=123.020001);
      if(r.status==='support_loss')assert(r.under_two_ms>0||r.min_contacts<2);
      if(r.status==='complete')assert(r.min_contacts>=2&&r.under_two_ms===0);
    }
    assert.equal(on.status,'complete',name);
    assert.equal(on.under_two_ms,0,name);assert.equal(on.free_ms,0,name);
    assert(on.min_contacts>=2,name);
    assert(on.replan_total_max_shift_mm<=15.000001&&on.replan_total_max_shift_mm>=0);
    assert(Number.isInteger(on.terrain_adjusted_plans)&&on.terrain_adjusted_plans>=0&&on.terrain_adjusted_plans<=90);
    assert(Number.isInteger(on.terrain_transfer_limited_steps)&&on.terrain_transfer_limited_steps>=0&&on.terrain_transfer_limited_steps<=90);
    assert(on.terrain_transfer_max_reduction_mm>=0);
    assert(on.terrain_max_x_offset_mm>=0&&on.terrain_max_x_offset_mm<=18);
    assert(on.terrain_max_z_offset_mm>=0&&on.terrain_max_z_offset_mm<=12);
    if(on.roughness_mm<23)assert.equal(on.terrain_adjusted_plans,0);
  }
}
for(const name of ['ridge-25','ridge-30']){
  const [off,on]=pairs[name];
  assert(on.walk_tilt_deg<3&&on.walk_tilt_deg<off.walk_tilt_deg*.75);
  assert(on.walk_mm>off.walk_mm*1.08);
  assert(on.terrain_max_x_offset_mm>0&&on.terrain_adjusted_plans>0&&on.terrain_transfer_limited_steps>0);
}
assert.equal(pairs['ridge-30'][0].under_two_ms,4.042589);
assert(pairs['cross-24'][1].terrain_max_x_offset_mm>0&&pairs['cross-24'][1].terrain_max_z_offset_mm>0);
const short=read('terrain-plan-short');
assert.equal(short.length,2);
const [r0,r1]=short;
assert.equal(r0.terrain_plan_enabled,0);assert.equal(r1.terrain_plan_enabled,1);
assert.equal(r1.case,'ripples-25-short');assert.equal(r1.cycles,6);assert.equal(r1.confirmed_steps,18);
assert.equal(r1.under_two_ms,28.507168);assert.equal(r1.status,'support_loss');
for(const [k,v] of Object.entries(r0))if(k!=='terrain_plan_enabled'&&!newFields.includes(k))assert.equal(r1[k],v,'Yüksek dalgalı koruma: '+k);
for(const k of newFields)assert.equal(r1[k],0,'Yüksek dalgalı koruma: '+k);
console.log('28 uzun ve iki kısa eşlenik koşu: eski v0.19 kayıt eşitliği, 14 etkin koşuda 90 adım/0 destek kaybı; 25–30 mm ve çapraz X/Z sınırları doğrulandı.');
