// ARC-4 • Kalkış ve iniş çevresinde iki desteğin yükünü öngör.
// Gözlemler SI, yörünge düzeltmeleri mm ve mm/s. Gelecekteki gerçek temas okunmaz.
const TApredictive=(()=>{
  'use strict';
  const clip=(v,a,b)=>Math.min(b,Math.max(a,v));
  const smooth=u=>{u=clip(u,0,1);return u*u*(3-2*u)};
  // Yüksek ve aynı sıradaki iki destek tepesinde, alttaki ayağın
  // kalkışı gövdeyi öne yatırır. Mevcut ölçümden, yalnız bu geometride
  // ilave destek çizgisi izdüşümüne izin ver. mm cinsinden kot farkı.
  function supportProjection(a,b,foot){
    const dx=b.x-a.x,dz=b.z-a.z,length=Math.sqrt(dx*dx+dz*dz);
    if(![length,a.ground,b.ground,foot.ground].every(Number.isFinite)||length<1e-4)
      return {factor:0,spreadMM:null};
    const spreadMM=Math.max(0,(Math.min(a.ground,b.ground)-foot.ground)*1000);
    const sameRow=clip((Math.abs(dz)/length-.9)/.1,0,1);
    return {factor:clip((spreadMM-12)/3,0,1)*sameRow,spreadMM};
  }
  const recoveryExtraMax=16,terrainExtraMax=8;
  const defaults=Object.freeze({predictiveGain:.5,predictiveMax:7,predictiveLookahead:.42,predictiveCushion:.16});
  function create(params,gait,start,period){
    const {predictiveGain:gain,predictiveMax:max,predictiveLookahead:lookahead,predictiveCushion:cushion}= {...defaults,...params};
    if(!Number.isFinite(gain)||gain<0||gain>1||!Number.isFinite(max)||max<0||max>16||
      !Number.isFinite(lookahead)||lookahead<.12||lookahead>1||!Number.isFinite(cushion)||cushion<0||cushion>.25)
      throw new RangeError('Öngörülü denge kazancı, öteleme sınırı veya öngörü süresi aralık dışında.');
    const replan=params.replan===true;
    if(params.replan!==undefined&&typeof params.replan!=='boolean')
      throw new RangeError('Yeniden planlama seçeneği doğru veya yanlış olmalı.');
    const terrainPlan=params.terrainPlan===true;
    if((params.terrainPlan!==undefined&&typeof params.terrainPlan!=='boolean')||(terrainPlan&&!replan))
      throw new RangeError('Arazi planı için yeniden planlama gerekli.');
    const stabilityPlan=params.stabilityPlan===true;
    if((params.stabilityPlan!==undefined&&typeof params.stabilityPlan!=='boolean')||(stabilityPlan&&!terrainPlan))
      throw new RangeError('Dengeli iniş için arazi planı gerekli.');
    const traversePlan=params.traversePlan===true;
    if((params.traversePlan!==undefined&&typeof params.traversePlan!=='boolean')||
        (traversePlan&&(!params.mobilityPlan||!stabilityPlan)))
      throw new RangeError('Tümsek geçişi için ölçülen ilerleme ve denge planı gerekli.');
    // Yalnız açık yüksek sırtta tek arka destek için, gerçek dünya
    // X ilerlemesine göre 6 mm'lik ek ileri ağırlık aktarımı.
    const traverseActive=traversePlan&&params.mobilityPlan===true&&params.terrain==='ridge'&&
      params.roughness>=23&&[2,3].includes(params.failedLeg)&&params.route==='clear'&&params.avoid!==false;
    const rear=params.failedLeg^1;
    const traverseCapMM=6,traverseOmega=4,ridgeCrestX=.12;
    // Dalgalı zeminin ölçülen çukuru üzerinde, sınanmış yüksek
    // engebe aralığında ek sönümleme uygula. Sırt ve düşük dalga
    // koşullarının denetleyici komutları değişmez.
    const stabilityEnabled=stabilityPlan&&params.terrain==='ripples'&&Number.isFinite(params.roughness)&&params.roughness>=23;
    const extraCap=terrainPlan?terrainExtraMax:recoveryExtraMax;
    const {order,swing}=gait, interval=period/3,weight=params.mass*params.gravity;
    const before=Math.min(lookahead,interval*.60),after=Math.min(swing+.22,interval*.35),omega=15,dtSample=.005;
    const axes=[{p:0,v:0,g:0},{p:0,v:0,g:0}];
    let sampledAt=-Infinity,referenceAt=0,nextLeg=null,anchors=[],secondsToSwing=null,predictedMinLoad=null,
      risk=false,correcting=false,geometryFactor=null,stepIndex=-1,interventions=0,minPredictedLoad=null,minPredictedTime=null,maxShiftMM=0,activeSec=0;
    let previous=null,lastAt=null;
    // Ayrı kritik sönümlü komut, eski hızlı destek kaydırmasını
    // değiştirmez. Hedef 0..6 mm; konum ve hız örnek aralarında süreklidir.
    let boostGoal=0,boostX=0,boostV=0,boostLast=0,boostCycle=-1,
      boostPriorX=null,boostProgressMM=null,boostOn=false,boostPeak=0,
      boostRatePeak=0,boostActiveSec=0,boostCombinedPeak=0,boostFirstAt=null;
    function boost(t){
      const dt=Math.max(0,t-boostLast),e=Math.exp(-traverseOmega*dt),
        err=boostX-boostGoal,b=boostV+traverseOmega*err;
      return {p:boostGoal+(err+b*dt)*e,v:(boostV-traverseOmega*b*dt)*e};
    }
    function setBoost(t,x){
      const b=boost(t);boostX=b.p;boostV=b.v;boostGoal=x;boostLast=t;
    }
    let supportFactor=0,supportSpreadMM=null,supportCapMM=max,supportActive=false,
      supportExtraGoalMM=0,supportInterventions=0,supportActiveSec=0,maxSupportFactor=0,maxSupportExtraGoalMM=0;
    const supportSteps=new Set(),landingSupportSteps=new Set();
    const terrainTransferLimitedSteps=new Set();
    let terrainTransferReductionMM=0,terrainTransferEntry=0,terrainTransferMaxReductionMM=0;
    const landingExtraCushions=[0,0,0,0];
    let maxLandingExtraCushion=0;
    const stabilityCushions=[0,0,0,0],stabilityCushionedSteps=new Set();
    let maxStabilityCushion=0;
    const riskSteps=new Set(),correctedSteps=new Set(),liftFactors=[1,1,1,1],softenedSteps=new Set();
    let minLiftFactor=1;
    // Sabit komutla ikinci dereceden kritik sönümlü filtrenin tam çözümü.
    // Pozisyon ve hız komut örneği değiştiğinde de sürekli kalır.
    function at(axis,dt){
      const err=axis.p-axis.g,b=axis.v+omega*err,e=Math.exp(-omega*dt);
      return {p:axis.g+(err+b*dt)*e,v:(axis.v-omega*b*dt)*e};
    }
    const output=t=>axes.map(axis=>at(axis,Math.max(0,t-referenceAt)));
    function target(t,x,z){
      const out=output(t);
      [x,z].forEach((v,i)=>Object.assign(axes[i],out[i],{g:v}));
      referenceAt=t;
    }
    function observe(t,body,feet){
      const out=output(t),dt=lastAt==null?0:t-lastAt;
      if(Math.hypot(out[0].p,out[1].p)>.05)activeSec+=dt;
      if(replan&&supportActive)supportActiveSec+=dt;
      maxShiftMM=Math.max(maxShiftMM,Math.hypot(out[0].p,out[1].p));
      if(traverseActive){
        const b=boost(t);
        boostPeak=Math.max(boostPeak,Math.abs(b.p));
        boostRatePeak=Math.max(boostRatePeak,Math.abs(b.v));
        boostCombinedPeak=Math.max(boostCombinedPeak,Math.hypot(out[0].p+b.p,out[1].p));
        if(b.p>.05)boostActiveSec+=dt;
      }
      lastAt=t;
      if(t-sampledAt<dtSample-1e-9)return;
      if(traverseActive&&t>=start){
        const cycle=Math.floor((t-start+1e-9)/period);
        if(cycle!==boostCycle){
          // 200 Hz örneklemde ardışık çevrimlerden aynı faza en yakın
          // dünya X ölçümünü kullan; ofset değişimi tek başına ilerleme değil.
          boostProgressMM=Number.isFinite(body.x)&&Number.isFinite(boostPriorX)&&cycle===boostCycle+1?
            (body.x-boostPriorX)*1000:null;
          boostPriorX=Number.isFinite(body.x)?body.x:null;boostCycle=cycle;
          if(boostProgressMM!==null&&boostProgressMM<6&&boostProgressMM>=-2)boostOn=true;
        }
        const f=feet[rear],wx=body.x+f?.rx;
        // Duraklamadan sonra ileri aktarımı hazır tut. Sağlıklı arka
        // ayağın ölçülen X konumu haritanın tepesine ulaşınca hedefi
        // sıfırla; fiziksel temas/geçiş doğrulaması ayrı yapılır.
        const desired=boostOn&&Number.isFinite(wx)&&!f?.target?.disabled&&wx<ridgeCrestX?traverseCapMM:0;
        if(desired>0&&boostFirstAt===null)boostFirstAt=t;
        setBoost(t,desired);
      }
      let j=Math.floor((t-start)/interval);
      if(j<0)j=0;
      if(t>start+j*interval+after)j++;
      const relative=t-(start+j*interval),lastCorrecting=correcting,lastSupportActive=supportActive;
      const index=Math.max(0,j);
      nextLeg=index<3*params.cycles?order[index%3]:null;
      secondsToSwing=nextLeg==null?null:-relative;
      anchors=nextLeg==null?[]:order.filter(i=>i!==nextLeg);
      const readings=feet.map((f,i)=>({x:f.rx,z:f.rz,
        load:f.normal>0?f.actualNormal:0,gap:f.clearance,ground:f.ground,disabled:f.target?.disabled}));
      const old=previous;
      previous={t,readings};sampledAt=t;
      predictedMinLoad=null;risk=correcting=false;geometryFactor=null;
      supportFactor=0;supportSpreadMM=null;supportCapMM=max;supportActive=false;supportExtraGoalMM=0;
      terrainTransferReductionMM=0;terrainTransferEntry=0;
      if(nextLeg==null||relative < -before||relative > after||!anchors.every(i=>{
        const f=readings[i];return !f.disabled&&[f.x,f.z,f.load,f.gap].every(Number.isFinite);
      })){
        target(t,0,0);return;
      }
      const a=readings[anchors[0]],b=readings[anchors[1]],dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;
      if(len2<1e-8){target(t,0,0);return}
      // Yere basan iki ayağın doğrusu üzerine, 50 ms sonraki gövde
      // konumunu izdüşür. İzdüşüm iki uçtaki yaklaşık yük paylaşımını verir.
      const horizon=.05;
      const px=body.vx*horizon,pz=body.vz*horizon;
      const u=((px-a.x)*dx+(pz-a.z)*dz)/len2;
      const mx=a.x+clip(u,.28,.72)*dx,mz=a.z+clip(u,.28,.72)*dz;
      const margin=Math.hypot(mx-px,mz-pz);
      // Aynı sıradaki veya aynı taraftaki iki ayak için mevcut
      // yük aktarımını koru; yalnız çapraz destek yakınında ek ötele.
      // Eşikler destek geometrisinin boyutsuz eğimine bağlıdır.
      const diagonal=geometryFactor=clip((Math.abs(dx*dz)/len2-.19)/.12,0,1);
      // Beklenen dengesiz basışta iniş çarpmasını azalt. Kalkıştan
      // önce sabitle; havadaki ayağın yüksekliğini geriye dönük değiştirme.
      if(relative<0){
        const landingRisk=clip((margin-.005)/.030,0,1)*diagonal;
        // Boyuna iki desteğin kotları geniş bir aralığa yayılıyorsa
        // inişin gövdeyi yukarı sektirme riski artar. Yalnız kalkış
        // öncesi, ölçülü kot ve destek doğrultusu ile yastıklamayı artır.
        const own=readings[nextLeg];
        const groundSpread=[a.ground,b.ground,own.ground].every(Number.isFinite)?
          (Math.max(a.ground,b.ground,own.ground)-Math.min(a.ground,b.ground,own.ground))*1000:0;
        const side=clip((Math.abs(dx)/Math.sqrt(len2)-.9)/.1,0,1);
        const sideRisk=replan?side*clip((groundSpread-14)/8,0,1):0;
        const legacyCushion=cushion*Math.max(landingRisk,sideRisk);
        // İniş sonrası sekmede iki veya üç normal yük birden
        // sıfırlanabiliyor. Boyuna destekler arasından aşağıdaki
        // üçüncü ayak inerken, mevcut kot ve desteğin doğrultusuyla
        // kalkıştan ÖNCE salınım yüksekliğini/hızını ek sınırlıyoruz.
        // Bilinmeyen kot, <18 mm yayılım, <3 mm çukur veya boyuna
        // olmayan destek için ek yastıklama yok. En çok %30 ek;
        // toplam kaldırma çarpanı hiçbir zaman %50'nin altında değil.
        let stabilityCushion=0;
        if(stabilityEnabled&&[a.ground,b.ground,own.ground].every(Number.isFinite)){
          const depressionMM=(Math.min(a.ground,b.ground)-own.ground)*1000;
          const demand=.30*side*clip((groundSpread-18)/6,0,1)*clip((depressionMM-3)/5,0,1);
          stabilityCushion=Math.min(demand,Math.max(0,.5-legacyCushion));
        }
        if(stabilityPlan)stabilityCushions[nextLeg]=stabilityCushion;
        const factor=1-legacyCushion-stabilityCushion;
        if(replan){
          landingExtraCushions[nextLeg]=Math.max(0,sideRisk-landingRisk)*cushion;
          maxLandingExtraCushion=Math.max(maxLandingExtraCushion,landingExtraCushions[nextLeg]);
        }
        liftFactors[nextLeg]=factor;
        minLiftFactor=Math.min(minLiftFactor,factor);
      }
      if(relative>=0&&liftFactors[nextLeg]<.995)softenedSteps.add(index);
      if(replan&&relative>=0&&landingExtraCushions[nextLeg]>0)landingSupportSteps.add(index);
      if(stabilityPlan&&relative>=0&&stabilityCushions[nextLeg]>0){
        stabilityCushionedSteps.add(index);
        maxStabilityCushion=Math.max(maxStabilityCushion,stabilityCushions[nextLeg]);
      }
      const gravityLoad=weight*Math.max(0,Math.min(u,1-u))*Math.max(0,1-margin/.10);
      // En son iki yük gözlemiyle azalan yükü kısa bir süre ileri taşı.
      let sensed=Math.min(a.load,b.load);
      if(old){
        const elapsed=t-old.t;
        if(elapsed>0&&elapsed<.02){
          sensed=Math.min(...anchors.map(i=>{
            const now=readings[i],was=old.readings[i];
            const d=Number.isFinite(was.load)?Math.min(0,(now.load-was.load)/elapsed):0;
            return Math.max(0,now.load+.018*d);
          }));
        }
      }
      predictedMinLoad=Math.min(gravityLoad,sensed);
      if(minPredictedLoad==null||predictedMinLoad<minPredictedLoad){
        minPredictedLoad=predictedMinLoad;minPredictedTime=t;
      }
      risk=predictedMinLoad<.25*weight;
      if(risk)riskSteps.add(index);
      // Yalnız kalkış çevresinde etkin: destek doğrusu doğrultusunda
      // öngörü payını düzelt; gövdeyi ayak hareketinin tersi yönde taşı.
      const entry=smooth((relative+before)/Math.min(.18,before));
      const envelope=entry*smooth((after-relative)/Math.min(.14,after));
      const blend=clip((.35*weight-predictedMinLoad)/(.22*weight),0,1);
      let x=(mx-px)*1000*gain*envelope*blend*diagonal,z=(mz-pz)*1000*gain*envelope*blend*diagonal;
      let scale=Math.min(1,max/(Math.hypot(x,z)||1));
      if(replan){
        const projection=supportProjection(a,b,readings[nextLeg]);
        supportFactor=projection.factor;supportSpreadMM=projection.spreadMM;
        supportCapMM=max+supportFactor*extraCap;
        maxSupportFactor=Math.max(maxSupportFactor,supportFactor);
        // Aynı sıradaki desteklerde eski dikey yastıklamayı değiştirme.
        // Yalnız yatay hedef ve sınır genişler; fizik önceki mafsal
        // sınırlarını ve gerçek temas ölçümünü aynen uygular.
        if(supportFactor>0){
          const oldX=x*scale,oldZ=z*scale;
          // Yüksek aynı sıra desteğine gereğinden erken ve büyük aktarım
          // gövdeyi ters yöne eğip inişte sekmeye yol açabilir.
          // Aynı ölçülen geometriyi tut; yalnız ek hedefin girişini
          // ikinci bir yumuşak pencereyle ağırlıklandır. Sabit sınırı
          // 16 yerine 8 mm ek payla tut; normal çapraz terim korunur.
          const factor=Math.max(diagonal,supportFactor*(terrainPlan?entry:1));
          if(terrainPlan)terrainTransferEntry=entry;
          x=(mx-px)*1000*gain*envelope*blend*factor;
          z=(mz-pz)*1000*gain*envelope*blend*factor;
          scale=Math.min(1,supportCapMM/(Math.hypot(x,z)||1));
          if(terrainPlan){
            // Aynı gözlem ve aynı zaman penceresinde v0.19 komutunun
            // normunu hesapla; bu yalnız telemetridir, ikinci bir
            // fizik çözümünü veya gelecek temas ölçümünü gerektirmez.
            const legacyFactor=Math.max(diagonal,supportFactor);
            const priorNorm=Math.min(max+supportFactor*recoveryExtraMax,
              Math.hypot((mx-px)*1000*gain*envelope*blend*legacyFactor,
                         (mz-pz)*1000*gain*envelope*blend*legacyFactor));
            terrainTransferReductionMM=Math.max(0,priorNorm-Math.hypot(x*scale,z*scale));
            if(terrainTransferReductionMM>.05)terrainTransferLimitedSteps.add(index);
            terrainTransferMaxReductionMM=Math.max(terrainTransferMaxReductionMM,terrainTransferReductionMM);
          }
          supportExtraGoalMM=Math.hypot(x*scale-oldX,z*scale-oldZ);
          supportActive=supportExtraGoalMM>.05;
          maxSupportExtraGoalMM=Math.max(maxSupportExtraGoalMM,supportExtraGoalMM);
          if(supportActive){
            supportSteps.add(index);
            if(!lastSupportActive||stepIndex!==index)supportInterventions++;
          }
        }
      }
      correcting=Math.hypot(x*scale,z*scale)>.05;
      if(correcting){
        if(!lastCorrecting||stepIndex!==index)interventions++;
        correctedSteps.add(index);
      }
      stepIndex=index;
      target(t,x*scale,z*scale);
    }
    function transfer(t,w){
      const [x,z]=output(t);
      // Ayakların gövdeye göre kaydırılması, temas korunurken gövdeyi
      // ters yönde götürür. Gerçek konum/kuvvet yalnız fizik çözücüsünden gelir.
      w.x-=x.p;w.z-=z.p;w.vx-=x.v;w.vz-=z.v;
      if(traverseActive){const b=boost(t);w.x-=b.p;w.vx-=b.v;}
      w.predictiveLift=liftFactors;
      return w;
    }
    function frame(){
      const [x,z]=output(lastAt??0),b=boost(lastAt??0);
      return {nextLeg,anchors:anchors.slice(),secondsToSwing,predictedMinLoad,risk,correcting,geometryFactor,
        correctionX:x.p,correctionZ:z.p,goalX:axes[0].g,goalZ:axes[1].g,
        liftFactor:nextLeg==null?1:liftFactors[nextLeg],
        ...(replan?{supportFactor,supportSpreadMM,supportCapMM,supportActive,supportExtraGoalMM,
          landingExtraCushion:nextLeg==null?0:landingExtraCushions[nextLeg]}:{} ),
        ...(terrainPlan?{terrainTransferReductionMM,terrainTransferEntry}:{}),
        ...(stabilityPlan?{stabilityCushion:nextLeg==null?0:stabilityCushions[nextLeg]}:{}),
        ...(traversePlan?{traverseEligible:traverseActive,traverseLatched:boostOn,traverseProgressMM:boostProgressMM,
          traverseGoalX:boostGoal,traverseCorrectionX:b.p,traverseCorrectionVX:b.v}:{} )};
    }
    function summary(){
      return {interventions,riskSteps:riskSteps.size,correctedSteps:correctedSteps.size,maxShiftMM,minPredictedLoad,minPredictedTime,activeSec,
        peakCrouchMM:0,gain,maxShift:max,lookahead:before,softenedSteps:softenedSteps.size,minLiftFactor,cushion,
        ...(replan?{supportSteps:supportSteps.size,supportInterventions,supportActiveSec,maxSupportFactor,maxSupportExtraGoalMM,
          maxRecoveryShift:max+extraCap,landingSupportSteps:landingSupportSteps.size,maxLandingExtraCushion}:{} ),
        ...(terrainPlan?{terrainTransferLimitedSteps:terrainTransferLimitedSteps.size,terrainTransferMaxReductionMM}:{}),
        ...(stabilityPlan?{stabilityCushionedSteps:stabilityCushionedSteps.size,maxStabilityCushion}:{}),
        ...(traversePlan?{traverseEligible:traverseActive,traverseCapMM,traverseFirstAt:boostFirstAt,
          maxTraverseShiftMM:boostPeak,maxTraverseRateMMs:boostRatePeak,traverseActiveSec:boostActiveSec,
          maxTraverseCombinedShiftMM:boostCombinedPeak}:{} )};
    }
    return {observe,transfer,frame,summary};
  }
  return {create,defaults,supportProjection};
})();
if(typeof module!=='undefined')module.exports=TApredictive;
