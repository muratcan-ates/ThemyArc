// ARC-4 • Yük taşıyan ayaklarda zemine göre teğetsel hareketi izle.
// Birimler N, m/s ve s. Eşikler bu model için deneysel değerlerdir.
const TAslip=(()=>{
  'use strict';
  const limits=Object.freeze({load:.5,enter:.030,exit:.015,dwell:.050,memory:.450});
  function create(){
    const legs=Array.from({length:4},()=>({pending:0,events:0,distance:0,duration:0}));
    let active=0,events=0,distance=0,duration=0,memory=0;
    function advance(dt,feet){
      if(!Number.isFinite(dt)||dt<0||!Array.isArray(feet)||feet.length!==4)
        throw new RangeError('Kayma ölçümü için geçerli bir zaman adımı ve dört ayak gerekli.');
      if(!dt)return;
      let union=0;
      for(let i=0;i<4;i++){
        const f=feet[i],leg=legs[i],bit=1<<i;
        const load=f.actualNormal??f.normal,v=f.slipSpeed;
        // Yüksüz ayağın son kayıtlı hızı ve tork sonrası yükü eski olabilir.
        // Kesilen destek bekleme sayacını da temizler.
        if(f.disabled||f.target?.disabled||!(f.normal>0)||!Number.isFinite(load)||load<limits.load||
            !Number.isFinite(v)||v<((active&bit)?limits.exit:limits.enter)){
          leg.pending=0;
          active&=~bit;
          continue;
        }
        let elapsed=dt;
        if(!(active&bit)){
          leg.pending+=dt;
          if(leg.pending<limits.dwell-1e-12)continue;
          // Doğrulama adımın ortasındaysa yalnız sonrasını hesaba kat.
          elapsed=Math.max(0,leg.pending-limits.dwell);
          leg.pending=0;
          active|=bit;
          leg.events++;
          events++;
        }
        leg.duration+=elapsed;
        leg.distance+=v*elapsed;
        distance+=v*elapsed;
        // Tüm etkin aralıklar bu zaman adımının sonunda biter. Aynı anda
        // kayan ayakların yolları toplanır, süreleri bir kez sayılır.
        union=Math.max(union,elapsed);
      }
      duration+=union;
      memory=active?limits.memory:Math.max(0,memory-dt);
    }
    const state=()=>({active,recent:memory>1e-12,events,distance,duration});
    const summary=()=>({...state(),perFoot:legs.map(({events,distance,duration})=>({events,distance,duration}))});
    return {advance,state,summary};
  }
  return {create,limits};
})();
if(typeof module!=='undefined')module.exports=TAslip;
