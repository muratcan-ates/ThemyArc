// ARC-4 • Sabit yüzeyde kuvvet ve hız ölçümlerinden sürtünme kestirimi.
const TAfriction=(()=>{
  'use strict';
  const {tangent}=typeof module!=='undefined'&&module.exports?require('./walk.js'):TAwalk;
  const limits=Object.freeze({load:.5,speed:.030,dwell:.010,margin:.05});
  const round=x=>Math.round(x*1e12)/1e12;
  function create(){
    const pending=[0,0,0,0];
    let lower=0,estimate=null,samples=0;
    function advance(dt,feet){
      if(!Number.isFinite(dt)||dt<0||!Array.isArray(feet)||feet.length!==4)
        throw new RangeError('Sürtünme kestirimi için geçerli bir zaman adımı ve dört ayak gerekli.');
      if(!dt)return;
      for(let i=0;i<4;i++){
        const f=feet[i],n=f?.actualNormal;
        // Temas kesilince önceki kuvvetler bellekte kalabilir.
        if(!Number.isFinite(n)||n<limits.load||(f.normal!==undefined&&!(f.normal>0))){
          pending[i]=0;
          continue;
        }
        // Dünya eksenlerindeki kuvvetten yüzey normalindeki bileşeni çıkar.
        const {fx,fy,fz,nx,ny,nz,slipSpeed:v}=f;
        const force=Math.hypot(fx-n*nx,fy-n*ny,fz-n*nz),ratio=force/n;
        if(!Number.isFinite(ratio)||ratio>1.2+1e-9||Math.abs(nx*nx+ny*ny+nz*nz-1)>1e-6||
           Math.abs(fx*nx+fy*ny+fz*nz-n)>1e-6*n){
          pending[i]=0;
          continue;
        }
        // Tork sınırı her iki bileşeni aynı ölçüde küçültür. Oran yine
        // alt sınırdır ama küçük kuvveti tek başına kaymaya bağlayamayız.
        lower=Math.max(lower,ratio);
        if(f.limited||!Number.isFinite(v)||v<limits.speed||force>=(1-limits.margin)*tangent*v){
          pending[i]=0;
          continue;
        }
        // Yumuşatılmış Coulomb modelinde doygunlukta oran katsayıya
        // eşittir. Her ayak için ayrı kesintisiz pencere doğrula.
        pending[i]+=dt;
        if(pending[i]<limits.dwell-1e-12)continue;
        const count=Math.floor((pending[i]+1e-12)/limits.dwell);
        if(!Number.isSafeInteger(samples+count))throw new RangeError('Sürtünme örnek sayısı sınırı aşıldı.');
        pending[i]=Math.max(0,pending[i]-count*limits.dwell);
        samples+=count;
        estimate=estimate===null?ratio:estimate+(ratio-estimate)*(count/samples);
      }
    }
    const state=()=>({estimate:estimate===null?null:round(estimate),lower:round(lower),samples});
    return {advance,state};
  }
  return {create,limits};
})();
if(typeof module!=='undefined')module.exports=TAfriction;
