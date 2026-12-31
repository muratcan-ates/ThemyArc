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
  function create({traction:enabled=false,shift=true,failedLeg:k},gait,start,period,heights=[0,0,0,0]){
    const sensor=friction.create(),steps=[];
    // İkinci kalkışta diğer iki ayak aynı sırada kalır. Ön ayak kaybında
    // tam geri aktarım gerekir. Arka ayak kaybında iki desteğin de
    // yükseldiği izlerde daha fazla ötele, çukurda erişime pay bırak (mm).
    const [a,b,c]=gait.order.map(i=>heights[i]);
    const pushMM=k<2?17:Math.min(17,Math.max(7,12+Math.max(0,Math.min(a,c))+Math.min(0,b)));
    const liftPeaks=k<2?[.5,.40,.50]:[.5,.40,.42];
    let firstEstimate=null,estimate=null,step,stage='idle',since=null;
    let normal=0,clearance=0,share=0;
    function advance(dt,feet){
      sensor.advance(dt,feet);
    }
    function update(t){
      if(firstEstimate!==null)return false;
      estimate=sensor.state().estimate;
      if(estimate===null)return false;
      firstEstimate=t;
      return true;
    }
    function begin(t,leg){
      if(!enabled)return;
      const low=shift&&estimate!==null&&estimate<limits.lowGrip;
      const peak=low?liftPeaks[gait.order.indexOf(leg)]:.5;
      step={leg,t,at:null,blockedAt:null,peak};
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
      if(!enabled||!shift||estimate===null||estimate>=limits.lowGrip)return w;
      // Düşük tutunmada, karşı yandaki iki ayağın izlerini merkeze
      // yaklaştır. Ölçüm gecikirse başlangıç zamanı da ileri kayar.
      const duration=.35*period;
      const u=clamp((t-Math.max(firstEstimate,start-.44*period))/duration);
      const blend=u*u*(3-2*u),rate=6*u*(1-u)/duration;
      const omega=2*Math.PI/period,sx=k<2?1:-1,sz=k%2?1:-1;
      const a=(t-start-gait.swing/2)*omega,b=a-2*Math.PI/3,c=a-4*Math.PI/3;
      // İkinci kalkışta geriye kalan iki desteğin ikisi de aynı sırada.
      // Kısa ek ötelemeyi yalnızca bu kalkışın çevresinde uygula.
      const angle=Math.atan2(Math.sin(b),Math.cos(b)),width=.99;
      const inside=Math.abs(angle)<width;
      const push=inside?(1+Math.cos(Math.PI*angle/width))/2:0;
      const speed=inside?-.5*omega*Math.PI/width*Math.sin(Math.PI*angle/width):0;
      const dx=sx*(2*(Math.cos(b)-Math.cos(a))+pushMM*push);
      const dz=sz*9*(Math.cos(c)-Math.cos(a));
      w.x+=blend*dx;
      w.z+=blend*dz;
      w.vx+=rate*dx+blend*sx*(2*omega*(Math.sin(a)-Math.sin(b))+pushMM*speed);
      w.vz+=rate*dz+blend*sz*9*omega*(Math.sin(a)-Math.sin(c));
      w.inset=sz*25*blend;
      w.insetRate=sz*25*rate;
      return w;
    }
    const frame=()=>({...sensor.state(),leg:step?.leg??null,stage,normal,clearance,share});
    const summary=()=>({...sensor.state(),enabled,firstEstimate,steps,pushMM});
    return {advance,begin,update,transfer,observe,frame,summary};
  }
  return {create,limits,strideLimit};
})();
if(typeof module!=='undefined')module.exports=TAtraction;
