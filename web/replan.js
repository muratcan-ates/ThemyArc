// ARC-4 • Yükseklik farkına duyarlı basış ve salınım tepe planı.
// Ölçülen önceki temaslarla karar ver; gelecekteki fizik durumunu kullanma.
const TAreplan=(()=>{
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const clearance=node?require('./clearance.js'):TAclearance;
  const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
  function geometry(foot,anchors){
    if(!foot||anchors.length!==2||![foot,...anchors].every(f=>f&&
      [f.rx,f.ry,f.rz,f.ground,f.actualNormal,f.clearance].every(Number.isFinite)))return null;
    const [a,b]=anchors,dx=b.rx-a.rx,dz=b.rz-a.rz,len=Math.hypot(dx,dz);
    if(len<.001)return null;
    // Ön/arka sıradaki iki destek, alttaki ayağın salınımında
    // gövdenin çalışma eksenleri boyunca büyük eğilme üretebilir.
    const spreadMM=Math.max(0,1000*(Math.min(a.ground,b.ground)-foot.ground));
    const sameRow=clip((Math.abs(dz)/len-.9)/.1,0,1);
    const factor=clip((spreadMM-12)/3,0,1)*sameRow;
    return {spreadMM,sameRow,factor,minLoadN:Math.min(a.actualNormal,b.actualNormal)};
  }
  function choose({geometry:g,forecast,basePeak,previousGapMM}){
    const retry=previousGapMM!==null&&Number.isFinite(previousGapMM)&&previousGapMM<1;
    const risk=!!g&&g.factor>0&&(forecast?.predictedGapMM<(forecast?.desiredGapMM??2.1)+.5||retry);
    const advance=risk&&g.minLoadN>=.5?Math.min(.10*g.factor,Math.max(0,basePeak-.30)):0;
    return {peak:basePeak-advance,peakAdvance:advance,
      reason:!g?'unavailable':g.minLoadN<.5?'support':advance>0?(retry?'retry':'terrain'):'nominal'};
  }
  function create(params,gait,start,C,sample){
    const {cycles,gravity}=params,{order,swing}=gait,interval=C.period/3;
    if(!Array.isArray(order)||order.length!==3||!Number.isInteger(cycles)||cycles<1||
        !Number.isFinite(gravity)||gravity<=0||typeof sample!=='function'||typeof gait.replanPeak!=='function')
      throw new RangeError('Yeniden adım planı için ARC-4 ve geçerli zemin haritası gerekli.');
    const steps=[],history=Array(4).fill(null);
    let current=null;
    const anchorsFor=(i,feet)=>order.filter(j=>j!==i).map(j=>feet[j]);
    // Adım planlayıcısı bu güvenlik talebini diğer sınırlarla birleştirir.
    // Erişilebilirlik ve engel taraması yeni uzunlukla yapılır.
    function caution(i,feet){
      const g=geometry(feet[i],anchorsFor(i,feet));
      return g&&g.factor>=.5?3:0;
    }
    function finalize(){
      if(!current||current.finalized)return;
      current.finalized=true;
      history[current.leg]=current.observedGapMM;
    }
    function prepare(t,body,feet,offset,decision){
      if(current&&t>=current.t+swing-1e-9)finalize();
      if(!offset||steps.length>=3*cycles||t<start+steps.length*interval-1e-8)return false;
      const index=steps.length,leg=order[index%3],path=gait.clearancePreview(leg);
      if(!path||Math.abs(path.t-t)>1e-9)return false;
      const foot=feet[leg],anchors=anchorsFor(leg,feet),g=geometry(foot,anchors);
      finalize();
      const forecast=g?clearance.choose({body,foot,anchors,path,baseLift:gait.lift*(offset.predictiveLift?.[leg]??1),
        swing,gravity,previousGapMM:history[leg],terrain:clearance.scan(sample,body,foot,path,swing),
        liftLimit:Math.min(12,C.lift)}):null;
      let plan=choose({geometry:g,forecast,basePeak:path.peak,previousGapMM:history[leg]});
      // Yüksek iki aynı-sıra desteğinin altında kalan ayak için
      // tahmini açıklık 2 mm'den küçükse yalnız tepeyi öne al.
      // Toplam salınım süresi, yükseklik ve temas eşikleri değişmez.
      if(params.stabilityPlan===true&&params.terrain==='ridge'&&params.roughness>=23&&g&&g.sameRow>.90&&g.minLoadN>=.5&&g.spreadMM>=8&&forecast?.predictedGapMM<2.0){
        const advance=Math.min(.12,Math.max(0,path.peak-.30));
        if(advance>plan.peakAdvance)plan={...plan,peak:path.peak-advance,peakAdvance:advance,reason:'stability'};
      }
      gait.replanPeak(leg,path.t,plan.peak);
      const strideMM=path.afterMM,baseStrideMM=decision?.nominalStride??strideMM;
      const strideReductionMM=Math.max(0,baseStrideMM-strideMM);
      current={step:index,t,leg,basePeak:path.peak,...plan,
        baseStrideMM,strideMM,strideReductionMM,terrainCut:decision?.terrainCut??0,
        spreadMM:g?.spreadMM??null,supportFactor:g?.factor??null,minLoadN:g?.minLoadN??null,
        predictedGapMM:forecast?.predictedGapMM??null,desiredGapMM:forecast?.desiredGapMM??null,
        previousGapMM:history[leg],observedGapMM:null,finalized:false};
      if(strideReductionMM>0&&plan.reason==='nominal')current.reason='reach';
      steps.push(current);
      return true;
    }
    function observe(t,body,feet){
      if(!current||current.finalized||t<current.t)return false;
      if(t>=current.t+swing-1e-9){finalize();return false}
      const f=feet[current.leg];
      if(Number.isFinite(f.clearance)&&Number.isFinite(f.actualNormal)&&!f.target.p.down){
        current.observedGapMM??=0;
        if(!(f.actualNormal>0))
          current.observedGapMM=Math.max(current.observedGapMM,1000*f.clearance);
      }
      return false;
    }
    function frame(){
      if(!current)return {leg:null,step:null};
      const {finalized,...p}=current;
      return {...p};
    }
    function summary(){
      const changed=p=>p.peakAdvance>0||p.strideReductionMM>0;
      return {plannedSteps:steps.length,adjustedSteps:steps.filter(changed).length,
        retimedSteps:steps.filter(p=>p.peakAdvance>0).length,
        shortenedSteps:steps.filter(p=>p.strideReductionMM>0).length,
        maxPeakAdvance:Math.max(0,...steps.map(p=>p.peakAdvance)),
        maxStrideReductionMM:Math.max(0,...steps.map(p=>p.strideReductionMM)),
        ...(params.stabilityPlan===true?{stabilityRetimedSteps:steps.filter(p=>p.reason==='stability').length}:{}),
        steps:steps.map(({finalized,...p})=>({...p}))};
    }
    // Destek yükü aktarımı TApredictive'de tek filtre üzerinden yürütülür.
    return {caution,transfer:(t,w)=>w,prepare,observe,frame,summary};
  }
  return {geometry,choose,create};
})();
if(typeof module!=='undefined')module.exports=TAreplan;
