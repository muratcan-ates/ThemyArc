// ARC-4 • Deney düzeneği. Temas modelinin gerçek katsayıları ve yük kaybı.
// Denetleyici bu nesneyi almaz. Zaman s, derinlik mm, dik yük N.
const TAcontactLab=(()=>{
  'use strict';
  const leg=i=>Number.isInteger(i)&&i>=0&&i<4;
  const valid=v=>Number.isFinite(v)&&v>=0&&v<=1.2;
  function create(options,start,period){
    const {mu,footMu,surfaceMu,surfaceLeg,failedLeg,adaptive,localControl=false,
      autoRescue=localControl,dropMM=0,dropLeg=failedLeg^3,dropAt=.45}=options;
    if(typeof localControl!=='boolean'||(localControl&&!adaptive)||
       typeof autoRescue!=='boolean'||(autoRescue&&!localControl))
      throw new RangeError('Ayak denetimi için değişen tutunmaya uyum, kurtarma için ayak denetimi gerekli.');
    if(footMu!==undefined&&(!adaptive||!Array.isArray(footMu)||footMu.length!==4||!Array.from(footMu).every(valid)))
      throw new RangeError('Dört ayak için ayrı ayrı 0–1,2 arasında sürtünme katsayısı gir.');
    if(surfaceLeg!==undefined&&(!adaptive||!leg(surfaceLeg)||surfaceLeg===failedLeg||surfaceMu===undefined))
      throw new RangeError('İkinci yüzey için sağlam bir ayak ve geçerli katsayı gerekli.');
    if(!Number.isFinite(dropMM)||dropMM<0||dropMM>25||!Number.isFinite(dropAt)||dropAt<0||dropAt>=1||
       (dropMM>0&&(!adaptive||!leg(dropLeg)||dropLeg===failedLeg)))
      throw new RangeError('Zemin düşüşü sağlam bir ayakta, 0–25 mm ve ilk çevrim içinde olmalı.');
    const initial=footMu?footMu.slice():Array(4).fill(mu);
    const second=initial.map((m,i)=>surfaceLeg===undefined||surfaceLeg===i?surfaceMu:m);
    const change=surfaceMu!==undefined&&second.some((m,i)=>m!==initial[i]);
    const mixed=footMu!==undefined||surfaceLeg!==undefined;
    const drop=dropMM?{leg:dropLeg,mm:dropMM,t:start+period*dropAt,applied:false,
      wasLoaded:false,lost:false,touchAt:null,restoredAt:null,unloaded:0}:null;
    let since=null,previous=0;
    // Başarıyı her iki denetleyicide de aynı bağımsız yük ölçütüyle değerlendir.
    function observe(t,feet,eps){
      if(!drop)return false;
      const foot=feet[dropLeg],load=foot.normal>0?foot.actualNormal:0;
      if(t<drop.t-eps){previous=load;return false}
      if(!drop.applied){
        drop.applied=true;
        drop.wasLoaded=previous>=.5;
        drop.lost=drop.wasLoaded&&load===0;
        return true;
      }
      if(!drop.lost||drop.restoredAt!==null)return false;
      if(load<.5){since=null;return false}
      if(since===null){
        since=t;
        if(drop.touchAt===null){drop.touchAt=t;return true}
      }
      if(t-since<.020-eps)return false;
      drop.restoredAt=t;
      return true;
    }
    function advance(dt,feet){
      if(drop?.lost&&drop.restoredAt===null&&!(feet[dropLeg].normal>0))drop.unloaded+=dt;
    }
    return {initial,second,change,mixed,autoRescue,drop,observe,advance};
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=TAcontactLab;
