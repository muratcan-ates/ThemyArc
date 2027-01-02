// Arazi eğimlerini bağımsız merkezî farklarla, dönüşleri yön ve uzunlukla sına.
const assert=require('node:assert/strict');
const {create,rotation}=require('../web/ground.js');
const {leg}=require('../web/motion.js');
const C=require('../examples/arc-8.json');
const near=(a,b,tolerance=1e-12)=>assert(Math.abs(a-b)<=tolerance,a+' ≠ '+b);
const same=(a,b)=>a.forEach((v,i)=>near(v,b[i]));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
let samples=0,rotations=0;
const eps=1e-6;

for (const name of ['ripples','ridge','cross','flat']) {
  const base=create(name), high=create(name,25), max30=create(name,30), zero=create(name,0);
  let min=Infinity,max=-Infinity;
  for (let i=-40;i<=40;i++) for (let j=-30;j<=30;j++) {
    const x=i*.013, z=j*.017;
    const {height,dx,dz}=high(x,z);
    assert.deepEqual(zero(x,z),{height:0,dx:0,dz:0});
    assert(Math.abs(height)<=.025+1e-15 && Math.hypot(dx,dz)<.39);
    if (name==='flat') assert.equal(height,0);
    min=Math.min(min,height);
    max=Math.max(max,height);
    // Sabit noktada genlik ve türevler aynı oranda değişmeli.
    const b=base(x,z), m=max30(x,z);
    same([m.height,m.dx,m.dz].map(v=>v*25/30),[height,dx,dz]);
    assert(Math.abs(m.height)<=.030+1e-15);
    same([height,dx,dz].map(v=>v*12/25),[b.height,b.dx,b.dz]);
    const sx=(high(x+eps,z).height-high(x-eps,z).height)/(2*eps);
    const sz=(high(x,z+eps).height-high(x,z-eps).height)/(2*eps);
    near(sx,dx,1e-9);
    near(sz,dz,1e-9);
    const normal=[-dx,1,-dz];
    near(dot(normal,[1,sx,0]),0,1e-9);
    near(dot(normal,[0,sz,1]),0,1e-9);
    samples++;
  }
  if (name==='ripples') assert(min<-.024 && max>.024);
  if (name==='ridge'||name==='cross') assert(min>=0 && max>.024);
}

// Enlemesine tümsek Z boyunca, çapraz sırt ise (-0,8 / 0,6) yönünde değişmez.
const ridge=create('ridge'), diagonal=create('cross');
near(ridge(.12,-.11).height,.012);
near(ridge(.12,.14).dx,0);
near(ridge(.06,.30).height,ridge(.06,-.30).height);
assert.equal(ridge(.19,.24).dz,0);
near(diagonal(.20,0).height,.012);
near(diagonal(0,.15).height,.012);
near(diagonal(.08,.03).height,diagonal(0,.09).height);
assert(diagonal(.02,.10).height>diagonal(.02,-.10).height);

// Sekiz ayak aynı anda farklı yükseklikleri görür. Örnekleme yürüyüş evresine bağlı değildir.
const ripples=create();
const ground=Array.from({length:8},(_,i)=>{
  const [x,,z]=leg(8,i,0,C).foot;
  const point=ripples(x/1000,z/1000);
  assert.deepEqual(point,create('ripples',12)(x/1000,z/1000));
  return point.height;
});
assert.equal(new Set(ground).size,8);
assert(Math.max(...ground)-Math.min(...ground)>.01);

const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],half=Math.PI/2;
same(rotation(half,0).world(X),Y);
same(rotation(0,half).world(Z),[0,-1,0]);
same(rotation(half,half).world(Z),X);
for (let i=-12;i<=12;i++) for (let j=-12;j<=12;j++) {
  const {world,local}=rotation(i*Math.PI/12,j*Math.PI/12);
  const v=[i,.003,j-.5], w=[-2.3,j,-8.1];
  same(local(world(v)),v);
  same(world(local(w)),w);
  near(Math.hypot(...world(v)),Math.hypot(...v));
  near(dot(world(v),world(w)),dot(v,w));
  same(world(cross(v,w)),cross(world(v),world(w)));
  same(cross(world(X),world(Y)),world(Z));
  rotations++;
}
for (const name of ['unknown',null,1]) assert.throws(()=>create(name),RangeError);
for (const amplitude of [-.001,30.001,NaN,'12',Infinity]) assert.throws(()=>create('flat',amplitude),RangeError);
for (const bad of [[Infinity,0],[0,NaN],['1',0],[1,null]]) {
  assert.throws(()=>ripples(...bad),RangeError);
  assert.throws(()=>rotation(...bad),RangeError);
}
console.log(samples+' arazi örneği ve '+rotations+' gövde dönüşünde türev, yerel normal ve eksen denetimleri geçti.');
