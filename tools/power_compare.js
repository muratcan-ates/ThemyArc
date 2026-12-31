// ARC-4 • Aynı parkuru, tohum ve sınırları koruyarak sürüş kararlarını karşılaştır.
'use strict';
const {simulate}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const C=require('../examples/arc-4.json');
const base={terrain:'ridge',roughness:12,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'pair',avoid:true,power:true,capacityWh:10,
  tracking:true,priority:'auto',charge:80,startTemp:25};
const fmt=(n,k=1)=>n==null?'':(n*k).toFixed(6);
const terrains=['ridge','flat','ripples','cross'];
function run(name,opts){
  const o={...base,...opts};
  if(o.terrain==='flat')o.roughness=0;
  const {summary:s,frames}=simulate(4,C,o);
  const {battery:b,route:r,resilience:{decisions:ds}}=s;
  const steps=s.strides.reduce((n,c)=>n+c.steps.length,0);
  const done=!s.stop&&steps===9&&s.strides.every(c=>c.distance>0)&&s.walkMinContacts>=2;
  if(Math.abs(b.usedWh*3600-s.energy)>1e-8)throw new Error('Enerji sayaçları farklı.');
  console.log([name,o.terrain,o.failedLeg+1,o.mu,o.route,r.posts.map(p=>[p.x,p.z,p.r].join('/')).join('|'),
    o.priority,+o.tracking,o.charge,o.startTemp,fmt(frames.at(-1).t),steps,s.walkMinContacts,fmt(s.walkUnderTwo,1000),
    +done,fmt(s.walkDistance,1000),fmt(r.nearest?.mm),fmt(s.maxError,1/D),fmt(s.errorTime),fmt(s.walkTilt,1/D),
    fmt(s.energy),fmt(r.perM),fmt(b.usedWh,1000),fmt(b.charge),fmt(b.temp),fmt(b.peakTemp),b.peakLeg+1,b.peakAxis,
    ds.map(d=>d.priority.mode).join('|'),ds.map(d=>d.priority.reason).join('|'),ds.map(d=>d.stride).join('|'),
    b.depleted?'empty':r.blocked?'blocked':r.hit?'hit':s.stop?'stop':''].join(','));
}
function pair(name,opts){
  for(const tracking of [false,true])run(name,{...opts,tracking});
}
console.log('case,terrain,failed_leg,mu,course,posts_mm,priority,tracking,initial_charge_pct,initial_temp_c,end_s,steps,'+
  'min_contacts,under_two_ms,completed,walk_mm,min_gap_mm,servo_deg,peak_s,tilt_deg,total_j,j_per_m,used_mwh,'+
  'charge_pct,final_hottest_c,peak_temp_c,peak_leg,peak_axis,modes,reasons,strides_mm,stop');
switch(process.argv[2]){
  case 'demo':
    for(const priority of ['pace','balance','economy','auto'])pair('pair',{priority});
    pair('threshold',{charge:20.04});
    pair('warm',{startTemp:55});
    run('reserve',{charge:.05});
    run('empty',{charge:0});
    run('blocked',{route:'wall'});
    break;
  case 'posts':
    for(const terrain of terrains){
      const [x,z]=({ridge:[190,102],flat:[156,-84],ripples:[166,-68],cross:[156,-84]})[terrain];
      pair('single',{terrain,route:'custom',obstacles:[{x,z,r:4}]});
    }
    break;
  case 'normal':case 'slick':
    for(const terrain of terrains)for(let failedLeg=0;failedLeg<4;failedLeg++)
      pair('open',{terrain,route:'clear',failedLeg,mu:process.argv[2]==='normal' ? .65 : .25});
    break;
  default:throw new Error('demo, posts, normal veya slick seç.');
}
