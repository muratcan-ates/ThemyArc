// Aynı koşuda değişen, bütün ayaklarda ortak sürtünme katsayısı.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/friction.js');
const {contact,defaults}=require('../web/walk.js');
const {leg}=require('../web/motion.js');
const pose=leg(4,0,.25,require('../examples/arc-4.json'));
const sensor=()=>create({dynamic:true});
const feet=(...list)=>Array.from({length:4},(_,i)=>list[i]??{normal:0});
const foot=(r,extra={})=>({normal:1,actualNormal:1,nx:0,ny:1,nz:0,
  fx:r,fy:1,fz:0,slipSpeed:.04,...extra});
const high=foot(.65),low=foot(.25);
const empty={estimate:null,lower:0,samples:0,changes:0};
for(const key of ['mu','slip','surface','target','disabled','t'])
  Object.defineProperty(low,key,{get(){throw Error('Ölçüm dışı veri okundu '+key)}});
Object.freeze(low);

const m=sensor();
assert.throws(()=>create({dynamic:1}),RangeError);
for(const dt of [NaN,Infinity,-.1])assert.throws(()=>m.advance(dt,feet()),RangeError);
assert.throws(()=>m.advance(.01,[low]),RangeError);
m.advance(0,feet(low));
m.advance(.1,feet(foot(.25,{normal:0}),foot(.25,{actualNormal:.49}),
  foot(.25,{nx:1}),foot(.25,{fy:NaN})));
m.advance(.1,feet(foot(.25,{fx:null}),foot(.25,{normal:Infinity}),
  foot(1.21),foot(.25,{slipSpeed:NaN})));
assert.deepEqual(m.state(),empty);

// Düşüş anında eski alt sınır ve yarım kalan 9 ms penceresi taşınmaz.
m.advance(.019,feet(high));
const initial=m.state();
assert.deepEqual(initial,{estimate:.65,lower:.65,samples:1,changes:0});
m.advance(.001,feet(low));
assert.deepEqual(m.state(),{...empty,lower:.25,samples:1});
m.advance(.009,feet(low));
assert.deepEqual(m.state(),{estimate:.25,lower:.25,samples:2,changes:1});
assert.equal(initial.estimate,.65);

// Yük azalması, yavaş sürüklenme ve tork sınırı bir düşüşü kanıtlamaz.
m.advance(.08,feet(foot(.1,{limited:true}),foot(.12,{slipSpeed:.0015})));
m.advance(60,feet());
assert.deepEqual(m.state(),{estimate:.25,lower:.25,samples:2,changes:1});
// Doğrusal bölgedeki kuvvet artışı eski tahmini çürütür. Yeni katsayı
// ancak doygunlukla doğrulanır. İki ayak birlikte tek değişim bildirir.
m.advance(.1,feet(foot(.4,{actualNormal:6,fy:6,normal:6,fx:2.4,slipSpeed:.03})));
assert.deepEqual(m.state(),{...empty,lower:.4,samples:2,changes:1});
m.advance(.02,feet(high,high));
assert.deepEqual(m.state(),{estimate:.65,lower:.65,samples:6,changes:2});

// Çelişkili, kesintili veya farklı ayaklara ait süreler birleştirilmez.
for(const frame of [feet(high,low),feet(low,high),feet(low,foot(.4,{limited:true}))]){
  const s=sensor();
  s.advance(.008,feet(low));
  s.advance(.02,frame);
  s.advance(.006,feet(low));
  s.advance(.006,feet(null,low));
  s.advance(.006,feet(low));
  assert.deepEqual(s.state(),{...empty,lower:.25});
}
// Kısa bir aykırı oran ve küçük oynama yeni yüzey sayılmaz.
m.advance(.009,feet(low));
m.advance(.01,feet(high));
m.advance(.01,feet(foot(.652)));
assert.deepEqual(m.state(),{estimate:.65,lower:.65,samples:8,changes:2});

// Çözücünün ürettiği kuvvetleri iki yönde ve farklı zaman adımlarıyla
// oynat. Sıfır katsayısı da geçerli bir ölçümdür.
for(const pieces of [1,7,100])for(const direction of [-1,1]){
  const s=sensor();
  const sequence=[.65,.25,0,1.2,.35,.65];
  for(const [i,mu] of sequence.entries()){
    const {fx,fy,limited}=contact(pose,.001,direction*.1,0,{...defaults,mu});
    const f=foot(0,{fx,fy,limited,actualNormal:fy,slipSpeed:.1});
    for(let j=0;j<pieces;j++)s.advance(.04/pieces,feet(f));
    assert.deepEqual(s.state(),{estimate:mu,lower:mu,samples:4*(i+1),changes:i});
  }
}
// Sabit yüzey seçiminin geçmiş ortalaması ve çıktı şeması korunur.
for(const s of [create(),create({dynamic:false})]){
  s.advance(.01,feet(high));
  s.advance(.01,feet(low));
  assert.deepEqual(s.state(),{estimate:.45,lower:.65,samples:2});
}
console.log('Çift yönlü sürtünme değişimi, çelişkili ölçümler ve zaman adımı denetimi geçti.');
