// ARC-4 • Batarya ve 12 eklem için ayrı sıcaklık tahminleri. Donanımla kalibre edilmedi.
const TApower=(()=>{
  'use strict';
  const energy=typeof module!=='undefined'&&module.exports?require('./energy.js'):TAenergy;
  const {idle,loss,efficiency}=energy.defaults;
  const defaults=Object.freeze({capacityWh:10,charge:80,startTemp:25,
    ambient:25,heatCapacity:8,resistance:12,resistanceOhm:.25}); // °C, J/K, K/W, Ω
  const {ambient,heatCapacity,resistance}=defaults;
  const axes=['yaw','hip','knee'];
  const within=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;

  function create(options={}){
    const {power=false,capacityWh=defaults.capacityWh,charge=defaults.charge,
      startTemp=defaults.startTemp,endurance=false,thermal=true,sag=true,
      resistanceOhm=defaults.resistanceOhm}=options;
    if(typeof power!=='boolean')throw new RangeError('Batarya modeli açık veya kapalı olmalı.');
    if(typeof endurance!=='boolean'||(endurance&&!power))
      throw new RangeError('Dayanım deneyi için batarya modeli gerekli.');
    if(endurance&&(typeof thermal!=='boolean'||typeof sag!=='boolean'||!within(resistanceOhm,0,1)))
      throw new RangeError('Isıl sınır ve gerilim ayarlarını, 0–1 Ω iç direnci kontrol et.');
    if(!power)return null;
    if(!within(capacityWh,.001,1000)||!within(charge,0,100)||!within(startTemp,0,120))
      throw new RangeError('Kapasite 0,001–1000 Wh, doluluk %0–100, başlangıç sıcaklığı 0–120 °C olmalı.');
    const initialWh=capacityWh*(charge/100),initialJ=initialWh*3600;
    const cells=new Float64Array(12).fill(startTemp),heat=new Float64Array(12);
    let usedJ=0,time=0,hot=0,peak=0,peakTime=0,peakTemp=startTemp;
    let drawnJ=0,lossW=0,overload=false,watts=0,sampledFeet=null;
    const percent=()=>initialJ?charge*(1-drawnJ/initialJ):0;
    // Gerilim düşümü kapalıyken ideal 12 V kaynağı kullan. Sıfır iç
    // dirençte dahi açık devre gerilimi kalan enerji oranına bağlıdır.
    const openCircuit=()=>sag?9+3.6*(percent()/100):12;
    const ohms=sag?resistanceOhm:0;
    let openV=openCircuit(),voltage=openV,current=0,voltageFactor=Math.min(1,openV/12);
    let minVoltage=openV,minVoltageTime=0,peakCurrent=0,peakCurrentTime=0;

    // Bu adımda ölçülen gerilim bir SONRAKİ kuvvet hesabını etkiler.
    // Böylece yük, akım ve tork aynı adım içinde birbirini beklemez.
    function limits(i,torque,out={}){
      if(!Number.isInteger(i)||i<0||i>3||!Number.isFinite(torque)||torque<0)
        throw new RangeError('Tork sınırı için geçerli bir bacak ve tork gerekli.');
      for(let j=0;j<3;j++){
        const ratio=thermal?Math.min(1,Math.max(0,(cells[3*i+j]-55)/30)):0;
        out[axes[j]]=torque*voltageFactor*(1-.55*ratio);
      }
      return out;
    }
    function readMotors(feet){
      watts=0;
      for(let i=0;i<4;i++){
        const foot=feet[i];
        if(!foot||typeof foot!=='object')throw new RangeError('Bacak örneği eksik.');
        const {motor,load}=foot;
        if(!motor){heat.fill(0,3*i,3*i+3);continue}
        // drive.sample aynı güçle elektrik sayacını ilerletir.
        watts+=motor.power;
        if(!Number.isFinite(watts)||!Number.isFinite(motor.power)||motor.power<0)
          throw new RangeError('Servo gücü ölçülmeden batarya ilerletilemez.');
        for(let j=0;j<3;j++){
          const axis=axes[j],tau=load?.[axis],rate=motor.rates?.[axis];
          const work=-tau*rate;
          // Frenleme ısısı motorda kalır. Bataryadan ikinci kez çekilmez.
          const q=idle+loss*tau*tau+(work>0?work*(1/efficiency-1):-work);
          if(!Number.isFinite(tau)||!Number.isFinite(rate)||!Number.isFinite(q*resistance))
            throw new RangeError('Eklem torku ve açısal hızı sayısal sınırlar içinde olmalı.');
          heat[3*i+j]=q;
        }
      }
    }
    function sample(t,feet){
      if(!Number.isFinite(t)||t<0||!Array.isArray(feet)||feet.length!==4)
        throw new RangeError('Gerilim ölçümü için dört bacak ve geçerli bir zaman gerekli.');
      if(overload)return false;
      sampledFeet=null;
      readMotors(feet);
      openV=openCircuit();
      // Tükenmiş bataryada motorları besleyecek akım yoktur. Açık
      // devre gerilimi yine kaydedilir, özellikle R=0 için yeni dip olabilir.
      if(drawnJ>=initialJ)watts=0;
      // P=V·I, V=V₀−R·I. Yüksek gerilimli kök, düşük akımda ve R=0
      // durumunda da sayısal iptal olmadan hesaplanır.
      const disc=openV*openV-4*ohms*watts;
      if(disc<0){
        overload=true;voltage=openV;current=lossW=0;
        return false;
      }
      voltage=(openV+Math.sqrt(disc))*.5;
      current=watts/voltage;
      lossW=ohms*current*current;
      sampledFeet=feet;
      const changed=voltage<minVoltage||current>peakCurrent;
      if(voltage<minVoltage){minVoltage=voltage;minVoltageTime=t}
      if(current>peakCurrent){peakCurrent=current;peakCurrentTime=t}
      return changed;
    }
    // Sol uçtaki servo örneği tüm aralık boyunca geçerli. Batarya daha erken
    // tükenirse aynı kısaltılmış süreyi gövde ve servo hesaplarına da ilet.
    function advance(dt,feet){
      if(!Number.isFinite(dt)||dt<0||!Array.isArray(feet)||feet.length!==4)
        throw new RangeError('Dört bacak ve negatif olmayan sonlu bir süre gerekli.');
      if(drawnJ>=initialJ||overload||dt===0)return 0;
      if(endurance){
        if(sampledFeet!==feet)sample(time,feet);
        if(overload)return 0;
        sampledFeet=null;
        voltageFactor=Math.min(1,voltage/12);
      }else readMotors(feet);
      const drawW=watts+lossW;
      const untilEmpty=drawW?(initialJ-drawnJ)/drawW:Infinity;
      const step=Math.min(dt,untilEmpty);
      drawnJ=step===untilEmpty?initialJ:Math.min(initialJ,drawnJ+drawW*step);
      usedJ=endurance&&ohms>0?Math.min(drawnJ,usedJ+watts*step):drawnJ;
      time+=step;
      // C·dT/dt = q − (T − ortam)/R. Sabit q için tam üstel güncelleme.
      const fraction=-Math.expm1(-step/(resistance*heatCapacity));
      hot=0;
      for(let k=0;k<cells.length;k++){
        cells[k]+=(ambient+heat[k]*resistance-cells[k])*fraction;
        if(cells[k]>cells[hot])hot=k;
      }
      if(cells[hot]>peakTemp){peakTemp=cells[hot];peak=hot;peakTime=time}
      return step;
    }
    function frame(){
      const result={charge:percent(),temp:cells[hot],leg:Math.floor(hot/3),
        axis:axes[hot%3],usedWh:usedJ===initialJ?initialWh:usedJ/3600};
      if(endurance)Object.assign(result,{voltage,openV,current,voltageFactor,
        lossWh:(drawnJ-usedJ)/3600,drawWh:drawnJ===initialJ?initialWh:drawnJ/3600});
      return result;
    }
    function summary(){
      const temperatures=Array.from({length:4},(_,i)=>({
        yaw:cells[3*i],hip:cells[3*i+1],knee:cells[3*i+2]}));
      return {...frame(),peakTemp,peakLeg:Math.floor(peak/3),peakAxis:axes[peak%3],peakTime,
        startTemp,startCharge:charge,capacityWh,remainingWh:(initialJ-drawnJ)/3600,
        depleted:drawnJ>=initialJ,temperatures,...(endurance?{thermal,sag,resistanceOhm,overload,
          minVoltage,minVoltageTime,peakCurrent,peakCurrentTime}:{})};
    }
    const meter={advance,frame,summary,get stop(){
      if(overload)return 'Talep bataryanın anlık gücünü aştı. Deney durdu.';
      return drawnJ>=initialJ?'Batarya tükendi. Deney durdu.':null;
    }};
    if(endurance)Object.defineProperties(meter,{sample:{value:sample},limits:{value:limits},
      minVoltageTime:{get:()=>minVoltageTime},peakCurrentTime:{get:()=>peakCurrentTime}});
    return meter;
  }
  return {create,defaults};
})();
if(typeof module!=='undefined')module.exports=TApower;
