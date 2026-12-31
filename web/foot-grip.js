// ARC-4 • Dört ayak, dört ayrı sürtünme geçmişi. Kuvvet N, hız m/s, süre s.
const TAfootGrip=(()=>{
  'use strict';
  const friction=typeof module!=='undefined'&&module.exports?require('./friction.js'):TAfriction;
  function create(){
    const sensors=Array.from({length:4},()=>friction.create({dynamic:true}));
    // Ortak yüzey kestiricisine her seferinde yalnız bir ayağı göster.
    // Geçici dizi her alt adımda yeniden kullanılır.
    const single=[null,null,null,null];
    function advance(dt,feet){
      if(!Number.isFinite(dt)||dt<0||!Array.isArray(feet)||feet.length!==4)
        throw new RangeError('Ayak başına sürtünme ölçümü için geçerli bir zaman adımı ve dört ayak gerekli.');
      if(!dt)return;
      for(let i=0;i<4;i++){
        // Temassız örneği de işle. Sıfır dik yük yarım kalan kayma
        // süresini siler. Son tahmin yeni kanıtla çürütülene kadar kalır.
        single[0]=feet[i];
        sensors[i].advance(dt,single);
      }
      single[0]=null;
    }
    function reading(i){
      if(!Number.isInteger(i)||i<0||i>=4)throw new RangeError('Ayak numarası 0–3 arasında olmalı.');
      return sensors[i].estimate;
    }
    const state=()=>sensors.map(sensor=>sensor.state());
    return {advance,reading,state};
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=TAfootGrip;
