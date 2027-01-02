// v0.23: distinguish fresh high-ridge traversal proof from archived v0.22 controls.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {ridgeBounds}=require('../web/ground.js');
const {period}=require('../examples/arc-4.json');
const {crestXMM,exitXMM}=ridgeBounds();
const groups={terrain:['flat','ridge','ripples','cross'],stress:['ridge-noise','ridge-friction','ridge-impact','ridge-height'],
  exploratory:['ridge-22','ridge-25','cross-18','ripples-18','ridge-30','cross-24'],ripple:['ripples-25'],
  fault:['ridge-25-rear-left','ridge-30-rear-left'],front:['ripples-25-front-1','ripples-25-front-2']};
const primary=['ridge-25','ridge-30','ridge-25-rear-left','ridge-30-rear-left'];
const strings=new Set(['case','terrain','axis','status','progress_final_status','traverse_status','evidence_source']);
const fresh='fresh-v0.23',archive='historical-v0.22';
const locate=name=>path.join(__dirname,'../examples/'+name+'.csv');
function read(name){
  const lines=fs.readFileSync(locate(name),'utf8').trim().split(/\r?\n/);
  const keys=lines.shift().split(',');assert.equal(new Set(keys).size,keys.length);
  return lines.map(line=>{
    const cells=line.split(',');assert.equal(cells.length,keys.length,name+' malformed row');
    const row=Object.fromEntries(keys.map((k,i)=>[k,cells[i]===''?null:strings.has(k)?cells[i]:Number(cells[i])]));
    for(const [k,v] of Object.entries(row))if(!strings.has(k))assert(v===null||Number.isFinite(v),name+' '+k);
    return row;
  });
}
const prior=new Map();
for(const group of Object.keys(groups))for(const row of read('mobility-plan-'+group))
  if(row.mobility_plan_enabled===1)prior.set(row.case,row);
