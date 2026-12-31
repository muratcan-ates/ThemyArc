// Her çift aynı yüzeyi, darbe zamanını, motor sınırlarını ve gürültü tohumunu kullanır.
'use strict';
const {simulate}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const profile=require('../examples/arc-4.json');
const terrains=['ridge','flat','ripples','cross'];
const fmt=(x,k=1)=>x==null?'':(x*k).toFixed(6);
function pair(terrain,leg,mu,axis='x',impulse=.24,surfaceMu){
  const options={terrain,roughness:terrain==='flat'?0:12,failedLeg:leg,mu,axis,impulse,surfaceMu,
    tripod:true,drive:true,paced:true,imu:true,autoStride:true,maxStride:36,cycles:3,
    delay:20,noise:1,seed:42,resilience:true,online:true,reflex:true,traction:true};
  for(const adaptive of [false,true]){
    if(process.argv.includes('--new')&&!adaptive||process.argv.includes('--old')&&adaptive)continue;
    const {summary:s}=simulate(4,profile,{...options,adaptive});
    const g=s.traction,dist=s.strides.map(c=>fmt(c.distance,1000));
    const steps=s.strides.reduce((n,c)=>n+c.steps.length,0);
    const released=g.steps.filter(d=>d.at!==null).length;
    const walked=!s.stop&&released===9&&steps===9&&s.strides.every(c=>c.distance>0);
    const delays=g.surfaceEvents.map(({t,mu},i)=>{
      const next=g.surfaceEvents[i+1]?.t??Infinity;
      const hit=g.updates.find(u=>u.t>=t&&u.t<next&&Math.abs(u.estimate-mu)<=.005);
      return hit?fmt(hit.t-t,1000):'';
    });
    console.log([terrain,leg+1,mu,surfaceMu,axis,impulse,+adaptive,fmt(g.estimate),g.changes,
      delays[0],delays[1],released,steps,+walked,dist[0],dist[1],dist[2],fmt(s.walkDistance,1000),
      s.walkMinContacts,fmt(s.walkUnderTwo,1000),fmt(s.walkTilt,1/D),fmt(s.resilience.slip.distance,1000),
      fmt(s.maxError,1/D),fmt(s.energy),s.stop?'"'+s.stop.replaceAll('"','""')+'"':''].join(','));
  }
}
console.log('terrain,failed_leg,friction,second_friction,axis,impulse_ns,adaptive,mu_estimate,changes,'+
  'entry_delay_ms,return_delay_ms,released,steps,walked,x1_mm,x2_mm,x3_mm,walk_x_mm,'+
  'walk_min_contacts,under_two_ms,walk_tilt_deg,slip_mm,servo_error_deg,electric_j,stop_reason');
switch(process.argv[2]){
  case 'directions':
    for(const axis of ['x','z'])for(const impulse of [-.24,.24])for(const mu of [.25,.35])
      pair('ridge',3,mu,axis,impulse);
    break;
  case 'surface':
    for(const terrain of terrains)for(const mu of [.25,.65])
      for(const axis of terrain==='ridge'?['x','z']:['x'])pair(terrain,3,mu,axis,.24,mu===.25 ? .65 : .25);
    break;
  case 'slick':case 'normal':
    for(const terrain of terrains)for(let leg=0;leg<4;leg++)
      pair(terrain,leg,process.argv[2]==='normal' ? .65 : .25);
    break;
  default:throw new Error('Deney seçimi gerekli (slick, normal, directions, surface).');
}
