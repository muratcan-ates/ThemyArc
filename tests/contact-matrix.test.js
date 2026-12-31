// ARC-4 • v0.13 deney kayıtlarını v0.12 ve aynı koşuldaki denetimsiz düşüşlerle karşılaştır.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
function read(name){
  const [header,...lines]=readFileSync(join(__dirname,'../examples',name+'.csv'),'utf8').trimEnd().split(/\r?\n/);
  const keys=header.split(',');
  return lines.map((line,i)=>{
    const cells=line.split(',');
    assert.equal(cells.length,keys.length,name+' satır '+(i+2));
    return Object.fromEntries(keys.map((k,j)=>[k,cells[j]]));
  });
}
const condition=r=>[r.terrain,r.failed_leg,r.friction,r.second_friction,r.axis,r.impulse_ns].join('/');
const feet=['1','2','3','4'];
const mixed=['0.65','0.25','0.45','0.55'];
const terrains=['ridge','flat','ripples','cross'];
function value(r,k){
  assert(r[k]?.trim()&&Number.isFinite(+r[k]),condition(r)+' '+k);
  return +r[k];
}
const mean=(rows,k)=>rows.reduce((s,r)=>s+value(r,k),0)/rows.length;
function checkFeet(r,profile){
  for(const leg of feet){
    const active=r.failed_leg!==leg;
    const changed=active&&r.second_friction&&(!r.surface_leg||r.surface_leg===leg);
    assert.equal(r['mu'+leg],profile[leg-1],condition(r)+' μ'+leg);
    assert.equal(r['estimate'+leg],active?profile[leg-1]:'',condition(r)+' tahmin '+leg);
    assert.equal(r['changes'+leg],changed?'2':'0',condition(r)+' geçiş '+leg);
  }
}
function checkWalk(r){
  const id=condition(r)+' ayak '+(r.drop_leg||r.surface_leg||'-');
  assert.equal(r.stop_reason,'',id);
  assert.equal(r.released,'9',id+' kalkış izni');
  assert.equal(r.steps,'9',id+' gerçek adım');
  assert.equal(r.walked,'1',id);
  const distances=['x1_mm','x2_mm','x3_mm'].map(k=>value(r,k));
  assert(distances.every(x=>x>0),id+' ileri hareket');
  assert(Math.abs(value(r,'walk_x_mm')-distances.reduce((s,x)=>s+x,0))<.000003,id+' toplam mesafe');
  const min=value(r,'walk_min_contacts'),under=value(r,'under_two_ms');
  assert(Number.isInteger(min)&&min>=0&&min<=3&&under>=0);
  assert.equal(min<2,under>0,id+' temas süresi');
  if(r.auto_rescue==='1')assert(min>=2,id+' iki destek');
}
function undisturbed(r,profile){
  assert.equal(r.auto_rescue,'1');
  assert.equal(r.seed,'42');
  assert.equal(r.drop_fraction,'');
  assert.equal(r.rescues,'0',condition(r)+' yanlış alarm');
  assert.equal(r.rescue_confirmed,'0');
  for(const k of ['drop_leg','drop_mm','lost','detection_ms','touch_ms','stable_load_ms','unloaded_ms'])
    assert.equal(r[k],'',condition(r)+' '+k);
  checkFeet(r,profile);
  checkWalk(r);
}
for(const [mode,size] of Object.entries({normal:16,slick:16,directions:8,surface:10})){
  const rows=read('contact-'+mode);
  const prev=read('adaptive-'+mode).filter(r=>r.adaptive==='1');
  assert.equal(rows.length,size,mode);
  assert.equal(prev.length,size,mode);
  assert.equal(new Set(rows.map(condition)).size,size,mode);
  assert.deepEqual(rows.map(condition).sort(),prev.map(condition).sort(),mode);
  for(const r of rows){
    assert.equal(r.surface_leg,'');
    undisturbed(r,feet.map(()=>r.friction));
    assert(value(r,'servo_error_deg')>0);
  }
  const before=mean(prev,'servo_error_deg'),after=mean(rows,'servo_error_deg');
  const fixed=mode==='normal'||mode==='slick';
  assert(fixed?after<before:after<=before,mode+' ortalama tepe takip hatası '+before+' → '+after);
}
// Bir ayak farklı bir yamaya basıp geri döndüğünde diğer tahminler değişmemeli.
const patches=read('contact-mixed');
assert.equal(patches.length,16);
for(const t of terrains)for(const leg of ['','1','2','3']){
  const r=patches.find(row=>row.terrain===t&&row.surface_leg===leg);
  assert(r,t+' yama '+leg);
  const mu=leg===''?'':leg==='1'?'0.25':'0.65';
  assert.equal(condition(r),[t,'4','0.65',mu,'x','0.24'].join('/'));
  undisturbed(r,mixed);
}
// Düşüş deneyi aynı ayak ve aynı yüzeyde kurtarma kapalı/açık eşleri içerir.
const drops=read('contact-rescue');
const off=drops.filter(r=>r.auto_rescue==='0'),on=drops.filter(r=>r.auto_rescue==='1');
assert.equal(drops.length,26);
assert.equal(off.length,13);
assert.equal(on.length,13);
const cases=terrains.flatMap(t=>['1','2','3'].map(leg=>[t,leg,feet.map(()=>'0.65')]));
cases.push(['ridge','1',mixed]);
for(const [t,leg,profile] of cases){
  const match=r=>r.terrain===t&&r.drop_leg===leg&&r.mu2===profile[1];
  const a=off.find(match),b=on.find(match);
  assert(a&&b,t+' düşüş çifti '+leg+' μ2='+profile[1]);
  for(const r of [a,b]){
    assert.equal(condition(r),t+'/4/0.65//x/0.24');
    assert.equal(r.surface_leg,'');
    assert.equal(r.drop_mm,'9');
    assert.equal(r.seed,'42');
    assert.equal(r.drop_fraction,'0.45');
    assert.equal(r.lost,'1');
    assert.equal(r.rescues,r.auto_rescue);
    assert.equal(r.rescue_confirmed,r.auto_rescue);
    const touch=value(r,'touch_ms');
    assert(touch>0&&value(r,'unloaded_ms')>=touch);
    assert(value(r,'stable_load_ms')>=touch+20-1e-6);
    checkFeet(r,profile);
    checkWalk(r);
  }
  assert.equal(a.detection_ms,'');
  const delay=value(b,'detection_ms');
  assert(delay>=1&&delay<2&&delay<+b.touch_ms);
  for(const k of ['touch_ms','stable_load_ms'])
    assert(+b[k]<+a[k],t+' ayak '+leg+' '+k);
}
assert(mean(on,'unloaded_ms')<mean(off,'unloaded_ms'),'ortalama yüksüz süre');
// Başka tohum ve düşüş zamanlarında, arızalı ayağın dört seçimini de sına.
// Kurtarma kapalıyken adım eksilebilir. Bu grubu v0.12 kıyasına katma.
const variants=read('contact-variation');
assert.equal(variants.length,24);
for(let k=0;k<4;k++)for(let j=0;j<3;j++){
  const id=[k+1,(k^[3,1,2][j])+1].join('/');
  const rows=variants.filter(r=>[r.failed_leg,r.drop_leg].join('/')===id);
  assert.deepEqual(rows.map(r=>r.auto_rescue),['0','1'],id);
  const [a,b]=rows;
  for(const r of rows){
    const t=['ridge','ripples','cross'][(k+j)%3];
    assert.equal(condition(r),[t,k+1,'0.65','','x','0.24'].join('/'));
    assert.equal(r.seed,'71');
    assert.equal(value(r,'drop_mm'),6+2*j);
    assert.equal(value(r,'drop_fraction'),[.18,.54,.83][j]);
    assert.equal(r.lost,'1');
    assert.equal(r.stop_reason,'');
    assert.equal(r.rescues,r.auto_rescue);
    assert.equal(r.rescue_confirmed,r.auto_rescue);
    assert(value(r,'stable_load_ms')>=value(r,'touch_ms')+20-1e-6);
  }
  checkWalk(b);
  assert(value(b,'detection_ms')>=1&&+b.detection_ms<=10);
  assert(+b.touch_ms<+a.touch_ms&&+b.stable_load_ms<+a.stable_load_ms,id);
}
console.log('50 önceki sürüm karşılaştırması, 16 karma yüzey, 13 sabit ve 12 değişik düşüş çifti doğrulandı.');
