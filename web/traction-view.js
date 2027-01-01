// Ölçüler seçili kareye, hareket izinleri tamamlanan deneye aittir.
const TAtractionView=(()=>{
  'use strict';
  const panel=document.getElementById('ph-traction-view');
  const get=k=>panel.querySelector('.tv-'+k);
  const text=(k,v)=>{const el=get(k);if(el.textContent!==v)el.textContent=v};
  const steps=get('steps'),first=get('first'),bar=get('meter').firstElementChild;
  const legs=['Sol 1','Sağ 1','Sol 2','Sağ 2'];
  const phases={idle:'İlk adım bekleniyor',waiting:'Yük aktarılıyor',
    released:'Yatay hareket serbest',blocked:'Yatay hareket engellendi',stance:'Basış'};
  const decimal=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3});
  const num=v=>decimal.format(Math.abs(v)<.0005?0:v);
  let current,seek,selected;

  // Ölçüm yokken tahmin eğrisinde boşluk bırak. Olay düğmeleri
  // değerlendirme içindir. Denetleyici gerçek yüzeyi okumaz.
  function surface(run){
    const {frames,summary:s}=run,g=s.traction;
    get('surface').hidden=g.mixed||g.localControl||(!g.adaptive&&!g.surfaceEvents.length);
    text('support',s.walkUnderTwo==null?'Yürüyüş başlamadı':
      'İkiden az temas · '+num(1000*s.walkUnderTwo)+' ms');
    if(get('surface').hidden)return;
    const end=frames.at(-1).t||1;
    for(const [key,field] of [['actual','actualMu'],['sensed','estimate']]){
      let path='',prev=null;
      for(const f of frames){
        const value=f.traction[field];
        if(value===prev)continue;
        const x=1000*f.t/end;
        if(prev!==null)path+='H'+x;
        if(value!==null)path+=(prev===null?'M'+x+' ':'V')+(66-50*value);
        prev=value;
      }
      get(key).setAttribute('d',path+(prev===null?'':'H1000'));
    }
    const events=get('events');
    events.replaceChildren();
    for(const [i,{t,mu}] of g.surfaceEvents.entries()){
      const block=document.createElement('div');
      const jump=(at,label)=>{
        const button=document.createElement('button');
        button.className='ph-link';button.type='button';
        button.textContent=label;button.onclick=()=>seek(at);
        block.append(button);
      };
      jump(t,(i?'Dönüş':'Giriş')+' · μ '+num(mu)+' · '+num(t)+' s');
      const until=g.surfaceEvents[i+1]?.t??Infinity;
      const hit=g.updates.find(u=>u.t>=t&&u.t<until&&Math.abs(u.estimate-mu)<=.005);
      if(hit)jump(hit.t,'Doğrulama · +'+num(Math.round(1000*(hit.t-t)))+' ms');
      else block.append(g.adaptive?'Yeni değer doğrulanamadı.':'v0.11 ilk duruşu korur.');
      events.append(block);
    }
  }

  function setup({enabled,steps:list,firstEstimate}){
    selected=-1;
    first.hidden=!Number.isFinite(firstEstimate);
    first.onclick=first.hidden?null:()=>seek(firstEstimate);
    if(!first.hidden)text('first','İlk tahmine git · '+num(firstEstimate)+' s');
    steps.hidden=!enabled||!list.length;
    text('info',!enabled?'Yalnızca ölçüm · Yatay hareket için yük kontrolü kapalı.':
      steps.hidden?'Deney ilk adımdan önce durdu.':'Yatay hareket için bekleme süresi · Karar anına gitmek için adım seç.');
    steps.replaceChildren(...list.map(({leg,t,at,blockedAt},i)=>{
      // Deney bekleme sırasında durduysa izin reddedilmiş sayılmaz.
      const decision=at??blockedAt;
      const button=document.createElement('button'),value=document.createElement('b');
      button.type='button';
      button.disabled=decision==null;
      value.textContent=at!=null?num(Math.round((at-t)*1e4+1e-9)/10)+' ms':button.disabled?'Yarım':'İzin yok';
      if(at==null)value.className='tv-blocked';
      button.append((i+1)+' · '+legs[leg],value);
      const action=at!=null?'Yatay hareket izni · '+value.textContent:value.textContent;
      button.title=(i+1)+'. adım · '+legs[leg]+' · '+action+(button.disabled?'':' · '+num(decision)+' s');
      button.setAttribute('aria-label',button.title);
      if(!button.disabled)button.onclick=()=>seek(decision);
      return button;
    }));
    TAstepList.configure(steps);
  }

  function update(run,f,inspect){
    const s=run?.summary.traction,r=f?.traction;
    if(!s||!r){
      if(current){current=seek=null;panel.hidden=true}
      return;
    }
    seek=inspect;
    if(current!==run){
      current=run;
      text('kind',s.localControl?'En düşük tahmin':'Sürtünme tahmini');
      setup(s);
      surface(run);
      panel.hidden=false;
    }
    let i=s.steps.length-1;
    while(i>=0&&s.steps[i].t>f.t)i--;
    if(i!==selected){
      if(selected>=0)steps.children[selected].removeAttribute('aria-current');
      if(i>=0){
        steps.children[i].setAttribute('aria-current','step');
        TAstepList.reveal(steps,i);
      }
      selected=i;
    }
    const leg=legs[r.leg],share=leg&&Number.isFinite(r.share)?r.share:null;
    const phase=s.enabled?phases[r.stage]:'Ölçüm';
    text('stage',(leg?leg+' · ':'')+phase+' · '+num(f.t)+' s');
    get('stage').dataset.stage=r.stage;
    text('estimate',r.estimate==null?'—':num(r.estimate));
    text('lower','Alt sınır '+num(r.lower));
    if(!get('surface').hidden){
      text('ground','Kesikli · Gerçek μ '+num(r.actualMu));
      text('track','Düz · Tahmin '+(r.estimate==null?'—':num(r.estimate)));
      get('cursor').setAttribute('transform','translate('+(1000*f.t/(run.frames.at(-1).t||1))+' 0)');
      const decision=run.summary.resilience.decisions[f.resilience.step-1];
      text('response',decision?.gripCut?
        'Yeni ölçümle adım seçiminde '+decision.gripCut+' mm pay bırakıldı. Seçilen adım '+num(decision.stride)+' mm.':
        !s.adaptive?'Sabit yüzey tahmini tüm koşunun ölçümlerini birleştirir.':
        !run.summary.resilience.online?'Adım boyu sabit. Sürtünme ölçümü sürüyor.':
        'Yeni ölçüm doğrulandığında bir sonraki adım yeniden değerlendirilir.');
    }
    text('normal',leg&&r.normal!=null?num(r.normal)+' N':'—');
    text('clearance',leg&&r.clearance!=null?num(1000*r.clearance)+' mm':'—');
    text('share',share==null?'—':'%'+num(Math.round(1000*share)/10));
    bar.style.width=100*(share??0)+'%';
  }
  return {update};
})();
