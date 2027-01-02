// ARC-4 • Üç sağlam ayağın güncel izlerinde, her kalkışta bir karar.
const TAonline=(()=>{
  'use strict';
  const terrain=typeof module!=='undefined'&&module.exports?require('./stride.js'):TAstride;
  const valid=i=>Number.isInteger(i)&&i>=0&&i<4;
  function create(C,ground,limit=36,initialStride,failedLeg,economy=false,physics){
    if(typeof economy!=='boolean'||!valid(failedLeg)||typeof ground!=='function'||!Number.isFinite(limit)||limit<12||limit>36||
       !Number.isFinite(C?.travel)||C.travel<0||C.travel>100)
      throw new RangeError('Yürüyüşte seçim için ARC-4 arızası, zemin ve 12–36 mm sınır gerekli.');
    const max=Math.min(C.travel,limit), min=Math.min(max,12);
    if(!Number.isFinite(initialStride)||initialStride<min||initialStride>max)
      throw new RangeError('Başlangıç adımı profil ve ayarlanan sınırlarla uyumlu olmalı.');
    const ecoPlan=economy?(typeof module!=='undefined'&&module.exports?
      require('./economy.js'):TAeconomy).create(C,failedLeg,physics):null;
    const last=Array(4).fill(initialStride);
    let previous=initialStride;
    function choose(x,z,leg,slip=false,disturbed=false,offset={x:0,z:0},gripCut=0,mode,terrainCut=0){
      if(!valid(leg)||leg===failedLeg||![x,z,offset?.x,offset?.z].every(Number.isFinite)||
         ![0,3,6].includes(gripCut)||![0,3].includes(terrainCut)||typeof slip!=='boolean'||typeof disturbed!=='boolean')
        throw new RangeError('Güncel konum, sağlam ayak ve olay bilgilerini kontrol et.');
      // Dünya konumu metre, ortak yatay ayak ötelemesi mm. Arıza sonrası
      // üç aday izinin her birinde 13 nokta sorgula. Yön sabit.
      const cx=x+offset.x*.001,cz=z+offset.z*.001;
      const sample=(u,v)=>ground(cx+u,cz+v);
      const plan=terrain.plan(C,sample,limit,failedLeg,offset.inset,offset.singleInset);
      // Alarm başına bir aday aralığı kadar kısalt. Devam eden alarmda
      // azaltmayı aynı arazi hedefine göre yap, her adımda biriktirme.
      const caution=Math.max(gripCut,3*(Number(slip)+Number(disturbed)));
      const eco=mode==='balance'?null:ecoPlan?.choose(plan,offset,mode);
      const target=eco?.target??plan.stride;
      const wanted=caution?Math.min(previous,target-caution):target;
      // Kot farkından gelen ek güvenlik talebi sürtünme sınıfını
      // değiştirmez; daha kısa aday yine ardışık komut sınırına uyar.
      const terrainWanted=terrainCut?Math.min(wanted,target-terrainCut):wanted;
      // Ardışık seçimlerde 3 mm, sağlam ayakların son komutlarına göre
      // en çok 6 mm fark. Sıra kesilse dahi ayağın eski hedefi korunur.
      const active=last.filter((_,i)=>i!==failedLeg);
      const low=Math.max(min,previous-3,Math.max(...active)-6);
      const high=Math.min(max,previous+3,Math.min(...active)+6);
      const nominalStride=Math.max(low,Math.min(high,wanted));
      const stride=terrainCut?Math.max(low,Math.min(high,terrainWanted)):nominalStride;
      // Kesirli bir üst sınırdan dönerken seçilen boy ızgaraya düşmeyebilir.
      const chosen=plan.candidates.find(c=>c.stride===stride)??
        terrain.plan(C,sample,stride,failedLeg,offset.inset,offset.singleInset).candidates.at(-1);
      previous=last[leg]=stride;
      return {stride,terrainStride:plan.stride,slope:chosen.slope,relief:chosen.relief,...(eco?{eco}:{}),...(terrainCut?{terrainCut,nominalStride}:{})};
    }
    return {choose};
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=TAonline;
