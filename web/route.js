// ARC-4 • Yerel zemin ve engel taraması. Dünya X/Z ve ayak izi mm, süre s.
// Engel, üzerinden adım atılmasına izin verilmeyen düşey bir bölgedir.
const TAroute=(()=>{
  'use strict';
  const model=typeof module!=='undefined'&&module.exports?require('./motion.js'):TAmodel;
  const toe=9,margin=2,range=72;
  const courses={
    clear:[],
    post:[{x:190,z:102,r:4}],
    pair:[{x:170,z:-105,r:4},{x:190,z:102,r:4}],
    wall:[{x:191,z:60,r:20},{x:191,z:96,r:20},{x:191,z:132,r:20}]
  };
  const sides=[0,-4,4,-8,8,-12,12,-16,16,-20,20,-24,24];
  const clamp=u=>Math.max(0,Math.min(1,u));
  // En yakın noktayı iki konum arasında da ara.
  function gap(x,z,u,v,p){
    const dx=u-x,dz=v-z,den=dx*dx+dz*dz;
    const a=den===0?0:clamp(((p.x-x)*dx+(p.z-z)*dz)/den);
    return Math.hypot(x+dx*a-p.x,z+dz*a-p.z)-toe-p.r;
  }
  function create(options,ground,initialStride,C){
    const {route,obstacles,avoid=true,economy=false,localControl,online=true}=options;
    if(typeof avoid!=='boolean'||typeof economy!=='boolean'||(route===undefined&&
       (obstacles!==undefined||options.avoid!==undefined||options.economy!==undefined)))
      throw new RangeError('Yol, kaçınma ve enerji seçimini kontrol et.');
    if(route===undefined)return null;
    if(!localControl||!online||typeof route!=='string'||(route!=='custom'&&!Object.hasOwn(courses,route))||
       route!=='custom'&&obstacles!==undefined)
      throw new RangeError('Parkur için ARC-4 bağımsız ölçüm ve her adımda seçim gerekli.');
    const src=route==='custom'?obstacles:courses[route];
    if(!Array.isArray(src)||src.length>24||route==='custom'&&!src.length||
       !Array.from(src).every(p=>p&&[p.x,p.z,p.r].every(Number.isFinite)&&Math.abs(p.x)<=1000&&
           Math.abs(p.z)<=500&&p.r>=1&&p.r<=50))
      throw new RangeError('1–24 engel için X ±1000, Z ±500 mm ve 1–50 mm yarıçap gerekli.');
    const posts=src.map(({x,z,r})=>({x,z,r}));
    const starts=[],feet=[],sidesNow=Array(4).fill(0),forwardNow=Array(4).fill(0),last=Array(4).fill(initialStride),plans=[];
    const terrainPlan=options.terrainPlan===true;
    const traversePlan=options.traversePlan===true;
    const mobilityPlan=options.mobilityPlan===true;
    if((options.mobilityPlan!==undefined&&typeof options.mobilityPlan!=='boolean')||
       (mobilityPlan&&(!terrainPlan||options.stabilityPlan!==true)))
      throw new RangeError('İlerleme uyarlaması için arazi ve destek planı gerekli.');
    if((options.traversePlan!==undefined&&typeof options.traversePlan!=='boolean')||(traversePlan&&!mobilityPlan))
      throw new RangeError('Tümsek geçişi için ilerleme uyarlaması gerekli.');
    // Tek kalan arka ayak yokuşa tırmanırken iki ön ayak destek
    // oluşturabilir. Yüksek tümsek dışındaki geometrilerde aynı kural yok.
    const mobilityActive=mobilityPlan&&avoid&&options.terrain==='ridge'&&options.roughness>=23&&posts.length===0&&options.failedLeg>=2;
    const progressStarts=[],widened=Array(4).fill(false);
    // Duraklamadan sonra arka ayağı yokuşta ilerletmek için ön ayak
    // hedeflerini geriye, arka ayağınkini ileriye al. Bu yalnız komut
    // geometrisidir; gövdeyi/temasları doğrudan değiştirmez.
    let traverse=false;

    // İlk sürümde arazi basış uyarlaması açık parkurda ve yüksek engebede.
    // Engelli parkur eski doğrulanmış kaçınma politikasıyla aynen kalır.
    // Yüksek dalgalı zemin keşfinde ofsetler destek kaybını artırdı.
    // Yeni X/Z taramasını doğrulanan sırt geometrilerine sınırla.
    const terrainActive=terrainPlan&&options.roughness>=23&&posts.length===0&&
      ['ridge','cross'].includes(options.terrain);
    let hit=null,blocked=null,nearest=null,leg=null,distance=Infinity;
    function startFrame(){distance=Infinity;leg=null}
    function track(t,i,x,z){
      const before=feet[i];
      for(let j=0;j<posts.length;j++){
        const d=gap(before?.x??x,before?.z??z,x,z,posts[j]);
        if(d<distance){distance=d;leg=i}
        if(!nearest||d<nearest.mm)nearest={mm:d,t,leg:i,post:j};
        if(d<=0&&!hit)hit={t,leg:i,post:j};
      }
      feet[i]={x,z};
    }
    // Başlangıçta son ölçülen ayak konumunu kullan. Salınım iki farklı
    // adımı bağlıyorsa uçlar arasındaki mesafe iki yarım adım kadardır.
    function decide(t,i,stride,offset,bodyXMM){
      const oldSide=sidesNow[i],oldForward=forwardNow[i];
      if(!feet[i])throw new Error('İlk ayak izi ölçülmedi.');
      const {x,z}=feet[i],prior=last[i],span=(prior+stride)*.5;
      const inset=i%2===options.failedLeg%2?0:(i===(options.failedLeg^1)?offset.singleInset:undefined)??offset.inset??0;
      // Aynı ayağın önceki kalkışından bu yana, komut dışında kalan
      // yanal sürüklenmeyi ölç. Önceki yanal komutu iki kere sayma.
      const origin=z-oldSide;
      const displacement=origin-(starts[i]??origin),drift=Math.abs(displacement);
      starts[i]=origin;
      // Aynı salınım fazındaki dünya X değişimi. Önceki komutun veya
      // ayak ofsetinin değişmesi ölçümü yapay olarak büyütmez.
      const ready=mobilityActive&&i>=2&&Number.isFinite(bodyXMM)&&Number.isFinite(t);
      const previous=progressStarts[i];
      const progressMM=ready&&previous&&Math.abs(t-previous.t-C.period)<1e-6?bodyXMM-previous.x:null;
      if(mobilityPlan)progressStarts[i]=ready?{t,x:bodyXMM}:null;
      const slopeNow=ready?ground(x*.001,z*.001).dx:null;
      // Hız değil bir tam çevrimdeki yer değiştirme: fazdaki salınımı
      // sayma. Büyük geri kayma (<-2 mm) toparlanma denetimine kalır.
      const measured=progressMM!==null&&progressMM>=-2;
      const stalled=ready&&measured&&progressMM<6&&slopeNow>.12;
      const wider=ready&&(stalled||widened[i]&&measured&&progressMM<12&&slopeNow>.06);
      if(traversePlan&&mobilityActive&&i>=2){
        if(stalled)traverse=true;
        // Eksik faz ölçümü, ileri hareketin toparlanması, belirgin geri
        // kayma veya düzleşen eğim: hedefler eski sınıra doğru döner.
        if(!ready||progressMM===null||progressMM>14||progressMM<-4||slopeNow<.06)traverse=false;
      }
      const active=traversePlan&&mobilityActive&&traverse;
      const lowerLimit=active&&i<2?-30:(wider?-30:Math.min(-18,oldForward+6));
      const upperLimit=active&&i>=2?30:Math.max(18,oldForward-6);
      // Eski geniş komut varsa, geçiş her karar için en çok 6 mm daralır.

      last[i]=stride;
      // Sadece bu ayak çevresinde, erişilebilir şeritle kesişen engeller.
      const scan=posts.filter(p=>p.x+p.r+toe>=x-margin&&p.x-p.r-toe<=x+range&&
        Math.abs(p.z-z)<=60+p.r+toe);
      // Duruştaki ileri kayma için hedefin ötesini de kontrol et.
      const ahead=Math.min(range,span+Math.max(10,.5*span));
      // İleri hareket sırasında gövdenin son ölçülen ötelemesini sabit
      // al. Seçilen yanal harekette erişim sınırına 2 mm pay bırak.
      function candidate(side,arc,forward=0){
        let min=Infinity,slope=0,relief=0,px=x,pz=z,reachable=true;
        const samples=[];
        for(let n=0;n<=16;n++){
          const u=Math.min(1,n/12),h=u*u*(3-2*u);
          const ax=x+(span+forward-oldForward)*h+(n>12?(n-12)/4*(ahead-span):0);
          const az=z+(side-oldSide)*h+16*arc*u*u*(1-u)*(1-u);
          const f=ground(ax*.001,az*.001);
          slope=Math.max(slope,Math.hypot(f.dx,f.dz));
          const height=1000*f.height;
          if(n<=12&&(side||arc||oldSide||forward||oldForward)){
            const targetX=offset.x-prior*.5+span*h+oldForward+(forward-oldForward)*h;
            const targetZ=offset.z+inset+az-z+oldSide;
            const up=10+(offset.extraCrouch??0)+(options.adapt?height:0);
            const q=model.pathXY(4,i,targetX,up,C,targetZ);
            const d=Math.hypot(q.dx,C.height-up);
            if(d>C.upper+C.lower-2||d<Math.abs(C.upper-C.lower)+2||up>=C.height)reachable=false;
          }
          if(n)relief=Math.max(relief,Math.abs(height-samples[0].height));
          for(const p of scan)min=Math.min(min,gap(px,pz,ax,az,p));
          samples.push({x:ax,z:az,height});
          px=ax;pz=az;
        }
        // Basış boyunca önceki yanal sürüklenme tekrarlanırsa ayağın
        // kaplayabileceği dikdörtgeni denetle. Kayma yönünü koru.
        let holdGap=null;
        if(options.priority&&drift>2*margin)for(const p of scan){
          const fx=Math.max(samples[12].x,Math.min(p.x,px));
          const d=gap(fx,pz,fx,pz+displacement,p);
          holdGap=holdGap===null?d:Math.min(holdGap,d);
        }
        let score=Math.abs(side)+.35*Math.abs(side-oldSide)+1.5*Math.abs(arc)+
          4*slope+.2*relief;
        // Yaya girişteki takip hatası için 1 mm ek açıklığı tercih et.
        // Dar ama geçerli bir yol, tek seçenekse kullanılabilir.
        if(options.priority&&min<margin+1)score+=Math.abs(arc);
        let terrainScore=null;
        if(terrainActive){
          const landing=samples[12],land=ground(landing.x*.001,landing.z*.001);
          // Pozitif X eğimi, yürüyüşe karşı tepki; |Z eğimi| yanal
          // kaymaya katkı. Mutlak ofset ve ardışık değişim cezası.
          terrainScore=65*Math.max(0,land.dx)+45*Math.abs(land.dz)+
            .10*(Math.abs(forward)+Math.abs(side))+.05*(Math.abs(forward-oldForward)+Math.abs(side-oldSide));
          // Duraklayan yükselişte mevcut eğim maliyeti tek başına
          // arka ayağı tepenin berisinde tutabilir. Önde negatif,
          // arkada pozitif ofsete sınırlı yürüyüş hedefi ekle.
          if(active)terrainScore+=(i>=2?-2:2)*forward;
        }
        return {side,arc,forward,terrainScore,score,reachable,holdGap,gap:min===Infinity?null:min,samples,slope,relief};
      }
      // Tek ölçümdeki artışı bütünüyle bir sonraki basışa taşıma.
      // 4 mm'yi aşan kısmın %75'i kadar, en fazla hareket uzunluğunun
      // 1/8'i kadar ek pay iste. Uzaklaşırken ilk açıklıkla sınırla.
      const extra=Math.min(.75*Math.max(0,drift-2*margin),(span+Math.abs(oldSide))/8);
      let reserve=margin+extra;
      for(const p of scan)reserve=Math.max(margin,Math.min(reserve,gap(x,z,x,z,p)-.25));
      const neutralX=Math.max(oldForward-6,Math.min(oldForward+6,0));
      const neutralZ=Math.max(oldSide-6,Math.min(oldSide+6,0));
      const base=terrainActive?candidate(neutralZ,0,neutralX):candidate(0,0);
      let best=base,count=1,terrainCandidateCount=0;
      const valid=c=>c.reachable&&(c.gap===null||c.gap>=reserve)&&(c.holdGap===null||c.holdGap>=margin);
      if(terrainActive&&avoid&&(base.slope>=.16||oldForward||oldSide||active)){
        for(const arc of [0])for(const dx of [-6,0,6])for(const dz of [-6,0,6]){
          const forward=oldForward+dx,side=oldSide+dz;
          if(forward<lowerLimit||forward>upperLimit||Math.abs(side)>12||forward===neutralX&&side===neutralZ||span+forward-oldForward<=0)continue;
          const c=candidate(side,arc,forward);count++;terrainCandidateCount++;
          if(!valid(c))continue;
          if(!valid(best)||c.terrainScore<best.terrainScore)best=c;
        }
      }
      if(avoid&&!valid(best)){
        best=null;
        if(!terrainActive)for(const arc of [0,-6,6,-10,10])for(const side of sides){
          if(!arc&&!side||Math.abs(side-oldSide)>24)continue;
          const c=candidate(side,arc);count++;
          if(!valid(c))continue;
          if(!best||c.score<best.score)best=c;
        }
      }
      if(!best)blocked={t,leg:i};
      const c=best??base;
      const plan={t,leg:i,drift,reserve,side:c.side,arc:c.arc,...(terrainPlan?{
          xOffsetMM:c.forward,previousXOffsetMM:oldForward,previousSideMM:oldSide,
          terrainScore:c.terrainScore,terrainCandidateCount,
          terrainAdjusted:!!(terrainActive&&best&&(c.forward!==0||c.side!==0||oldForward!==0||oldSide!==0))
        }:{}),count,seen:scan.length,
        blocked:!best,baseGap:base.gap,gap:c.gap,samples:c.samples,slope:c.slope,relief:c.relief};
      if(mobilityPlan)Object.assign(plan,{mobilityEligible:ready,mobilityAdvanceMM:progressMM,
        mobilityStalled:stalled,mobilityWide:wider,mobilityXLimitMM:-lowerLimit,
        mobilityAdjusted:!!(best&&i>=2&&c.forward<-18)});
      if(traversePlan)Object.assign(plan,{traverseEligible:mobilityActive,
        traverseActive:active,traverseState:active?'advance':(mobilityActive&&(i<2&&oldForward<-18||i>=2&&oldForward>18))?'restore':'normal',
        traverseAdjusted:!!(best&&(i<2&&c.forward<-18||i>=2&&c.forward>18)),
        traverseLowerMM:lowerLimit,traverseUpperMM:upperLimit});
      if(c.holdGap!==null)plan.holdGap=c.holdGap;
      plans.push(plan);
      return plan;
    }
    function summary(walkJ,walkDistance,stop){
      const perM=!stop&&walkJ!=null&&walkDistance>1e-6?walkJ/walkDistance:null;
      return {route,posts,avoid,economy,plans,nearest,hit,blocked,walkJ,perM,
        ...(mobilityPlan?{mobility:{stallDecisions:plans.filter(p=>p.mobilityStalled).length,
          wideSteps:plans.filter(p=>p.mobilityAdjusted).length,maxRearOffsetMM:Math.max(0,...plans.filter(p=>p.leg>=2).map(p=>Math.abs(p.xOffsetMM??0)))}}:{}),
        ...(traversePlan?{traverse:{activeDecisions:plans.filter(p=>p.traverseActive).length,
          adjustedPlans:plans.filter(p=>p.traverseAdjusted).length,restoreDecisions:plans.filter(p=>p.traverseState==='restore').length,
          maxFrontRetractionMM:Math.max(0,...plans.filter(p=>p.leg<2).map(p=>-(p.xOffsetMM??0))),
          maxRearProtractionMM:Math.max(0,...plans.filter(p=>p.leg>=2).map(p=>p.xOffsetMM??0))}}:{})};
    }
    function release(){
      const p=plans.at(-1);
      if(p&&!p.blocked){sidesNow[p.leg]=p.side;forwardNow[p.leg]=p.xOffsetMM??0;if(mobilityPlan)widened[p.leg]=p.mobilityWide===true;}
    }
    return {startFrame,track,decide,summary,release,frame:()=>({leg,mm:distance===Infinity?null:distance}),
      get hit(){return hit},get blocked(){return blocked},get nearestTime(){return nearest?.t}};
  }
  return {create,toe,range,margin};
})();
if(typeof module!=='undefined')module.exports=TAroute;
