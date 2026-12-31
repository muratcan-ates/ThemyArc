// ARC-4 • eklem takibi ve temas yüklerinden güç hesabı. Tümleşik büyüklükler SI.
const TAdrive=(()=>{
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const servo=node?require('./servo.js'):TAservo;
  const meter=node?require('./energy.js'):TAenergy;
  const defaults=Object.freeze({speed:600,accel:24000,delay:20,maxStride:24});
  const zero={yaw:0,hip:0,knee:0};
  const angles=p=>({yaw:p.yaw,hip:p.q1,knee:p.q2});
  // Arızanın hangi bacakta ve ne zaman olacağını kullanmadan, ilk adımdan
  // itibaren daha uzun basış ve daha küçük bir çalışma alanı seç.
  function profile(C,maxStride=defaults.maxStride){
    if(!Number.isFinite(maxStride)||maxStride<12||maxStride>36)
      throw new RangeError('Uyarlanmış adım sınırı 12–36 mm arasında olmalı.');
    return {...C,duty:Math.max(.84,C.duty),travel:Math.min(maxStride,C.travel),lift:Math.min(12,C.lift)};
  }

  function create(C,options){
    const {speed,accel,delay}={...defaults,...options};
    if(!Number.isFinite(delay)||delay<0||delay>200||!Number.isFinite(speed)||speed<60||speed>1200||
       !Number.isFinite(accel)||accel<1000||accel>100000)
      throw new RangeError('Servo hızı, ivmesi veya algılama gecikmesi aralık dışında.');
    const tracker=servo.create(C,{speed,accel,anticipate:options?.adaptive===true,tracking:options?.tracking});
    let dt=0,energy=0,work=0,braking=0,maxPower=0,maxSpeed=0,maxError=0,limitDuration=0;
    let power,error,rate,limited,positive,negative;
    function apply(f,target,fullAssist){
      f.load=zero;
      f.motor=null;
      if(target.disabled||!target.p.valid)return;
      // Ek öngörü yalnızca ayak engelin çevresinde yay çizerken gerekli.
      const measured=tracker.track(target.p,dt,fullAssist,target.detour===true);
      f.motor=measured;
      measured.goal=angles(target.p);
      target.v=measured.v;
      target.p=measured.p;
    }
    function sample(feet){
      power=error=rate=positive=negative=0;
      limited=false;
      for(const f of feet){
        const m=f.motor;
        if(!m)continue;
        const w=meter.power(f.load,m.rates);
        m.power=w.electric;
        m.speed=Math.max(Math.abs(m.rates.yaw),Math.abs(m.rates.hip),Math.abs(m.rates.knee));
        rate=Math.max(rate,m.speed);
        error=Math.max(error,m.error);
        power+=w.electric;positive+=w.mechanical;negative+=w.braking;
        limited=limited||m.limited;
      }
      const peak=power>maxPower||rate>maxSpeed||error>maxError;
      maxPower=Math.max(maxPower,power);
      maxSpeed=Math.max(maxSpeed,rate);
      maxError=Math.max(maxError,error);
      return peak;
    }
    function record(frame,feet){
      Object.assign(frame,{energy,work,braking,power,error,speed:rate,servoLimited:limited});
      feet.forEach(({motor:m,load},i)=>{
        const leg=frame.legs[i];
        Object.assign(leg,{speed:m?.speed??0,power:m?.power??0,error:m?.error??0,servoLimited:m?.limited??false});
        if(m)Object.assign(leg,{actual:angles(m.p),goal:m.goal,rates:m.rates,load});
      });
    }
    function advance(step){
      // Sol uçtaki güç tüm adım için geçerli. Kopan bacağı geriye dönük silme.
      dt=step;
      energy+=power*dt;work+=positive*dt;braking+=negative*dt;
      if(limited)limitDuration+=dt;
    }
    const summary=()=>({energy,work,braking,maxPower,maxSpeed,maxError,limitDuration});
    return {apply,sample,record,advance,summary,delay};
  }
  return {create,defaults,profile};
})();
if(typeof module!=='undefined')module.exports=TAdrive;
