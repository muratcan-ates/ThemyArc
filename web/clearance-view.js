// Gerçek alt adım doğrulaması ve salınım planını aynı zaman çizelgesinde göster.
function createClearanceView(api){
  'use strict';
  const {$,legName,num,fmt,inspect,changeFault}=api;
  const panel=$('clearance-view'),get=k=>panel.querySelector('.cv-'+k);
  const text=(key,value)=>{get(key).textContent=value};
  const finite=(v,unit,places=2)=>Number.isFinite(v)?num(v,unit,places):'—';
  const sampleCount=s=>s.strides.reduce((n,c)=>n+c.steps.length,0);
  const count=s=>s.stepAudit?.confirmedSteps??sampleCount(s);
  const loss=s=>finite(s.walkUnderTwo==null?null:1000*s.walkUnderTwo,'ms',3);
  const distance=s=>finite(s.walkDistance==null?null:1000*s.walkDistance,'mm');
  const minGap=s=>{
    const gaps=s.stepAudit?.steps?.filter(s=>s.confirmed).map(s=>s.maxGapMM).filter(Number.isFinite)??[];
    return gaps.length?Math.min(...gaps):null;
  };
  const line=s=>count(s)+' adım · '+loss(s)+' destek kaybı · '+distance(s)+
    ' · doğrulanan adımlarda en küçük tepe açıklığı '+finite(minGap(s),'mm',3)+
    ' · '+finite(s.battery?.drawWh*3600,'J')+(s.stop?' · Erken durdu':'');
  const trStatus=v=>({waiting:'Ölçüm bekleniyor',unavailable:'Ölçüm yok',inapplicable:'Uygulanamaz',approach:'Tepeye yaklaşıyor',crest:'Tepe kanıtı var',holding:'Çıkış doğrulanıyor',traversed:'Geçiş doğrulandı'}[v]??'Geçiş doğrulanmadı');
  function drawTraverse(q){
    const host=get('tr-footrows');host.replaceChildren();
    if(!q?.applicable)return;
    const feet=q.feet??[],positions=feet.flatMap(f=>[f.lastLoadedXMM,f.maxLoadedXMM]).filter(Number.isFinite);
    const low=Math.min(0,...positions),high=Math.max(q.exitXMM??0,...positions)+10;
    const pct=v=>100*Math.max(0,Math.min(1,(v-low)/Math.max(1,high-low)))+'%';
    for(const foot of feet){
      const row=document.createElement('div'),label=document.createElement('div'),name=document.createElement('b'),values=document.createElement('span'),track=document.createElement('div');
      row.className='cv-tr-footrow';label.className='cv-tr-footlabel';track.className='cv-tr-track';track.setAttribute('aria-hidden','true');
      name.textContent=legName(4,foot.leg);values.textContent='Son '+finite(foot.lastLoadedXMM,'mm',1)+' · En ileri '+finite(foot.maxLoadedXMM,'mm',1);
      label.append(name,values);row.append(label,track);
      const marker=(v,cls)=>{if(!Number.isFinite(v))return;const node=document.createElement('i');node.className=cls;node.style.left=pct(v);track.append(node)};
      marker(q.crestXMM,'cv-tr-marker');marker(q.exitXMM,'cv-tr-marker exit');
      marker(foot.maxLoadedXMM,'cv-tr-dot farthest');marker(foot.lastLoadedXMM,'cv-tr-dot');
      host.append(row);
    }
  }
  let current=null,reference=null,selected=-1,events=[];
  $('clearance').onchange=changeFault;
  $('replan').onchange=changeFault;
  $('terrainPlan').onchange=changeFault;
  $('stabilityPlan').onchange=changeFault;
  $('mobilityPlan').onchange=changeFault;
  $('traversePlan').onchange=changeFault;
  function read(f){
    f.clearance=$('clearance').checked&&f.predictive&&f.shift;
    f.replan=$('replan').checked&&f.clearance;
    f.terrainPlan=$('terrainPlan').checked&&f.replan;
    f.stabilityPlan=$('stabilityPlan').checked&&f.terrainPlan;
    f.mobilityPlan=$('mobilityPlan').checked&&f.stabilityPlan;
    f.traversePlan=$('traversePlan').checked&&f.mobilityPlan;
  }
  function sync(f,eligible){
    if(!eligible)f.clearance=false;
    $('clearance').checked=eligible&&f.clearance;
    $('clearance').disabled=!eligible;
    if(!eligible||!f.clearance)f.replan=false;
    $('replan').checked=eligible&&f.clearance&&f.replan;
    $('replan').disabled=!eligible||!f.clearance;
    if(!eligible||!f.replan)f.terrainPlan=false;
    $('terrainPlan').checked=eligible&&f.replan&&f.terrainPlan;
    $('terrainPlan').disabled=!eligible||!f.replan;
    if(!eligible||!f.terrainPlan)f.stabilityPlan=false;
    $('stabilityPlan').checked=eligible&&f.terrainPlan&&f.stabilityPlan;
    $('stabilityPlan').disabled=!eligible||!f.terrainPlan;
    if(!eligible||!f.stabilityPlan)f.mobilityPlan=false;
    $('mobilityPlan').checked=eligible&&f.stabilityPlan&&f.mobilityPlan;
    $('mobilityPlan').disabled=!eligible||!f.stabilityPlan;
    if(!eligible||!f.mobilityPlan)f.traversePlan=false;
    $('traversePlan').checked=eligible&&f.mobilityPlan&&f.traversePlan;
    $('traversePlan').disabled=!eligible||!f.mobilityPlan;
    $('traversePlan-note').textContent=$('traversePlan').disabled?'Önce hareket uyarlamasını aç.':'Yüklü ayak konumu ve gerçek ilerlemeye göre ağırlık aktarımını ve ayak hedefini uyarlar.';
    $('mobilityPlan-note').textContent=$('mobilityPlan').disabled?'Önce iniş/kalkış dengelemesini aç.':'Yüksek tümsekte gerçek gövde ilerlemesini izler ve sınırlı hareket hedeflerini değerlendirir.';
    $('stabilityPlan-note').textContent=$('stabilityPlan').disabled?'Önce dengeli arazi yerleşimini aç.':'Yüksek dalgada iniş darbesini azaltır; yüksek tümsekte riskli ayağın kaldırma tepesini erkene alır.';
    $('terrainPlan-note').textContent=$('terrainPlan').disabled?'Önce yüksek engelde yeniden planlamayı aç.':'Yük aktarımı sınırını ve her ayağın araziye göre hedefini denetler.';
    $('replan-note').textContent=$('replan').disabled?'Önce araziye uyarlanan salınımı aç.':'Tehlikeli destek geometrisinde gövde yük aktarımını ve salınım hedefini uyarlar.';
    $('clearance-note').textContent=eligible?
      'Gerçek ayak açıklığı ve arazi profilinden kalkış/iniş hedefini uyarlar.':
      'Öngörülü denge ve tork/menzil deneyini etkinleştirin.';
  }
  function compare(run,ref){
    const result=get('result');
    result.hidden=run.options.replan||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,clearance:!run.options.clearance}});
    const rp=get('replan-result');
    rp.hidden=!!run.options.terrainPlan||!run.options.clearance||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,replan:!run.options.replan}});
    if(!rp.hidden){
      const [off,on]=run.options.replan?[ref.summary,run.summary]:[run.summary,ref.summary];
      text('rp-comparison','v0.18: '+line(off)+'. Yeniden planlama: '+line(on)+'.');
    }
    const tp=get('tp-result');
    tp.hidden=!!run.options.stabilityPlan||!run.options.replan||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,terrainPlan:!run.options.terrainPlan}});
    if(!tp.hidden){
      const [off,on]=run.options.terrainPlan?[ref.summary,run.summary]:[run.summary,ref.summary];
      const tilt=s=>finite(s.walkTilt==null?null:s.walkTilt*180/Math.PI,'°',3);
      text('tp-comparison','v0.19: '+line(off)+' · '+tilt(off)+' tepe eğimi. v0.20: '+line(on)+' · '+tilt(on)+' tepe eğimi.');
    }
    const sp=get('sp-result');
    sp.hidden=!!run.options.mobilityPlan||!run.options.terrainPlan||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,stabilityPlan:!run.options.stabilityPlan}});
    if(!sp.hidden){
      const [off,on]=run.options.stabilityPlan?[ref.summary,run.summary]:[run.summary,ref.summary];
      const tilt=s=>finite(s.walkTilt==null?null:s.walkTilt*180/Math.PI,'°',3);
      text('sp-comparison','v0.20: '+line(off)+' · '+tilt(off)+' tepe eğimi. v0.21: '+line(on)+' · '+tilt(on)+' tepe eğimi.');
    }
    const mp=get('mp-result');
    mp.hidden=!!run.options.traversePlan||!run.options.stabilityPlan||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,mobilityPlan:!run.options.mobilityPlan}});
    if(!mp.hidden){
      const [off,on]=run.options.mobilityPlan?[ref.summary,run.summary]:[run.summary,ref.summary];
      const progress=s=>finite(s.progressAudit?.lastThreeMeanMM,'mm',3)+' son çevrim ortalaması';
      text('mp-comparison','v0.21: '+line(off)+' · '+progress(off)+'. v0.22: '+line(on)+' · '+progress(on)+'. Fiziksel adım tamamlanması parkurun aşıldığını göstermez.');
    }
    const tr=get('tr-result');
    tr.hidden=!run.options.mobilityPlan||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,traversePlan:!run.options.traversePlan}});
    if(!tr.hidden){
      const [off,on]=run.options.traversePlan?[ref.summary,run.summary]:[run.summary,ref.summary];
      const proof=s=>s.traverseAudit?.applicable?'arka ayağın tepeye kalan mesafesi '+finite(s.traverseAudit.remainingRearMM,'mm',1)+' · '+trStatus(s.traverseAudit.status):'Geçiş ölçümü uygulanamaz';
      text('tr-comparison','v0.22: '+line(off)+' · '+proof(off)+'. v0.23: '+line(on)+' · '+proof(on)+'.');
    }
    if(result.hidden)return;
    const [off,on]=run.options.clearance?[ref.summary,run.summary]:[run.summary,ref.summary];
    text('comparison','v0.17 hareketi: '+line(off)+'. Yeni plan: '+line(on)+'. Her iki adım sayısı fizik alt adımlarından doğrulandı.');
  }
  function setup(run){
    const {options:o,summary:s}=run,p=s.clearanceControl;
    const steps=count(s),target=o.cycles*3;
    const pass=steps===target&&s.walkMinContacts>=2&&s.walkUnderTwo===0&&!s.stop&&s.walkDistance>0;
    text('status',(o.clearance?'Planlama açık':'v0.17 hareketi')+' · '+(pass?'Adım hedefi tamamlandı':s.stop?'Erken durdu':steps<target?'Eksik adım':s.walkMinContacts<2?'Destek kaybı ölçüldü':'İlerleme doğrulanmadı'));
    get('status').classList.toggle('warn',!pass);
    text('steps',steps+'/'+target);
    text('distance',distance(s)+' ileri · '+((s.stepAudit?.sampledSteps??steps)!==steps?'Seyrek kayıt: '+s.stepAudit.sampledSteps+' adım':'Fizik alt adımlarından doğrulandı'));
    text('loss',loss(s));
    text('min',s.walkMinContacts==null?'Yürüyüş yok':'En az '+s.walkMinContacts+' ayak yükte');
    text('adapted',p?.adjustedSteps??'—');
    text('detail-summary','Doğrulanan adımlarda en küçük tepe açıklığı '+finite(minGap(s),'mm',3));
    $('compare-clearance').disabled=!o.predictive||!!o.replan;
    $('compare-clearance').title=o.replan?'Önce yeniden planlamayı kapat.':'';
    get('replan').hidden=!o.clearance;
    $('compare-replan').disabled=!o.clearance||!!o.terrainPlan;
    $('compare-replan').title=o.terrainPlan?'Önce dengeli yerleşimi kapat.':'';
    get('terrain-plan').hidden=!o.replan;
    $('compare-terrain-plan').disabled=!o.replan||!!o.stabilityPlan;
    $('compare-terrain-plan').title=o.stabilityPlan?'Önce iniş dengelemesini kapat.':'';
    get('stability-plan').hidden=!o.terrainPlan;
    $('compare-stability-plan').disabled=!o.terrainPlan||!!o.mobilityPlan;
    $('compare-stability-plan').title=o.mobilityPlan?'Önce hareket uyarlamasını kapat.':'';
    $('compare-stability-plan').textContent=o.stabilityPlan?'v0.20 ile karşılaştır':'İniş dengelemesiyle karşılaştır';
    text('sp-status',o.stabilityPlan?'Etkin':'Kapalı');
    const audit=s.supportLossAudit;
    text('sp-events',audit?.count??'—');
    text('sp-longest',audit?finite(1000*audit.longest,'ms',3):'—');
    text('sp-free',audit?finite(1000*audit.totalFree,'ms',3):'—');
    text('sp-cushioned',o.stabilityPlan?(s.predictive?.stabilityCushionedSteps??0):'—');
    text('sp-retimed',o.stabilityPlan?(s.replanControl?.stabilityRetimedSteps??0):'—');
    const firstLoss=audit?.events?.[0],lossJump=get('sp-jump');
    lossJump.hidden=!firstLoss;lossJump.onclick=()=>inspect(firstLoss.start);
    get('mobility-plan').hidden=!o.stabilityPlan;
    $('compare-mobility-plan').disabled=!o.stabilityPlan||!!o.traversePlan;
    $('compare-mobility-plan').title=o.traversePlan?'Önce geçiş planını kapat.':'';
    $('compare-mobility-plan').textContent=o.mobilityPlan?'v0.21 ile karşılaştır':'Hareket uyarlamasıyla karşılaştır';
    const pa=s.progressAudit;
    text('mp-status',o.mobilityPlan?'Uyarlama etkin':'Yalnız ölçüm');
    text('mp-net',finite(pa?.netAdvanceMM,'mm',3));
    text('mp-recent',finite(pa?.lastThreeMeanMM,'mm',3)+(pa?.lastThreeCycles?(' · '+pa.lastThreeCycles+' çevrim'):''));
    const lastState=pa?.finalStall?'Son durum: duraklama':['unverified','partial','unavailable'].includes(pa?.finalStatus)||!pa?.completedCycles?'Son durum: belirsiz':'Son durum: duraklama yok';
    text('mp-stall',pa?pa.stalledCycles+' çevrim · '+lastState:'—');
    text('mp-cycles',pa?pa.verifiedCycles+'/'+o.cycles:'—');
    text('mp-adjusted',o.mobilityPlan?(s.route?.mobility?.wideSteps??0)+' · en büyük ofset '+finite(s.route?.mobility?.maxRearOffsetMM,'mm',1):'—');
    const rear=(pa?.rearContacts??[]).map(r=>finite(r.lastContactXMM,'mm',1)).join(' / ');
    text('mp-crest',rear?rear+' · tepe '+finite(pa?.ridgeCrestXMM,'mm',1):'—');
    const firstStall=pa?.events?.find(c=>c.type==='stall');
    const stallJump=get('mp-jump');stallJump.hidden=!firstStall;stallJump.onclick=()=>inspect(firstStall.t);
    const cycleRows=(pa?.cycleSamples??[]).map(c=>{
      const b=document.createElement('button'),d=document.createElement('small');
      b.type='button';b.classList.toggle('warn',!!c.stalled||c.confirmedSteps!==3||!c.complete);
      b.append(String(c.cycle));d.textContent=finite(c.advanceMM,'mm',1);b.append(d);
      b.title=c.cycle+'. çevrim · '+finite(c.advanceMM,'mm',3)+' net · '+c.confirmedSteps+'/3 adım'+(c.stalled?' · Duraklama':'');
      b.setAttribute('aria-label',b.title);b.onclick=()=>inspect(c.end);return b;
    });
    get('mp-history').replaceChildren(...cycleRows);
    get('mp-details').hidden=!cycleRows.length;
    text('mp-note','Gerçek dünya X konumu ölçülür. Yalnız açık, yüksek tümsekte tek sağlam arka ayak için uygun yokuş/ilerleme geometrisinde X hedefi genişletilebilir. Adım hedefi tümseğin aşıldığını göstermez.');
    get('traverse-plan').hidden=!o.mobilityPlan;
    $('compare-traverse-plan').disabled=!o.mobilityPlan;
    $('compare-traverse-plan').textContent=o.traversePlan?'v0.22 ile karşılaştır':'Geçiş planıyla karşılaştır';
    const ta=s.traverseAudit;
    text('tr-status',o.traversePlan?'Geçiş planı etkin':'Yalnız ölçüm');
    text('tr-crest',ta?.applicable?(ta.allRearCrestReached?'Yüklü temas doğrulandı':finite(ta.remainingRearMM,'mm',1)+' kaldı'):'—');
    const exitCount=ta?.feet?.filter(p=>Number.isFinite(p.lastLoadedXMM)&&p.lastLoadedXMM>=ta.exitXMM).length??0;
    text('tr-exit',ta?.applicable?exitCount+'/'+ta.feet.length+' ayak':'—');
    text('tr-body',ta?.applicable?finite(ta.bodyLastXMM,'mm',1)+' · çıkışa '+finite(ta.remainingBodyMM,'mm',1):'—');
    text('tr-result-status',ta?.safeFullTraversal?target+' adım / destek / geçiş doğrulandı':ta?.status==='traversed'?'Geçiş var · güvenli tam koşu değil':ta?trStatus(ta.status):'—');
    text('tr-plans',o.traversePlan?s.route?.traverse?.adjustedPlans??0:'—');
    text('tr-shift',o.traversePlan?finite(s.predictive?.maxTraverseShiftMM,'mm',2):'—');
    text('tr-note',ta?.applicable?'Tepe '+finite(ta.crestXMM,'mm',1)+' (kahverengi) · %5 iniş sınırı '+finite(ta.exitXMM,'mm',1)+' (yeşil). İçi boş işaret en ileri, dolu işaret son yüklü ayak konumu.':'Bu arazi veya başlangıç konumu için tek tümsek geçiş ölçümü uygulanamaz.');
    drawTraverse(ta);
    const bestRear=ta?.feet?.filter(f=>f.leg>=2&&Number.isFinite(f.maxLoadedAt)).sort((a,b)=>a.maxLoadedXMM-b.maxLoadedXMM)[0];
    const jumpAt=ta?.confirmedExitAt??ta?.firstAllCrestAt??bestRear?.maxLoadedAt;
    const trJump=get('tr-jump');trJump.hidden=!Number.isFinite(jumpAt);trJump.textContent=ta?.confirmedExitAt!=null?'Çıkış kanıtına git':ta?.firstAllCrestAt!=null?'Tepe kanıtına git':'Arka ayak ölçümüne git';
    trJump.onclick=()=>inspect(jumpAt);
    $('compare-terrain-plan').textContent=o.terrainPlan?'v0.19 ile karşılaştır':'Dengeli yerleşimle karşılaştır';
    text('tp-status',o.terrainPlan?'Etkin':'Kapalı');
    text('tp-tilt',finite(s.walkTilt==null?null:s.walkTilt*180/Math.PI,'°',3));
    const elapsed=run.frames.at(-1)?.t-s.transitionEnd;
    text('tp-speed',elapsed>0&&s.walkDistance!=null?finite(1000*s.walkDistance/elapsed,'mm/s',3):'—');
    text('tp-limited',o.terrainPlan?(s.predictive?.terrainTransferLimitedSteps??0):'—');
    $('compare-replan').textContent=o.replan?'v0.18 ile karşılaştır':'Yeniden planlamayla karşılaştır';
    text('rp-status',o.replan?'Etkin':'Kapalı');
    text('rp-shift',finite(s.predictive?.maxShiftMM,'mm',3));
    text('rp-count',o.replan?(s.replanControl?.adjustedSteps??0)+' / '+(s.predictive?.supportSteps??0)+' / '+(s.predictive?.landingSupportSteps??0):'—');
    $('compare-clearance').textContent=o.clearance?'v0.17 hareketiyle karşılaştır':'Uyarlanan planla karşılaştır';
    events=o.clearance?(p?.steps??[]):(s.stepAudit?.steps??[]);
    selected=-1;
    get('detail').hidden=!events.length;
    get('history').hidden=!events.length;
    const first=events.find(e=>(e.boostMM??0)>1e-6);
    get('jump').hidden=!first;get('jump').onclick=()=>inspect(first.t);
    const rows=events.map((e,i)=>{
      const b=document.createElement('button'),d=document.createElement('small');
      b.type='button';b.classList.toggle('warn',!e.confirmed);
      b.append(String(i+1));d.textContent=finite(e.maxGapMM,'mm',2);b.append(d);
      b.title=(i+1)+'. adım · '+legName(4,e.leg)+' · '+(e.confirmed?'Doğrulandı':'Doğrulanmadı')+' · Tepe açıklığı '+finite(e.maxGapMM,'mm',3);
      b.setAttribute('aria-label',b.title);b.onclick=()=>inspect(e.maxGapAt??e.t);
      return b;
    });
    get('events').replaceChildren(...rows);
  }
  const oPlan=run=>!!run.options.terrainPlan;
  const placement=run=>oPlan(run)&&run.options.route==='clear'&&run.options.avoid&&run.options.roughness>=23&&['ridge','cross'].includes(run.options.terrain);
  function update(run,f,ref){
    if(!run?.options.predictive){panel.hidden=true;current=null;reference=null;return}
    if(current!==run){current=run;reference=null;panel.hidden=false;setup(run)}
    if(reference!==ref||!ref){reference=ref;compare(run,ref)}
    if(!f||!events.length)return;
    const i=events.findLastIndex(e=>e.t<=f.t+1e-9),e=events[i];
    if(selected!==i){
      const buttons=get('events').children;
      if(selected>=0)buttons[selected]?.removeAttribute('aria-current');
      selected=i;
      if(i>=0)buttons[i]?.setAttribute('aria-current','step');
      text('history-label',e?(i+1)+'. adım · '+legName(4,e.leg):'Geçiş evresi');
    }
    text('time',num(f.t,'s',3));
    const reasons={support:'Destek yükü yetersiz; ek kaldırma verilmedi',nominal:'Nominal salınım korundu',
      measured:'Önceki adımın ölçülen ayrılması',forecast:'Arazi ve gövde tahmini',unavailable:'Geçerli ölçüm yok; nominal salınım korundu'};
    text('reason',e?legName(4,e.leg)+' · '+(reasons[e.reason]??'Önceki hareketin fiziksel doğrulaması'):'Henüz adım planı yok.');
    text('base',finite(e?.baseLiftMM,'mm'));
    text('lift',finite(e?.boostMM,'mm'));
    text('terrain',finite(e?.reliefMM,'mm')+' / '+finite(e?.maxGapMM,'mm',3)+' ölçülen tepe');
    text('plan',!e?'—':e.confirmed?'Doğrulandı':'Doğrulanmadı');
    const r=run.summary.replanControl?.steps?.[i];
    text('rp-stride',Number.isFinite(r?.baseStrideMM)?finite(r.baseStrideMM,'mm')+' → '+finite(r.strideMM,'mm'):'—');
    text('rp-peak',Number.isFinite(r?.basePeak)?'%'+fmt(100*r.basePeak,1)+' → %'+fmt(100*r.peak,1):'—');
    const rpReasons={stability:'Öngörülen açıklık düşük; ek erken tepe',nominal:'Nominal hedef korundu',support:'Destek yükü yetersiz',forecast:'Yüksek kot farkı ve açıklık tahmini',
      measured:'Önceki gerçek ayak açıklığı',retry:'Önceki aynı ayak açıklığı yetersiz',terrain:'Yüksek engel ve açıklık tahmini',reach:'İleri hedef kısaltıldı',unavailable:'Ölçüm kullanılamıyor'};
    const progress=f.progressAudit,progressStatus={waiting:'Başlangıç',moving:'İlerliyor',slow:'Yavaş',stalled:'Duraklama',recovering:'Toparlanma',partial:'Kısmi çevrim',unverified:'Adım kanıtı eksik',unavailable:'Ölçüm yok'};
    text('mp-live',progress?(progress.cycle?'Son ölçülen çevrim '+progress.cycle+' · '+finite(progress.lastCycleAdvanceMM,'mm',3)+' · ':'')+(progressStatus[progress.status]??'Ölçüm bekleniyor'):'');
    const trf=f.traverseAudit;
    text('tr-live',trf?.bodyXMM!=null?'Seçili an · '+trStatus(trf.status)+' · gövde X '+finite(trf.bodyXMM,'mm',1)+' · çıkış bekleme '+finite(trf.holdSec,'s',2):'');
    const pp=f.predictive;
    if(run.options.traversePlan&&Number.isFinite(pp?.traverseCorrectionX))text('tr-live',get('tr-live').textContent+' · Ek ağırlık hedefi '+finite(pp.traverseCorrectionX,'mm',2));
    const lossEvent=run.summary.supportLossAudit?.events.find(e=>f.t>=e.start&&f.t<e.end);
    text('sp-note',lossEvent?(lossEvent.step+'. adım · en az '+lossEvent.minContacts+' temas · '+finite(1000*lossEvent.duration,'ms',3)):
      run.options.stabilityPlan?'Seçili karede ek yumuşatma: %'+fmt(100*(pp?.stabilityCushion??0),1)+(r?.reason==='stability'?' · Ek erken tepe: '+fmt(100*r.peakAdvance,1)+' yüzde puan':''):'Destek kesintileri gerçek fizik alt adımlarından ölçülür.');
    const fp=run.summary.route?.plans?.[i];
    if(fp?.mobilityEligible)text('mp-live',get('mp-live').textContent+' · Seçili plan: '+finite(fp.mobilityAdvanceMM,'mm',3)+' aynı faz ilerlemesi · X sınırı '+finite(fp.mobilityXLimitMM,'mm',1)+(fp.mobilityAdjusted?' · Genişletildi':''));
    text('tp-foothold',placement(run)&&fp?finite(fp.xOffsetMM??0,'mm')+' / '+finite(fp.side??0,'mm'):'—');
    text('tp-note',placement(run)&&fp?legName(4,fp.leg)+' · '+(fp.terrainCandidateCount??0)+' arazi adayı'+(fp.blocked?' · Yol kapalı':''):
      oPlan(run)&&!placement(run)?'X/Z arazi taraması yalnız açık, en az 23 mm enine veya çapraz sırt parkurunda etkin; mevcut basış planı korunuyor.':'');
    text('rp-reason',(r?(i+1)+'. adım · '+legName(4,r.leg)+' · '+(rpReasons[r.reason]??r.reason??'Plan korundu'):'')+
      (run.options.replan&&pp?.supportFactor>0?' · Ek destek kapısı %'+fmt(100*pp.supportFactor,0)+' · komut sınırı '+finite(pp.supportCapMM,'mm') : '') +
      (run.options.replan&&pp?.landingExtraCushion>0?' · Ek iniş yastıklaması %'+fmt(100*pp.landingExtraCushion,1):''));
  }
  return {read,sync,update};
}
