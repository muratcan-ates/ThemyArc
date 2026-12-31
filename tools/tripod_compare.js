// Node.js 18+. Aynı üç ayak planında sadece yatay ağırlık kaydırma değişir.
'use strict';
const {simulate,defaults}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const {D}=require('../web/motion.js');

function run(terrain,failedLeg,shift,faultAt=.25){
  const roughness=terrain==='flat'?0:defaults.roughness;
  const {frames,summary:s}=simulate(4,C,{
    tripod:true,shift,cycles:3,terrain,roughness,failedLeg,faultAt
  });
  const end=frames.at(-1).t, complete=!s.stop&&Math.abs(end-s.transitionEnd-3*C.period)<1e-10;
  const walked=complete&&s.strides.length===3&&s.strides.every(c=>c.steps.length===3&&c.distance>0);
  function metric(v,scale=1){
    if(v==null)return '';
    if(!Number.isFinite(v))throw Error('Geçersiz ölçüm');
    return (v*scale).toFixed(6);
  }
  const values=[terrain,roughness,failedLeg+1,+shift,s.faultTime,s.transitionEnd,metric(end),
    +complete,+walked,metric(s.postTilt,1/D),metric(s.postDistance,1000),metric(s.postDrift,1000),
    s.postMinContacts,metric(s.freeTime,1000),metric(s.postTorque),metric(s.postSlipTime),
    metric(s.walkTilt,1/D),s.walkMinContacts,metric(s.walkFreeTime,1000),metric(s.walkDistance,1000)];
  for(let j=0;j<3;j++){
    const cycle=s.strides[j];
    values.push(metric(cycle?.distance,1000),cycle?.steps.length??'');
  }
  values.push(s.stop?'"'+s.stop.replaceAll('"','""')+'"':'');
  console.log(values.join(','));
}
console.log('terrain,roughness_mm,failed_leg,shift,fault_s,transition_end_s,end_s,completed,walked,post_tilt_deg,'+
  'post_x_mm,post_z_mm,post_min_contacts,post_unloaded_ms,post_peak_nm,post_slip_s,walk_tilt_deg,walk_min_contacts,'+
  'walk_unloaded_ms,walk_x_mm,cycle_1_mm,steps_1,cycle_2_mm,steps_2,cycle_3_mm,steps_3,stop_reason');
if(process.argv.includes('--timing')){
  // Arayüzdeki her arıza anını aynı dalgalı zeminde dene.
  for(let pct=0;pct<=80;pct+=5)
    for(let i=0;i<4;i++)run('ripples',i,true,pct/100);
}else{
  for(const terrain of ['ripples','flat','ridge','cross'])
    for(let i=0;i<4;i++)for(const shift of [false,true])run(terrain,i,shift);
}
