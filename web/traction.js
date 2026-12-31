// ARC-4 • Ölçülen temasla salınım izni ve destek aktarımı. Zaman s, yük N, boşluk m.
const TAtraction=(()=>{
  'use strict';
  const friction=typeof module!=='undefined'&&module.exports?require('./friction.js'):TAfriction;
  const limits=Object.freeze({gap:.0002,load:.5,dwell:.001,deadline:.4,lowGrip:.5,stride:30});
  const clamp=x=>Math.min(1,Math.max(0,x));
  function strideLimit(requested=36){
    if(!Number.isFinite(requested)||requested<12||requested>36)
      throw new RangeError('Otomatik adım sınırı 12–36 mm arasında olmalı.');
    return Math.min(limits.stride,requested);
  }
  function create({traction:enabled=false,shift=true,failedLeg:k,adaptive=false},gait,start,period,heights=[0,0,0,0]){
    const sensor=friction.create({dynamic:adaptive}),steps=[],updates=[];
    // İkinci kalkışta diğer iki ayak aynı sırada kalır. Ön ayak kaybında
    // tam geri aktarım gerekir. Arka ayak kaybında iki desteğin de
    // yükseldiği izlerde daha fazla ötele, çukurda erişime pay bırak (mm).
    const [a,b,c]=gait.order.map(i=>heights[i]);
    const pushMM=k<2?17:Math.min(17,Math.max(7,12+Math.max(0,Math.min(a,c))+Math.min(0,b)));
    const liftPeaks=k<2?[.5,.40,.50]:[.5,.40,.42];
    // İki ön destek de arka ayaktan yüksekse tek kalan arka ayağı
    // içeri al. Düz ve ters eğimli zeminde yan açıklığı koru.
    const rise=k<2?0:clamp((Math.min(a,c)-b)/8);
    const extraMM=adaptive?50*rise*rise*(3-2*rise):0;
    // Ayak çukura uzanırken yanal yayı yumuşat. Faz türevi de aynı oranda değişir.
    const sideCut=adaptive&&k>=2?clamp(-c/4):0;
    const duration=.35*period;
    let stance=false,gripCut=0;
    let firstEstimate=null,estimate=null,step,stage='idle',since=null;
    let normal=0,clearance=0,share=0;
    function advance(dt,feet){
      sensor.advance(dt,feet);
    }
    function update(t){
      if(!adaptive&&firstEstimate!==null)return false;
      const reading=sensor.estimate;
      if(reading===estimate)return false;
      estimate=reading;
      // Yeni kanıtı beklerken basan ayakları kaydırma. Duruşu ilk
      // doğrulamada seç. Tek kalan arka destek için tutunma yüksekken
      // de dar duruşu kullan. Yüzey değişince ölçüm salınıma yetişmeyebilir.
      if(estimate===null)return true;
      if(firstEstimate===null){
        firstEstimate=t;
        stance=estimate<limits.lowGrip||(adaptive&&k>=2);
      }
      if(adaptive&&updates.at(-1)?.estimate!==estimate){
        const previous=updates.at(-1);
        // Yeni yüzeyde ilk adımı temkinli at. Tutunma azaldığında iki
        // aday aralığı, arttığında bir aralık pay bırak. Seçici kendi
        // ardışık adım ve erişim sınırlarını ayrıca uygular.
        if(previous)gripCut=estimate<previous.estimate?6:3;
        updates.push({t,estimate});
      }
      return true;
    }
    function begin(t,leg){
      if(!enabled)return;
      const index=gait.order.indexOf(leg);
      // İkinci kaldırışı iyi tutunmada biraz daha zamana yay.
      // Devam eden salınım yeni ölçümle geriye dönük değişmez.
      let peak=shift&&stance?liftPeaks[index]:.5;
      if(adaptive&&shift&&stance&&estimate>=limits.lowGrip&&index===1)peak=.46;
      step={leg,t,at:null,blockedAt:null,peak};
      // Ön bacak arızasında ikinci ayağın dizi hızlı yön değiştirir.
      // Kalkış iznini koruyarak yatay hareketi salınımın %96’sına yay.
      if(adaptive&&k<2&&shift&&stance&&index===1)step.swingEnd=.96;
      gripCut=0;
      steps.push(step);
      stage='waiting';
      since=null;
      gait.waitForLift(step);
    }
    function observe(t,feet){
      if(!step)return false;
      const foot=feet[step.leg];
      normal=foot.normal>0?foot.actualNormal:0;
      clearance=foot.clearance;
      let other=0,support=0;
      for(const f of feet)if(f!==foot&&f.normal>0){
        other+=f.actualNormal;
        if(f.actualNormal>=limits.load)support++;
      }
      share=normal+other>0?other/(normal+other):0;
      const prior=stage,elapsed=t-step.t;
      if(stage==='waiting'){
        if(elapsed>limits.deadline*gait.swing){
          step.blockedAt=t;
          stage='blocked';
        }else if(normal===0&&clearance>=limits.gap&&support===2){
          if(since===null)since=t;
          if(t-since>=limits.dwell-1e-12){
            step.at=t;
            stage='released';
          }
        }else since=null;
      }
      if(elapsed>=gait.swing)stage='stance';
      return stage!==prior;
    }
    function transfer(t,w){
      if(!enabled||!shift||!stance)return w;
      // İlk ölçüm gecikirse başlangıç da ileri kayar. Yürürken
      // katsayı değişirse izleri enine sürükleme.
      const u=clamp((t-Math.max(firstEstimate,start-.44*period))/duration);
      const blend=u*u*(3-2*u);
      const rate=6*u*(1-u)/duration;
      const omega=2*Math.PI/period,sx=k<2?1:-1,sz=k%2?1:-1;
      const a=(t-start-gait.swing/2)*omega,b=a-2*Math.PI/3,c=a-4*Math.PI/3;
      // İkinci kalkışta geriye kalan iki desteğin ikisi de aynı sırada.
      // Kısa ek ötelemeyi yalnızca bu kalkışın çevresinde uygula.
      const angle=Math.atan2(Math.sin(b),Math.cos(b)),width=.99;
      const inside=Math.abs(angle)<width;
      const push=inside?(1+Math.cos(Math.PI*angle/width))/2:0;
      const speed=inside?-.5*omega*Math.PI/width*Math.sin(Math.PI*angle/width):0;
      const dx=sx*(2*(Math.cos(b)-Math.cos(a))+pushMM*push);
      const delta=Math.cos(c)-Math.cos(a), edge=Math.max(0,delta);
      const dz=sz*9*(delta-.5*sideCut*edge*edge);
      w.x+=blend*dx;
      w.z+=blend*dz;
      w.vx+=rate*dx+blend*sx*(2*omega*(Math.sin(a)-Math.sin(b))+pushMM*speed);
      w.vz+=rate*dz+blend*sz*9*(1-sideCut*edge)*omega*(Math.sin(a)-Math.sin(c));
      w.inset=sz*25*blend;
      w.insetRate=sz*25*rate;
      if(extraMM){
        w.singleInset=sz*(25+extraMM)*blend;
        w.singleRate=sz*(25+extraMM)*rate;
      }
      return w;
    }
    const frame=()=>({...sensor.state(),leg:step?.leg??null,stage,normal,clearance,share});
    const summary=()=>({...sensor.state(),enabled,firstEstimate,steps,pushMM,adaptive,updates,extraMM});
    return {advance,begin,update,transfer,observe,frame,summary,get gripCut(){return gripCut}};
  }
  return {create,limits,strideLimit};
})();
if(typeof module!=='undefined')module.exports=TAtraction;
