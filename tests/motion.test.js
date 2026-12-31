// Node.js 18+ • harici paket gerekmez.
const assert=require('node:assert/strict');
const {leg,offset,footPath}=require('../web/motion.js');
const support=require('../web/support.js');
const cfg={height:160,travel:60,lift:30,upper:100,lower:100,duty:0.60,period:4};

function near(a,b){assert(Math.abs(a-b)<1e-7,a+" ile "+b+" uyuşmuyor")}
function dist(a,b){return Math.hypot(...a.map((v,i)=>v-b[i]))}

// Referans gruplar ve sırayla ön temasa geçen bacaklar, sıfır tabanlı.
const pairs={1:[0],2:[0,.5],4:[0,.5,.5,0],8:[0,.5,.5,0,0,.5,.5,0]};
const order={4:[0,2,3,1],8:[0,2,4,6,7,5,3,1]};
for(const n of [1,2,4,8]){
  for(let i=0;i<n;i++){
    assert.equal(offset(n,i),pairs[n][i]);
    assert.equal(offset(n,i,'paired'),pairs[n][i]);
    assert.deepEqual(leg(n,i,.18,cfg),leg(n,i,.18,{...cfg,gait:'paired'}));
    if(n<4)assert.equal(offset(n,i,'wave'),pairs[n][i]);
  }
  if(n<4)continue;
  const wave={...cfg,gait:'wave'};
  for(const [rank,i] of order[n].entries()){
    const phase=rank/n;
    assert.equal(offset(n,i,'wave'),(1-phase)%1);
    const contact=leg(n,i,phase,wave);
    assert.equal(contact.p,0);
    assert(contact.down);
    assert(!leg(n,i,phase-1e-6,wave).down);
    // Salınım başlangıcı basış sayılmamalı, çevrim sınırında da.
    const release=(phase+cfg.duty)%1;
    assert(leg(n,i,release-1e-6,wave).down);
    assert(!leg(n,i,release,wave).down);
    assert(!leg(n,i,release+1e-6,wave).down);
  }
}

let checks=0;
for(const n of [1,2,4,8]){
  for(const gait of (n<4?['paired']:['paired','wave'])){
    const C={...cfg,gait};
    for(let i=0;i<n;i++){
      // İz geometrisi, salınım süresinden ve bacağın fazından bağımsızdır.
      for(const duty of [.01,.6,.95,.98,.99]){
        const profile={...C,duty},path=footPath(n,i,profile);
        const start=-offset(n,i,gait);
        near(dist(path[0],leg(n,i,start,profile).foot),0);
        near(dist(path[0],path.at(-1)),0);
        near(Math.max(...path.map(p=>p[1])),C.lift);
        near(Math.max(...path.map(p=>p[0]))-Math.min(...path.map(p=>p[0])),C.travel);
        for(let k=1;k<path.length;k++){
          const phase=start+duty+(1-duty)*(k-1)/(path.length-2);
          near(dist(path[k],leg(n,i,phase,profile).foot),0);
        }
      }
      near(dist(leg(n,i,0,C).foot,leg(n,i,1,C).foot),0);
      near(dist(leg(n,i,-.13,C).foot,leg(n,i,.87,C).foot),0);
      for(let j=0;j<=10000;j++){
        const s=leg(n,i,j/10000,C);
        assert(s.valid);
        checks++;
        assert(s.foot[1]>=-1e-7&&s.foot[1]<=cfg.lift+1e-7);
        if(s.down)near(s.foot[1],0);
        near(dist(s.mount,s.hip),n>=4?28:0);
        near(dist(s.hip,s.knee),cfg.upper);
        near(dist(s.foot,s.knee),cfg.lower);
        const theta=n<4?Math.PI/2:(1-2*Math.floor(i/2)/(n/2-1))*(n===4?38:57)*Math.PI/180+s.yaw;
        const r=cfg.upper*Math.sin(s.q1)+cfg.lower*Math.sin(s.q1+s.q2)+(n>=4?28:0);
        near(s.foot[0],s.mount[0]+r*Math.sin(theta));
        near(s.foot[1],s.mount[1]-cfg.upper*Math.cos(s.q1)-cfg.lower*Math.cos(s.q1+s.q2));
        near(s.foot[2],s.mount[2]+(i%2?1:-1)*r*Math.cos(theta));
      }
    }
    assert(!leg(n,0,0,{...C,height:210}).valid);
  }
}
assert(leg(1,0,.3,{...cfg,height:200}).valid);
for (const n of [1,2,4,8]) for (let i=0;i<n;i++) {
  const p=leg(n,i,.25,cfg);
  for (const shift of [-6,7,18]) {
    const q=leg(n,i,.25,cfg,shift);
    assert(q.valid);
    assert.deepEqual(q.hip,p.hip);
    assert.deepEqual(q.foot,[p.foot[0],p.foot[1]+shift,p.foot[2]]);
    near(dist(q.hip,q.knee),cfg.upper);
    near(dist(q.foot,q.knee),cfg.lower);
  }
  assert(!leg(n,i,0,cfg,-50).valid);
}
for(const [p,x,h] of [[0,30,0],[.3,0,0],[.6,-30,0],[.8,0,30]]){
  const a=leg(1,0,p,cfg);
  near(a.foot[0],x);
  near(a.foot[1],h);
}
console.log(checks+' bacak pozu, ileri/ters kinematik, faz sırası ve erişim sınırları geçti.');

