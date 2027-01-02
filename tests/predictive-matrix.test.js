// Eşlenik deneylerde başlangıçları, adım sayısını ve fiziksel bilanço ölçümlerini denetle.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const identity=['case','terrain','roughness_mm','cycles','seed','noise_scale','mu','axis','impulse_ns','failed_leg'];
const strings=['case','terrain','axis','status'];
const controller=['interventions','risk_steps','max_shift_mm','min_predicted_load_n','min_predicted_time_s','active_s','peak_crouch_mm','softened_steps','min_lift_factor','first_loss_s'];
function compare(group,names){
  const lines=fs.readFileSync(path.join(__dirname,'../examples/predictive-'+group+'.csv'),'utf8').trim().split(/\r?\n/);
  const keys=lines.shift().split(',');
  const rows=lines.map(line=>{
    const cells=line.split(',');
    assert.equal(cells.length,keys.length);
    return Object.fromEntries(keys.map((k,i)=>[k,strings.includes(k)?cells[i]:cells[i]===''?null:Number(cells[i])]));
  });
  assert.deepEqual([...new Set(rows.map(r=>r.case))],names);
  assert.equal(rows.length,2*names.length);
  for(const r of rows){
    for(const [k,v] of Object.entries(r))if(!strings.includes(k))
      assert(v===null||Number.isFinite(v),r.case+': '+k);
    assert.equal(r.cycles,30);
    assert.equal(r.failed_leg,4);
    assert(r.predictive===0||r.predictive===1);
    assert(r.full_cycles>=0&&r.full_cycles<=r.cycles);
    assert(r.steps>=0&&r.steps<=3*r.full_cycles);
    assert(r.walk_tilt_deg>=0&&r.max_error_deg>=0&&r.limited_ms>=0);
    assert(r.under_two_ms>=0&&r.free_ms>=0&&r.free_ms<=r.under_two_ms+1e-6);
    assert(r.elapsed_s>=0&&r.elapsed_s<=123.020000+1e-6);
    assert(r.under_two_ms<=1000*r.elapsed_s&&r.limited_ms<=1000*r.elapsed_s);
    assert(r.draw_j>=0&&r.motor_j>=0&&r.loss_j>=0&&Math.abs(r.motor_j+r.loss_j-r.draw_j)<2e-6);
    // Her fizik koşusunun gerçek sonucunu esas al.
    if(r.status==='complete'){
      assert.equal(r.full_cycles,r.cycles);assert.equal(r.steps,90);
      assert(r.min_contacts>=2);assert(r.walk_mm>0);assert.equal(r.under_two_ms,0);assert.equal(r.free_ms,0);
    }
    if(r.status==='support_loss'){
      assert.equal(r.steps,90);assert(r.min_contacts<2);assert(r.under_two_ms>0);
    }
    if(r.status==='incomplete')assert(r.steps<90);
    if(!r.predictive)for(const k of controller)assert.equal(r[k],null,r.case+': '+k);
    else {
      assert(Number.isInteger(r.interventions)&&r.interventions>=0);
      assert(Number.isInteger(r.risk_steps)&&r.risk_steps>=0&&r.risk_steps<=90);
      assert(r.max_shift_mm>=0&&r.active_s>=0&&r.active_s<=r.elapsed_s);
      assert(r.peak_crouch_mm>=0);
      assert(Number.isInteger(r.softened_steps)&&r.softened_steps>=0&&r.softened_steps<=90);
      assert(r.min_lift_factor>0&&r.min_lift_factor<=1);
      if(r.status==='complete')assert.equal(r.first_loss_s,null);
      else if(r.under_two_ms>0)assert(r.first_loss_s>=3.02&&r.first_loss_s<=r.elapsed_s);
    }
  }
  const pairs=Object.fromEntries(names.map(name=>{
    const pair=rows.filter(r=>r.case===name);
    const [off,on]=pair;
    assert.equal(off.predictive,0);assert.equal(on.predictive,1);
    for(const k of identity)assert.equal(off[k],on[k],name+': '+k);
    return [name,pair];
  }));
  return pairs;
}
const terrain=compare('terrain',['flat','ridge','ripples','cross']);
const stress=compare('stress',['ridge-noise','ridge-friction','ridge-impact','ridge-height']);
for(const [name,[off,on]] of Object.entries(terrain)){
  assert.equal(off.steps,90,name);
  assert.equal(on.steps,90,name);
  assert.equal(on.status,'complete',name);
  assert.equal(on.under_two_ms,0,name);
  assert(on.min_contacts>=2&&on.walk_mm>0,name);
}
// v0.16 ile aynı ayarların korunduğunu doğrula.
const [ridgeOff,ridgeOn]=terrain.ridge;
assert.equal(ridgeOff.steps,90);
assert.equal(ridgeOff.min_contacts,1);
assert(Math.abs(ridgeOff.under_two_ms-64.217859)<1e-6);
assert(Math.abs(ridgeOff.walk_mm-705.395037)<1e-6);
assert.equal(ridgeOff.status,'support_loss');
assert.equal(ridgeOn.steps,90);
assert.equal(ridgeOn.min_contacts,2);
assert.equal(ridgeOn.under_two_ms,0);
assert.equal(ridgeOn.status,'complete');
assert(ridgeOn.walk_mm>0&&ridgeOn.interventions>0&&ridgeOn.max_shift_mm>0);
// Stres sonuçları: en yüksek tümsekte 89 adım ve sıfır destek kaybı.
for(const [name,[off,on]] of Object.entries(stress)){
  assert.equal(on.under_two_ms,0,name);assert(on.min_contacts>=2,name);
  assert(on.walk_mm>0,name);
  assert.equal(on.steps,name==='ridge-height'?89:90,name);
  assert.equal(on.status,name==='ridge-height'?'incomplete':'complete',name);
}
console.log('16 eşlenik koşu, enerji dengesi, sekiz açık koşuda en az iki destek ve yedi açık koşuda 90 adım doğrulandı.');
