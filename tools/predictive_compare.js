// ARC-4 • Tek fark öngörülü denge kontrolü. Her koşu bağımsız fizik durumuyla başlar.
'use strict';
const {simulate}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={terrain:'flat',roughness:0,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:30,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,resistanceOhm:.25,
  avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25};
const groups={
  terrain:['flat','ridge','ripples','cross'].map(terrain=>[terrain,{terrain,roughness:terrain==='flat'?0:12}]),
  stress:[
    ['ridge-noise',{terrain:'ridge',roughness:12,noise:2,seed:84}],
    ['ridge-friction',{terrain:'ridge',roughness:12,mu:.45}],
    ['ridge-impact',{terrain:'ridge',roughness:12,impulse:.36}],
    ['ridge-height',{terrain:'ridge',roughness:18}]
  ]
};
const group=groups[process.argv[2]];
if(!Array.isArray(group))throw Error('Deney grubunu seçin (terrain, stress).');
const select=process.argv[3];
if(select&&select!=='all'&&!group.some(([name])=>name===select))throw Error('Bilinmeyen koşu adı: '+select);
const mode=process.argv[4]??'both';
if(!['both','off','on'].includes(mode))throw Error('Bilinmeyen denetleyici modu: '+mode);
const modes=mode==='both'?[false,true]:[mode==='on'];
const fmt=(n,k=1)=>n==null?'':(n*k).toFixed(6);
console.log('case,terrain,roughness_mm,predictive,cycles,seed,noise_scale,mu,axis,impulse_ns,failed_leg,full_cycles,steps,min_contacts,under_two_ms,free_ms,elapsed_s,walk_mm,drift_mm,walk_tilt_deg,motor_j,loss_j,draw_j,max_error_deg,limited_ms,interventions,risk_steps,max_shift_mm,min_predicted_load_n,min_predicted_time_s,active_s,peak_crouch_mm,softened_steps,min_lift_factor,first_loss_s,status');
function run(name,settings,predictive){
  const o={...base,...settings,predictive};
  const {summary:s,frames}=simulate(4,C,o);
  const b=s.battery,p=s.predictive;
  // Tarihsel v0.17 CSV, eski kare tabanlı ölçümle bire bir tekrar üretilebilir.
  const steps=s.stepAudit?.sampledSteps??s.strides.reduce((n,c)=>n+c.steps.length,0);
  const status=b.overload?'overload':b.depleted?'depleted':s.stop?'stopped':
    steps<3*o.cycles?'incomplete':s.walkMinContacts<2||s.walkUnderTwo>0?'support_loss':'complete';
  console.log([name,o.terrain,o.roughness,+predictive,o.cycles,o.seed,o.noise,o.mu,o.axis,o.impulse,o.failedLeg+1,
    s.strides.length,steps,s.walkMinContacts,fmt(s.walkUnderTwo,1000),fmt(s.walkFreeTime,1000),
    fmt(frames.at(-1).t),fmt(s.walkDistance,1000),fmt(s.drift,1000),fmt(s.walkTilt,180/Math.PI),
    fmt(s.energy),fmt(b.lossWh,3600),fmt(b.drawWh,3600),fmt(s.maxError,180/Math.PI),
    fmt(s.limitTime,1000),p?.interventions,p?.riskSteps,fmt(p?.maxShiftMM),fmt(p?.minPredictedLoad),fmt(p?.minPredictedTime),
    fmt(p?.activeSec),fmt(p?.peakCrouchMM),p?.softenedSteps,fmt(p?.minLiftFactor),fmt(p?.firstLossTime),status].join(','));
}
for(const [name,settings] of group)if(!select||select==='all'||name===select)
  for(const predictive of modes)run(name,settings,predictive);
