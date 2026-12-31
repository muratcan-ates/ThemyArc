// Yeni deney çiftleri aynı koşulları kullanmalı. Sabit yüzeylerde eski
// yarının sonuçlarını bir önceki sürümün yayımlanmış kayıtlarıyla eşleştir.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
function read(name){
  const [header,...lines]=readFileSync(join(__dirname,'../examples',name+'.csv'),'utf8').trimEnd().split(/\r?\n/);
  const keys=header.split(',');
  return lines.map(line=>{
    const cells=line.split(',');
    assert.equal(cells.length,keys.length);
    return Object.fromEntries(keys.map((k,i)=>[k,cells[i]]));
  });
}
const compare=['terrain','failed_leg','friction','axis','impulse_ns'];
let pairs=0;
for(const [name,size] of Object.entries({surface:10,slick:16,normal:16,directions:8})){
  const rows=read('adaptive-'+name);
  const prev=name==='surface'?null:read('traction-'+name).filter(r=>r.traction==='1');
  assert.equal(rows.length,size*2);
  if(prev)assert.equal(prev.length,size);
  const seen=new Set();
  for(let j=0;j<size;j++){
    const a=rows[2*j],b=rows[2*j+1];
    assert.equal(a.adaptive,'0');
    assert.equal(b.adaptive,'1');
    for(const k of [...compare,'second_friction'])assert.equal(a[k],b[k]);
    seen.add(compare.map(k=>a[k]).join('/'));
    if(prev){
      for(const k of [...compare,'steps','walked','walk_x_mm','walk_min_contacts','walk_tilt_deg',
        'slip_mm','servo_error_deg','electric_j'])assert.equal(prev[j][k],a[k],name+' '+j+' '+k);
      assert.equal(b.changes,'0');
      assert.equal(b.second_friction,'');
    }else{
      assert.notEqual(b.second_friction,b.friction);
      assert.equal(b.changes,'2');
      for(const k of ['entry_delay_ms','return_delay_ms'])assert(+b[k]>=10&&+b[k]<1000);
    }
    assert.equal(+b.mu_estimate,+b.friction);
    assert.equal(b.stop_reason,'');
    assert.equal(b.walked,'1');
    assert.equal(b.released,'9');
    assert.equal(b.steps,'9');
    assert(+b.x1_mm>0&&+b.x2_mm>0&&+b.x3_mm>0);
    assert(+b.walk_min_contacts>=2&&+b.under_two_ms===0);
    assert(Math.abs(+b.walk_x_mm-b.x1_mm-b.x2_mm-b.x3_mm)<.000003);
    pairs++;
  }
  assert.equal(seen.size,size);
}
console.log(pairs+' çift kaydın koşulları, önceki sürüm, yüzey geçişleri ve yük süreleri doğrulandı.');
