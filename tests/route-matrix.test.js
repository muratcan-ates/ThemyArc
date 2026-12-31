// ARC-4 • Olağan enerji, engel geçişi ve kontrollü duruş kayıtları.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
function read(name){
  const lines=readFileSync(join(__dirname,'../examples',name+'.csv'),'utf8').trimEnd().split(/\r?\n/);
  const keys=lines.shift().split(',');
  return lines.map((line,i)=>{
    // Son alan, virgül içerebilen durma gerekçesidir.
    const c=line.split(',');
    const row=c.slice(0,keys.length-1).concat(c.slice(keys.length-1).join(','));
    assert(c.length>=keys.length,name+' eksik alan, satır '+(i+2));
    return Object.fromEntries(keys.map((k,j)=>[k,row[j]]));
  });
}
const terrains=['ridge','flat','ripples','cross'];
function val(r,k){
  assert(r[k]!==''&&Number.isFinite(+r[k]),k);
  return +r[k];
}
function completed(r){
  assert.equal(r.completed,'1');
  assert.equal(r.stop_reason+r.hit_s+r.blocked_s,'');
  assert.equal(r.plans,'9');
  assert.equal(r.steps,'9');
  assert(val(r,'min_contacts')>=2&&val(r,'under_two_ms')===0);
  const joules=val(r,'walk_j'),mm=val(r,'walk_mm');
  assert(joules>0&&joules<val(r,'total_j')&&mm>0);
  assert(Math.abs(val(r,'j_per_m')-1000*joules/mm)<.0001);
}
function pairs(rows,key){
  const out=[];
  for(let i=0;i<rows.length;i+=2){
    const a=rows[i],b=rows[i+1];
    assert.deepEqual([a[key],b[key]],['0','1']);
    for(const k of ['terrain','failed_leg','mu','route','avoid','economy','posts'])
      if(k!==key)assert.equal(a[k],b[k],k);
    out.push([a,b]);
  }
  return out;
}
for(const name of ['normal','slick']){
  const rows=read('route-'+name),old=read('contact-'+name);
  assert.equal(rows.length,32);
  let gains=0;
  for(const [i,[a,b]] of pairs(rows,'economy').entries()){
    assert.equal(a.terrain,terrains[Math.floor(i/4)]);
    assert.equal(+a.failed_leg,i%4+1);
    assert.equal(a.mu,name==='normal'?'0.65':'0.25');
    for(const r of [a,b]){
      completed(r);
      assert.equal(r.route,'clear');
      assert.equal(r.posts+r.min_gap_mm+r.commands,'');
      assert.equal(r.deflections,'0');
    }
    for(const [k,l] of [['terrain','terrain'],['failed_leg','failed_leg'],['mu','friction'],['total_j','electric_j'],
       ['walk_mm','walk_x_mm'],['servo_deg','servo_error_deg']])assert.equal(a[k],old[i][l],k);
    if(+a.failed_leg<3)assert.equal(b.j_per_m,a.j_per_m);
    assert(+b.j_per_m<=+a.j_per_m);
    if(+b.j_per_m<+a.j_per_m)gains++;
  }
  assert(gains>0);
}
for(const name of ['posts','demo']){
  const rows=read('route-'+name);
  assert.equal(rows.length,name==='posts'?16:12);
  const ids=new Set();
  for(const [a,b] of pairs(rows,'avoid')){
    const id=[a.route,a.terrain,a.economy].join('/');
    assert(!ids.has(id));
    ids.add(id);
    assert.equal(a.failed_leg,'4');
    assert.equal(a.mu,'0.65');
    assert(a.posts&&a.stop_reason&&val(a,'hit_s')>0&&val(a,'min_gap_mm')<=0);
    assert.equal(a.completed,'0');
    assert.equal(a.commands+a.j_per_m+a.blocked_s,'');
    assert(val(b,'min_gap_mm')>0);
    if(name==='posts')assert(terrains.includes(b.terrain)&&b.route==='custom');
    else assert(['post','pair','wall'].includes(b.route)&&b.terrain==='ridge');
    if(b.route==='wall'){
      assert.equal(b.completed,'0');
      assert(b.stop_reason&&val(b,'blocked_s')<+a.hit_s);
      assert.equal(b.hit_s+b.j_per_m,'');
    }else{
      completed(b);
      assert(val(b,'deflections')>0);
      assert.equal(+b.deflections,b.commands.split('|').length);
      for(const cmd of b.commands.split('|')){
        const [leg,side,arc]=cmd.split('/').map(Number);
        assert([1,2,3].includes(leg)&&Math.abs(side)<=24&&Math.abs(arc)<=10&&(side||arc));
      }
    }
  }
}
console.log('32 enerji çifti, 12 engel geçişi ve iki kapalı geçit karşılaştırması doğrulandı.');
