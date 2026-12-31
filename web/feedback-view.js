// Grafik yalnız kaydedilmiş kareleri, özet ise çözücünün bütün IMU örneklerini kullanır.
const TAfeedbackView=(()=>{
  'use strict';
  const panel=document.getElementById('ph-feedback-view');
  const get=key=>panel.querySelector('.fb-'+key);
  const text=(key,value)=>{get(key).textContent=value};
  const path=(key,d)=>get(key).setAttribute('d',d);
  const buttons=Array.from(get('axis').children);
  const errors=document.getElementById('ph-feedback-error');
  const meter=get('meter').firstElementChild;
  const dot=get('dot');
  const deg=180/Math.PI;
  const decimal=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3});
  const num=v=>decimal.format(Math.abs(v)<.0005?0:v);
  const angle=v=>num(v*deg)+'°';
  const command=v=>Math.round(100*v/.45);
  let current,frame,end,ceiling,axis='pitch',accel='accPitch';
  const x=t=>end>0?1000*t/end:0;
  const y=v=>50-50*v*deg/ceiling;
  // Son IMU okuması iki sensör örneği arasında sabit. Burada kareye göre
  // fark gösterilir. Özet hataları ise doğrudan ölçüm anlarında hesaplanır.
  const reference=f=>errors.checked?0:f[axis];
  const reading=(f,key)=>f.imu[key]-(errors.checked?f[axis]:0);

  // Sabit ölçek ve eğriler yalnız deney veya grafik seçimi değiştiğinde yenilenir.
  function chart(){
    const {frames}=current;
    const peak=frames.reduce((max,f)=>Math.max(max,Math.abs(reference(f)),
      Math.abs(reading(f,accel)),Math.abs(reading(f,axis))),0)*deg;
    const step=peak<.1 ? .01 : .1;
    ceiling=Math.max(1,Math.ceil(peak/step))*step;
    text('max',num(ceiling)+'°');
    text('min','−'+num(ceiling)+'°');
    const curve=read=>'M'+frames.map(f=>x(f.t).toFixed(3)+' '+y(read(f)).toFixed(3)).join('L');
    path('truth',errors.checked?'M0 50H1000':curve(reference));
    path('raw',curve(f=>reading(f,accel)));
    path('estimate',curve(f=>reading(f,axis)));
    get('values').classList.toggle('errors',errors.checked);
    get('reference').hidden=errors.checked;
    get('explain').hidden=!errors.checked;
    text('raw-label',errors.checked?'Ölçüm hatası':'İvmeölçer');
    text('est-label',errors.checked?'Tahmin hatası':'Tahmin');
    buttons[0].setAttribute('aria-pressed',String(axis==='pitch'));
    buttons[1].setAttribute('aria-pressed',String(axis==='roll'));
    draw();
  }

  function draw(){
    const at=num(frame.t)+' s',body=angle(frame[axis]);
    const raw=angle(reading(frame,accel)),estimate=angle(reading(frame,axis));
    text('now',at);
    text('body',body);
    text('accel',raw);
    text('filter',estimate);
    path('cursor','M'+x(frame.t)+' 0V100');
    dot.style.left=x(frame.t)/10+'%';
    dot.style.top=y(reading(frame,axis))+'%';
    const label=axis==='pitch'?'Ön / arka':'Sağ / sol';
    const legend=errors.checked?'Ölçüm hatası '+raw+' · Tahmin hatası '+estimate:
      'Gövde '+body+' · İvmeölçer '+raw+' · Tahmin '+estimate;
    get('graph').setAttribute('aria-label',label+' · '+at+' · '+legend);
    const level=command(frame.control);
    text('control','%'+level);
    text('transfer','%'+num(100*frame.transfer));
    meter.style.width=level+'%';
  }
  buttons.forEach((button,i)=>button.onclick=()=>{
    if(!current)return;
    axis=i?'roll':'pitch';
    accel=i?'accRoll':'accPitch';
    chart();
  });
  errors.onchange=()=>{if(current)chart()};

  function update(run,f=run?.frames?.[0]){
    const s=run?.summary?.imu;
    if(!s||!f?.imu){
      if(current){current=frame=null;panel.hidden=true}
      return;
    }
    frame=f;
    if(current!==run){
      current=run;
      end=run.frames.at(-1).t;
      text('end',num(end)+' s');
      text('state','Geri besleme '+(s.feedback?'açık':'kapalı'));
      get('state').classList.toggle('off',!s.feedback);
      get('command').hidden=!s.feedback;
      get('command').title='En büyük mutlak denge komutunun sınıra oranı. Deney boyunca en yüksek değer %'+command(s.peakControl)+'.';
      text('stride',num(s.stride)+' mm · '+(run.summary.resilience?.online?'başlangıç':s.autoStride?'otomatik':'elle'));
      text('raw-rmse',num(s.rawRmse)+'°');
      text('rmse',num(s.rmse)+'°');
      text('noise',num(s.noise)+'×');
      text('samples',num(s.samples));
      chart();
      panel.hidden=false;
    }else draw();
  }
  return {update};
})();
