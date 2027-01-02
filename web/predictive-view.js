// ARC-4 • Öngörü ve gerçekleşen destekleri aynı kayıt üzerinden göster.
function createPredictiveView(api){
  'use strict';
  const {$,legName,num,fmt,inspect,changeFault}=api;
  const panel=$('predictive-view'),get=k=>panel.querySelector('.pv-'+k);
  const text=(key,value)=>{get(key).textContent=value};
  const finite=(v,unit,places=2)=>Number.isFinite(v)?num(v,unit,places):'—';
  const total=s=>s.strides.reduce((a,c)=>a+c.steps.length,0);
  const loss=s=>finite(s.walkUnderTwo==null?null:1000*s.walkUnderTwo,'ms',3);
  let current=null,reference=null,selected=-1;
  $('predictive').onchange=changeFault;
  function read(f){f.predictive=$('predictive').checked}
  function sync(f,endurance){
    $('predictive').checked=f.predictive;
    $('predictive').disabled=!endurance||!f.shift;
    $('predictive-note').textContent=f.shift?
      'Gövdeyi planlanan adımın iki destek ayağına yönlendirir. Yalnız tork ve menzil deneyinde kullanılır.':
      'Öngörülü denge için ağırlık merkezi kaydırma etkin olmalı.';
  }
  function compare(run,ref){
    const result=get('result');
    result.hidden=run.options.clearance||!ref||ref.id!==JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...run.options,predictive:!run.options.predictive}});
    if(result.hidden)return;
    const [off,on]=run.options.predictive?[ref.summary,run.summary]:[run.summary,ref.summary];
    const line=r=>total(r)+' adım · '+loss(r)+' destek kaybı · '+
      finite(r.walkDistance==null?null:1000*r.walkDistance,'mm')+' · '+finite(r.battery?.drawWh*3600,'J')+
      (r.stop?' · Erken durdu':'');
    text('compare','Kapalı: '+line(off)+'. Açık: '+line(on)+'.');
  }
  function setup(run){
    const {summary:s,options:o,frames,end}=run,p=s.predictive;
    const steps=total(s),target=o.cycles*3;
    const passed=steps===target&&s.strides.every(c=>c.distance>0)&&s.walkMinContacts>=2&&s.walkUnderTwo===0&&!s.stop;
    const status=get('status');
    status.textContent=(o.predictive?'Öngörü açık':'Öngörü kapalı')+' · '+(passed?'Destek kaybı yok':
      s.stop?'Erken durdu':s.walkMinContacts==null?'Yürüyüş başlamadı':s.walkMinContacts<2?'Destek kaybı ölçüldü':steps<target?'Eksik adım':'Net ilerleme doğrulanmadı');
    status.classList.toggle('warn',!passed);
    text('steps',steps+'/'+target);
    text('distance',finite(s.walkDistance==null?null:1000*s.walkDistance,'mm')+' ileri ilerleme');
    text('loss',loss(s));text('min',s.walkMinContacts==null?'Yürüyüş yok':'En az '+s.walkMinContacts+' ayak yükte');
    text('shift',finite(p?.maxShiftMM,'mm',2));
    text('interventions',p?.correctedSteps!=null?p.correctedSteps+' adımda ek kaydırma · '+p.softenedSteps+' yumuşatılan iniş':
      'Öngörü hesabı kapalı');
    $('compare-predictive').disabled=!o.shift||!!o.clearance;
    $('compare-predictive').title=o.clearance?'Önce araziye uyarlanan adım planlamasını kapatın.':'';
    $('compare-predictive').textContent=o.predictive?'Öngörü kapalıyken karşılaştır':'Öngörü açıkken karşılaştır';
    get('monitor').hidden=!p;
    const low=p?.minPredictedTime;
    get('jump').hidden=!Number.isFinite(low);get('jump').onclick=()=>inspect(low);
    const first=p?.firstLossTime??frames.find(f=>f.t>=s.transitionEnd&&f.contacts<2)?.t;
    text('first-loss',p?'İlk destek kaybına git':'Kayıttaki destek kaybına git');
    get('first-loss').hidden=!Number.isFinite(first);get('first-loss').onclick=()=>inspect(first);
    const h=p?.supportHistory??[];
    get('cycle-box').hidden=!h.length;
    const rows=h.map((c,i)=>{
      const b=document.createElement('button'),d=document.createElement('small');
      const incomplete=c.duration<run.C.period-1e-6;
      b.type='button';b.classList.toggle('warn',incomplete||c.minContacts<2);
      b.append(String(i+1));d.textContent=c.minContacts==null?'—':String(c.minContacts);b.append(d);
      b.title=(i+1)+'. çevrim · en az '+(c.minContacts??'—')+' destek · '+num(c.underTwo*1000,'ms',3)+
        (incomplete?' · kısmi çevrim':'');
      b.setAttribute('aria-label',b.title);b.onclick=()=>inspect(c.t);return b;
    });
    get('cycles').replaceChildren(...rows);selected=-1;
    if(p){
      const max=Math.max(p.maxShiftMM||0,1),bins=new Float64Array(601);
      for(const f of frames){
        const j=end?Math.round(600*f.t/end):0,q=f.predictive;
        if(q)bins[j]=Math.max(bins[j],Math.hypot(q.correctionX??0,q.correctionZ??0));
      }
      const path=Array.from(bins,(v,i)=>i+' '+(73-70*v/max).toFixed(2)).join('L');
      get('path').setAttribute('d','M'+path);text('peak',finite(p.maxShiftMM,'mm',2)+' tepe');
      get('graph').setAttribute('aria-label','Ek ağırlık kaydırma zaman grafiği. En büyük kaydırma '+finite(p.maxShiftMM,'mm',2));
    }
  }
  function update(run,f,ref){
    if(!run?.options.endurance){panel.hidden=true;current=null;reference=null;return}
    if(current!==run){
      current=run;reference=null;panel.hidden=false;setup(run);
    }
    if(reference!==ref||!ref){
      reference=ref;compare(run,ref);
    }
    const p=f.predictive;
    if(!p)return;
    const at=run.end?600*f.t/run.end:0;
    get('cursor').setAttribute('x1',at);get('cursor').setAttribute('x2',at);
    text('time',num(f.t,'s',3)+' / '+num(run.end,'s',3));
    text('actual',f.contacts+' ayak yükte');
    text('risk',p.predictedMinLoad==null?'Öngörü penceresi dışında':
      p.correcting?'Kaydırma etkin':p.risk?'Yük rezervi düşük · '+(p.geometryFactor===0?'Geometri sınırlıyor':'İzleniyor'):
      'Öngörülenen destek yeterli');
    text('anchors',p.nextLeg==null?'Arıza sonrası plan bekleniyor.':
      'Hareket '+legName(4,p.nextLeg)+' · Destekler '+(p.anchors??[]).map(i=>legName(4,i)).join(' ve ')+
      (p.predictedMinLoad!=null?' · Geometri çarpanı %'+fmt(100*p.geometryFactor,0):''));
    text('forecast',finite(p.predictedMinLoad,'N',3));
    text('next',p.secondsToSwing==null?'—':p.secondsToSwing>=0?num(p.secondsToSwing,'s',3)+' sonra':
      num(-p.secondsToSwing,'s',3)+' geçti');
    text('measured',p.anchors?.length===2?finite(Math.min(...p.anchors.map(i=>f.legs[i].normal)),'N',3):'—');
    text('lift',p.liftFactor==null?'—':'%'+fmt(p.liftFactor*100,1));
    text('x',finite(p.correctionX,'mm',2));text('z',finite(p.correctionZ,'mm',2));
    const h=run.summary.predictive?.supportHistory??[];
    const i=h.findLastIndex(c=>c.t<=f.t);
    if(selected!==i){
      const buttons=get('cycles').children;
      if(selected>=0)buttons[selected]?.removeAttribute('aria-current');
      selected=i;if(i>=0)buttons[i]?.setAttribute('aria-current','step');
      text('cycle-label',i>=0?(i+1)+'. çevrim · '+num(h[i].underTwo*1000,'ms',3)+' kayıp':'Geçiş evresi');
    }
  }
  return {read,sync,update};
}
