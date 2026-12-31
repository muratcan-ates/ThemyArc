'use strict';
const assert=require('node:assert/strict');
const {plan}=require('../web/stride.js');
const {create}=require('../web/ground.js');
const C=Object.freeze(require('../examples/arc-4.json'));
const flat=create('flat'),ridge=create('ridge',12);
const near=(a,b)=>assert(Math.abs(a-b)<1e-10,a+' ≠ '+b);

// Düzlemde eğim ve yükseklik aralığının analitik karşılıklarını denetle.
// Sabit bir kot eklemek adımı etkilememeli.
for(const offset of [0,.075]){
  const surface=(x,z)=>({height:offset+.12*x-.16*z,dx:.12,dz:-.16});
  const p=plan(C,surface);
  assert.equal(p.stride,21);
  assert.deepEqual(p.candidates.map(c=>c.stride),[12,15,18,21,24,27,30,33,36]);
  for(const c of p.candidates){
    near(c.slope,.20);
    near(c.relief,.12*c.stride);
    near(c.score,c.stride-c.stride**2*(1/72+(.2**2+2*.12**2)/8));
    assert(c.score<=p.score);
  }
}
const side=plan(C,(x,z)=>({height:z*.4,dx:0,dz:.4}));
assert.equal(side.relief,0);
assert(side.stride<plan(C,flat).stride);

// Dört ayaktan biri üzerindeki yerel tepe, iki uç eşit kotta olsa da görünür.
const [x,,z]=require('../web/motion.js').pathXY(4,3,0,0,C).foot;
const peak=plan(C,(u,v)=>{
  const d=u-x*.001;
  if(Math.abs(v-z*.001)>1e-9||Math.abs(d)>.01)return {height:0,dx:0,dz:0};
  return {height:.0025*(1+Math.cos(Math.PI*d/.01)),dx:-Math.PI*.25*Math.sin(Math.PI*d/.01),dz:0};
});
near(peak.candidates.at(-1).relief,5);

assert.equal(plan(C,flat).stride,36);
assert.deepEqual(plan(C,ridge),plan(C,create('ridge',12)));
assert.equal(plan(C,ridge).stride,30);
assert.equal(plan(C,create('cross')).stride,27);
assert.equal(plan(C,create('ripples')).stride,27);
assert(plan(C,create('ripples',25)).stride<plan(C,create('ripples',12)).stride);
assert(plan({...C,lift:2},ridge).stride<plan(C,ridge).stride);
assert.deepEqual(plan(C,create('ridge',0)),plan(C,flat));
assert.equal(plan(C,flat,25.5).stride,25.5);
assert.equal(plan(C,ridge,24).stride,24);
for(const travel of [0,6,12,23,25.5]){
  const p=plan({...C,travel,lift:0},flat);
  assert.equal(p.stride,travel);
  assert(p.candidates.every(c=>Number.isFinite(c.score)&&c.stride<=travel));
}
for(const limit of [11.99,36.01,NaN,Infinity,null])assert.throws(()=>plan(C,flat,limit),RangeError);
for(const cfg of [null,{...C,lift:-1},{...C,travel:NaN}])assert.throws(()=>plan(cfg,flat),RangeError);
for(const bad of [null,()=>({height:1,dx:0}),()=>({height:NaN,dx:0,dz:0})])
  assert.throws(()=>plan(C,bad),RangeError);
console.log('ARC-4 otomatik adım seçimi, zemin taraması ve sınırlar geçti.');
