// ARC-4 • Bağımsız başlangıçlar, her satırda kesintisiz tek yürüyüş.
'use strict';
const {simulate}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const base={terrain:'flat',roughness:0,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',endurance:true,thermal:true,sag:true,resistanceOhm:.25,avoid:true,power:true,capacityWh:10,
  tracking:true,priority:'auto',charge:80,startTemp:25};
const fmt=(n,k=1)=>n==null?'':(n*k).toFixed(6);
const groups={
  walk:[
    ['long',{cycles:30}],
    ['flat',{cycles:15}],
    ...['ridge','ripples','cross'].map(terrain=>[terrain,{cycles:15,terrain,roughness:12}])
  ],
  range:[
    ...[.10,.12,.15,.18,.22,.28].map(charge=>['flat-'+charge,{charge,cycles:18}]),
    ['ridge',{charge:.15,terrain:'ridge',roughness:12,cycles:12}]
  ],
  load:[
    ...[25,80].flatMap(startTemp=>[false,true].flatMap(thermal=>[false,true].map(sag=>
      ['motor-'+startTemp+'-'+(+thermal)+(+sag),{startTemp,thermal,sag}]))),
    ['empty',{charge:0}],['short',{charge:.05,resistanceOhm:1}]
  ]
};
const group=groups[process.argv[2]];
if(!Array.isArray(group))throw Error('Deney grubunu seçin (walk, range, load).');
console.log('case,terrain,cycles,full_cycles,steps,min_contacts,under_two_ms,charge_pct,start_temp_c,thermal,sag,resistance_ohm,elapsed_s,walk_mm,min_voltage_v,peak_current_a,min_torque_nm,limited_ms,motor_j,loss_j,draw_j,final_charge_pct,peak_temp_c,remaining_m,forecast_mm,phase_mm,actual_mm,error_pct,phase_error_pct,status');
function run(name,settings){
  const o={...base,...settings};
  const {summary:s,frames}=simulate(4,C,o);
  const {battery:b,range:r}=s,p=r.forecast;
  const steps=s.strides.reduce((n,c)=>n+c.steps.length,0);
  const status=b.overload?'overload':b.depleted?'depleted':s.stop?'stopped':
    steps<3*o.cycles?'incomplete':s.walkMinContacts<2?'support_loss':'complete';
  console.log([name,o.terrain,o.cycles,r.cycles,steps,s.walkMinContacts,fmt(s.walkUnderTwo,1000),
    o.charge,o.startTemp,+b.thermal,+b.sag,b.resistanceOhm,fmt(frames.at(-1).t),fmt(s.walkDistance,1000),
    fmt(b.minVoltage),fmt(b.peakCurrent),fmt(s.minLimit),fmt(s.limitTime,1000),fmt(s.energy),
    fmt(b.lossWh,3600),fmt(b.drawWh,3600),fmt(b.charge),fmt(b.peakTemp),fmt(r.remainingM),
    fmt(p?.remainingM,1000),fmt(p?.phaseM,1000),fmt(r.actualM,1000),fmt(r.errorPct),fmt(r.phaseErrorPct),status].join(','));
}
for(const [name,settings] of group)run(name,settings);
