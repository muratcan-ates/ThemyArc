// Kayıtlı deneylerin kapsamını, ölçüm tanımlarını ve enerji bilançosunu koru.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
function read(group){
  const lines=fs.readFileSync(path.join(__dirname,'../examples/endurance-'+group+'.csv'),'utf8').trim().split(/\r?\n/);
  const keys=lines.shift().split(',');
  const rows=lines.map(line=>{
    const values=line.split(',');
    assert.equal(values.length,keys.length);
    return Object.fromEntries(keys.map((k,i)=>[k,['case','terrain','status'].includes(k)?values[i]:values[i]===''?null:Number(values[i])]));
  });
  assert.equal(new Set(rows.map(r=>r.case)).size,rows.length);
  for(const r of rows){
    for(const [k,v] of Object.entries(r))if(!['case','terrain','status'].includes(k))
      assert(v===null||Number.isFinite(v),r.case+': '+k);
    assert(r.steps<=3*r.full_cycles&&r.full_cycles<=r.cycles);
    assert(r.draw_j>=0&&r.motor_j>=0&&r.loss_j>=0);
    assert(r.min_voltage_v>0&&r.peak_current_a>=0&&r.min_torque_nm>=0&&r.min_torque_nm<=1.2);
    assert(Math.abs(r.motor_j+r.loss_j-r.draw_j)<2e-6);
    assert(Math.abs(360*(r.charge_pct-r.final_charge_pct)-r.draw_j)<.0002);
    if(!r.sag)assert.equal(r.loss_j,0);
    if(r.status==='complete'){
      assert.equal(r.full_cycles,r.cycles);
      assert.equal(r.steps,3*r.cycles);
      assert(r.min_contacts>=2);
      assert.equal(r.under_two_ms,0);
    }else if(r.status==='support_loss'){
      assert(r.min_contacts<2);
      assert(r.under_two_ms>0);
    }else if(r.status==='depleted')assert.equal(r.final_charge_pct,0);
    if(r.actual_mm!=null){
      assert.equal(r.status,'depleted');
      assert(r.actual_mm>0&&r.forecast_mm>=0&&r.phase_mm>=0);
      assert(Math.abs(r.error_pct-100*(r.forecast_mm-r.actual_mm)/r.actual_mm)<5e-6);
      assert(Math.abs(r.phase_error_pct-100*(r.phase_mm-r.actual_mm)/r.actual_mm)<5e-6);
    }else{
      assert.equal(r.error_pct,null);
      assert.equal(r.phase_error_pct,null);
    }
  }
  return rows;
}
const load=read('load'),lookup=(rows,key)=>rows.find(r=>r.case===key);
assert.equal(load.length,10);
for(const temp of [25,80])for(const thermal of [0,1])for(const sag of [0,1]){
  const r=lookup(load,'motor-'+temp+'-'+thermal+sag);
  assert(r);
  assert.equal(r.start_temp_c,temp);assert.equal(r.thermal,thermal);assert.equal(r.sag,sag);
  assert.equal(r.status,'complete');assert.equal(r.charge_pct,80);
  if(sag){assert(r.min_voltage_v<12);assert(r.loss_j>0)}
  else assert.equal(r.min_voltage_v,12);
}
const hot=lookup(load,'motor-80-11'),hotOff=lookup(load,'motor-80-01');
assert(hot.min_torque_nm<.7&&hotOff.min_torque_nm>1.1);
assert(hot.limited_ms>hotOff.limited_ms);
assert.equal(lookup(load,'empty').elapsed_s,0);
assert.equal(lookup(load,'empty').draw_j,0);
assert.equal(lookup(load,'short').draw_j,18);
assert(lookup(load,'short').min_voltage_v<hot.min_voltage_v);
const walk=read('walk');
assert.equal(walk.length,5);
const long=lookup(walk,'long');
assert.equal(long.cycles,30);assert.equal(long.steps,90);assert.equal(long.status,'complete');
assert(long.walk_mm>600&&long.elapsed_s>120);
assert.equal(long.actual_mm,null);
for(const terrain of ['flat','ridge','ripples','cross']){
  const r=lookup(walk,terrain);assert(r);assert.equal(r.terrain,terrain);assert.equal(r.cycles,15);
}
const range=read('range');
assert.equal(range.length,7);
const measured=range.filter(r=>r.terrain==='flat');
assert.equal(measured.length,6);
for(const r of measured){
  assert.equal(r.status,'depleted');
  assert(r.full_cycles>=3&&r.actual_mm>0&&r.phase_mm>=0);
  assert(r.min_contacts>=2);
  assert(Math.abs(r.phase_error_pct)<2);
}
assert(measured.filter(r=>Math.abs(r.phase_error_pct)<Math.abs(r.error_pct)).length>=5);
const ridge=lookup(range,'ridge');
assert.equal(ridge.status,'depleted');assert(ridge.under_two_ms>0);assert.equal(ridge.actual_mm,null);
console.log('22 dayanım koşusu, enerji bilançosu, tork sınırları, adım sayıları ve menzil ölçümleri doğrulandı.');
