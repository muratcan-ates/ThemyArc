// ARC-4 • Geçiş sonundan başlayarak yalnız bitmiş yürüyüş çevrimlerini kullan.
// Konum metre, bataryadan çekilen toplam enerji ve kalan enerji joule.
const TArange=(()=>{
  'use strict';
  const nonnegative=v=>Number.isFinite(v)&&v>=0;
  function create(){
    const history=[],samples=[];
    let previous=null,started=false,forecast=null;
    function frame(remainingJ=previous?.remainingJ){
      const count=samples.length;
      const empty={count,jPerM:null,remainingM:null,spread:null};
      if(count<2||!nonnegative(remainingJ))return empty;
      // Net mesafe ile ağırlıklandırılan ortalama tüketim.
      let joules=0,distance=0,lo=Infinity,hi=0;
      for(const s of samples){
        joules+=s.joules;distance+=s.distance;
        lo=Math.min(lo,s.cost);hi=Math.max(hi,s.cost);
      }
      const jPerM=joules/distance,remainingM=remainingJ/jPerM;
      if(!(jPerM>0)||!Number.isFinite(jPerM)||!Number.isFinite(remainingM))return empty;
      return {count,jPerM,remainingM,spread:hi-lo};
    }
    function observe(reading){
      const {t,x,drawJ,remainingJ,complete,minContacts,disturbed=false}=reading??{};
      const valid=Number.isFinite(t)&&Number.isFinite(x)&&nonnegative(drawJ)&&nonnegative(remainingJ);
      const last=previous;
      previous=valid?{t,x,drawJ,remainingJ}:null;
      // İlk ölçüm arıza sonrası geçiş sonudur. Geçiş maliyetini dahil etme.
      if(!started){started=true;return frame()}
      const distance=last&&valid?x-last.x:null;
      const joules=last&&valid?drawJ-last.drawJ:null;
      const cost=distance>0&&joules>0?joules/distance:null;
      const accepted=complete===true&&disturbed===false&&Number.isInteger(minContacts)&&minContacts>=2&&
        Number.isFinite(cost)&&cost>0&&t>last.t;
      if(accepted){
        samples.push({distance,joules,cost});
        if(samples.length>3)samples.shift();
      }else{
        // Ölçüm boşluğunun veya geçersiz çevrimin iki yanını birleştirme.
        samples.length=0;
      }
      const estimate=frame();
      history.push({t,x,remainingJ,drawJ,complete,minContacts,disturbed,distance,joules,accepted,...estimate});
      // Daha sonra gerçekleşen mesafeyle kıyaslamak için bu kararı sabitle.
      if(history.length===3&&estimate.remainingM>0)forecast={t,x,remainingJ,...estimate};
      return estimate;
    }
    function summary(remainingJ){
      return {...frame(remainingJ),cycles:history.length,forecast:forecast&&{...forecast},
        history:history.map(s=>({...s}))};
    }
    return {observe,frame,summary};
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=TArange;
