// ARC-4 • v0.22 ile v0.23 tümsek geçiş planını aynı fizik koşullarında karşılaştır.
'use strict';
const {simulate}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={terrain:'flat',roughness:0,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:30,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,
  resistanceOhm:.25,avoid:true,power:true,capacityWh:10,tracking:true,priority:'auto',charge:80,startTemp:25,predictive:true,clearance:true,replan:true,terrainPlan:true,stabilityPlan:true,mobilityPlan:true};
const groups={
  terrain:['flat','ridge','ripples','cross'].map(terrain=>[terrain,{terrain,roughness:terrain==='flat'?0:12}]),
  stress:[
    ['ridge-noise',{terrain:'ridge',roughness:12,noise:2,seed:84}],
    ['ridge-friction',{terrain:'ridge',roughness:12,mu:.45}],
    ['ridge-impact',{terrain:'ridge',roughness:12,impulse:.36}],
    ['ridge-height',{terrain:'ridge',roughness:18}],
  ],
  exploratory:[
    ['ridge-22',{terrain:'ridge',roughness:22}],
    ['ridge-25',{terrain:'ridge',roughness:25}],
    ['cross-18',{terrain:'cross',roughness:18,seed:173}],
    ['ripples-18',{terrain:'ripples',roughness:18,seed:99}],
    ['ridge-30',{terrain:'ridge',roughness:30}],
    ['cross-24',{terrain:'cross',roughness:24,seed:173}],
  ],
  ripple:[['ripples-25',{terrain:'ripples',roughness:25,seed:99}]],
  fault:[
    ['ridge-25-rear-left',{terrain:'ridge',roughness:25,failedLeg:2}],
    ['ridge-30-rear-left',{terrain:'ridge',roughness:30,failedLeg:2}]
  ],
  front:[0,1].map(failedLeg=>['ripples-25-front-'+(failedLeg+1),{terrain:'ripples',roughness:25,seed:99,failedLeg}]),
  'ridge-short':[25,30].map(roughness=>['ridge-'+roughness+'-short',{terrain:'ridge',roughness,cycles:12}]),
  'fault-short':[0,1,2,3].map(failedLeg=>['ripples-25-leg-'+(failedLeg+1),{terrain:'ripples',roughness:25,seed:99,cycles:3,failedLeg}]),
  short:[['ripples-25-short',{terrain:'ripples',roughness:25,seed:99,cycles:6}]]
};
const group=groups[process.argv[2]];
if(!Array.isArray(group))throw Error('Deney grubunu seçin (terrain, stress, exploratory, ripple, fault, front, ridge-short, fault-short, short).');
const select=process.argv[3];
if(select&&select!=='all'&&!group.some(([name])=>name===select))throw Error('Bilinmeyen koşu adı: '+select);
const mode=process.argv[4]??'both';
if(!['both','off','on'].includes(mode))throw Error('Bilinmeyen denetleyici modu: '+mode);
const modes=mode==='both'?[false,true]:[mode==='on'];
const fmt=(n,k=1)=>Number.isFinite(n)?(n*k).toFixed(6):'';
console.log('case,terrain,roughness_mm,traverse_plan_enabled,cycles,seed,noise_scale,mu,axis,impulse_ns,failed_leg,full_cycles,confirmed_steps,saved_frame_steps,min_contacts,under_two_ms,free_ms,elapsed_s,walk_mm,walk_tilt_deg,motor_j,loss_j,draw_j,max_error_deg,limited_ms,min_peak_gap_mm,mean_peak_gap_mm,adjusted_plans,max_lift_upper_bound_mm,replanned_steps,retimed_steps,shortened_steps,replan_max_peak_advance,replan_max_stride_reduction_mm,replan_support_steps,replan_total_max_shift_mm,terrain_adjusted_plans,terrain_max_x_offset_mm,terrain_max_z_offset_mm,terrain_transfer_limited_steps,terrain_transfer_max_reduction_mm,support_loss_events,longest_loss_ms,stability_cushioned_steps,max_stability_cushion,progress_observed_cycles,progress_completed_cycles,progress_stalled_cycles,progress_first_stall_cycle,progress_final_status,progress_last_three_mean_mm,progress_final_cycle_mm,progress_net_mm,progress_max_forward_mm,ridge_crest_x_mm,rear_min_last_x_mm,rear_min_max_x_mm,progress_adjusted_plans,traverse_applicable,traverse_status,traverse_safe_full,traverse_crest_x_mm,traverse_exit_x_mm,traverse_all_crest_s,traverse_confirmed_exit_s,traverse_hold_sec,traverse_body_last_x_mm,traverse_remaining_rear_mm,traverse_remaining_exit_mm,traverse_rear_crest,traverse_exit_feet,traverse_adjusted_plans,traverse_active_decisions,traverse_max_front_retraction_mm,traverse_max_rear_protraction_mm,traverse_com_max_mm,traverse_com_max_rate_mm_s,traverse_com_active_sec,status');
function run(name,settings,traversePlan){
  const o={...base,...settings,traversePlan};
  const {summary:s,frames}=simulate(4,C,o);
  const b=s.battery,p=s.clearanceControl,a=s.stepAudit,r=s.replanControl;
  if(!a)throw Error('Fizik alt adımı denetimi eksik.');
  const gaps=a.steps.filter(r=>r.confirmed).map(r=>r.maxGapMM);
  const steps=a.confirmedSteps;
  const routes=s.route?.plans??[],q=s.progressAudit,v=s.traverseAudit;
  const rear=(q?.rearContacts??[]);
  const minRear=k=>rear.length&&rear.every(r=>Number.isFinite(r[k]))?Math.min(...rear.map(r=>r[k])):null;
  if(!q||!v)throw Error('İlerleme veya geçiş denetimi eksik.');
  const status=b.overload?'overload':b.depleted?'depleted':s.stop?'stopped':
    steps<3*o.cycles||s.strides.length<o.cycles?'incomplete':s.walkMinContacts<2||s.walkUnderTwo>0?'support_loss':
      s.walkDistance<=0?'no_progress':'complete';
  console.log([name,o.terrain,o.roughness,+traversePlan,o.cycles,o.seed,o.noise,o.mu,o.axis,o.impulse,o.failedLeg+1,
    s.strides.length,steps,a.sampledSteps,s.walkMinContacts,fmt(s.walkUnderTwo,1000),fmt(s.walkFreeTime,1000),
    fmt(frames.at(-1).t),fmt(s.walkDistance,1000),fmt(s.walkTilt,180/Math.PI),
    fmt(s.energy),fmt(b.lossWh,3600),fmt(b.drawWh,3600),fmt(s.maxError,180/Math.PI),fmt(s.limitTime,1000),
    fmt(gaps.length?Math.min(...gaps):null),fmt(gaps.length?gaps.reduce((a,b)=>a+b,0)/gaps.length:null),
    p?.adjustedSteps,fmt(p?.maxLiftMM),r?.adjustedSteps,r?.retimedSteps,r?.shortenedSteps,fmt(r?.maxPeakAdvance),fmt(r?.maxStrideReductionMM),s.predictive?.supportSteps,fmt(s.predictive?.maxShiftMM),
    routes.filter(p=>p.terrainAdjusted).length,fmt(Math.max(0,...routes.map(p=>Math.abs(p.xOffsetMM??0)))),
    fmt(Math.max(0,...routes.map(p=>Math.abs(p.side??0)))),s.predictive?.terrainTransferLimitedSteps,
    fmt(s.predictive?.terrainTransferMaxReductionMM),s.supportLossAudit?.count,fmt(s.supportLossAudit?.longest,1000),
    s.predictive?.stabilityCushionedSteps,fmt(s.predictive?.maxStabilityCushion),
    q.observedCycles,q.completedCycles,q.stalledCycles,q.firstStallCycle,q.finalStatus,fmt(q.lastThreeMeanMM),fmt(q.finalCycleAdvanceMM),fmt(q.netAdvanceMM),fmt(q.maxForwardMM),fmt(q.ridgeCrestXMM),fmt(minRear('lastContactXMM')),fmt(minRear('maxContactXMM')),
    routes.filter(p=>p.mobilityAdjusted).length,+v.applicable,v.status,+!!v.safeFullTraversal,fmt(v.crestXMM),fmt(v.exitXMM),
    fmt(v.firstAllCrestAt),fmt(v.confirmedExitAt),fmt(v.holdSec),fmt(v.bodyLastXMM),fmt(v.remainingRearMM),fmt(v.remainingFeetExitMM),
    v.applicable?+!!v.allRearCrestReached:'',v.applicable?v.feet.filter(p=>Number.isFinite(p.lastLoadedXMM)&&p.lastLoadedXMM>=v.exitXMM).length:'',
    s.route?.traverse?.adjustedPlans??0,s.route?.traverse?.activeDecisions??0,fmt(s.route?.traverse?.maxFrontRetractionMM??0),fmt(s.route?.traverse?.maxRearProtractionMM??0),fmt(s.predictive?.maxTraverseShiftMM),fmt(s.predictive?.maxTraverseRateMMs),fmt(s.predictive?.traverseActiveSec),status].join(','));
}
for(const [name,settings] of group)if(!select||select==='all'||name===select)
  for(const traversePlan of modes)run(name,settings,traversePlan);
