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
  function read(f){f.clearance=$('clearance').checked&&f.predictive&&f.shift}
  function sync(f,eligible){
    if(!eligible)f.clearance=false;
    $('clearance').checked=eligible&&f.clearance;
    $('clearance').disabled=!eligible;
    $('clearance-note').textContent=eligible?
      'Gerçek ayak açıklığı ve arazi profilinden kalkış/iniş hedefini uyarlar.':
      'Öngörülü denge ve tork/menzil deneyini etkinleştirin.';
  }
  function compare(run,ref){
    const result=get('result');
    result.hidden=!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,clearance:!run.options.clearance}});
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
    $('compare-clearance').disabled=!o.predictive;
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
  }
  return {read,sync,update};
}
