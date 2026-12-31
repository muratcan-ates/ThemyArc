// ARC-4 • Aynı darbeyle ölçüm ve yük denetimi. Dosyaya yazılan her satır ayrı koşudur.
'use strict';
const {simulate}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const profile=require('../examples/arc-4.json');
const format=(n,k=1)=>n==null?'':(n*k).toFixed(6);
function record(terrain,failedLeg,mu,axis,impulse,traction){
  const o={terrain,roughness:terrain==='flat'?0:12,failedLeg,mu,axis,impulse,traction,
    tripod:true,drive:true,paced:true,imu:true,autoStride:true,maxStride:36,cycles:3,
    delay:20,noise:1,seed:42,resilience:true,online:true,reflex:true};
  const {frames,summary:s}=simulate(4,profile,o),g=s.traction;
  const {impact,slip}=s.resilience;
  const steps=s.strides.reduce((n,c)=>n+c.steps.length,0);
  const released=g.steps.filter(d=>d.at!==null);
  const complete=!s.stop&&s.strides.length===o.cycles;
  const walked=complete&&(!traction||released.length===9)&&s.strides.every(c=>c.steps.length===3&&c.distance>0);
  const mean=arr=>arr.length?arr.reduce((a,b)=>a+b,0)/arr.length:null;
  const cycle=s.strides.map(c=>format(c.distance,1000));
  console.log([terrain,failedLeg+1,mu,axis,impulse,+traction,format(g.estimate),format(g.lower),
    format(g.firstEstimate),g.samples,traction?released.length:'',traction?g.steps.filter(d=>d.blockedAt!=null).length:'',
    format(mean(released.map(d=>d.at-d.t)),1000),+complete,+walked,steps,
    cycle[0],cycle[1],cycle[2],format(s.walkDistance,1000),s.walkMinContacts,format(s.walkTilt,1/D),
    format(s.walkFreeTime,1000),slip.events,format(slip.distance,1000),format(s.maxError,1/D),format(s.energy),
    format(impact.recoveredAt==null?null:impact.recoveredAt-impact.t,1000),format(frames.at(-1).t),
    s.stop?'"'+s.stop.replaceAll('"','""')+'"':''].join(','));
}
console.log('terrain,failed_leg,friction,axis,impulse_ns,traction,mu_estimate,mu_lower,first_estimate_s,samples,'+
  'released,blocked,mean_wait_ms,completed,walked,steps,x1_mm,x2_mm,x3_mm,walk_x_mm,walk_min_contacts,'+
  'walk_tilt_deg,walk_unloaded_ms,slip_events,slip_mm,servo_error_deg,electric_j,recovery_ms,end_s,stop_reason');
if(process.argv.includes('--directions')){
  for(const axis of ['x','z'])for(const impulse of [-.24,.24])for(const mu of [.25,.35])
    for(const on of [false,true])record('ridge',3,mu,axis,impulse,on);
}else{
  const mu=process.argv.includes('--normal') ? .65 : .25;
  for(const terrain of ['ridge','flat','ripples','cross'])for(let leg=0;leg<4;leg++)
    for(const on of [false,true])record(terrain,leg,mu,'x',.24,on);
}