const near=(a,b,name)=>assert(Math.abs(a-b)<=2e-6,name+': '+a+' != '+b);
function sameLegacy(r,old,name){
  for(const [k,v] of Object.entries(old))if(k!=='mobility_plan_enabled')assert.equal(r[k],v,name+' exact v0.22 '+k);
}
function safeWalk(r,name){
  assert.equal(r.status,'complete',name);
  assert.equal(r.confirmed_steps,90,name);assert.equal(r.saved_frame_steps,90,name);
  assert.equal(r.min_contacts,2,name);assert.equal(r.under_two_ms,0,name);
  assert.equal(r.free_ms,0,name);assert.equal(r.support_loss_events,0,name);
  assert(r.walk_mm>0,name);
}
function common(r,name){
  assert.equal(r.cycles,30,name);assert.equal(r.full_cycles,30,name);
  assert.equal(r.progress_observed_cycles,30,name);assert.equal(r.progress_completed_cycles,30,name);
  assert(r.under_two_ms>=r.free_ms&&r.free_ms>=0,name);
  near(r.motor_j+r.loss_j,r.draw_j,name+' energy balance');
  assert(r.min_peak_gap_mm>=1&&r.mean_peak_gap_mm>=r.min_peak_gap_mm,name);
  assert.equal(r.progress_net_mm,r.walk_mm,name+' observed world net');
}
function proof(r,name){
  if(r.traverse_applicable===0){
    assert.equal(r.traverse_status,'inapplicable',name);
    assert.equal(r.traverse_safe_full,0,name);
    assert.equal(r.traverse_confirmed_exit_s,null,name);
    return;
  }
  assert.equal(r.traverse_applicable,1,name);
  near(r.traverse_crest_x_mm,crestXMM,name+' crest');
  near(r.traverse_exit_x_mm,exitXMM,name+' exit');
  assert([0,1].includes(r.traverse_safe_full),name);
  if(r.traverse_safe_full){
    safeWalk(r,name);
    assert.equal(r.traverse_status,'traversed',name);
    assert.equal(r.traverse_rear_crest,1,name);
    assert.equal(r.traverse_exit_feet,3,name);
    assert.equal(r.traverse_remaining_rear_mm,0,name);
    assert.equal(r.traverse_remaining_exit_mm,0,name);
    assert(r.traverse_body_last_x_mm>=r.traverse_exit_x_mm,name);
    assert(r.rear_min_last_x_mm>=r.traverse_exit_x_mm,name);
    assert(r.traverse_hold_sec>=period,name+' complete cycle held');
    assert(r.traverse_all_crest_s!==null&&r.traverse_confirmed_exit_s!==null,name);
    assert(r.traverse_confirmed_exit_s>=r.traverse_all_crest_s+period-2e-6,name);
    assert(r.traverse_confirmed_exit_s<=r.elapsed_s,name);
  }
}
function compare(rows,name,isPrimary){
  const pair=rows.filter(r=>r.case===name);assert.equal(pair.length,2,name);
  const [off,on]=pair;
  assert.equal(off.traverse_plan_enabled,0,name);assert.equal(on.traverse_plan_enabled,1,name);
  assert.equal(on.evidence_source,fresh,name);
  assert.equal(off.evidence_source,isPrimary?fresh:archive,name);
  for(const k of ['terrain','roughness_mm','cycles','seed','noise_scale','mu','axis','impulse_ns','failed_leg'])
    assert.equal(off[k],on[k],name+' paired '+k);
  const old=prior.get(name);assert(old,name+' missing archived control');
  sameLegacy(off,old,name+' OFF');
  for(const r of pair)common(r,name);
  proof(on,name);
  if(isPrimary){
    proof(off,name);safeWalk(off,name);safeWalk(on,name);
    assert.equal(off.traverse_safe_full,0,name);
    assert.equal(off.traverse_rear_crest,0,name);
    assert.equal(off.traverse_status,'approach',name);
    assert(off.rear_min_max_x_mm<crestXMM,name);
    assert(on.walk_mm>2*off.walk_mm&&on.draw_j<off.draw_j,name);
    assert(on.walk_tilt_deg<7,name);
    assert(on.progress_stalled_cycles<off.progress_stalled_cycles,name);
    assert.equal(on.progress_final_status,'moving',name);
    assert(on.rear_min_last_x_mm>=crestXMM&&on.rear_min_max_x_mm>=on.rear_min_last_x_mm,name);
    assert.equal(on.traverse_rear_crest,1,name);
    assert(on.traverse_all_crest_s!==null&&on.traverse_all_crest_s<on.elapsed_s,name);
    assert.equal(on.traverse_remaining_rear_mm,0,name);
    assert(on.traverse_adjusted_plans>0&&on.traverse_active_decisions>=on.traverse_adjusted_plans,name);
    assert(on.traverse_max_front_retraction_mm>0&&on.traverse_max_front_retraction_mm<=30,name);
    assert(on.traverse_max_rear_protraction_mm>0&&on.traverse_max_rear_protraction_mm<=30,name);
    assert(on.traverse_com_max_mm>0&&on.traverse_com_max_mm<=6,name);
    assert(on.traverse_com_max_rate_mm_s>0&&on.traverse_com_max_rate_mm_s<=8.83,name);
    assert(on.traverse_com_active_sec>0&&on.traverse_com_active_sec<=on.elapsed_s,name);
    if(name==='ridge-25-rear-left'){
      assert.equal(on.traverse_safe_full,0,name+' no false exit proof');
      assert.equal(on.traverse_status,'crest',name);
      assert.equal(on.traverse_exit_feet,2,name);
      assert.equal(on.traverse_confirmed_exit_s,null,name);
      assert(on.rear_min_last_x_mm<exitXMM,name);
      assert(on.traverse_remaining_exit_mm>0&&on.traverse_remaining_exit_mm<3,name);
      near(on.traverse_remaining_exit_mm,on.traverse_exit_x_mm-on.rear_min_last_x_mm,name+' remaining exit');
    }else assert.equal(on.traverse_safe_full,1,name);
  }else{
    // Historical controls must never carry v0.23-only audit results.
    for(const [k,v] of Object.entries(off))if(k.startsWith('traverse_')&&k!=='traverse_plan_enabled')assert.equal(v,null,name+' archived '+k);
    sameLegacy(on,old,name+' unchanged ON');
    for(const k of ['traverse_adjusted_plans','traverse_active_decisions','traverse_com_max_mm',
      'traverse_com_max_rate_mm_s','traverse_com_active_sec'])assert.equal(on[k],0,name+' ineligible '+k);
    // Retraction/protraction summaries include all route plans, even legacy
    // offsets (e.g. cross-24 already had a -18 mm front adjustment in v0.22).
    for(const k of ['traverse_max_front_retraction_mm','traverse_max_rear_protraction_mm'])
      assert(on[k]>=0&&on[k]<=off.terrain_max_x_offset_mm&&on[k]<=18,name+' no added offset '+k);
    if(name.startsWith('ripples-25-front-')){
      assert(on.under_two_ms>0&&on.status!=='complete',name+' existing front fault failure');
      assert.equal(on.traverse_safe_full,0,name);
      assert.equal(on.confirmed_steps,name.endsWith('-1')?90:75,name);
    }else safeWalk(on,name);
  }
  return pair;
}
const primaryRows=read('traverse-plan-primary');assert.equal(primaryRows.length,8);
const primaryPairs=new Map(primary.map(name=>[name,compare(primaryRows,name,true)]));
console.log('4 fresh OFF/ON high-ridge pairs: 360 true steps, 0 ms support loss; 4 crest reaches, 3 safe full traversals and 1 incomplete exit.');
const present=Object.keys(groups).filter(group=>fs.existsSync(locate('traverse-plan-'+group)));
if(!present.length){
  assert(!process.argv.includes('--full'),'Full 19-case ON regression not yet collected.');
  console.log('Primary-only evidence: 15 other fresh ON regression results not yet collected; no 1,530-step regression claim.');
}else{
  assert.equal(present.length,Object.keys(groups).length,'Partial grouped matrix must not be reported as complete');
  let steps=0;
  for(const [group,names] of Object.entries(groups)){
    const rows=read('traverse-plan-'+group);assert.equal(rows.length,names.length*2);
    for(const name of names){
      const pair=compare(rows,name,primary.includes(name));
      if(primaryPairs.has(name))assert.deepEqual(pair,primaryPairs.get(name),name+' identical primary fixture');
      if(group!=='front')steps+=pair[1].confirmed_steps;
    }
  }
  assert.equal(steps,1530);
  console.log('19 fresh ON scenarios: 17 retained safe long cases, 1,530 physical steps, no support loss; unchanged known front-fault limits (15 archived OFF controls).');
}
