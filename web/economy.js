// ARC-4 • Salınım öncesi enerji karşılaştırması. Konumlar mm, güç W, maliyet J/m.
const TAeconomy=(()=>{
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const model=node?require('./motion.js'):TAmodel;
  const loads=node?require('./loads.js'):TALoads;
  const energy=node?require('./energy.js'):TAenergy;
  const still=Object.freeze({hip:0,knee:0,yaw:0});
  const limits=Object.freeze({extra:6,slope:.4});

  function create(C,failed,{mass=1,gravity=9.81}={}){
    if(!Number.isInteger(failed)||failed<0||failed>3||
       ![C?.height,C?.upper,C?.lower,C?.period,mass,gravity].every(v=>Number.isFinite(v)&&v>0)||
       !Number.isFinite(C.lift)||C.lift<0)
      throw new RangeError('Enerji tahmini için geçerli ARC-4 geometrisi, süre, kütle ve yer çekimi gerekli.');
    const weight=mass*gravity;
    const lift=Math.min(C.lift,8);

    // Eşit yük varsayımıyla üç basış konumunu örnekle. Gövde kaydırması
    // o andaki değerde tutulur. Kuvvet ve motor kaybı modeli çözücüyle ortak.
    function cost({stride,relief},offset){
      if(!(stride>0))return null;
      let power=0;
      for(let i=0;i<4;i++){
        if(i===failed)continue;
        let inset=i%2===failed%2?0:(offset.inset??0);
        if(i===(failed^1))inset=offset.singleInset??inset;
        for(const u of [-.5,0,.5]){
          const q=model.pathXY(4,i,offset.x+stride*u,10+(offset.extraCrouch??0),C,offset.z+inset);
          const p=model.solve(q,C);
          if(!p.valid)return null;
          const torque=loads.torques(p,0,weight/3);
          power+=energy.power(torque,still).electric/3;
        }
      }
      // Aralık boyunca tek yükseliş varsay. Gerçek eklem hareketi, darbe
      // ve kayma ayrıca fizik çözücüsünün enerji sayacında ölçülür.
      const climb=weight*relief*.001/energy.defaults.efficiency;
      return (power*C.period+climb)/(.001*stride);
    }
    function choose(plan,offset,mode){
      const base=cost(plan,offset);
      // Enerji önceliği tek artışta daha düşük J/m arar. Hız önceliği
      // iki artış içinde en uzun uygun hedefi seçer. Eski deney değişmez.
      const extension=mode==='economy'?3:limits.extra;
      let target=plan.stride,best=base,candidates=base===null?0:1;
      // İlk arazi kararını en çok iki aralık esnet. Onaylanamayan bir
      // temel pozdan veya kaldırma payı kalmayan izden daha uzun adım isteme.
      // Tek ön desteğin aktarıldığı düzende uzun adım, eklem hatası
      // ve kısa süreli destek kaybı yarattı. Arazi sınırını burada koru.
      const limited=failed<2;
      if(!limited&&base!==null&&lift>0)for(const c of plan.candidates){
        if(c.stride<=plan.stride||c.stride>plan.stride+extension||
           c.relief>=lift||c.slope>limits.slope)continue;
        const estimate=cost(c,offset);
        if(estimate===null)continue;
        candidates++;
        if(mode==='pace'?c.stride>target:estimate<best){target=c.stride;best=estimate}
      }
      return {target,candidates,expectedJPerM:best,baseJPerM:base,...(limited?{limited}:{})};
    }
    return {choose};
  }
  return {create,limits};
})();
if(typeof module!=='undefined')module.exports=TAeconomy;
