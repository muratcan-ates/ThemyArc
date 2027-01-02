// Engebeli zeminde üç öteleme ve iki gövde açısı. X ileri, Y yukarı, Z sağ.
// Pozitif pitch burnu kaldırır, pozitif roll sağ tarafı indirir. Yön sabit.
// Geometri mm, çözücü ve kareler SI birimlerinde. Açılar radyan.
const TArough = (() => {
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const model=node?require('./motion.js'):TAmodel;
  const walk=node?require('./walk.js'):TAwalk;
  const ground=node?require('./ground.js'):TAground;
  const support=node?require('./support.js'):TAsupport;
  const {torques}=node?require('./loads.js'):TALoads;
  const defaults=Object.freeze({...walk.defaults,terrain:'ripples',roughness:12,adapt:true,stabilize:true});

  // Çizim için yatay konumlar gövde merkezine, yükseklik dünya sıfırına göre.
  function pose(n,C,f) {
    const {world}=ground.rotation(f.pitch,f.roll);
    return f.legs.map((l,i)=>{
      // Geçiş sırasında her sağlam ayağın fazı ve kaldırma yüksekliği farklıdır.
      const q=l.step ? model.pathXY(n,i,l.step.xMM,l.step.upMM,C,l.step.zMM) : model.pathAt(n,i,f.phase,C);
      if (l.step) {q.p=l.step.p; q.down=l.step.down;}
      const p=l.actual?(node?require('./servo.js'):TAservo).pose(q,C,l.actual):model.solve(q,C,1000*l.adjustment);
      if (l.disabled) {p.disabled=true; p.down=false;}
      for (const key of ['mount','hip','knee','foot']) if (p[key]) {
        const [x,y,z]=p[key];
        p[key]=world([x,y-C.height,z]);
        p[key][1]+=1000*f.y;
      }
      return p;
    });
  }

  // Düz gövdedeki ayak izinin altından yüksekliği ve yol boyunca değişim hızını oku.
  // Ulaşılabilir bir adımı uzatırken veya kısaltırken bacağın erişim sınırında kal.
  function plan(n,i,phase,C,x,z,vx,vz,adapt,sample,recovery,offset,trim=0) {
    const path=recovery && recovery.path(i,phase,offset);
    const q=path?path.q:model.pathAt(n,i,phase,C), v=path?path.v:walk.footVelocity(q,C);
    if(trim)q.foot[1]+=trim*1000;
    const upMM=q.foot[1];
    if (path?.disabled) return {p:q,disabled:true,adjustment:0,saturated:false,upMM};
    let adjustment=0, saturated=false;
    if (adapt) {
      const h=sample(x+q.foot[0]*.001,z+q.foot[2]*.001);
      const d=C.height-q.foot[1], dx2=q.dx*q.dx;
      const low2=(C.upper-C.lower)**2-dx2, high2=(C.upper+C.lower)**2-dx2;
      const wanted=d-1000*h.height;
      adjustment=h.height;
      v.y+=h.dx*(vx+v.x)+h.dz*(vz+(v.z??0));
      // Kırpmayı yalnız nominal yörünge erişilebilirken uygula.
      if (d*d>=low2 && d*d<=high2 && (wanted<=0 || wanted*wanted<low2 || wanted*wanted>high2)) {
        const length=wanted>d ? Math.sqrt(high2)-1e-6 : Math.sqrt(Math.max(0,low2))+1e-6;
        adjustment=(d-length)*.001;
        v.y=v.z===undefined?q.dx*q.ax*v.x/length:q.dx*(q.ax*v.x+q.az*v.z)/length;
        saturated=true;
      }
    }
    return {p:model.solve(q,C,1000*adjustment),v,adjustment,saturated,upMM,zMM:path?.zMM,detour:path?.detour};
  }

  // Tamamlanma yalnız gerçek temas, en az 1 mm ayak açıklığı ve yeniden
  // yüklenme ile doğrulanır. Bu olaylar fizik alt adımında izlenir;
  // uzun deneyin görsel örnekleme aralığı adım sayısını belirlemez.
  function verifySteps(gait,start,period,cycles,roundoff){
    const measurements=[],prior=Array(4).fill(false),interval=period/3;
    let current=null,above=false;
    function observe(t,feet,traction,leg){
      const k=Math.floor((t-start+roundoff)/interval);
      let changed=false;
      above=false;
      if(k>=0&&k<cycles*3){
        if(current?.step!==k){
          const leg=gait.order[k%3];
          current={step:k,t:start+k*interval,leg,loaded:prior[leg],clearAt:null,landAt:null,
            releasedAt:null,maxGapMM:0,maxGapAt:null,aboveThresholdSec:0};
          measurements.push(current);
          changed=true;
        }
        const f=feet[current.leg];
        if(leg===current.leg&&traction.released&&current.releasedAt===null){
          current.releasedAt=t;
          changed=true;
        }
        if(Number.isFinite(f.clearance)&&!f.target.p.down){
          if(1000*f.clearance>current.maxGapMM){
            current.maxGapMM=1000*f.clearance;current.maxGapAt=t;
          }
          above=f.clearance>=.001&&!(f.actualNormal>0);
        }
        if(f.actualNormal>0){
          if(current.clearAt!==null&&current.landAt===null){
            current.landAt=t;
            changed=true;
          }
          current.loaded=true;
        }else if(current.loaded&&current.clearAt===null&&!f.target.p.down&&f.clearance>=.001){
          current.clearAt=t;
          changed=true;
        }
      }
      for(let i=0;i<feet.length;i++)prior[i]=feet[i].actualNormal>0;
      return changed;
    }
    function history(){
      return measurements.map(({loaded,...p})=>({...p,
        confirmed:p.clearAt!==null&&p.landAt!==null&&p.releasedAt!==null&&p.releasedAt<=p.landAt}));
    }
    return {observe,history,advance(dt){if(above)current.aboveThresholdSec+=dt}};
  }

  // Olay başı ve sonu gerçek fizik zamanıdır; süre görsel örneklemeden bağımsız.
  function createSupportAudit(){
    let current=null,totalLoss=0,totalFree=0,longest=0,lastAt=null;
    const events=[];
    function close(t){
      if(!current)return;
      current.end=t;longest=Math.max(longest,current.duration);
      current=null;
    }
    function observe(t,contacts,mask,step,leg){
      lastAt=t;
      if(contacts>=2){close(t);return;}
      if(!current){
        current={start:t,end:null,duration:0,freeDuration:0,minContacts:contacts,
          startMask:mask,minMask:mask,step,leg};
        events.push(current);
      }
      if(contacts<current.minContacts){current.minContacts=contacts;current.minMask=mask;}
    }
    function advance(dt,contacts){
      if(!current||contacts>=2)return;
      current.duration+=dt;totalLoss+=dt;
      if(contacts===0){current.freeDuration+=dt;totalFree+=dt;}
    }
    function finish(){
      if(current)close(lastAt);
      return {events:events.map(e=>({...e})),count:events.length,totalLoss,totalFree,longest};
    }
    return {observe,advance,finish};
  }

  // Gerçek gövde X/Z konumunu çözücünün mevcut adım/çevrim sınırlarında
  // oku; komut uzunluğu veya seyreltilmiş çizim kareleri ilerleme değildir.
  function createProgressAudit({start,period,cycles,roundoff=0,order,enabled=false,ridgeCrestXMM=null}){
    const interval=period/3,tol=Math.max(roundoff,period*1e-10);
    if(!Number.isFinite(start)||!Number.isFinite(period)||period<=0||
       !Number.isInteger(cycles)||cycles<1||!Array.isArray(order)||order.length!==3)
      throw new RangeError('İlerleme denetimi için geçerli üç ayak çevrimi gerekli.');
    const slowMM=4,resumeMM=8,required=2;
    const marks=[],cycleSamples=[],stepSamples=[],events=[];
    const rearContacts=ridgeCrestXMM===null?[]:order.filter(leg=>leg>=2).map(leg=>({
      leg,lastContactXMM:null,lastContactAt:null,maxContactXMM:null,maxContactAt:null}));
    let origin=null,last=null,maxForwardMM=0,stalled=null,status='waiting',stallAge=0,slow=0,fast=0,completedCycles=0,verifiedCycles=0,stalledCycles=0;
    let firstStallCycle=null,finished=false;
    const measured=(steps,k)=>steps.find(p=>p.step===k)?.confirmed===true;
    function observe(t,x,z,feet){
      if(finished||t<start-tol)return;
      if(!origin)origin={t,x,z};
      maxForwardMM=Math.max(maxForwardMM,1000*(x-origin.x));
      last={t,x,z};
      for(const r of rearContacts){
        const f=feet?.[r.leg];
        if(!(f?.actualNormal>0)||!Number.isFinite(f.rx))continue;
        const worldXMM=1000*(x+f.rx);
        r.lastContactXMM=worldXMM;r.lastContactAt=t;
        if(r.maxContactXMM===null||worldXMM>r.maxContactXMM){
          r.maxContactXMM=worldXMM;r.maxContactAt=t;
        }
      }
    }
    function addStep(k,a,b,steps,complete){
      stepSamples.push({step:k+1,leg:order[k%3],start:a.t,end:b.t,complete,
        advanceMM:1000*(b.x-a.x),driftMM:1000*(b.z-a.z),confirmed:measured(steps,k)});
    }
    function addCycle(k,a,b,steps,complete){
      const advanceMM=1000*(b.x-a.x),cycle=k+1;
      const confirmedSteps=[0,1,2].filter(i=>measured(steps,3*k+i)).length;
      if(cycleSamples.length&&cycleSamples.at(-1).cycle!==cycle-1){
        status='waiting';stalled=null;stallAge=slow=fast=0;
      }
      if(!complete){
        status='partial';stalled=null;stallAge=slow=fast=0;
      }else{
        completedCycles++;
        if(confirmedSteps!==3){
          if(status!=='unverified')events.push({type:'unverified',cycle,t:b.t});
          status='unverified';stalled=null;stallAge=slow=fast=0;
        }else if(stalled===true){
          verifiedCycles++;
          fast=advanceMM>=resumeMM?fast+1:0;
          if(fast>=required){
            events.push({type:'recovery',cycle,t:b.t});status='moving';stalled=false;stallAge=slow=fast=0;
          }else{
            status=fast>0?'recovering':'stalled';stallAge++;
          }
        }else{
          verifiedCycles++;
          stalled=false;slow=advanceMM<slowMM?slow+1:0;fast=0;
          if(slow>=required){
            status='stalled';stalled=true;stallAge=1;firstStallCycle??=cycle;
            events.push({type:'stall',cycle,t:b.t});
          }else status=slow>0?'slow':'moving';
        }
      }
      if(complete&&stalled===true)stalledCycles++;
      cycleSamples.push({cycle,start:a.t,end:b.t,complete,advanceMM,driftMM:1000*(b.z-a.z),
        cumulativeMM:1000*(b.x-origin.x),confirmedSteps,status,stalled,stallAge});
    }
    // Sınır atlanırsa eksik ölçümü uydurma. Sonraki tam sınır çifti
    // tekrar veri sağlar, ancak atlanan adım/çevrim ölçülmüş sayılmaz.
    function boundary(t,x,z,steps=[]){
      if(finished||t<start-tol)return;
      const k=Math.round((t-start)/interval);
      if(k<0||k>cycles*3||Math.abs(t-(start+k*interval))>tol||marks[k])return;
      if(!origin)observe(t,x,z);
      const p=marks[k]={t,x,z};
      if(k>0&&marks[k-1])addStep(k-1,marks[k-1],p,steps,true);
      if(k>0&&k%3===0&&marks[k-3])addCycle(k/3-1,marks[k-3],p,steps,true);
    }
    function recent(){
      const complete=cycleSamples.filter(c=>c.complete),recent=[];
      // Son tam çevrim doğrulanmadıysa ortalama mevcut değildir.
      // Aradaki eksik/geçersiz çevrimi atlayarak yapay süreklilik kurma.
      for(let i=complete.length-1;i>=0&&recent.length<3;i--){
        const c=complete[i];
        if(c.confirmedSteps!==3||(recent.length&&recent[0].cycle!==c.cycle+1))break;
        recent.unshift(c);
      }
      const sum=recent.length?recent.reduce((a,c)=>a+c.advanceMM,0):null;
      return {lastThreeCycles:recent.length,lastThreeAdvanceMM:sum,lastThreeMeanMM:sum===null?null:sum/recent.length,
        lastCycleAdvanceMM:complete.at(-1)?.advanceMM??null};
    }
    function frame(){
      return {cycle:cycleSamples.at(-1)?.cycle??0,completedCycles,verifiedCycles,status,stalled,stallAge,...recent()};
    }
    function seal(t,x,z,steps=[]){
      if(finished)return;
      if(t>=start-tol&&origin){
        observe(t,x,z);
        boundary(t,x,z,steps);
        // Erken duruşta son çevrim/adım kısmi olabilir. Zamanında
        // sonlanan çevrimden sonra sıfır uzunlukta kayıt ekleme.
        const k=Math.min(cycles*3-1,Math.floor((t-start+tol)/interval));
        const b={t,x,z};
        if(k>=0&&marks[k]&&t>marks[k].t+tol&& !marks[k+1])
          addStep(k,marks[k],b,steps,false);
        const c=Math.min(cycles-1,Math.floor((t-start+tol)/period));
        if(c>=0&&marks[3*c]&&t>marks[3*c].t+tol&&!marks[3*c+3])
          addCycle(c,marks[3*c],b,steps,false);
        else if(cycleSamples.at(-1)&&t>cycleSamples.at(-1).end+tol){
          status='unavailable';stalled=null;stallAge=slow=fast=0;
        }
      }else status='unavailable';
      finished=true;
    }
    function finish(){
      const r=recent();
      return {enabled,slowThresholdMM:slowMM,resumeThresholdMM:resumeMM,hysteresisCycles:required,
        cycleSamples:cycleSamples.map(c=>({...c})),stepSamples:stepSamples.map(s=>({...s})),
        completedCycles,verifiedCycles,observedCycles:cycleSamples.length,stalledCycles,firstStallCycle,finalStatus:status,finalStall:stalled,
        events:events.map(e=>({...e})),netAdvanceMM:origin&&last?1000*(last.x-origin.x):null,
        maxForwardMM:origin?maxForwardMM:null,finalCycleAdvanceMM:r.lastCycleAdvanceMM,
        lastThreeCycles:r.lastThreeCycles,lastThreeAdvanceMM:r.lastThreeAdvanceMM,lastThreeMeanMM:r.lastThreeMeanMM,
        ridgeCrestXMM,rearContacts:rearContacts.map(c=>({...c}))};
    }
    return {observe,boundary,seal,frame,finish};
  }

  // Gauss sırtının tepesini ve açıkça tanımlı iniş sınırını gerçek yük
  // taşıyan ayaklarla doğrula. Bu yalnız ölçümdür, komut/kuvvet üretilmez.
  function createTraverseAudit({terrain,roughness,start,period,maxStepSec,order,enabled=false,roundoff=0}){
    if(!Number.isFinite(start)||!Number.isFinite(period)||period<=0||
       !Number.isFinite(maxStepSec)||maxStepSec<=0||
       !Array.isArray(order)||order.length!==3||new Set(order).size!==3||
       order.some(leg=>!Number.isInteger(leg)||leg<0||leg>3))
      throw new RangeError('Sırt geçişi için geçerli fizik zamanları ve üç sağlam ayak gerekli.');
    let applicable=terrain==='ridge'&&roughness>0;
    let reason=terrain!=='ridge'?'not-ridge':!(roughness>0)?'zero-height':null;
    const bounds=applicable?ground.ridgeBounds():null;
    const crestXMM=bounds?.crestXMM??null,exitXMM=bounds?.exitXMM??null;
    const feet=applicable?order.map(leg=>({leg,lastLoadedXMM:null,maxLoadedXMM:null,lastLoadedAt:null,maxLoadedAt:null,
      firstCrestAt:null,firstExitAt:null})):[];
    const rear=feet.filter(f=>f.leg>=2),fresh=Array(feet.length).fill(false);
    const allMask=(1<<feet.length)-1,events=[];
    const tol=Math.max(roundoff,period*1e-10);
    let status=applicable?'waiting':'inapplicable',started=false,sealed=false,lastT=null,holdSec=0;
    let bodyStartXMM=null,bodyLastXMM=null,bodyMaxXMM=null,allRearCrestReached=null;
    let firstAllCrestAt=null,firstExitCandidateAt=null,exitCandidateSince=null,confirmedExitAt=null,firstConfirmedExitAt=null;
    let loadedMask=0,completedHorizon=false,endedAt=null;
    const enough=(indices,x)=>indices.every(i=>fresh[i]&&feet[i].lastLoadedXMM!==null&&feet[i].lastLoadedXMM>=x);
    const indices=feet.map((_,i)=>i);
    function reset(t,why){
      if(exitCandidateSince!==null)events.push({type:'exitReset',t,reason:why});
      exitCandidateSince=confirmedExitAt=null;holdSec=0;loadedMask=0;
    }
    function remember(t,x,observedFeet){
      let mask=0,loaded=0;
      for(let i=0;i<feet.length;i++){
        const r=feet[i],f=observedFeet[r.leg];
        if(!(f.actualNormal>0))continue;
        const wx=(x+f.rx)*1000;
        r.lastLoadedXMM=wx;r.lastLoadedAt=t;fresh[i]=true;loaded++;
        if(r.maxLoadedXMM===null||wx>r.maxLoadedXMM){r.maxLoadedXMM=wx;r.maxLoadedAt=t;}
        if(wx>=crestXMM&&r.firstCrestAt===null)r.firstCrestAt=t;
        if(wx>=exitXMM){r.firstExitAt??=t;mask|=1<<i;}
      }
      allRearCrestReached=rear.every(f=>f.firstCrestAt!==null);
      return {mask,loaded};
    }
    function observe(t,x,observedFeet){
      if(!applicable||sealed||!Number.isFinite(t)||t<start-tol)return;
      if(lastT!==null&&t<=lastT)return; // aynı veya ters zaman yeni kanıt değildir
      if(!started){
        if(t>start+tol){status='unavailable';reason='missing-start';applicable=false;return;}
        if(!Number.isFinite(x)){status='unavailable';reason='invalid-start';applicable=false;return;}
        started=true;bodyStartXMM=bodyLastXMM=bodyMaxXMM=x*1000;
        if(bodyStartXMM>=crestXMM){applicable=false;status='inapplicable';reason='start-beyond-crest';return;}
      }
      const valid=Number.isFinite(x)&&Array.isArray(observedFeet)&&feet.every(r=>{
        const f=observedFeet[r.leg];return Number.isFinite(f?.actualNormal)&&f.actualNormal>=0&&
          (!(f.actualNormal>0)||Number.isFinite(f.rx));
      });
      if((lastT!==null&&t-lastT>maxStepSec+tol)||!valid){
        reset(t,!valid?'invalid-observation':'observation-gap');fresh.fill(false);
      }
      lastT=t;
      if(!valid){status='unavailable';reason='invalid-observation';return;}
      reason=null;bodyLastXMM=x*1000;bodyMaxXMM=Math.max(bodyMaxXMM,bodyLastXMM);
      const {mask,loaded}=remember(t,x,observedFeet);
      const atCrest=bodyLastXMM>=crestXMM&&enough(indices,crestXMM);
      if(atCrest&&firstAllCrestAt===null){firstAllCrestAt=t;events.push({type:'crest',t});}
      const beyond=bodyLastXMM>=exitXMM&&enough(indices,exitXMM)&&loaded>=2;
      if(!beyond){
        reset(t,loaded<2?'support-loss':bodyLastXMM<exitXMM?'body-retreat':'contact-retreat');
        status=atCrest?'crest':'approach';return;
      }
      if(exitCandidateSince===null){
        exitCandidateSince=t;firstExitCandidateAt??=t;
        events.push({type:'exitCandidate',t});
      }
      loadedMask|=mask;holdSec=t-exitCandidateSince;
      if(holdSec+tol>=period&&loadedMask===allMask){
        if(confirmedExitAt===null){
          confirmedExitAt=t;firstConfirmedExitAt??=t;
          events.push({type:'exitConfirmed',t});
        }
        status='traversed';
      }else status='holding';
    }
    function deficit(records,threshold){
      if(!applicable||!records.length||records.some(f=>f.lastLoadedXMM===null))return null;
      return Math.max(0,threshold-Math.min(...records.map(f=>f.lastLoadedXMM)));
    }
    function frame(){
      return {status,bodyXMM:bodyLastXMM,remainingBodyMM:applicable&&bodyLastXMM!==null?Math.max(0,exitXMM-bodyLastXMM):null,
        remainingRearMM:deficit(rear,crestXMM),remainingFeetExitMM:deficit(feet,exitXMM),holdSec,allRearCrestReached,
        firstAllCrestAt,confirmedExitAt,firstConfirmedExitAt,exitCandidateSince};
    }
    function seal(t,complete){
      if(sealed)return;
      sealed=true;endedAt=t;completedHorizon=!!complete;
      if(applicable&&!started){status='unavailable';reason='before-walk';}
    }
    function finish({allSteps=false,safeSupport=false}={}){
      return {enabled,applicable,reason,...frame(),crestXMM,exitXMM,entryXMM:bounds?.entryXMM??null,
        descentFraction:bounds?.descentFraction??null,holdRequiredSec:applicable?period:null,bodyStartXMM,
        bodyLastXMM,bodyMaxXMM,firstExitCandidateAt,completedHorizon,endedAt,
        allSteps,safeSupport,safeFullTraversal:status==='traversed'&&completedHorizon&&allSteps&&safeSupport,
        feet:feet.map(f=>({...f})),events:events.map(e=>({...e}))};
    }
    return {observe,frame,seal,finish};
  }

  function simulate(n,C,options={}) {
    const params={...defaults,...options};
    walk.check(n,C,params);
    const {terrain,roughness,adapt,stabilize,mass,gravity,mu,torque,stiffness,damping}=params;
    if (typeof adapt!=='boolean'||typeof stabilize!=='boolean')
      throw new RangeError('Ayak uyarlaması ve gövde dengeleme açık veya kapalı olmalı.');
    const {failedLeg,faultAt=.25}=params;
    const fault=failedLeg!==undefined;
    const {tripod=false,shift=true,cycles=1,endurance=false,predictive=false,clearance=false,replan=false,terrainPlan=false,stabilityPlan=false,mobilityPlan=false,traversePlan=false}=params;
    const maxCycles=endurance?30:3;
    if(typeof tripod!=='boolean'||typeof shift!=='boolean'||!Number.isInteger(cycles)||cycles<1||cycles>maxCycles)
      throw new RangeError('Üç ayak ayarlarını kontrol et. Çevrim sayısı 1–'+maxCycles+' arasında olmalı.');
    const arc4=fault&&n===4;
    const {drive=false,paced=false}=params;
    if(typeof drive!=='boolean'||typeof paced!=='boolean'||(drive&&!(arc4&&tripod)))
      throw new RangeError('Servo deneyi ARC-4 arıza planını gerektirir.');
    const battery=(node?require('./power.js'):TApower).create(params);
    if(battery&&!drive)throw new RangeError('Batarya hesabı için ARC-4 servo deneyi gerekli.');
    if(endurance&&params.recover===false)throw new RangeError('Dayanım deneyi için üç ayaklı yürüyüş gerekli.');
    if(params.priority!==undefined&&(!battery||!params.route))
      throw new RangeError('Öncelik seçimi için batarya ve parkur gerekli.');
    if(params.tracking!==undefined&&(typeof params.tracking!=='boolean'||(params.tracking&&!params.adaptive)))
      throw new RangeError('Servo takibi için uyarlamalı denetim gerekli.');
    const {imu=false,autoStride=false}=params;
    if(typeof imu!=='boolean'||typeof autoStride!=='boolean'||((imu||autoStride)&&!(drive&&paced)))
      throw new RangeError('IMU ve otomatik adım için ARC-4 servolarına uyarlanmış yürüyüşü seç.');
    const {resilience=false}=params;
    if(typeof resilience!=='boolean'||(resilience&&!(imu&&autoStride&&(params.recover??true))))
      throw new RangeError('Darbe deneyi için IMU, otomatik adım ve arıza sonrası planlama gerekli.');
    if(params.traction!==undefined&&(typeof params.traction!=='boolean'||(params.traction&&!resilience)))
      throw new RangeError('Temas denetimi için ARC-4 darbe ve kayma deneyi gerekli.');
    const {adaptive=false,surfaceMu}=params;
    if(typeof adaptive!=='boolean'||(adaptive&&!params.traction))
      throw new RangeError('Değişen tutunmaya uyum için yük denetimi gerekli.');
    if(surfaceMu!==undefined&&(!resilience||!Number.isFinite(surfaceMu)||surfaceMu<0||surfaceMu>1.2))
      throw new RangeError('Darbe deneyinde ikinci yüzeyin sürtünmesi 0–1,2 arasında olmalı.');
    if(typeof predictive!=='boolean'||(predictive&&!(endurance&&arc4&&tripod&&shift&&drive&&paced&&imu&&autoStride&&resilience&&params.traction&&adaptive&&(params.recover??true))))
      throw new RangeError('Öngörülü denge için ARC-4 uzun yürüyüş, ağırlık kaydırma, IMU ve uyarlamalı yük denetimi gerekli.');
    if(typeof clearance!=='boolean'||(clearance&&!predictive))
      throw new RangeError('Uyarlamalı ayak açıklığı için öngörülü denge deneyi gerekli.');
    if(typeof replan!=='boolean'||(replan&&!clearance))
      throw new RangeError('Uyarlamalı yeniden planlama için ayak açıklığı deneyi gerekli.');
    if(typeof terrainPlan!=='boolean'||(terrainPlan&&(!replan||!params.route)))
      throw new RangeError('Araziye göre ayak yerleşimi için yeniden planlama ve parkur gerekli.');
    if(typeof stabilityPlan!=='boolean'||(stabilityPlan&&!terrainPlan))
      throw new RangeError('İniş/kalkış dengelemesi için dengeli arazi yerleşimi gerekli.');
    if(typeof mobilityPlan!=='boolean'||(mobilityPlan&&!stabilityPlan))
      throw new RangeError('Ölçülen ilerleme deneyi için iniş/kalkış dengelemesi gerekli.');
    if(typeof traversePlan!=='boolean'||(traversePlan&&!mobilityPlan))
      throw new RangeError('Sırt geçişi için ölçülen ilerleme deneyi gerekli.');
    const supportAudit=terrainPlan&&params.stabilityPlan!==undefined?createSupportAudit():null;
    const tractionModel=resilience?(node?require('./traction.js'):TAtraction):null;
    if(params.traction)params.maxStride=tractionModel.strideLimit(params.maxStride);
    const original=C,sample=ground.create(terrain,roughness);
    const motorModel=drive?(node?require('./drive.js'):TAdrive):null;
    const stridePlan=autoStride?(node?require('./stride.js'):TAstride).plan(C,sample,params.maxStride):null;
    if(drive&&paced)C=motorModel.profile(C,stridePlan?Math.max(12,stridePlan.stride):params.maxStride);
    const loop=imu?(node?require('./feedback.js'):TAfeedback).create(params,C.travel,stridePlan):null;
    const motors=drive?motorModel.create(C,params):null;
    const lag=motors?motors.delay/1000:0;
    const detectAt=faultAt+lag/C.period;
    const recovery=fault ? (node?require('./recovery.js'):TArecovery).create(n,C,{...params,detectAt}) : null;
    const moving=!!recovery?.offset;
    const track=Math.min(.025,C.period*.08),release=Math.min(.13,C.period*.35);
    const faultTime=fault?faultAt*C.period:Infinity;
    const detectTime=faultTime+lag;
    const transitionPhase=fault?detectAt+recovery.transition:Infinity;
    const endPhase=fault?detectAt+(arc4?cycles+.5:1.5):1;
    const transitionEnd=transitionPhase*C.period, endTime=endPhase*C.period;
    const limitModel=endurance?(node?require('./endurance.js'):TAendurance):null;
    const run=limitModel?.create(battery,torque,transitionEnd,C.period,cycles);
    const predictor=predictive?(node?require('./predictive.js'):TApredictive).create({...params,cycles},recovery,transitionEnd,C.period):null;
    const clearanceControl=clearance?(node?require('./clearance.js'):TAclearance).create({...params,cycles},recovery,transitionEnd,C,sample):null;
    const replanControl=replan?(node?require('./replan.js'):TAreplan).create({...params,cycles},recovery,transitionEnd,C,sample):null;
    const supportCycles=predictor?Array.from({length:cycles},(_,i)=>({t:transitionEnd+i*C.period,minContacts:null,underTwo:0,duration:0})):null;
    const lab=(node?require('./contact-lab.js'):TAcontactLab).create(params,transitionEnd,C.period);
    const rescue=lab.autoRescue?(node?require('./rescue.js'):TArescue).create(
      recovery.order,transitionEnd,C.period,recovery.swing):null;
    const {drop}=lab;
    const surfaceEvents=!lab.change?[]:[
      {t:transitionEnd+.5*C.period,mu:surfaceMu},
      ...(cycles>1?[{t:transitionEnd+1.5*C.period,mu:lab.initial[params.surfaceLeg??0]}]:[])];
    let surfaceIndex=0,actualMu=mu,coefficients=lab.initial,underTwo=0;
    const route=(node?require('./route.js'):TAroute).create(params,sample,C.travel,C);
    const trial=resilience?(node?require('./resilience.js'):TAresilience).create(
      original,sample,params,recovery,transitionEnd,C.travel,route):null;
    const heights=params.traction?Array.from({length:4},(_,i)=>{
      const [u,,v]=model.pathXY(4,i,0,0,C).foot;
      return 1000*sample(u*.001,v*.001).height;
    }):undefined;
    const traction=trial?tractionModel.create(params,recovery,transitionEnd,C.period,heights):null;
    const roundoff=8*Number.EPSILON*(endurance?endTime:C.period);
    const verifier=predictor?verifySteps(recovery,transitionEnd,C.period,cycles,roundoff):null;
    const progressAudit=stabilityPlan&&params.mobilityPlan!==undefined?createProgressAudit({
      start:transitionEnd,period:C.period,cycles,roundoff,order:recovery.order,enabled:mobilityPlan,
      ridgeCrestXMM:terrain==='ridge'&&roughness>0?ground.ridgeBounds().crestXMM:null}):null;
    // Gecikme örnek aralığının katı olmayabilir. Her çevrim için tam
    // sınırdaki pozu kaydet ki çevrim mesafeleri net ilerlemeyi versin.
    let cycleEdge=drive&&moving&&cycles>1?transitionEnd+C.period:Infinity;
    const anchor=fault?Array.from({length:n},(_,i)=>model.pathXY(n,i,0,0,C).foot[0]):null;
    const nominal=C.height*.001, crest=roughness*.001;
    const length={1:.05,2:.066,4:.124,8:.184}[n], width=n>=4?.078:n===2?.067:.022;
    const ix=mass*(width**2+.04**2)/12, iy=mass*(length**2+width**2)/12, iz=mass*(length**2+.04**2)/12;
    const dtMax=Math.min(.0005,C.period*Math.min(C.duty,1-C.duty)/32);
    const postDt=fault?Math.min(dtMax,C.period*Math.min(recovery.duty,1-recovery.duty)/32):dtMax;
    const traverseAudit=mobilityPlan&&params.traversePlan!==undefined?createTraverseAudit({terrain,roughness,
      start:transitionEnd,period:C.period,maxStepSec:Math.max(dtMax,postDt),order:recovery.order,enabled:traversePlan,roundoff}):null;
    const resistance=Math.max(walk.tangent,1.9*damping);
    let x=0,y=-Infinity,z=0,vx=0,vy=0,vz=0,pitch=0,roll=0,rollRate=0,pitchMomentum=0;
    // İki koşulda da ilk anda yaylar yüksüz. En yüksek hedef zemine değsin.
    for (let i=0;i<n;i++) {
      const {p}=plan(n,i,0,C,0,0,0,0,adapt,sample);
      y=Math.max(y,nominal+sample(p.foot[0]*.001,p.foot[2]*.001).height-p.foot[1]*.001);
    }
    let stop=null,slips=0,limits=0,saturations=0;
    let voltageLow,currentHigh,weakest;
    let closestPost,low,high,near,far,pitchPeak,rollPeak,tiltPeak,forcePeak,torquePeak,adjustPeak;
    let lost,postTilt,postForce,postTorque,postMin,postSlipTime=0,powerPeak,speedPeak,errorPeak;
    let freeTime=0,walkFreeTime=0,minLoads=n,walkTilt=0;
    const feet=Array.from({length:n},()=>({trim:0,rate:0})), frames=[];
    // Karar anında durmuş bir eklem, önceki salınımın tepe hatasını gizleyebilir.
    // Her kalkışta yalnızca geride kalan aralık ve son IMU ölçümü okunur.
    let intervalError=0;
    const sensors=params.priority===undefined?null:()=>{
      const {charge,temp}=battery.frame(),{pitch,roll}=loop.reading;
      const error=intervalError/model.D;
      intervalError=0;
      return {charge,temp,error,tilt:Math.hypot(pitch,roll)/model.D};
    };
    let t=0,tick=0,next=0,lastSaved=-Infinity,priorSupport=null,firstLossTime=null;
    for (;;) {
      if(battery?.stop)stop=battery.stop;
      // Arıza yükü hemen keser. Algılanana kadar sağlam ayaklar eski planı uygular.
      const after=t>=faultTime;
      const detected=t>=detectTime;
      const phase=t===faultTime?faultAt:t===detectTime?detectAt:t===transitionEnd?transitionPhase:t===endTime?endPhase:t/C.period;
      const cp=Math.cos(pitch), sp=Math.sin(pitch), cr=Math.cos(roll), sr=Math.sin(roll);
      const {world,local}=ground.rotation(pitch,roll);
      const crossing=surfaceIndex<surfaceEvents.length&&t>=surfaceEvents[surfaceIndex].t-roundoff;
      if(crossing){
        actualMu=surfaceEvents[surfaceIndex++].mu;
        coefficients=surfaceIndex===1?lab.second:lab.initial;
      }
      const kick=trial?.kick(t,cp);
      if(kick){
        vx+=kick.x/mass;vz+=kick.z/mass;
        pitchMomentum+=kick.pitch;rollRate+=kick.roll/ix;
      }
      // Rz(pitch) Rx(roll) için açısal kinetik enerji = (Ip·pitchRate² + Ix·rollRate²)/2.
      const ip=iy*sr*sr+iz*cr*cr, pitchRate=pitchMomentum/ip;
      const measuring=loop&&t>=loop.next-roundoff;
      if(measuring)loop.measure(t,pitch,roll,pitchRate,rollRate,trial?.response);
      if(moving&&t===detectTime)recovery.start(loop?loop.reading.pitch:pitch,loop?loop.reading.roll:roll,vx,vz);
      const estimated=traction?.update(t);
      let offset=moving&&detected?recovery.offset((phase-detectAt)*C.period):null;
      if(offset&&traction)offset=traction.transfer(t,offset);
      if(offset&&predictor)offset=predictor.transfer(t,offset);
      if(offset&&replanControl)offset=replanControl.transfer(t,offset);
      if(offset&&rescue)offset.rescue=rescue;
      const replanned=!stop&&trial&&t>=transitionEnd&&trial.step(t,x,z,offset,traction.gripCut,traction.supportCut,sensors,replanControl?leg=>replanControl.caution(leg,feet):undefined);
      if(route){
        route.startFrame();
        if(route.blocked)stop='Taranan ayak izlerinde yeterli açıklık yok. Hareket başlatılmadı.';
      }
      if(replanned&&!stop)traction.begin(t,trial.leg);
      const body=clearanceControl?{x,y,z,vx,vy,vz,pitch,roll,pitchRate,rollRate}:null;
      // Yeni salınım ve basış seçimi önce; erken kaldırma hesabı güncel
      // yörüngenin önizlemesini kullanır. Önceki fizik alt adımının gözlemi
      // dışında gelecekteki gerçek temas veya gövde durumu okunmaz.
      const plannedReplan=!stop&&replanControl?.prepare(t,body,feet,offset,trial?.decision);
      const plannedClearance=!stop&&clearanceControl?.prepare(t,body,feet,offset);
      const tilt=Math.acos(Math.min(1,cp*cr)), clearance=y-sample(x,z).height;
      if (tilt>=Math.PI/4) stop='Gövde eğikliği 45° sınırına ulaştı. Devrilme riski.';
      if (clearance<=.5*(length*Math.abs(sp)+width*Math.abs(cp*sr))+.02*cp*cr)
        stop=stop || 'Gövde zemine ulaştı.';
      if (after&&n===1) stop=stop || 'Tek bacak devre dışı kaldı. Gövdeyi taşıyacak ayak kalmadı.';
      let normalSum=0,biasSum=0,saturated=0,adjustment=0,inverseMass=0,control=0;
      for (let i=0;i<n;i++) {
        const f=feet[i];
        const target=after&&i===failedLeg&&drive?
          {p:model.pathAt(n,i,phase,C),disabled:true,adjustment:0,saturated:false}:
          plan(n,i,phase,C,x,z,vx,vz,adapt,sample,detected?recovery:null,offset,f.trim);
        // Dar duruşta hızlı yön değiştiren mafsallar tam fren payını
        // kullanır. Geniş üç ayak duruşunda desteği korumak için azalt.
        if(motors)motors.apply(f,target,!detected||offset?.inset!==undefined);
        const {p,v}=target;
        f.target=target; f.normal=0;
        if(predictor){f.actualNormal=0;f.rx=f.ry=f.rz=0;f.clearance=null;}
        if(run)f.caps=run.limits(t,i,target.disabled);
        if (target.disabled) {f.ground=0; continue;}
        const [rx,ry,rz]=world([p.foot[0]*.001,p.foot[1]*.001-nominal,p.foot[2]*.001]);
        if(route){
          route.track(t,i,1000*(x+rx),1000*(z+rz));
          if(route.hit)stop=stop||'Ayak, engelin yasak bölgesine girdi.';
        }
        const h=sample(x+rx,z+rz);
        // Yalnız bu ayağın gerçek temas yüzeyi düşer. Nominal iz
        // taraması ve gövde yüksekliği hesabı eski haritayı kullanır.
        if(drop&&i===drop.leg&&t>=drop.t-roundoff)h.height-=drop.mm*.001;
        f.ground=h.height;
        if(traction)f.clearance=y+ry-h.height;
        if(predictor){f.rx=rx;f.ry=ry;f.rz=rz;}
        adjustment=Math.max(adjustment,Math.abs(target.adjustment));
        if (target.saturated) saturated++;
        if (!p.valid) {stop=stop || (i+1)+'. bacağın hedefi erişim dışında.';continue;}
        const [kx,ky,kz]=world([p.knee[0]*.001,p.knee[1]*.001-nominal,p.knee[2]*.001]);
        if (y+ky<crest && y+ky<sample(x+kx,z+kz).height-1e-6) stop=stop || (i+1)+'. bacağın dizi zeminin altına geçti.';
        const age=t-detectTime;
        f.rate=0;
        if(offset&&age>=track&&f.trim){
          f.rate=-2*f.trim/Math.max(.001,track+release-age);
          // Kırpılmış hedefte hız, erişim sınırının geometrisinden gelir.
          if(!target.saturated&&!drive)v.y+=f.rate;
        }
        if (y+ry>h.height+.0001) continue;
        // Temasa en fazla 0,1 mm uzak ayakların iki dönme kolunu hesaba kat.
        // Daha az ayağın bastığı evrelerde integrasyon adımını büyütebiliriz.
        inverseMass+=1/mass+(rx*rx+ry*ry)/ip+(rz*rz+(cp*ry-sp*rx)**2)/ix;
        if (!t || y+ry>h.height) continue;
        const ny=1/Math.sqrt(1+h.dx*h.dx+h.dz*h.dz), nx=-h.dx*ny,nz=-h.dz*ny;
        const depth=(h.height-y-ry)*ny;
        if (depth>.2*nominal) stop=stop || 'Ayak zemine kalça yüksekliğinin %20’sinden fazla gömüldü. Destek yetersiz.';
        // Dünya hızı = gövde hızı + ω × r + döndürülmüş yerel ayak hızı.
        const [ux,uy,uz]=world([v.x,v.y,v.z??0]);
        let sx=vx+ux-pitchRate*ry+sp*rollRate*rz;
        let sy=vy+uy+pitchRate*rx-cp*rollRate*rz;
        let sz=vz+uz+rollRate*(cp*ry-sp*rx);
        let vn=sx*nx+sy*ny+sz*nz;
        // İlk anda yük taşıyan ayağın gömülmesini 0,12 mm'ye yaklaştır.
        // Düşey hız düzeltmesi yerel Y'dedir, tepki yine yay ve sürtünmeden gelir.
        if(!drive&&offset&&age>0&&age<track&&!target.saturated){
          const projection=cp*cr+sp*cr*h.dx-sr*h.dz;
          if(projection>.1){
            const rate=(116*(h.height-y-ry-.00012)-vn/ny)/projection;
            f.rate=Math.max(-2,Math.min(2,rate));
            const [dx,dy,dz]=world([0,f.rate,0]);
            sx+=dx;sy+=dy;sz+=dz;
            vn=sx*nx+sy*ny+sz*nz;
          }
        }
        const normal=stiffness*depth-damping*vn;
        if (normal<=0) continue;
        f.normal=normal;
        f.nx=nx;f.ny=ny;f.nz=nz;
        f.tx=-walk.tangent*(sx-vn*nx);f.ty=-walk.tangent*(sy-vn*ny);f.tz=-walk.tangent*(sz-vn*nz);
        f.rx=rx;f.ry=ry;f.rz=rz;
        f.bias=loop?loop.bias(p.foot):stabilize?Math.max(-.45,Math.min(.45,220*(pitch*rx-roll*rz)/.1)):0;
        if(loop)control=Math.max(control,Math.abs(f.bias));
        normalSum+=normal;
        biasSum+=normal*f.bias;
      }
      // Yükü sadece temas eden ayaklar arasında aktar. Tork sınırından önce
      // normal kuvvet büyüklüklerinin toplamı değişmez. Havada moment üretilemez.
      const center=normalSum?biasSum/normalSum:0;
      let transferred=0;
      let fx=0,fy=0,fz=0,peak=0,contacts=0,limited=0,slip=0,pitchMoment=0,rollMoment=0;
      for(let i=0;i<n;i++){
        const f=feet[i];
        if (!f.normal) continue;
        const normal=f.normal*(1+center-f.bias);
        // Yalnız alıcı ayakları topla. Aktarılan yükü iki kez sayma.
        if(loop&&normal>f.normal)transferred+=normal-f.normal;
        const demand=Math.sqrt(f.tx*f.tx+f.ty*f.ty+f.tz*f.tz);
        const limit=(trial?coefficients[i]:mu)*normal;
        f.slip=demand>limit;
        const ratio=f.slip?limit/demand:1;
        const ax=normal*f.nx+ratio*f.tx, ay=normal*f.ny+ratio*f.ty, az=normal*f.nz+ratio*f.tz;
        const [lx,ly,lz]=local([ax,ay,az]);
        const load=torques(f.target.p,lx,ly,lz), asked=load.peak;
        const scale=run?limitModel.scale(load,f.caps):asked>torque?torque/asked:1;
        f.limited=scale<1;
        if(trial){f.slipSpeed=demand/walk.tangent;f.actualNormal=normal*scale;}
        if(motors)f.load={yaw:load.yaw*scale,hip:load.hip*scale,knee:load.knee*scale};
        f.fx=ax*scale;f.fy=ay*scale;f.fz=az*scale;f.peak=run?asked*scale:Math.min(asked,torque);
        fx+=f.fx;fy+=f.fy;fz+=f.fz;
        pitchMoment+=f.rx*f.fy-f.ry*f.fx;
        rollMoment+=cp*(f.ry*f.fz-f.rz*f.fy)+sp*(f.rz*f.fx-f.rx*f.fz);
        peak=Math.max(peak,f.peak);
        contacts++;
        if (f.limited) limited++;
        if (f.slip) slip++;
      }
      if(moving&&t>=transitionEnd){
        if(trial)trial.observe(t,tilt,contacts,measuring?loop.reading:null);
        minLoads=Math.min(minLoads,contacts);
        walkTilt=Math.max(walkTilt,tilt);
        if(supportAudit){
          const step=Math.min(cycles*3,Math.floor((t-transitionEnd+roundoff)/(C.period/3))+1);
          const mask=contacts<2?feet.reduce((m,f,i)=>f.normal?m|(1<<i):m,0):0;
          supportAudit.observe(t,contacts,mask,step,recovery.order[(step-1)%3]);
        }
      }
      // Önceki gözlemlerle oluşturulan hedef bir sonraki çözüm adımında uygulanır.
      if(predictor)predictor.observe(t,{x,y,z,vx,vy,vz,...loop.reading},feet);
      const observedCycle=predictor&&t>=transitionEnd?
        supportCycles[Math.min(cycles-1,Math.floor((t-transitionEnd+roundoff)/C.period))]:null;
      const supportChanged=!!observedCycle&&priorSupport!==contacts;
      if(observedCycle){
        observedCycle.minContacts=Math.min(observedCycle.minContacts??contacts,contacts);
        if(contacts<2&&firstLossTime===null)firstLossTime=t;
        priorSupport=contacts;
      }
      const drivePeak=motors&&motors.sample(feet);
      if(run){
        run.watch(t,contacts,kick);
        battery.sample(t,feet);
        if(battery.stop)stop=stop||battery.stop;
      }
      if(sensors)for(const f of feet)if(f.motor)intervalError=Math.max(intervalError,f.motor.error);
      const stageChanged=traction?.observe(t,feet);
      if(route&&stageChanged&&traction.released)route.release();
      const observedReplan=replanControl?.observe(t,body,feet);
      const observedClearance=clearanceControl?.observe(t,body,feet);
      const stepEvent=verifier?.observe(t,feet,traction,trial?.leg);
      if(progressAudit){
        progressAudit.observe(t,x,z,feet);
        if(replanned||t===transitionEnd||t===cycleEdge||t===endTime)
          progressAudit.boundary(t,x,z,verifier.history());
        if(stop||t===endTime)progressAudit.seal(t,x,z,verifier.history());
      }
      if(traverseAudit){
        traverseAudit.observe(t,x,feet);
        if(stop||t===endTime)traverseAudit.seal(t,!stop&&t===endTime);
      }
      const verifiedClearance=clearanceControl&&stepEvent;
      const lossChanged=drop&&lab.observe(t,feet,roundoff);
      const rescueChanged=rescue&&t>=transitionEnd&&rescue.observe(t,feet);
      // Uzun deneyde çözücü ve IMU aynı hızda çalışır. Basışın durağan
      // bölümünde yalnızca ekrana kaydedilen kare sayısını azalt.
      const dense=!run||t<=transitionEnd+3*C.period||((t-transitionEnd)%(C.period/3))<=recovery.swing+.01;
      const regular=stop || plannedReplan || observedReplan || plannedClearance || observedClearance || verifiedClearance || supportChanged || lossChanged || rescueChanged || kick || replanned || crossing || trial?.changed || stageChanged || estimated ||
        ((measuring||t===next)&&(dense||t-lastSaved>=.04-roundoff)) ||
        t===faultTime || t===detectTime || t===transitionEnd || t===cycleEdge || t===endTime;
      const electricalPeak=run&&(battery.minVoltageTime===t||battery.peakCurrentTime===t||run.minLimitTime===t);
      if (regular || electricalPeak || route?.nearestTime===t || drivePeak || y<low.y || y>high.y || clearance<near.clearance || clearance>far.clearance ||
          Math.abs(pitch)>Math.abs(pitchPeak.pitch) || Math.abs(roll)>Math.abs(rollPeak.roll) ||
          tilt>tiltPeak.tilt || fy>forcePeak.fy || peak>torquePeak.peak || adjustment>adjustPeak.adjustment ||
          (after&&(tilt>postTilt.tilt || fy>postForce.fy || peak>postTorque.peak || contacts<postMin.contacts))) {
        const legs=feet.map(f=>({
          ground:f.ground,adjustment:f.target.adjustment,saturated:f.target.saturated,
          fx:f.normal?f.fx:0,fy:f.normal?f.fy:0,fz:f.normal?f.fz:0,peak:f.normal?f.peak:0,
          slip:!!f.normal&&f.slip,limited:!!f.normal&&f.limited
        }));
        const frame={t,phase,x,y,z,vx,vy,vz,pitch,roll,pitchRate,rollRate,
          pitchMoment,rollMoment,clearance,tilt,adjustment,saturated,fx,fy,fz,peak,contacts,limited,slip,legs};
        if(battery)frame.battery=battery.frame();
        if(predictor)frame.predictive=predictor.frame();
        if(clearanceControl)frame.clearanceControl=clearanceControl.frame();
        if(replanControl)frame.replanControl=replanControl.frame();
        if(progressAudit)frame.progressAudit=progressAudit.frame();
        if(traverseAudit)frame.traverseAudit=traverseAudit.frame();
        if(run&&!regular)frame.regular=false;
        if(run){
          for(let i=0;i<n;i++)if(!feet[i].target.disabled)legs[i].caps={...feet[i].caps};
          if(battery.minVoltageTime===t)voltageLow=frame;
          if(battery.peakCurrentTime===t)currentHigh=frame;
          if(run.minLimitTime===t)weakest=frame;
        }
        if(trial){
          frame.resilience=trial.frame();
          frame.traction=traction.frame();
          frame.traction.actualMu=lab.mixed?null:actualMu;
          if(route)frame.route=route.frame();
          if(rescue)frame.rescue=rescue.frame();
          if(drop)frame.dropped=drop.applied;
          frame.underTwo=underTwo;
          for(let i=0;i<n;i++){
            legs[i].mu=coefficients[i];
            legs[i].slipSpeed=feet[i].normal?feet[i].slipSpeed:0;
            legs[i].normal=feet[i].normal?feet[i].actualNormal:0;
          }
        }
        if(loop){
          frame.imu=loop.reading;
          frame.control=control;
          frame.transfer=contacts>1&&control>0?transferred/normalSum:0;
        }
        if (fault) {
          if(arc4){
            frame.shiftX=offset?-offset.x*.001:0;
            frame.shiftZ=offset?-offset.z*.001:0;
          }
          for (let i=0;i<n;i++) {
            const {p,upMM,disabled}=feet[i].target;
            legs[i].disabled=!!disabled;
            if (after&&!disabled)
              legs[i].step={xMM:p.foot[0]-anchor[i],upMM,p:p.p,down:p.down};
            if(offset&&!disabled)legs[i].step.zMM=offset.z+(i===(failedLeg^1)?
              offset.singleInset??offset.inset??0:i%2!==failedLeg%2?offset.inset??0:0);
            if(feet[i].target.zMM!==undefined)legs[i].step.zMM=feet[i].target.zMM;
            if(moving)legs[i].trim=feet[i].trim;
          }
          if (after) {
            if (!lost) lost=frame;
            if (!postTilt||tilt>postTilt.tilt) postTilt=frame;
            if (!postForce||fy>postForce.fy) postForce=frame;
            if (!postTorque||peak>postTorque.peak) postTorque=frame;
            if (!postMin||contacts<postMin.contacts) postMin=frame;
          }
        }
        if(motors){
          motors.record(frame,feet);
          if(!powerPeak||frame.power>powerPeak.power)powerPeak=frame;
          if(!speedPeak||frame.speed>speedPeak.speed)speedPeak=frame;
          if(!errorPeak||frame.error>errorPeak.error)errorPeak=frame;
        }
        if(route?.nearestTime===t)closestPost=frame;
        if (regular){frames.push(frame);lastSaved=t}
        if (!low||y<low.y) low=frame;
        if (!high||y>high.y) high=frame;
        if (!near||clearance<near.clearance) near=frame;
        if (!far||clearance>far.clearance) far=frame;
        if (!pitchPeak||Math.abs(pitch)>Math.abs(pitchPeak.pitch)) pitchPeak=frame;
        if (!rollPeak||Math.abs(roll)>Math.abs(rollPeak.roll)) rollPeak=frame;
        if (!tiltPeak||tilt>tiltPeak.tilt) tiltPeak=frame;
        if (!forcePeak||fy>forcePeak.fy) forcePeak=frame;
        if (!torquePeak||peak>torquePeak.peak) torquePeak=frame;
        if (!adjustPeak||adjustment>adjustPeak.adjustment) adjustPeak=frame;
      }
      if (stop || t===endTime) break;
      if (t===next) next=++tick/400*C.period;
      if(t===cycleEdge)cycleEdge+=C.period;
      const event=!after?faultTime:!detected?detectTime:t<transitionEnd?transitionEnd:
        cycleEdge<endTime-roundoff?cycleEdge:endTime;
      // Aynı ana denk gelen olay ve örnek, yuvarlama yüzünden iki kareye bölünmesin.
      if (Math.abs(next-event)<=roundoff) next=event;
      let boundary=Math.min(next,event);
      if(drop&&!drop.applied&&drop.t<boundary-roundoff)boundary=drop.t;
      if(surfaceEvents[surfaceIndex]?.t<boundary-roundoff)boundary=surfaceEvents[surfaceIndex].t;
      if(trial&&trial.next<boundary-roundoff)boundary=trial.next;
      if(loop&&loop.next<boundary-roundoff)boundary=loop.next;
      let dt=Math.min(after?postDt:dtMax,1.55/(inverseMass*resistance),.16/Math.sqrt(1.9*stiffness*inverseMass),boundary-t);
      if ((after||loop) && boundary-t-dt<=roundoff) dt=boundary-t;
      if(battery)dt=battery.advance(dt,feet);
      if(trial&&t>=transitionEnd)trial.advance(dt,feet);
      if(moving&&t>=transitionEnd&&contacts<2)underTwo+=dt;
      if(supportAudit&&t>=transitionEnd) supportAudit.advance(dt,contacts);
      if(observedCycle){
        observedCycle.duration+=dt;
        if(contacts<2)observedCycle.underTwo+=dt;
      }
      verifier?.advance(dt);
      if(traction)traction.advance(dt,feet);
      if(drop)lab.advance(dt,feet);
      t=Math.min(boundary,t+dt);
      if(motors)motors.advance(dt);
      if(offset)for(const f of feet)f.trim=t-detectTime>=track+release?0:f.trim+dt*f.rate;
      if (after&&slip) postSlipTime+=dt;
      if (arc4&&after&&!contacts) {
        freeTime+=dt;
        if(moving&&t-dt>=transitionEnd-roundoff)walkFreeTime+=dt;
      }
      if (slip) slips+=dt;
      if (limited) limits+=dt;
      if (saturated) saturations+=dt;
      vx+=dt*fx/mass; vy+=dt*(fy/mass-gravity); vz+=dt*fz/mass;
      x+=dt*vx; y+=dt*vy; z+=dt*vz;
      pitchMomentum+=dt*pitchMoment;
      rollRate+=dt*(rollMoment+(iy-iz)*sr*cr*pitchRate*pitchRate)/ix;
      pitch+=dt*pitchMomentum/ip; roll+=dt*rollRate;
    }
    for (const f of [voltageLow,currentHigh,weakest,closestPost,low,high,near,far,pitchPeak,rollPeak,tiltPeak,forcePeak,torquePeak,adjustPeak,
        postTilt,postForce,postTorque,postMin,powerPeak,speedPeak,errorPeak])
      if (f&&!frames.includes(f)) frames.push(f);
    frames.sort((a,b)=>a.t-b.t);
    if(arc4)for(const f of frames){
      f.margin=null;
      if(f.t<faultTime||f.contacts!==3)continue;
      const legs=pose(n,C,f);
      for(const leg of legs)leg.down=f.legs[leg.i].fy>0;
      const {margin}=support.analyze(legs,[0,0]);
      if(margin!==null)f.margin=margin*.001;
    }
    const joined=moving&&frames.find(f=>f.t===transitionEnd);
    const strides=moving?(node?require('./tripod.js'):TAtripod).measure(
      frames,recovery.order,transitionEnd,C.period,cycles,f=>pose(n,C,f)):[];
    const measurements=verifier?.history();
    const confirmedSteps=measurements?.filter(m=>m.confirmed).length;
    const stepAudit=verifier?{confirmedSteps,skippedSteps:measurements.length-confirmedSteps,
      sampledSteps:strides.reduce((n,c)=>n+c.steps.length,0),steps:measurements}:null;
    // Tam çevrimler korunur. Öngörü deneyinde doğrulanmış adımlar görsel
    // karelerden değil doğrudan fizik olaylarından alınır. Önceki örneklemeli
    // sonuç denetim kaydında tutulur; fizik yörüngesi değişmez.
    if(verifier)for(const [i,c] of strides.entries())
      c.steps=measurements.filter(p=>p.confirmed&&Math.floor(p.step/3)===i).map(p=>p.leg);
    let clearanceSummary;
    if(clearanceControl){
      const plans=clearanceControl.summary(),byStep=new Map(plans.steps.map(p=>[p.step,p]));
      clearanceSummary={...plans,confirmedSteps,skippedSteps:stepAudit.skippedSteps,
        steps:measurements.map(p=>({...byStep.get(p.step),...p})),measurements};
    }
    let replanSummary;
    if(replanControl){
      const plans=replanControl.summary(),byStep=new Map(plans.steps.map(p=>[p.step,p]));
      replanSummary={...plans,confirmedSteps,skippedSteps:stepAudit.skippedSteps,
        steps:measurements.map(p=>({...byStep.get(p.step),...p})),measurements};
    }
    return {frames,summary:{distance:x,drift:z,minHeight:low.y,maxHeight:high.y,
      minHeightTime:low.t,maxHeightTime:high.t,minClearance:near.clearance,maxClearance:far.clearance,
      maxPitch:Math.abs(pitchPeak.pitch),maxRoll:Math.abs(rollPeak.roll),maxTilt:tiltPeak.tilt,tiltTime:tiltPeak.t,
      maxAdjustment:adjustPeak.adjustment,saturationTime:saturations,
      maxForce:forcePeak.fy,peakTime:forcePeak.t,maxTorque:torquePeak.peak,torqueTime:torquePeak.t,
      slipTime:slips,limitTime:limits,stop,
      ...(motors?{...motors.summary(),detectTime,powerTime:powerPeak.t,errorTime:errorPeak.t,
        initialDuty:C.duty,initialTravel:C.travel,initialLift:C.lift}:{}),
      ...(battery?{battery:battery.summary()}:{}),
      ...(run?run.finish(frames,strides,stop):{}),
      ...(predictor?{predictive:{...predictor.summary(),firstLossTime,supportHistory:supportCycles.filter(c=>c.minContacts!==null)}}:{}),
      ...(stepAudit?{stepAudit}:{}),
      ...(supportAudit?{supportLossAudit:supportAudit.finish()}:{}),
      ...(progressAudit?{progressAudit:progressAudit.finish()}:{}),
      ...(traverseAudit?{traverseAudit:traverseAudit.finish({allSteps:confirmedSteps===cycles*3,
        safeSupport:joined!=null&&minLoads>=2&&underTwo===0&&walkFreeTime===0})}:{}),
      ...(clearanceControl?{clearanceControl:clearanceSummary}:{}),
      ...(replanControl?{replanControl:replanSummary}:{}),
      ...(loop?{imu:loop.summary()}:{}),
      ...(trial?{resilience:trial.summary(),traction:{...traction.summary(),mixed:lab.mixed,
        surfaceEvents:surfaceEvents.slice(0,surfaceIndex)}}:{}),
      ...(drop?{drop}:{}),...(rescue?{rescue:rescue.summary()}:{}),
      ...(route?{route:route.summary(joined?motors.summary().energy-joined.energy:null,joined?x-joined.x:null,stop)}:{}),
      ...(stridePlan?{stridePlan}:{}),
      ...(arc4?{freeTime:lost?freeTime:null}:{}),
      ...(moving?{strides,stride:recovery.stride,lift:recovery.lift,swing:recovery.swing,crouch:recovery.crouch,
        walkDistance:joined?x-joined.x:null,walkTilt:joined?walkTilt:null,walkMinContacts:joined?minLoads:null,
        walkFreeTime:joined?walkFreeTime:null,walkUnderTwo:joined?underTwo:null}:{}),
      ...(fault?{faultTime,transitionEnd,order:recovery.order,recoveryDuty:recovery.duty,
        postDistance:lost?x-lost.x:null,postDrift:lost?z-lost.z:null,
        postTilt:postTilt?.tilt??null,postTiltTime:postTilt?.t??null,
        postTorque:postTorque?.peak??null,postMinContacts:postMin?.contacts??null,
        postPeakForce:postForce?.fy??null,postSlipTime:lost?postSlipTime:null}:{})}};
  }
  return {simulate,pose,defaults,createSupportAudit,createProgressAudit,createTraverseAudit};
})();
if (typeof module!=='undefined') module.exports=TArough;
