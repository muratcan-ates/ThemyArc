// ARC-4 • Deney ayarları ve seçili karenin ayak başına telemetrisi.
function createContactView(api){
  'use strict';
  const {$,txt,legName,num,fmt,inspect,changeFault}=api;
  const names=Array.from({length:4},(_,i)=>legName(4,i));
  const panel=$('contact-view'),get=k=>panel.querySelector('.cv-'+k);
  for(const key of ['dropLeg','surfaceLeg']){
    if(key==='surfaceLeg')$(key).add(new Option('Tüm ayaklar',''));
    names.forEach((name,i)=>$(key).add(new Option(name,i)));
  }
  const cards=names.map((name,i)=>{
    const id='ph-mu-leg-'+i;
    $('coefficients').insertAdjacentHTML('beforeend','<label class="t-slider" for="'+id+'"><span class="t-row">'+
      name+'<output for="'+id+'"></output></span><input type="range" id="'+id+'" min="0" max="1.2" step="0.01"></label>');
    $('mu-leg-'+i).oninput=changeFault;
    const card=document.createElement('div');
    card.className='cv-card';
    card.innerHTML='<strong>'+name+'</strong><span class="cv-load"></span><span class="cv-bar" aria-hidden="true"><i></i></span>'+
      '<span class="cv-real"></span><span class="cv-grip"></span>';
    get('feet').append(card);
    return {card,load:card.querySelector('.cv-load'),bar:card.querySelector('i'),
      actual:card.querySelector('.cv-real'),estimate:card.querySelector('.cv-grip')};
  });
  for(const k of ['independent','localControl','autoRescue','surfaceLeg','dropLeg'])$(k).onchange=changeFault;
  for(const k of ['dropMM','dropPct'])$(k).oninput=changeFault;
  function read(f){
    for(const k of ['independent','localControl','autoRescue'])f[k]=$(k).checked;
    for(const k of ['dropLeg','dropMM','dropPct'])f[k]=+$(k).value;
    f.surfaceLeg=$('surfaceLeg').value;
    f.footMu=names.map((_,i)=>+$('mu-leg-'+i).value);
  }
  function sync(f,opts,start,period,trial){
    const available=trial&&f.traction&&f.adaptive;
    const mixed=available&&f.independent;
    $('local-settings').hidden=!available;
    for(const k of ['independent','localControl','autoRescue'])$(k).checked=f[k];
    $('coefficients').hidden=!mixed;
    $('rescue-settings').hidden=!f.localControl;
    $('compare-adaptive').hidden=available&&(f.localControl||mixed||f.dropMM>0||f.surfaceLeg!=='');
    $('compare-local').textContent=f.localControl?'v0.12 ile karşılaştır':'v0.13 ile karşılaştır';
    $('compare-rescue').hidden=!f.dropMM;
    $('compare-rescue').textContent=f.autoRescue?'Kurtarma kapalıyken dene':'Kurtarma açıkken dene';
    $('slippery').hidden=mixed;
    $('mu').disabled=mixed;
    $('patch-foot').hidden=!available||f.patch==='';
    if(f.dropLeg===f.failedLeg)f.dropLeg=f.failedLeg^3;
    if(+f.surfaceLeg===f.failedLeg)f.surfaceLeg='';
    for(const key of ['dropLeg','surfaceLeg']){
      for(const op of $(key).options)op.disabled=op.value!==''&&+op.value===f.failedLeg;
      $(key).value=f[key];
    }
    names.forEach((name,i)=>{
      const input=$('mu-leg-'+i);
      input.value=f.footMu[i];
      input.closest('label').querySelector('output').textContent=fmt(f.footMu[i]);
      input.setAttribute('aria-valuetext',fmt(f.footMu[i]));
    });
    $('dropMM').value=f.dropMM;
    $('dropPct').value=f.dropPct;
    $('dropPct').disabled=$('dropLeg').disabled=!f.dropMM;
    if(!available)return;
    txt('drop-value',f.dropMM?num(f.dropMM,'mm'):'Kapalı');
    txt('drop-time','%'+f.dropPct);
    txt('drop-note',f.dropMM?num(start+period*f.dropPct/100,'s',3)+' anında '+names[f.dropLeg]+
      ' altındaki yüzey alçalır. Kurtarma için ayağın yük taşırken teması kaybetmesi ve iki desteğin kalması gerekir.':
      'Temas kaybını denemek için düşüşü artır.');
    if(mixed||f.surfaceLeg!==''){
      const target=f.surfaceLeg===''?'Tüm ayaklar':names[+f.surfaceLeg];
      txt('patch-note',!f.patch?'Seçilen katsayılar koşu boyunca sabit kalır.':
        target+' · '+num(start+.5*period,'s')+' anında μ '+fmt(+f.patch)+
        (f.cycles>1?', '+num(start+1.5*period,'s')+' anında ilk değerlere dönüş.':'.'));
    }
  }
  let current=null,jumps=[];
  function setup(run){
    const {drop:d,rescue,traction:g}=run.summary;
    const e=rescue?.events[0];
    jumps=[];
    const jump=(t,label,detail)=>{
      if(t==null)return;
      const b=document.createElement('button'),a=document.createElement('strong');
      b.type='button';a.textContent=detail||num(t,'s',3);
      b.append(label,a);b.onclick=()=>inspect(t);
      jumps.push({b,t});
    };
    for(const event of g.surfaceEvents)jump(event.t,'Yüzey değişti');
    if(d?.applied){
      jump(d.t,d.lost?'Temas kaybı':'Yüzey alçaldı');
      jump(e?.detectedAt,'Arama başladı');
      jump(d.touchAt,'İlk yük');
      jump(d.restoredAt,'Yük doğrulandı');
      jump(e?.failedAt,'Süre doldu');
    }
    jumps.sort((a,b)=>a.t-b.t);
    get('jumps').replaceChildren(...jumps.map(o=>o.b));
    get('result').textContent=d?.restoredAt!=null?'Yükün doğrulanması · '+num(1000*(d.restoredAt-d.t),'ms'):
      d?.lost?'Yük doğrulanamadı':d?.applied?'Yüklü ayakta kayıp yok':d?'Deney düşüşten önce durdu':'Düşüş kapalı';
    const mode=!g.localControl?'v0.12 ortak sürtünme tahmini kullanıyor. Kurtarma kapalı.':
      rescue?'Kurtarma açık.':'Kurtarma kapalı.';
    get('info').textContent=mode+(d?.lost?' '+names[d.leg]+' için en az 0,5 N yükün kesintisiz 20 ms sürmesi gerekir.':'')+
      (d?.lost&&rescue&&!e?' Arama için gerekli destek veya zaman koşulu sağlanmadı.':'');
  }
  function update(run,f){
    const g=run?.summary.traction;
    if(!g||(!g.localControl&&!g.mixed&&!run.summary.drop)){current=null;panel.hidden=true;return}
    if(current!==run){current=run;setup(run);panel.hidden=false}
    const r=f.rescue,stage=r?.stage??'off',sensor=f.traction.perFoot;
    const state={idle:'İzleniyor',off:'Kurtarma kapalı',searching:'Kurtarma adımı',landed:'Yük doğrulandı',failed:'Kurtarma süresi doldu'};
    get('state').dataset.phase=stage;
    get('state').textContent=(r?.leg!=null?names[r.leg]+' · ':'')+state[stage]+' · '+num(f.t,'s',3);
    cards.forEach(({card,load,actual,estimate,bar},i)=>{
      const l=f.legs[i],m=sensor?.[i];
      card.dataset.active=l.disabled?'disabled':r?.leg===i?stage:'';
      load.textContent=l.disabled?'Devre dışı':num(l.normal,'N');
      bar.style.width=Math.min(l.normal*10,100)+'%';
      actual.textContent='Yüzey μ '+fmt(l.mu);
      estimate.textContent=l.disabled?'Yük yok':!sensor?'Ortak tahmin':m.estimate==null?
        'Alt sınır '+fmt(m.lower):'Tahmin '+fmt(m.estimate);
    });
    get('command').textContent=r?.leg!=null?'İleri '+num(r.x,'mm')+' · Aşağı '+num(r.crouch-r.y,'mm'):
      'Ayak yükü · Çubuk ölçeği 10 N';
    const step=f.resilience.step,plan=g.steps[step-1];
    const err=num(f.error/TAmodel.D,'°',3);
    get('motor').textContent=(plan?'Adım '+step+' · '+names[plan.leg]+' · Kaldırma tepesi '+
      num(plan.peak*run.summary.swing*1000,'ms')+' · Yatay hedef '+
      num((plan.swingEnd??.88)*run.summary.swing*1000,'ms'):'İlk planlı adım bekleniyor')+
      ' · Anlık en büyük açı hatası '+err;
    for(const {b,t} of jumps)b.setAttribute('aria-current',String(Math.abs(t-f.t)<1e-8));
  }
  return {read,sync,update};
}
