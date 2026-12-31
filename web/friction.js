// ARC-4 • Kuvvet ve hız ölçümlerinden sürtünme kestirimi.
const TAfriction=(()=>{
  'use strict';
  const {tangent}=typeof module!=='undefined'&&module.exports?require('./walk.js'):TAwalk;
  const limits=Object.freeze({load:.5,speed:.030,dwell:.010,margin:.05});
  const round=x=>Math.round(x*1e12)/1e12;
  // Değişken yüzeyde aynı katsayıyla uyumlu sayılan mutlak oran farkı.
  const tolerance=.005;
  function create({dynamic=false}={}){
    if(typeof dynamic!=='boolean')throw new RangeError('Değişken yüzey seçimi açık veya kapalı olmalı.');
    const pending=[0,0,0,0],anchor=[0,0,0,0],sliding=[null,null,null,null];
    let lower=0,estimate=null,samples=0,confirmed=null,changes=0;
    function advance(dt,feet){
      if(!Number.isFinite(dt)||dt<0||!Array.isArray(feet)||feet.length!==4)
        throw new RangeError('Sürtünme kestirimi için geçerli bir zaman adımı ve dört ayak gerekli.');
      if(!dt)return;
      let bound=0,minimum=Infinity;
      for(let i=0;i<4;i++){
        sliding[i]=null;
        const f=feet[i],n=f?.actualNormal;
        // Temas kesilince önceki kuvvetler bellekte kalabilir.
        if(!Number.isFinite(n)||n<limits.load||(f.normal!==undefined&&!(f.normal>0)))continue;
        // Dünya eksenlerindeki kuvvetten yüzey normalindeki bileşeni çıkar.
        const {fx,fy,fz,nx,ny,nz,slipSpeed:v}=f;
        if(dynamic&&(!Number.isFinite(f.normal??n)||![fx,fy,fz,nx,ny,nz].every(Number.isFinite)||
           (v!==undefined&&(!Number.isFinite(v)||v<0))))continue;
        const force=Math.hypot(fx-n*nx,fy-n*ny,fz-n*nz),ratio=force/n;
        if(!Number.isFinite(ratio)||ratio>1.2+1e-9||Math.abs(nx*nx+ny*ny+nz*nz-1)>1e-6||
           Math.abs(fx*nx+fy*ny+fz*nz-n)>1e-6*n)continue;
        // Tork sınırı her iki bileşeni aynı ölçüde küçültür. Oran yine
        // alt sınırdır ama küçük kuvveti tek başına kaymaya bağlayamayız.
        bound=Math.max(bound,ratio);
        if(f.limited||!Number.isFinite(v)||v<limits.speed||force>=(1-limits.margin)*tangent*v)continue;
        sliding[i]=ratio;
        minimum=Math.min(minimum,ratio);
      }
      if(dynamic){
        // Ortak yüzeyde doygun bir oran, başka ayağın eşzamanlı alt
        // sınırından küçük olamaz. Ayak sırasına göre karar verme.
        if(bound>minimum+tolerance){
          pending.fill(0);
          return;
        }
        // Daha yüksek bir kuvvet oranı eski tahmini çürütür. Düşüşte
        // ise ancak doygunluk eski alt sınırı geçersiz kılabilir.
        if(minimum+tolerance<lower)lower=bound;
        if(estimate!==null&&(bound>estimate+tolerance||minimum+tolerance<estimate))estimate=null;
      }
      lower=dynamic&&estimate!==null?estimate:Math.max(lower,bound);
      let observed=Infinity;
      for(let i=0;i<4;i++){
        const ratio=sliding[i];
        if(ratio===null){pending[i]=0;continue;}
        // Yüzey değiştiğinde önceki pencerenin süresini ödünç alma.
        if(dynamic&&Math.abs(ratio-anchor[i])>tolerance)pending[i]=0;
        if(!pending[i])anchor[i]=ratio;
        // Yumuşatılmış Coulomb modelinde doygunlukta oran katsayıya
        // eşittir. Her ayak için ayrı kesintisiz pencere doğrula.
        pending[i]+=dt;
        if(pending[i]<limits.dwell-1e-12)continue;
        const count=Math.floor((pending[i]+1e-12)/limits.dwell);
        if(!Number.isSafeInteger(samples+count))throw new RangeError('Sürtünme örnek sayısı sınırı aşıldı.');
        pending[i]=Math.max(0,pending[i]-count*limits.dwell);
        samples+=count;
        if(dynamic)observed=Math.min(observed,ratio);
        else estimate=estimate===null?ratio:estimate+(ratio-estimate)*(count/samples);
      }
      // Eşzamanlı ölçümleri tek değişim say. İlk tahmin ve aynı
      // katsayının yeniden doğrulanması değişim değildir.
      if(observed!==Infinity){
        if(confirmed===null||Math.abs(observed-confirmed)>tolerance){
          if(confirmed!==null)changes++;
          confirmed=observed;
        }
        estimate=lower=confirmed;
      }
    }
    function reading(){return estimate===null?null:round(estimate)}
    const state=()=>({estimate:reading(),lower:round(lower),samples,
      ...(dynamic?{changes}:{})});
    return {advance,state,get estimate(){return reading()}};
  }
  return {create,limits};
})();
if(typeof module!=='undefined')module.exports=TAfriction;
