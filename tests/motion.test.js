// Node.js 18+ • harici paket gerekmez.
const assert=require('node:assert/strict');
const {leg}=require('../web/motion.js');
const cfg={height:160,travel:60,lift:30,upper:100,lower:100,duty:0.60,period:4};
function near(a,b){assert(Math.abs(a-b)<1e-7,a+" ile "+b+" uyuşmuyor")}
function dist(a,b){return Math.hypot(...a.map((v,i)=>v-b[i]))}
let checks=0;
for(const n of [1,2,4,8]){
 for(let i=0;i<n;i++){
  near(dist(leg(n,i,0,cfg).foot,leg(n,i,1,cfg).foot),0);
  for(let j=0;j<=10000;j++){
    let s=leg(n,i,j/10000,cfg);assert(s.valid);checks++;
    assert(s.foot[1]>=-1e-7&&s.foot[1]<=cfg.lift+1e-7);
    if(s.down)near(s.foot[1],0);
    near(dist(s.mount,s.hip),n>=4?28:0);
    near(dist(s.hip,s.knee),cfg.upper);
    near(dist(s.foot,s.knee),cfg.lower);
    let theta=n<4?Math.PI/2: (1-2*Math.floor(i/2)/(n/2-1))*(n===4?38:57)*Math.PI/180+s.yaw;
    let r=cfg.upper*Math.sin(s.q1)+cfg.lower*Math.sin(s.q1+s.q2)+(n>=4?28:0);
    near(s.foot[0],s.mount[0]+r*Math.sin(theta));
    near(s.foot[1],s.mount[1]-cfg.upper*Math.cos(s.q1)-cfg.lower*Math.cos(s.q1+s.q2));
    near(s.foot[2],s.mount[2]+(i%2?1:-1)*r*Math.cos(theta));
  }
 }
 assert(!leg(n,0,0,{...cfg,height:210}).valid);
}
assert(leg(1,0,.3,{...cfg,height:200}).valid);
for(const [p,x,h] of [[0,30,0],[.3,0,0],[.6,-30,0],[.8,0,30]]){
 let a=leg(1,0,p,cfg);near(a.foot[0],x);near(a.foot[1],h)
}
console.log(checks+' bacak pozu, ileri/ters kinematik ve erişim sınırları geçti.');
const support=require('../web/support.js');
const box=[[-10,10],[10,10],[10,-10],[-10,-10],[0,1],[5,5],[-10,10]];
assert.equal(support.hull(box).length,4);
const floor=box.map(([x,z])=>({valid:true,down:true,foot:[x,0,z]}));
near(support.analyze(floor,[0,0]).margin,10);
near(support.analyze(floor,[0,10]).margin,0);
near(support.analyze(floor,[0,11]).margin,-1);
assert.equal(support.analyze(floor.slice(0,2),[0,0]).margin,null);
for(let n of [1,2,4,8]){
  let inside=0;
  for(let j=0;j<200;j++){
   const frame=Array.from({length:n},(_,i)=>leg(n,i,j/200,cfg));
   inside+=Number(support.analyze(frame,[0,0]).inside);
  }
  console.log(n+' bacakta gövde merkezi noktasal destek alanının içinde '+inside+'/200');
  if(n===8)assert.equal(inside,200);
  if(n<4)assert.equal(inside,0);
}
