// ARC-4 • Yerel arazi ve ölçülen temasla erken kaldırma açıklığı.
// Konumlar SI, ayak komutları ve açıklıklar mm. Gelecek çözücü durumu kullanılmaz.
const TAclearance=(()=>{
  'use strict';
  const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
  // Yük aktarımından sonra gövdenin iki destek doğrusu çevresinde
  // dönmesi salınan ayağı aşağı götürebilir. Bu basit modelde iki
  // destek sabit bir eksen, gövde eksenden üstte duran bir kütledir.
  function sag(body,foot,a,b,time,gravity){
    const dx=b.rx-a.rx,dz=b.rz-a.rz,length=Math.hypot(dx,dz);
    if(length<.001)return 0;
    const distance=(x,z)=>(dx*(z-a.rz)-dz*(x-a.rx))/length;
    const center=distance(0,0),leg=distance(foot.rx,foot.rz);
    const height=Math.max(.03,-(a.ry+b.ry)/2);
    // Paralel eksen teoremi. 40×78×124 mm gövde için ortalama
    // kütle başına atalet yarıçapı; tam fizik çözücü bundan etkilenmez.
    const moment=height**2+center**2+.001;
    const acceleration=Math.max(0,gravity*center*leg/moment);
    const speed=body.vy+body.pitchRate*foot.rx-Math.cos(body.pitch)*body.rollRate*foot.rz;
    return 1000*(.5*acceleration*time*time+Math.max(0,-speed)*time);
  }
  function scan(sample,body,foot,path,swing){
    let low=Infinity,high=-Infinity,first=0;
    for(let i=0;i<=12;i++){
      const u=i/12,h=u*u*(3-2*u),arc=16*path.arcMM*u*u*(1-u)*(1-u);
      const x=body.x+foot.rx+body.vx*swing*u+.001*path.spanMM*h;
      const z=body.z+foot.rz+body.vz*swing*u+.001*(path.sideMM*h+arc);
      const height=sample(x,z).height*1000;
      if(!Number.isFinite(height))throw new RangeError('Arazi yüksekliği sonlu olmalı.');
      if(i===0)first=height;
      low=Math.min(low,height);high=Math.max(high,height);
    }
    return {reliefMM:high-low,riseMM:Math.max(0,high-first)};
  }
  function choose({body,foot,anchors,path,baseLift,swing,gravity,previousGapMM,terrain,liftLimit=12}){
    const spread=Math.max(foot.ground,...anchors.map(f=>f.ground))-Math.min(foot.ground,...anchors.map(f=>f.ground));
    const spreadMM=1000*spread;
    // Engebeli izler için daha büyük açıklık payı. Düz zeminde
    // gözlenen çok küçük açıklık için de geri besleme etkin kalır.
    const irregularity=clip((Math.max(spreadMM,terrain.reliefMM)-2)/8,0,1);
    const desiredGapMM=1.35+.75*irregularity;
    const u=.30,end=.60,time=u*swing;
    const vertical=u<path.peak ? .5*u/path.peak : 1-.5*(1-u)/(1-path.peak);
    const effectiveLift=baseLift*Math.sin(Math.PI*vertical)**2*Math.cos(body.pitch)*Math.cos(body.roll);
    const sagMM=sag(body,foot,...anchors,time,gravity);
    // Yükseklik uyarlaması iz profilini zaten izler; yerel artışın
    // yalnız bir bölümünü takip/öngörü belirsizliği olarak ayır.
    const predictedGapMM=1000*foot.clearance+effectiveLift-sagMM-.20*terrain.riseMM;
    // Önceki aynı ayağın gerçek ayrılması yetersizse sonraki
    // kaldırmaya pay ekle. Düşme tahmini yalnızca bir kestirimdir.
    const predictionNeed=Math.max(0,desiredGapMM-predictedGapMM)*irregularity*1.10;
    const memoryNeed=previousGapMM==null?0:Math.max(0,desiredGapMM-previousGapMM)*1.00;
    const demand=Math.max(predictionNeed,memoryNeed);
    const loaded=anchors.every(f=>f.actualNormal>=.5);
    const boostMM=!loaded||demand<.15?0:clip(demand,0,Math.min(2,Math.max(0,liftLimit-baseLift)));
    return {boostMM,end,desiredGapMM,predictedGapMM,sagMM,spreadMM,...terrain,
      previousGapMM:previousGapMM??null,reason:!loaded?'support':boostMM===0?'nominal':memoryNeed>predictionNeed?'measured':'forecast'};
  }
  function create(params,gait,start,C,sample){
    const {cycles,gravity}=params,{order,swing}=gait;
    const interval=C.period/3;
    if(!Array.isArray(order)||order.length!==3||!Number.isFinite(gravity)||gravity<=0||
       !Number.isInteger(cycles)||cycles<1||typeof sample!=='function'||typeof gait.clearancePreview!=='function')
      throw new RangeError('Açıklık planı için ARC-4 yürüyüşü ve arazi haritası gerekli.');
    const steps=[],history=Array(4).fill(null);
    let current=null;
    function finish(){
      if(!current||current.finalized)return;
      current.finalized=true;
      history[current.leg]=current.observedGapMM;
    }
    function prepare(t,body,feet,offset){
      if(current&&t>=current.t+swing-1e-9)finish();
      if(!offset||steps.length>=3*cycles||t<start+steps.length*interval-1e-8)return false;
      const index=steps.length,leg=order[index%3],path=gait.clearancePreview(leg);
      if(!path||Math.abs(path.t-t)>1e-9)return false;
      const foot=feet[leg],anchors=order.filter(i=>i!==leg).map(i=>feet[i]);
      finish();
      const baseLiftMM=gait.lift*(offset.predictiveLift?.[leg]??1);
      const available=[foot,...anchors].every(f=>[f.rx,f.ry,f.rz,f.ground,f.clearance,f.actualNormal].every(Number.isFinite));
      // Geçersiz ölçüm yeni bir kontrol komutu üretemez; bu adımı
      // nominal bırak, ama daha sonraki adımların planını engelleme.
      const choice=available?choose({body,foot,anchors,path,baseLift:baseLiftMM,swing,gravity,
        previousGapMM:history[leg],terrain:scan(sample,body,foot,path,swing),liftLimit:Math.min(12,C.lift)}):
        {boostMM:0,end:.60,desiredGapMM:null,predictedGapMM:null,sagMM:null,spreadMM:null,
          reliefMM:null,riseMM:null,previousGapMM:history[leg],reason:'unavailable'};
      // Komut, nominal yörünge ve her iki uçtaki hız sürekliliğiyle
      // birleştirilir. Gerçek temas ve servo sınırları sonra uygulanır.
      gait.clearancePlan(leg,path.t,choice.boostMM,choice.end);
      current={step:index,t,leg,baseLiftMM,peak:path.peak,liftMM:baseLiftMM+choice.boostMM,
        ...choice,observedGapMM:null,finalized:false};
      steps.push(current);
      return true;
    }
    function observe(t,body,feet){
      if(!current||current.finalized||t<current.t)return false;
      if(t>=current.t+swing-1e-9){finish();return false;}
      const f=feet[current.leg];
      if(Number.isFinite(f.clearance)&&Number.isFinite(f.actualNormal)&&!f.target.p.down){
        // Geçerli ölçümde hiç ayrılamayan ayağın payı 0 mm'dir;
        // eksik ölçüm (null) ile karıştırmadan sonraki adımda dene.
        current.observedGapMM??=0;
        if(!(f.actualNormal>0))
          current.observedGapMM=Math.max(current.observedGapMM,1000*f.clearance);
      }
      return false;
    }
    function frame(){
      if(!current)return {leg:null,step:null};
      const {leg,step,baseLiftMM,liftMM,boostMM,desiredGapMM,predictedGapMM,sagMM,spreadMM,
        reliefMM,riseMM,previousGapMM,observedGapMM,reason}=current;
      return {leg,step,baseLiftMM,liftMM,boostMM,desiredGapMM,predictedGapMM,sagMM,spreadMM,
        reliefMM,riseMM,previousGapMM,observedGapMM,reason};
    }
    function summary(){
      const valid=steps.filter(p=>p.observedGapMM!==null),forecasts=steps.filter(p=>p.predictedGapMM!==null);
      return {plannedSteps:steps.length,adjustedSteps:steps.filter(p=>p.boostMM>0).length,
        maxLiftMM:Math.max(0,...steps.map(p=>p.liftMM)),maxBoostMM:Math.max(0,...steps.map(p=>p.boostMM)),
        minPredictedGapMM:forecasts.length?Math.min(...forecasts.map(p=>p.predictedGapMM)):null,
        minObservedGapMM:valid.length?Math.min(...valid.map(p=>p.observedGapMM)):null,
        steps:steps.map(({finalized,...p})=>({...p}))};
    }
    return {prepare,observe,frame,summary};
  }
  return {create,choose,sag,scan};
})();
if(typeof module!=='undefined')module.exports=TAclearance;
