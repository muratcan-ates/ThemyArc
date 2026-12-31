// İki planın ikisinde de aynı motor modeli ve aynı fiziksel arıza anı var.
// --delay: aynı yürüyüşte yalnızca bildirim gecikmesini değiştir.
'use strict';
const {simulate,defaults}=require('../web/rough.js');
const {defaults:drive}=require('../web/drive.js');
const {D}=require('../web/motion.js');
const C=require('../examples/arc-4.json');
const sweep=process.argv.includes('--delay');
const cycles=3;
function run(terrain,failedLeg,paced,delay,maxStride=drive.maxStride){
  const roughness=terrain==='flat'?0:defaults.roughness;
  const {frames,summary:s}=simulate(4,C,{...drive,terrain,roughness,failedLeg,
    tripod:true,drive:true,paced,delay,cycles,faultAt:.25,maxStride});
  const end=frames.at(-1).t;
  const complete=!s.stop&&Math.abs(end-s.transitionEnd-C.period*cycles)<1e-9;
  const steps=s.strides.reduce((n,c)=>n+c.steps.length,0);
  const walked=complete&&s.strides.length===cycles&&s.strides.every(c=>c.steps.length===3&&c.distance>0);
  const field=(v,scale=1)=>{
    if(v==null)return '';
    if(!Number.isFinite(v))throw Error('Geçersiz ölçüm');
    return (v*scale).toFixed(6);
  };
  const walkEnergy=frames.find(f=>f.t===s.transitionEnd)?.energy;
  if(s.maxSpeed>drive.speed*D+1e-8||s.maxTorque>defaults.torque+1e-8)throw Error('Sınır aşıldı');
  console.log([terrain,roughness,failedLeg+1,+paced,drive.speed,drive.accel,delay,
    s.initialDuty,s.initialTravel,s.initialLift,s.faultTime,field(s.detectTime),field(s.transitionEnd),field(end),
    +complete,+walked,steps,field(s.postTilt,1/D),field(s.postDistance,1000),field(s.freeTime,1000),
    field(s.walkTilt,1/D),field(s.walkDistance,1000),s.walkMinContacts,field(s.walkFreeTime,1000),
    field(s.maxSpeed,1/D),field(s.maxError,1/D),field(s.limitDuration),field(s.maxTorque),field(s.maxPower),
    field(s.work),field(s.braking),field(s.energy),walkEnergy==null?'':field(s.energy-walkEnergy),
    s.stop?'"'+s.stop.replaceAll('"','""')+'"':''].join(','));
}
console.log('terrain,roughness_mm,failed_leg,servo_paced,speed_limit_deg_s,accel_limit_deg_s2,delay_ms,'+
  'initial_duty,initial_travel_mm,initial_lift_mm,fault_s,detection_s,transition_end_s,end_s,'+
  'completed,walked,steps,post_tilt_deg,post_x_mm,post_unloaded_ms,walk_tilt_deg,walk_x_mm,walk_min_contacts,'+
  'walk_unloaded_ms,max_speed_deg_s,max_error_deg,servo_limited_s,peak_nm,peak_w,positive_work_j,braking_j,electric_j,walk_electric_j,stop_reason');
if(process.argv.includes('--ridge')){
  // Her iki deneyde de uyarlama açık. Sadece adım boyu sınırı değişir.
  for(const maxStride of [24,30])for(let k=0;k<4;k++)run('ridge',k,true,drive.delay,maxStride);
}else if(sweep){
  for(const delay of [0,20,60,120,200])for(let k=0;k<4;k++)run('ripples',k,true,delay);
}else{
  for(const terrain of ['ripples','flat','ridge','cross'])
    for(let k=0;k<4;k++)for(const paced of [false,true])run(terrain,k,paced,drive.delay);
}
