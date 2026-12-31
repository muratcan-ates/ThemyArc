// ARC-4 • Batarya ve 12 eklem için ayrı sıcaklık tahminleri. Donanımla kalibre edilmedi.
const TApower=(()=>{
  'use strict';
  const energy=typeof module!=='undefined'&&module.exports?require('./energy.js'):TAenergy;
  const {idle,loss,efficiency}=energy.defaults;
  const defaults=Object.freeze({capacityWh:10,charge:80,startTemp:25,
    ambient:25,heatCapacity:8,resistance:12}); // °C, J/K, K/W
  const {ambient,heatCapacity,resistance}=defaults;
  const axes=['yaw','hip','knee'];
  const within=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;

  function create(options={}){
    const {power=false,capacityWh=defaults.capacityWh,charge=defaults.charge,
      startTemp=defaults.startTemp}=options;
    if(typeof power!=='boolean')throw new RangeError('Batarya modeli açık veya kapalı olmalı.');
    if(!power)return null;
    if(!within(capacityWh,.001,1000)||!within(charge,0,100)||!within(startTemp,0,120))
      throw new RangeError('Kapasite 0,001–1000 Wh, doluluk %0–100, başlangıç sıcaklığı 0–120 °C olmalı.');
    const initialWh=capacityWh*(charge/100),initialJ=initialWh*3600;
    const cells=new Float64Array(12).fill(startTemp),heat=new Float64Array(12);
    let usedJ=0,time=0,hot=0,peak=0,peakTime=0,peakTemp=startTemp;

    // Sol uçtaki servo örneği tüm aralık boyunca geçerli. Batarya daha erken
    // tükenirse aynı kısaltılmış süreyi gövde ve servo hesaplarına da ilet.
    function advance(dt,feet){
      if(!Number.isFinite(dt)||dt<0||!Array.isArray(feet)||feet.length!==4)
        throw new RangeError('Dört bacak ve negatif olmayan sonlu bir süre gerekli.');
      if(usedJ>=initialJ||dt===0)return 0;
      let watts=0;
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
      const untilEmpty=watts?(initialJ-usedJ)/watts:Infinity;
      const step=Math.min(dt,untilEmpty);
      usedJ=step===untilEmpty?initialJ:Math.min(initialJ,usedJ+watts*step);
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
      return {charge:initialJ?charge*(1-usedJ/initialJ):0,temp:cells[hot],
        leg:Math.floor(hot/3),axis:axes[hot%3],usedWh:usedJ===initialJ?initialWh:usedJ/3600};
    }
    function summary(){
      const temperatures=Array.from({length:4},(_,i)=>({
        yaw:cells[3*i],hip:cells[3*i+1],knee:cells[3*i+2]}));
      return {...frame(),peakTemp,peakLeg:Math.floor(peak/3),peakAxis:axes[peak%3],peakTime,
        startTemp,startCharge:charge,capacityWh,remainingWh:(initialJ-usedJ)/3600,
        depleted:usedJ>=initialJ,temperatures};
    }
    return {advance,frame,summary,get stop(){
      return usedJ>=initialJ?'Batarya tükendi. Deney durdu.':null;
    }};
  }
  return {create,defaults};
})();
if(typeof module!=='undefined')module.exports=TApower;
