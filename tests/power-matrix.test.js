// ARC-4 • Kaydedilmiş koşul çiftlerini ve birim dönüşümlerini karşılaştır.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<=tol,a+' ≠ '+b);
function read(name,n){
  const lines=readFileSync(join(__dirname,'../examples/power-'+name+'.csv'),'utf8').trimEnd().split(/\r?\n/);
  const keys=lines.shift().split(',');
  assert.equal(lines.length,n);
  return lines.map(line=>{
    const c=line.split(',');
    assert.equal(c.length,keys.length);
    const r=Object.fromEntries(keys.map((k,i)=>[k,c[i]]));
    for(const k of ['end_s','servo_deg','peak_s','total_j','used_mwh','charge_pct','final_hottest_c','peak_temp_c'])
      assert(r[k]!==''&&Number.isFinite(+r[k]),k);
    near(+r.total_j,3.6*r.used_mwh);
    near(+r.initial_charge_pct-r.used_mwh/100,+r.charge_pct);
    assert(+r.charge_pct>=0&&+r.charge_pct<=+r.initial_charge_pct);
    assert(+r.peak_temp_c>=Math.max(+r.final_hottest_c,+r.initial_temp_c)&&+r.peak_s<=+r.end_s);
    return r;
  });
}
function completed(r){
  assert.equal(r.completed,'1');
  assert.equal(r.stop,'');
  assert.equal(r.steps,'9');
  assert(+r.min_contacts>=2&&+r.under_two_ms===0);
  assert(+r.walk_mm>0&&+r.j_per_m>0&&+r.total_j>r.walk_mm*r.j_per_m/1000);
  if(r.course==='clear')assert.equal(r.min_gap_mm+r.posts_mm,'');
  else assert(+r.min_gap_mm>=2&&r.posts_mm);
  const modes=r.modes.split('|'),reasons=r.reasons.split('|'),strides=r.strides_mm.split('|').map(Number);
  for(const a of [modes,reasons,strides])assert.equal(a.length,9);
  for(const [i,s] of strides.entries()){
    assert(s>=12&&s<=30&&(!i||Math.abs(s-strides[i-1])<=3));
    assert(['balance','pace','economy'].includes(modes[i]));
    if(r.priority!=='auto'){
      assert.equal(modes[i],r.priority);
      assert.equal(reasons[i],'manual');
    }
  }
}
function pair(a,b){
  completed(a);completed(b);
  for(const key of ['case','terrain','failed_leg','mu','course','posts_mm','priority','initial_charge_pct','initial_temp_c'])
    assert.equal(a[key],b[key],key);
  assert.deepEqual([a.tracking,b.tracking],['0','1']);
}
const terrains=['ridge','flat','ripples','cross'];
for(const name of ['normal','slick']){
  const rows=read(name,32);
  for(let i=0;i<16;i++){
    const [a,b]=rows.slice(2*i,2*i+2);
    pair(a,b);
    assert.equal(a.terrain,terrains[Math.floor(i/4)]);
    assert.equal(+a.failed_leg,i%4+1);
    assert.equal(+a.mu,name==='normal' ? .65 : .25);
    assert.equal(a.course,'clear');
    // Yanal yay üretilmediyse fren seçiminin tek başına etkisi olmamalı.
    assert.deepEqual({...a,tracking:'1'},b);
  }
}
const posts=read('posts',8);
for(const [i,t] of terrains.entries()){
  const [a,b]=posts.slice(2*i,2*i+2);
  pair(a,b);
  assert.equal(a.terrain,t);
  assert.equal(a.course,'custom');
  assert.equal(a.priority,'auto');
  if(t==='ripples')assert.equal(a.posts_mm,'166/-68/4');
}
const demo=read('demo',15);
const names=['pace','balance','economy','auto','auto','auto'];
for(const [i,key] of ['pair','pair','pair','pair','threshold','warm'].entries()){
  const [a,b]=demo.slice(2*i,2*i+2);
  pair(a,b);
  assert.equal(a.case,key);
  assert.equal(a.course,'pair');
  assert.equal(a.priority,names[i]);
  assert(+b.walk_mm>.99*a.walk_mm);
  if(i===0||i===3)assert(+b.servo_deg<.6*a.servo_deg);
  if(key==='threshold')assert(b.reasons.startsWith('clear|')&&b.reasons.includes('charge'));
  if(key==='warm')assert(b.reasons.startsWith('heat|')&&+b.final_hottest_c<+b.initial_temp_c);
}
const [reserve,empty,blocked]=demo.slice(12);
for(const r of [reserve,empty,blocked]){
  assert.equal(r.completed,'0');
  assert.equal(r.j_per_m,'');
}
assert.equal(reserve.stop,'empty');
assert.equal(+reserve.charge_pct,0);
near(+reserve.total_j,18);
assert(+reserve.end_s>3&&+reserve.end_s<15);
assert.equal(empty.stop,'empty');
assert.equal(+empty.end_s,0);
assert.equal(+empty.total_j,0);
assert.equal(empty.modes,'');
assert.equal(blocked.stop,'blocked');
assert(+blocked.min_gap_mm>0);
console.log('87 kayıt doğrulandı. Açık yolda 32 eşleşme, engellerde 10 çift ve üç erken duruş.');