const box=[[-10,10],[10,10],[10,-10],[-10,-10],[0,1],[5,5],[-10,10]];
assert.equal(support.hull(box).length,4);
const floor=box.map(([x,z])=>({valid:true,down:true,foot:[x,0,z]}));
near(support.analyze(floor,[0,0]).margin,10);
near(support.analyze(floor,[0,10]).margin,0);
near(support.analyze(floor,[0,11]).margin,-1);
assert.equal(support.analyze(floor.slice(0,2),[0,0]).margin,null);

// Her satırda içteki örnekler, alan oluşan örnekler ve en az temas sayısı.
for(const [n,gait,duty,inside,area,minimumContacts] of [
  [1,'paired',.6,0,0,0],
  [2,'paired',.6,0,0,1],
  [4,'paired',.6,40,40,2],
  [4,'wave',.6,38,80,2],
  [4,'wave',.75,98,200,3],
  [8,'paired',.6,200,200,4],
  [8,'wave',.6,76,200,4],
  [8,'wave',.75,200,200,6],
  [8,'wave',.875,200,200,7],
]){
  const C={...cfg,duty,gait};
  const r=support.survey(n,C,[0,0],leg);
  assert.equal(r.samples,200);
  assert.equal(r.inside,inside);
  assert.equal(r.area,area);
  assert.equal(r.minimumContacts,minimumContacts);
  assert.equal(r.invalidFrames,0);
  assert.equal(r.minMargin===null,area===0);
  assert(r.worstPhase>=0&&r.worstPhase<1);
  const worst=Array.from({length:n},(_,i)=>leg(n,i,r.worstPhase,C));
  const {margin}=support.analyze(worst,[0,0]);
  if(area<r.samples)assert.equal(margin,null);
  else near(margin,r.minMargin);
  console.log(n+' bacak '+gait+' %'+(100*duty)+' • merkez içte '+r.inside+'/'+r.samples+', alan '+r.area+'/'+r.samples);
}

// Tamamen erişilemeyen hedefler temasa, alana veya marja katılmaz.
assert.deepEqual(support.survey(8,{...cfg,height:215},[0,0],leg,17),{
  samples:17,inside:0,area:0,minimumContacts:0,invalidFrames:17,minMargin:null,worstPhase:0
});
for(const samples of [0,-1,1.5,NaN,Infinity]){
  assert.throws(()=>support.survey(4,cfg,[0,0],leg,samples),RangeError);
}

// Denetimli dört faz. Merkezin dışarı çıktığı örnek, alan kaybı, erişim hatası.
function synthetic(n,i,p){
  const [x,z]=box[i];
  return {valid:p!==.75||i>=2,down:p!==.5||i<2,foot:[x+(p===.25?15:0),0,z]};
}
const scan=support.survey(4,cfg,[0,0],synthetic,4);
assert.deepEqual(scan,{
  samples:4,inside:1,area:2,minimumContacts:2,invalidFrames:1,minMargin:-5,worstPhase:.75
});
const allValid=(...args)=>({...synthetic(...args),valid:true});
const allDown=(...args)=>({...allValid(...args),down:true});
assert.equal(support.survey(4,cfg,[0,0],allValid,4).worstPhase,.5);
assert.equal(support.survey(4,cfg,[0,0],allDown,4).worstPhase,.25);
const shifted=support.survey(4,cfg,[10,0],allDown,4);
assert.equal(shifted.inside,1);
near(shifted.minMargin,0);
assert.equal(shifted.worstPhase,0);
console.log('Destek alanı, temas sayısı, erişim hataları ve kritik faz öncelikleri geçti.');
