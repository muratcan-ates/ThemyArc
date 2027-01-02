// Eşlenik deney kayıtları ve v0.17 tarihsel fizik sonuçlarının korunması.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const strings=new Set(['case','terrain','axis','status']);
const identity=['case','terrain','roughness_mm','cycles','seed','noise_scale','mu','axis','impulse_ns','failed_leg'];
const read=file=>{
  const lines=fs.readFileSync(path.join(__dirname,'../examples/'+file+'.csv'),'utf8').trim().split(/\r?\n/);
  const keys=lines.shift().split(',');
  return lines.map(line=>{
    const cells=line.split(',');
    assert.equal(keys.length,cells.length);
    return Object.fromEntries(keys.map((k,i)=>[k,strings.has(k)?cells[i]:cells[i]===''?null:Number(cells[i])]));
  });
};
const near=(a,b,epsilon=2e-6)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=epsilon,a+' != '+b);
function group(name,cases){
  const rows=read('clearance-'+name);
  assert.equal(rows.length,2*cases.length);
  const pairs=Object.fromEntries(cases.map(key=>[key,rows.filter(r=>r.case===key)]));
  for(const [key,pair] of Object.entries(pairs)){
    assert.equal(pair.length,2,key);
    assert.equal(pair[0].clearance_enabled,0,key);
    assert.equal(pair[1].clearance_enabled,1,key);
    for(const k of identity)assert.equal(pair[0][k],pair[1][k],key+': '+k);
    for(const r of pair){
      for(const [k,v] of Object.entries(r))if(!strings.has(k))assert(v===null||Number.isFinite(v),key+': '+k);
      assert.equal(r.cycles,30);assert.equal(r.failed_leg,4);
      assert(Number.isInteger(r.full_cycles)&&r.full_cycles>=0&&r.full_cycles<=30);
      assert(Number.isInteger(r.confirmed_steps)&&r.confirmed_steps>=0&&r.confirmed_steps<=90);
      assert(Number.isInteger(r.saved_frame_steps)&&r.saved_frame_steps>=0&&r.saved_frame_steps<=90);
      assert(r.free_ms>=0&&r.under_two_ms>=r.free_ms-1e-6);
      assert(r.elapsed_s>=0&&r.elapsed_s<=123.020001);
      assert(r.under_two_ms<=1000*r.elapsed_s&&r.limited_ms<=1000*r.elapsed_s);
      assert(r.draw_j>=0&&r.motor_j>=0&&r.loss_j>=0);near(r.motor_j+r.loss_j,r.draw_j);
      if(r.confirmed_steps>0){
        assert(r.min_peak_gap_mm>=1-1e-6);
        assert(r.mean_peak_gap_mm>=r.min_peak_gap_mm-1e-6);
      }
      if(r.clearance_enabled){
        assert(Number.isInteger(r.adjusted_plans)&&r.adjusted_plans>=0&&r.adjusted_plans<=90);
        assert(r.max_lift_upper_bound_mm>0&&r.max_lift_upper_bound_mm<=12+1e-6);
      }else{
        assert.equal(r.adjusted_plans,null);assert.equal(r.max_lift_upper_bound_mm,null);
      }
      if(r.status==='complete'){
        assert.equal(r.full_cycles,30);
        assert.equal(r.confirmed_steps,90);
        assert(r.min_contacts>=2&&r.walk_mm>0);
        assert.equal(r.under_two_ms,0);assert.equal(r.free_ms,0);
      }
      if(r.status==='incomplete')assert(r.confirmed_steps<90||r.full_cycles<30);
      if(r.status==='support_loss')assert(r.under_two_ms>0||r.min_contacts<2);
    }
  }
  // Kapalı kontrolün v0.17 ile fiziksel eşleşmesini kontrol et.
  if(name!=='exploratory'){
    const previous=read('predictive-'+name).filter(r=>r.predictive===1);
    for(const r of previous){
      const off=pairs[r.case][0];
      for(const k of ['full_cycles','min_contacts','under_two_ms','free_ms','elapsed_s','walk_mm','walk_tilt_deg','motor_j','loss_j','draw_j','max_error_deg','limited_ms'])near(off[k],r[k]);
      assert.equal(off.saved_frame_steps,r.steps);
    }
  }
  return pairs;
}
const terrain=group('terrain',['flat','ridge','ripples','cross']);
const stress=group('stress',['ridge-noise','ridge-friction','ridge-impact','ridge-height']);
group('exploratory',['ridge-22','ridge-25','cross-18','ripples-18']);
for(const [key,[off,on]] of Object.entries({...terrain,...stress})){
  assert.equal(on.status,'complete',key);
  assert.equal(on.confirmed_steps,90,key);
  assert.equal(on.under_two_ms,0,key);
}
const [before,after]=stress['ridge-height'];
assert.equal(before.saved_frame_steps,89);
assert.equal(before.confirmed_steps,90);
near(before.min_peak_gap_mm,1.040144,1e-6);
assert(after.min_peak_gap_mm>before.min_peak_gap_mm+.2);
assert(after.adjusted_plans>0);
console.log('24 eşlenik koşu: gerçek fizik bilançosu, tarihsel v0.17 eşleşmesi, 90 adım, sıfır destek kaybı ve açıklık iyileşmesi doğrulandı.');
