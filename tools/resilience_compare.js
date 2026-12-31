// ARC-4 • Aynı sensör, adım saatleri ve dış etkiyle eşleştirilmiş koşular.
'use strict';
const {simulate}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const C=require('../examples/arc-4.json');
const defaults=require('../web/resilience.js').defaults;
function run(terrain,failedLeg,config){
  const o={...defaults,terrain,roughness:terrain==='flat'?0:12,failedLeg,
    tripod:true,drive:true,paced:true,imu:true,autoStride:true,maxStride:36,
    cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,...config};
  const {frames,summary:s}=simulate(4,C,o);
  const r=s.resilience,a=r.impact,d=r.decisions,end=frames.at(-1).t;
  const steps=s.strides.reduce((n,c)=>n+c.steps.length,0);
  const complete=!s.stop&&Math.abs(end-s.transitionEnd-C.period*o.cycles)<1e-9;
  const walked=complete&&s.strides.length===o.cycles&&s.strides.every(c=>c.steps.length===3&&c.distance>0);
  const fmt=(v,scale=1)=>{
    if(v==null)return '';
    if(!Number.isFinite(v))throw Error('Ölçüm sonlu olmalı.');
    return (v*scale).toFixed(6);
  };
  const ms=t=>t==null?'':fmt(t-a.t,1000);
  console.log([terrain,o.roughness,failedLeg+1,o.mu,+o.online,+o.reflex,o.axis,o.impulse,fmt(a.t),+a.applied,
    r.signals,ms(a.detectedAt),ms(a.recoveredAt),fmt(a.peakTilt,1/D),r.initialStride,
    d.map(q=>q.stride).join('|'),d.filter(q=>q.slip).length,d.filter(q=>q.disturbed).length,
    r.slip.events,fmt(r.slip.distance,1000),fmt(r.slip.duration,1000),+complete,+walked,steps,
    fmt(s.walkTilt,1/D),fmt(s.walkDistance,1000),s.walkMinContacts,fmt(s.walkFreeTime,1000),
    fmt(s.maxError,1/D),fmt(s.energy),fmt(end),s.stop?'"'+s.stop.replaceAll('"','""')+'"':''].join(','));
}
console.log('terrain,roughness_mm,failed_leg,friction,online,reflex,axis,impulse_ns,impact_s,applied,signals,'+
  'detection_ms,recovery_ms,peak_500ms_deg,initial_stride_mm,targets_mm,slip_decisions,disturbed_decisions,'+
  'slip_events,slip_mm,slip_ms,completed,walked,steps,walk_tilt_deg,walk_x_mm,walk_min_contacts,'+
  'walk_unloaded_ms,servo_error_deg,electric_j,end_s,stop_reason');
if(process.argv.includes('--timing')){
  // 4 sn çevrimde %0,1 değişim 4 ms. Beş değer sensör saatinin tüm
  // milisaniye kalıntılarını kapsar. Bu taramada tek çevrim yeterli.
  for(const axis of ['x','z'])for(const impulse of [-.24,.24])for(let j=0;j<5;j++)
    run('ridge',3,{axis,impulse,impactAt:(270+j)/1000,cycles:1});
}else if(process.argv.includes('--stress')){
  for(const axis of ['x','z'])for(const impulse of [-.24,.24])for(const mu of [.65,.35,.25])
    for(const online of [false,true])run('ridge',3,{axis,impulse,mu,online});
}else{
  const quiet=process.argv.includes('--quiet');
  for(const terrain of ['ridge','ripples','cross','flat'])for(let k=0;k<4;k++){
    if(quiet)run(terrain,k,{impulse:0});
    else{
      run(terrain,k,{online:false,reflex:false});
      run(terrain,k,{reflex:false});
      run(terrain,k,{});
    }
  }
}
