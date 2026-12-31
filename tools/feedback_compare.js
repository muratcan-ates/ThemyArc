// Aynı arıza, motorlar ve sensör saati. Yalnız belirtilen ayarı değiştir.
'use strict';
const {simulate}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const C=require('../examples/arc-4.json');
const cases=[
  ['open',{stabilize:false}],['fixed',{autoStride:false,maxStride:24}],['auto',{}]
];
function trial(terrain,failedLeg,[name,changes]){
  const opts={terrain,roughness:terrain==='flat'?0:12,failedLeg,tripod:true,drive:true,paced:true,
    cycles:3,delay:20,faultAt:.25,imu:true,stabilize:true,autoStride:true,maxStride:36,noise:1,seed:42,...changes};
  const {summary:s,frames}=simulate(4,C,opts);
  const u=s.imu,end=frames.at(-1).t;
  const complete=!s.stop&&Math.abs(end-s.transitionEnd-C.period*opts.cycles)<1e-9;
  const walked=complete&&s.strides.length===opts.cycles&&s.strides.every(c=>c.steps.length===3&&c.distance>0);
  const value=(v,scale=1)=>{
    if(v==null)return '';
    if(!Number.isFinite(v))throw new Error('Sonlu ölçüm bekleniyor.');
    return (v*scale).toFixed(6);
  };
  console.log([name,terrain,opts.roughness,failedLeg+1,u.seed,u.noise,+u.feedback,+u.autoStride,opts.maxStride,
    u.stride,u.samples,value(u.rawRmse),value(u.rmse),value(u.peakControl),value(end),+complete,+walked,
    s.strides.reduce((n,c)=>n+c.steps.length,0),value(s.postTilt,1/D),value(s.walkTilt,1/D),value(s.walkDistance,1000),
    ...[0,1,2].map(i=>value(s.strides[i]?.distance,1000)),s.walkMinContacts,value(s.freeTime,1000),value(s.walkFreeTime,1000),
    value(s.maxError,1/D),value(s.energy),s.stop?'"'+s.stop.replaceAll('"','""')+'"':''].join(','));
}
console.log('case,terrain,roughness_mm,failed_leg,seed,noise,feedback,auto_stride,limit_mm,stride_mm,samples,acc_rmse_deg,'+
  'imu_rmse_deg,peak_command,end_s,completed,walked,steps,post_tilt_deg,walk_tilt_deg,walk_x_mm,cycle1_mm,cycle2_mm,'+
  'cycle3_mm,walk_min_contacts,post_unloaded_ms,walk_unloaded_ms,servo_error_deg,electric_j,stop_reason');
if(process.argv.includes('--noise')){
  for(const terrain of ['ridge','ripples'])for(const seed of [0,42,2026])for(const noise of [0,1,3])
    trial(terrain,terrain==='ridge'?3:0,['noise',{seed,noise}]);
}else if(process.argv.includes('--long')){
  for(const terrain of ['ripples','flat','ridge','cross'])for(let k=0;k<4;k++)
    trial(terrain,k,['long',{autoStride:false,maxStride:36}]);
}else{
  for(const terrain of ['ripples','flat','ridge','cross'])for(let k=0;k<4;k++)
    for(const item of cases)trial(terrain,k,item);
}
