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
  function create({traction:enabled=false,shift=true,failedLeg:k,adaptive=false,localControl=false},gait,start,period,heights=[0,0,0,0]){
    const node=typeof module!=='undefined'&&module.exports;
    const local=localControl?(node?require('./foot-grip.js'):TAfootGrip).create():null;
    const sensor=local||friction.create({dynamic:adaptive}),steps=[],updates=[];
    const last=Array(4).fill(null),confirmed=Array(4).fill(null);
    const detectAt=start-.5*period;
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
    // Arka bacak kaybında yüksek ilk tutunma, yanal aktarıma yeter.
    // İlk düşük ölçümden sonra boyuna desteği 700 ms içinde ekle.
    let longitudinalAt=-Infinity;
    let firstEstimate=null,estimate=null,step,stage='idle',since=null;
    let normal=0,clearance=0,share=0;
    function advance(dt,feet){
      sensor.advance(dt,feet);
    }
    // Dört farklı katsayıyı birleştirip tek bir yüzey gibi öğrenme.
    // Kaldırılacak ayak iki destekten daha iyi tutunuyorsa pay bırak.
    function supportCut(leg){
      const own=last[leg];
      if(own===null)return 0;
      const weak=gait.order.some(i=>i!==leg&&last[i]!==null&&last[i]<limits.lowGrip&&own-last[i]>=.10);
      return weak?3:0;
    }
    function measureFeet(t){
      let changed=false,weakest=Infinity;
      for(let i=0;i<4;i++){
        const reading=local.reading(i);
        if(i===k&&t>=detectAt)continue;
        if(reading!==null)weakest=Math.min(weakest,reading);
        if(last[i]===reading)continue;
        last[i]=reading;
        changed=true;
        if(reading===null||reading===confirmed[i])continue;
        if(confirmed[i]!==null)gripCut=Math.max(gripCut,reading<confirmed[i]?6:3);
        confirmed[i]=reading;
        updates.push({t,leg:i,estimate:reading});
      }
      const next=weakest===Infinity?null:weakest;
      if(estimate!==next)changed=true;
      estimate=next;
      if(estimate!==null&&firstEstimate===null){
        firstEstimate=t;
        stance=estimate<limits.lowGrip||k>=2;
        if(k>=2&&estimate>=limits.lowGrip)longitudinalAt=Infinity;
      }
      if(longitudinalAt===Infinity&&estimate!=null&&estimate<limits.lowGrip)longitudinalAt=t;
      return changed;
    }
    function update(t){
      if(local)return measureFeet(t);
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
      const legGrip=local?last[leg]:estimate;
      if(adaptive&&shift&&stance&&legGrip>=limits.lowGrip&&index===1)peak=.46;
      if(shift&&t<longitudinalAt&&index===1)peak=.5;
      if(shift&&t<longitudinalAt&&index===2)peak=.47-.05*sideCut;
      // Yük iki daha kaygan desteğe geçtiğinde erken kaldırarak
      // ikinci ayağın yere sürtmeden ilerlemesine süre bırak.
      if(local&&shift&&k>=2&&index===1&&legGrip!==null&&legGrip<limits.lowGrip&&
         gait.order.every(i=>i===leg||(last[i]!==null&&legGrip-last[i]>=.10)))peak=.38;
      step={leg,t,at:null,blockedAt:null,peak};
      // Ön bacak arızasında ikinci ayağın dizi hızlı yön değiştirir.
      // Kalkış iznini koruyarak yatay hareketi salınımın %96’sına yay.
      if(adaptive&&k<2&&shift&&stance&&index===1)step.swingEnd=.96;
      if(localControl&&shift&&k<2&&index===1){
        // Çukura uzanan ayakta dize ek süre ayır. Ön ayak ilerlerken
        // diz açılır, arka ayakta kapanır. Düzeltmeler zıt işaretlidir.
        const depth=clamp(-heights[leg]/4);
        step.swingEnd=.96;
        step.shape=(leg<2?1:-1)*(2+.5*depth);
      }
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
      const r=clamp((t-longitudinalAt)/.7),mix=r*r*(3-2*r);
      w.x+=blend*mix*dx;
      w.z+=blend*dz;
      w.vx+=mix*(rate*dx+blend*sx*(2*omega*(Math.sin(a)-Math.sin(b))+pushMM*speed))
        +blend*dx*6*r*(1-r)/.7;
      w.vz+=rate*dz+blend*sz*9*(1-sideCut*edge)*omega*(Math.sin(a)-Math.sin(c));
      if(localControl&&k<2){
        const extra=8+2*clamp(-heights[gait.order[1]]/4);
        w.extraCrouch=extra*blend;
        w.extraCrouchRate=extra*rate;
      }
      w.inset=sz*25*blend;
      w.insetRate=sz*25*rate;
      if(extraMM){
        w.singleInset=sz*(25+extraMM)*blend;
        w.singleRate=sz*(25+extraMM)*rate;
      }
      return w;
    }
    function state(){
      if(!local)return sensor.state();
      const perFoot=local.state();
      return {perFoot,estimate,lower:Math.min(...gait.order.map(i=>perFoot[i].lower)),
        samples:perFoot.reduce((s,f)=>s+f.samples,0),changes:perFoot.reduce((s,f)=>s+f.changes,0)};
    }
    const frame=()=>({...state(),leg:step?.leg??null,stage,normal,clearance,share});
    const summary=()=>({...state(),enabled,localControl,firstEstimate,steps,pushMM,adaptive,updates,extraMM});
    return {advance,begin,update,transfer,observe,frame,summary,supportCut:local?supportCut:null,get released(){return stage==='released'},get gripCut(){return gripCut}};
  }
  return {create,limits,strideLimit};
})();
if(typeof module!=='undefined')module.exports=TAtraction;
