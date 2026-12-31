// ARC-4 • Aynı fizik koşullarında yalnız bir denetimi değiştir.
'use strict';
const {simulate}=require('../web/rough.js');
const C=require('../examples/arc-4.json');
const {D}=require('../web/motion.js');
const fmt=(v,n=1)=>v==null?'':(v*n).toFixed(6);
const terrains=['ridge','flat','ripples','cross'];
const base={terrain:'ridge',roughness:12,failedLeg:3,tripod:true,drive:true,paced:true,imu:true,autoStride:true,
  maxStride:36,cycles:3,delay:20,seed:42,noise:1,mu:.65,resilience:true,axis:'x',impulse:.24,online:true,
  reflex:true,traction:true,adaptive:true,localControl:true,route:'clear',avoid:true,economy:false};
function run(extra){
  const o={...base,...extra};
  if(o.terrain==='flat')o.roughness=0;
  const {summary:s}=simulate(4,C,o),r=s.route;
  const count=s.strides.reduce((n,c)=>n+c.steps.length,0);
  const completed=!s.stop&&count===9&&s.strides.every(c=>c.distance>0)&&s.walkMinContacts>=2;
  const deflect=r.plans.filter(p=>!p.blocked&&(p.side||p.arc));
  console.log([o.terrain,o.failedLeg+1,o.mu,o.route,+o.avoid,+o.economy,r.posts.map(p=>[p.x,p.z,p.r].join('/')).join('|'),
    r.plans.length,deflect.length,deflect.map(p=>[p.leg+1,p.side,p.arc].join('/')).join('|'),fmt(r.nearest?.mm),
    fmt(r.hit?.t),fmt(r.blocked?.t),count,s.walkMinContacts,fmt(s.walkUnderTwo,1000),+completed,fmt(s.walkDistance,1000),
    fmt(s.maxError,1/D),fmt(s.walkTilt,1/D),fmt(s.energy),fmt(r.walkJ),fmt(r.perM),
    s.stop?'"'+s.stop.replaceAll('"','""')+'"':''].join(','));
}
console.log('terrain,failed_leg,mu,route,avoid,economy,posts,plans,deflections,commands,min_gap_mm,hit_s,blocked_s,'+
  'steps,min_contacts,under_two_ms,completed,walk_mm,servo_deg,tilt_deg,total_j,walk_j,j_per_m,stop_reason');
switch(process.argv[2]){
  case 'normal':case 'slick':
    for(const terrain of terrains)for(let failedLeg=0;failedLeg<4;failedLeg++)for(const economy of [false,true])
      run({terrain,failedLeg,economy,mu:process.argv[2]==='normal' ? .65 : .25});
    break;
  case 'posts':
    for(const terrain of terrains)for(const economy of [false,true])for(const avoid of [false,true]){
      const [x,z]=({ridge:[190,102],flat:[156,-84],ripples:[166,-68],cross:[156,-84]})[terrain];
      run({terrain,economy,avoid,route:'custom',obstacles:[{x,z,r:4}]});
    }
    break;
  case 'demo':
    for(const route of ['post','pair','wall'])for(const economy of [false,true])for(const avoid of [false,true])
      run({route,economy,avoid});
    break;
  default:throw new Error('normal, slick, posts veya demo seç.');
}
