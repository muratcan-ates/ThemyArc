// ARC-4 • Rz(pitch) Rx(roll). Açılar radyan, hızlar rad/s, zaman saniye.
const TAimu=(()=>{
  'use strict';
  const DT=.005, rad=Math.PI/180;
  const defaults=Object.freeze({seed:42,noise:1});
  const correct=1-Math.exp(-DT/.080), smooth=1-Math.exp(-DT/.004);

  // Her sanal sensörün rastgele dizisi bağımsız. Mulberry32 ve Box–Muller.
  function generator(seed){
    function uniform(){
      seed=(seed+0x6d2b79f5)>>>0;
      let x=Math.imul(seed^(seed>>>15),seed|1);
      x^=x+Math.imul(x^(x>>>7),x|61);
      return (((x^(x>>>14))>>>0)+.5)/4294967296;
    }
    let spare;
    return function gaussian(){
      if(spare!==undefined){const z=spare;spare=undefined;return z;}
      const radius=Math.sqrt(-2*Math.log(uniform())),a=2*Math.PI*uniform();
      spare=radius*Math.sin(a);
      return radius*Math.cos(a);
    };
  }

  function create({seed=defaults.seed,noise=defaults.noise}={}){
    if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isFinite(noise)||noise<0||noise>3)
      throw new RangeError('IMU tohumu 32 bit işaretsiz tam sayı, gürültü çarpanı 0–3 arasında olmalı.');
    const gaussian=generator(seed);
    // Eksen başına sabit sıfır kayması ve her okumada yeni beyaz gürültü.
    const axis=(bias,sigma)=>{
      if(!noise)return ()=>0;
      const offset=noise*bias*gaussian();
      return ()=>offset+noise*sigma*gaussian();
    };
    const [ax,ay,az]=Array.from({length:3},()=>axis(.0001,.0015));
    const [gx,gy,gz]=Array.from({length:3},()=>axis(.015*rad,.12*rad));
    let last,pitch,roll,pitchRate,rollRate,prevGyroPitch,prevGyroRoll;
    function sample(t,p,r,dp,dr){
      if(![t,p,r,dp,dr].every(Number.isFinite)||t<0||
         (last!==undefined&&Math.abs(t-last-DT)>1e-8))
        throw new RangeError('IMU örnekleri sonlu olmalı ve 5 ms arayla alınmalı.');
      // Yerel ivmeölçer +Y dünya yönünü g biriminde ölçer. Öteleme ivmesi yok.
      // Yerel açısal hız = [rollRate, pitchRate·sin(roll), pitchRate·cos(roll)].
      const c=Math.cos(p),s=Math.sin(r),a=Math.cos(r);
      const x=Math.sin(p)+ax(),y=c*a+ay(),z=-c*s+az();
      const wx=dr+gx(),wy=dp*s+gy(),wz=dp*a+gz();

      // Buradan itibaren sadece ölçümler ve önceki tahmin kullanılır.
      const accPitch=Math.atan2(x,Math.hypot(y,z)),accRoll=Math.atan2(-z,y);
      const first=last===undefined;
      if(first){pitch=accPitch;roll=accRoll;}
      const gyroRoll=wx;
      if(!first){
        roll+=DT*(prevGyroRoll+gyroRoll)/2;
        roll+=correct*(accRoll-roll);
      }
      const gyroPitch=wy*Math.sin(roll)+wz*Math.cos(roll);
      if(first){pitchRate=gyroPitch;rollRate=gyroRoll;}
      else{
        pitch+=DT*(prevGyroPitch+gyroPitch)/2;
        pitch+=correct*(accPitch-pitch);
        pitchRate+=smooth*(gyroPitch-pitchRate);
        rollRate+=smooth*(gyroRoll-rollRate);
      }
      prevGyroPitch=gyroPitch;prevGyroRoll=gyroRoll;last=t;
      return {t,pitch,roll,pitchRate,rollRate,accPitch,accRoll,gyroPitch,gyroRoll};
    }
    return {sample};
  }
  return {create,defaults,DT};
})();
if(typeof module!=='undefined')module.exports=TAimu;
