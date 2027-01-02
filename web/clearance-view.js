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
  let current=null,reference=null,selected=-1,events=[];
  $('clearance').onchange=changeFault;
  $('replan').onchange=changeFault;
  function read(f){
    f.clearance=$('clearance').checked&&f.predictive&&f.shift;
    f.replan=$('replan').checked&&f.clearance;
  }
  function sync(f,eligible){
    if(!eligible)f.clearance=false;
    $('clearance').checked=eligible&&f.clearance;
    $('clearance').disabled=!eligible;
    if(!eligible||!f.clearance)f.replan=false;
    $('replan').checked=eligible&&f.clearance&&f.replan;
    $('replan').disabled=!eligible||!f.clearance;
    $('replan-note').textContent=$('replan').disabled?'Önce araziye uyarlanan salınımı aç.':'Tehlikeli destek geometrisinde gövde yük aktarımını ve salınım hedefini uyarlar.';
    $('clearance-note').textContent=eligible?
      'Gerçek ayak açıklığı ve arazi profilinden kalkış/iniş hedefini uyarlar.':
      'Öngörülü denge ve tork/menzil deneyini etkinleştirin.';
  }
  function compare(run,ref){
    const result=get('result');
    result.hidden=run.options.replan||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,clearance:!run.options.clearance}});
    const rp=get('replan-result');
    rp.hidden=!run.options.clearance||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,replan:!run.options.replan}});
    if(!rp.hidden){
      const [off,on]=run.options.replan?[ref.summary,run.summary]:[run.summary,ref.summary];
      text('rp-comparison','v0.18: '+line(off)+'. Yeniden planlama: '+line(on)+'.');
    }
    if(result.hidden)return;
    const [off,on]=run.options.clearance?[ref.summary,run.summary]:[run.summary,ref.summary];
    text('comparison','v0.17 hareketi: '+line(off)+'. Yeni plan: '+line(on)+'. Her iki adım sayısı fizik alt adımlarından doğrulandı.');
  }
  function setup(run){
    const {options:o,summary:s}=run,p=s.clearanceControl;
    const steps=count(s),target=o.cycles*3;
    const pass=steps===target&&s.walkMinContacts>=2&&s.walkUnderTwo===0&&!s.stop&&s.walkDistance>0;
    text('status',(o.clearance?'Planlama açık':'v0.17 hareketi')+' · '+(pass?'Hedef tamamlandı':s.stop?'Erken durdu':steps<target?'Eksik adım':s.walkMinContacts<2?'Destek kaybı ölçüldü':'İlerleme doğrulanmadı'));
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
    $('compare-replan').disabled=!o.clearance;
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
    const rpReasons={nominal:'Nominal hedef korundu',support:'Destek yükü yetersiz',forecast:'Yüksek kot farkı ve açıklık tahmini',
      measured:'Önceki gerçek ayak açıklığı',retry:'Önceki aynı ayak açıklığı yetersiz',terrain:'Yüksek engel ve açıklık tahmini',reach:'İleri hedef kısaltıldı',unavailable:'Ölçüm kullanılamıyor'};
    const pp=f.predictive;
    text('rp-reason',(r?(i+1)+'. adım · '+legName(4,r.leg)+' · '+(rpReasons[r.reason]??r.reason??'Plan korundu'):'')+
      (run.options.replan&&pp?.supportFactor>0?' · Ek destek kapısı %'+fmt(100*pp.supportFactor,0)+' · komut sınırı '+finite(pp.supportCapMM,'mm') : '') +
      (run.options.replan&&pp?.landingExtraCushion>0?' · Ek iniş yastıklaması %'+fmt(100*pp.landingExtraCushion,1):''));
  }
  return {read,sync,update};
}
