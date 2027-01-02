// Eşlenik 30 çevrimlik kayıtların denetimi: fiziksel adım, enerji ve v0.18 geriye uyumluluğu.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const strings=new Set(['case','terrain','axis','status']);
const groups={
  terrain:['flat','ridge','ripples','cross'],
  stress:['ridge-noise','ridge-friction','ridge-impact','ridge-height'],
  exploratory:['ridge-22','ridge-25','cross-18','ripples-18'],
};
function read(name){
  const lines=fs.readFileSync(path.join(__dirname,'../examples/'+name+'.csv'),'utf8').trim().split(/\r?\n/);
  const keys=lines.shift().split(',');
  assert.equal(new Set(keys).size,keys.length);
  return lines.map(line=>{
    const cells=line.split(',');assert.equal(keys.length,cells.length);
    return Object.fromEntries(keys.map((k,i)=>[k,strings.has(k)?cells[i]:cells[i]===''?null:Number(cells[i])]));
  });
}
const identity=['case','terrain','roughness_mm','cycles','seed','noise_scale','mu','axis','impulse_ns','failed_leg'];
const numberFields=['replanned_steps','retimed_steps','shortened_steps','replan_max_peak_advance','replan_max_stride_reduction_mm','replan_support_steps','replan_total_max_shift_mm'];
const collected={};
for(const [group,cases] of Object.entries(groups)){
  const rows=read('replan-'+group);
  const previous=read('clearance-'+group).filter(r=>r.clearance_enabled===1);
  assert.equal(rows.length,cases.length*2);
  for(const name of cases){
    const pair=rows.filter(r=>r.case===name);assert.equal(pair.length,2);
    const [off,on]=pair;collected[name]=pair;
    assert.equal(off.replan_enabled,0);assert.equal(on.replan_enabled,1);
    for(const k of identity)assert.equal(off[k],on[k],name+': '+k);
    const old=previous.find(r=>r.case===name);assert(old);
    for(const [k,v] of Object.entries(old))if(k!=='clearance_enabled')assert.equal(off[k],v,name+': v0.18 '+k);
    for(const k of numberFields)assert.equal(off[k],null);
    for(const r of pair){
      for(const [k,v] of Object.entries(r))if(!strings.has(k))assert(v===null||Number.isFinite(v),name+': '+k);
      assert.equal(r.cycles,30);assert.equal(r.failed_leg,4);
      assert(Number.isInteger(r.confirmed_steps)&&r.confirmed_steps>=0&&r.confirmed_steps<=90);
      assert(Number.isInteger(r.saved_frame_steps)&&r.saved_frame_steps>=0&&r.saved_frame_steps<=90);
      assert(r.free_ms>=0&&r.under_two_ms>=r.free_ms-1e-6);
      assert(r.elapsed_s>=0&&r.elapsed_s<=123.020001);
      assert(r.under_two_ms<=1000*r.elapsed_s&&r.limited_ms<=1000*r.elapsed_s);
      assert(r.draw_j>=0&&r.motor_j>=0&&r.loss_j>=0);
      assert(Math.abs(r.motor_j+r.loss_j-r.draw_j)<=2e-6);
      assert(r.min_peak_gap_mm>=1-1e-6&&r.mean_peak_gap_mm>=r.min_peak_gap_mm-1e-6);
      if(r.status==='incomplete')assert(r.confirmed_steps<90||r.full_cycles<30);
      if(r.status==='support_loss')assert(r.under_two_ms>0||r.min_contacts<2);
      if(r.replan_enabled){
        for(const k of ['replanned_steps','retimed_steps','shortened_steps','replan_support_steps'])assert(Number.isInteger(r[k])&&r[k]>=0&&r[k]<=90,name+': '+k);
        assert(r.replanned_steps>=Math.max(r.retimed_steps,r.shortened_steps));
        assert(r.replan_max_peak_advance>=0&&r.replan_max_peak_advance<=.100001);
        assert(r.replan_max_stride_reduction_mm>=0&&r.replan_max_stride_reduction_mm<=3.000001);
        assert(r.replan_total_max_shift_mm>=0&&r.replan_total_max_shift_mm<=23.000001);
      }
    }
    assert.equal(on.status,'complete',name);
    assert.equal(on.full_cycles,30,name);assert.equal(on.confirmed_steps,90,name);
    assert.equal(on.under_two_ms,0,name);assert.equal(on.free_ms,0,name);
    assert(on.min_contacts>=2&&on.walk_mm>0,name);
  }
}
for(const name of ['ridge-22','ridge-25']){
  const [off,on]=collected[name];
  assert.equal(off.confirmed_steps,89);
  assert(off.under_two_ms>0&&on.retimed_steps>0&&on.replan_support_steps>0);
}
assert.equal(collected['ridge-25'][0].under_two_ms,16.029632);
assert(collected['ripples-18'][0].under_two_ms>0);
console.log('24 eşlenik koşu: v0.18 fizik eşitliği, gerçek adımlar, enerji, komut sınırları ve 12 etkin koşulda sıfır destek kaybı doğrulandı.');
