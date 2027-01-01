// Adım kararları ve olay özetleri koşuya aittir. Seçim ile canlı ölçüler kareyi izler.
// Uzun yürüyüşte adımların hepsi seçilebilir kalır. Sayfa ve klavye
// odağı sabitken yalnız ilgili listenin görünür aralığını güncelle.
const TAstepList=Object.freeze({
  configure(list){
    list.classList.toggle('ta-long-steps',list.children.length>9);
    list.style.setProperty('--count',Math.max(1,Math.min(9,list.children.length)));
    list.scrollTop=0;
  },
  reveal(list,index){
    const button=list.children[index];
    if(!button||!list.classList.contains('ta-long-steps'))return;
    const box=list.getBoundingClientRect(),item=button.getBoundingClientRect();
    if(item.top<box.top+4)list.scrollTop+=item.top-box.top-4;
    else if(item.bottom>box.top+list.clientHeight-4)
      list.scrollTop+=item.bottom-box.top-list.clientHeight+4;
  }
});
const TAresilienceView=(()=>{
  'use strict';
  const panel=document.getElementById('ph-resilience-view');
  const get=k=>panel.querySelector('.rv-'+k);
  const text=(k,v)=>{const el=get(k);if(el.textContent!==v)el.textContent=v};
  const steps=get('steps'),legs=['Sol 1','Sağ 1','Sol 2','Sağ 2'];
  const decimal=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3});
  const num=v=>decimal.format(v);
  const ms=v=>num(v*1000)+' ms';
  const mm=v=>num(v)+' mm';
  const total=s=>s.events+' olay · '+mm(s.distance*1000);
  let current,seek,selected;

  function jump(key,label,t){
    const button=get(key);
    button.textContent=label;
    button.disabled=!Number.isFinite(t);
    button.onclick=button.disabled?null:()=>seek(t);
  }

  function setup({online,decisions,slip,impact}){
    selected=-2;
    text('plan',online?'Adım adım':'Sabit');
    const {walkDistance,strides,stop}=current.summary;
    const count=strides.reduce((n,c)=>n+c.steps.length,0),target=current.options.cycles*3;
    const walked=!stop&&count===target&&strides.every(c=>c.distance>0);
    const progress=walkDistance==null?'Geçiş tamamlanamadı.':
      'Geçiş sonrası '+mm(walkDistance*1000)+' · '+count+'/'+target+' adım doğrulandı.';
    text('outcome',progress+(stop?' Deney erken durdu.':walked?'':
      ' Her çevrimde üç adımla ilerleme doğrulanamadı.'));
    get('outcome').classList.toggle('rv-warn',!walked);
    steps.hidden=get('tip').hidden=!decisions.length;
    steps.replaceChildren(...decisions.map((d,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.title=(i+1)+'. adım · '+legs[d.leg]+' · '+mm(d.stride)+' · '+num(d.t)+' s';
      button.setAttribute('aria-label',button.title);
      const value=document.createElement('b'),bar=document.createElement('span'),fill=document.createElement('i');
      value.textContent=mm(d.stride);
      fill.style.width=100*d.stride/36+'%';
      bar.append(fill);
      button.append((i+1)+' · '+legs[d.leg],value,bar);
      button.onclick=()=>seek(d.t);
      return button;
    }));
    TAstepList.configure(steps);
    text('total',total(slip));
    text('duration',ms(slip.duration));
    get('total').title=slip.perFoot.map((s,i)=>legs[i]+' · '+total(s)).join('\n');
    const first=current.frames.find(f=>f.resilience.active);
    get('first').parentElement.hidden=!first;
    jump('first','İlk kaymaya git · '+num(first?.t??0)+' s',first?.t);

    const {axis,impulse,applied,t,peakTilt,detectedAt,recoveredAt}=impact;
    const direction=axis==='x'?(impulse>0?'İleri':'Geri'):(impulse>0?'Sağa':'Sola');
    text('vector',applied?direction+' · '+num(Math.abs(impulse))+' N·s':'—');
    text('peak',applied&&peakTilt!=null?num(peakTilt*180/Math.PI)+'°':'—');
    text('delay',!applied?'—':detectedAt==null?'Algılanmadı':ms(detectedAt-t));
    get('impact').parentElement.hidden=!applied;
    jump('impact',applied?'Darbe · '+num(t)+' s':'Darbe yok',applied?t:null);
    jump('recovery',recoveredAt!=null?'Toparlanma · '+ms(recoveredAt-t):
      detectedAt==null?'Toparlanma ölçülmedi':'Toparlanma yok',recoveredAt);
  }

  function draw({online,decisions,impact,initialStride},{t,resilience:r}){
    text('time',num(t)+' s');
    text('stride',mm(r.stride));
    let i=decisions.length-1;
    while(i>=0&&decisions[i].t>t)i--;
    if(i!==selected){
      if(selected>=0)steps.children[selected].removeAttribute('aria-current');
      selected=i;
      const d=decisions[i];
      if(d){
        steps.children[i].setAttribute('aria-current','step');
        TAstepList.reveal(steps,i);
        // IMU eşiği bir darbe olmadan da aşılabilir.
        const signals=[d.slip?'kayma':'',d.disturbed?'IMU uyarısı':''].filter(Boolean);
        const plan=online?' · Arazi önerisi '+mm(d.terrainStride)+' → hedef '+mm(d.stride):' · Sabit hedef '+mm(d.stride);
        text('choice',(i+1)+'. adım · '+legs[d.leg]+plan+(signals.length?' · '+signals.join(' ve ')+' algılandı':''));
      }else text('choice',!decisions.length?'Deney ilk adımdan önce durdu.':online?'Başlangıç adımı '+mm(initialStride)+'. Henüz yeni bir adım seçilmedi.':
        'Başlangıçta seçilen adım boyu korunuyor.');
    }
    const active=legs.filter((_,j)=>r.active&(1<<j));
    text('active',active.length?active.join(' · ')+' kayıyor':'Kayma yok');
    get('active').classList.toggle('rv-warn',!!active.length);
    text('distance',total(r));
    const {applied,impulse,recoveredAt}=impact;
    const recovered=recoveredAt!=null&&t>=recoveredAt;
    text('response',recovered?'Gövde dengelendi':r.reacting?'Denge müdahalesi':
      !impulse?'Kapalı':!applied?'Darbe anına ulaşılmadı':t<impact.t?'Darbe bekleniyor':'Darbe sonrası');
    get('response').classList.toggle('rv-warn',r.reacting&&!recovered);
  }

  function update(run,f,inspect){
    const s=run?.summary.resilience;
    if(!s||!f?.resilience){
      if(current){current=seek=null;panel.hidden=true}
      return;
    }
    seek=inspect;
    if(current!==run){
      current=run;
      setup(s);
      panel.hidden=false;
    }
    draw(s,f);
  }
  return {update};
})();
