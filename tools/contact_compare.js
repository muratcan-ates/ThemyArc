// ARC-4 • v0.13. Sabit profille karşılaştırılabilir koşular üret.
'use strict';
const {simulate}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const C=require('../examples/arc-4.json');
const mm=(v,k=1000)=>v==null?'':(v*k).toFixed(6);
const terrains=['ridge','flat','ripples','cross'];
const mixed=[.65,.25,.45,.55];
function run(terrain,failedLeg,mu,extra={}){
  const o={terrain,roughness:terrain==='flat'?0:12,failedLeg,mu,axis:'x',impulse:.24,tripod:true,
    drive:true,paced:true,imu:true,autoStride:true,maxStride:36,cycles:3,delay:20,noise:1,seed:42,
    resilience:true,online:true,reflex:true,traction:true,adaptive:true,localControl:true,autoRescue:true,...extra};
  const {summary:s}=simulate(4,C,o),g=s.traction,r=s.rescue?.events??[],d=s.drop;
  const count=s.strides.reduce((n,c)=>n+c.steps.length,0);
  const released=g.steps.filter(step=>step.at!==null).length;
  const walked=!s.stop&&released===9&&count===9&&s.strides.every(c=>c.distance>0);
  const dist=s.strides.map(c=>mm(c.distance));
  const delay=t=>t==null||!d?'':mm(t-d.t);
  const event=r.find(e=>e.leg===d?.leg);
  console.log([terrain,failedLeg+1,mu,o.surfaceMu,o.axis,o.impulse,+o.autoRescue,
    ...(o.footMu??Array(4).fill(mu)),o.surfaceLeg==null?'':o.surfaceLeg+1,
    ...g.perFoot.map(f=>f.estimate),...g.perFoot.map(f=>f.changes),
    released,count,+walked,dist[0],dist[1],dist[2],mm(s.walkDistance),s.walkMinContacts,
    mm(s.walkUnderTwo),mm(s.walkTilt,1/D),mm(s.resilience.slip.distance),mm(s.maxError,1/D),mm(s.energy,1),
    d?d.leg+1:'',d?.mm,d?+d.lost:'',r.length,delay(event?.detectedAt),delay(d?.touchAt),
    delay(d?.restoredAt),mm(d?.unloaded),event?.restoredAt==null?0:1,
    o.seed,d?o.dropAt??.45:'',s.stop?'"'+s.stop.replaceAll('"','""')+'"':''].join(','));
}
console.log('terrain,failed_leg,friction,second_friction,axis,impulse_ns,auto_rescue,'+
  'mu1,mu2,mu3,mu4,surface_leg,estimate1,estimate2,estimate3,estimate4,changes1,changes2,changes3,changes4,'+
  'released,steps,walked,x1_mm,x2_mm,x3_mm,walk_x_mm,walk_min_contacts,under_two_ms,walk_tilt_deg,'+
  'slip_mm,servo_error_deg,electric_j,drop_leg,drop_mm,lost,rescues,detection_ms,touch_ms,'+
  'stable_load_ms,unloaded_ms,rescue_confirmed,seed,drop_fraction,stop_reason');
switch(process.argv[2]){
  case 'normal': case 'slick':
    for(const t of terrains)for(let i=0;i<4;i++)run(t,i,process.argv[2]==='normal' ? .65 : .25);
    break;
  case 'directions':
    for(const axis of ['x','z'])for(const impulse of [-.24,.24])for(const mu of [.25,.35])
      run('ridge',3,mu,{axis,impulse});
    break;
  case 'surface':
    for(const t of terrains)for(const mu of [.25,.65])for(const axis of t==='ridge'?['x','z']:['x'])
      run(t,3,mu,{axis,surfaceMu:mu===.25 ? .65 : .25});
    break;
  case 'mixed':
    for(const t of terrains){
      run(t,3,.65,{footMu:mixed});
      for(const surfaceLeg of [0,1,2])run(t,3,.65,{footMu:mixed,surfaceLeg,surfaceMu:surfaceLeg===0 ? .25 : .65});
    }
    break;
  case 'variation':
    for(let k=0;k<4;k++)for(let j=0;j<3;j++)for(const autoRescue of [false,true]){
      const terrain=['ridge','ripples','cross'][(k+j)%3];
      run(terrain,k,.65,{dropLeg:k^[3,1,2][j],dropMM:[6,8,10][j],dropAt:[.18,.54,.83][j],seed:71,autoRescue});
    }
    break;
  case 'rescue':
    for(const t of terrains)for(const dropLeg of [0,1,2])for(const autoRescue of [false,true])
      run(t,3,.65,{dropLeg,dropMM:9,autoRescue});
    for(const autoRescue of [false,true])run('ridge',3,.65,{dropLeg:0,dropMM:9,footMu:mixed,autoRescue});
    break;
  default:throw new Error('Deney seçimi gerekli (normal, slick, directions, surface, mixed, rescue, variation).');
}
