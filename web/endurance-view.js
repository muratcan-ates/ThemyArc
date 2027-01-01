// ARC-4 • Toplam deney sonucu ve oynatma anındaki ölçümleri ayrı göster.
function createEnduranceView(api){
  'use strict';
  const {$,legName,num,fmt,inspect,changeFault}=api;
  const panel=$('endurance-view'),get=k=>panel.querySelector('.ev-'+k);
  const text=(k,v)=>get(k).textContent=v;
  const axes={yaw:'yön',hip:'kalça',knee:'diz'};
  const presets={verify:[.1,25,6],hot:[80,80,3],normal:[80,25,6],long:[80,25,30]};
  const toggles=['endurance','thermal','sag'];
  const buttons=panel.querySelectorAll('[data-run-case]');
  const distance=v=>v==null?'—':v<1?num(1000*v,'mm',2):num(v,'m',2);
  const deviation=v=>v==null?'':('Hata '+(v>0?'+':'')+fmt(v,2)+' %');
  let current=null;
  for(const key of [...toggles,'horizon'])$(key).onchange=changeFault;
  $('resistanceOhm').oninput=changeFault;
  for(const button of buttons)button.onclick=()=>{
    const [charge,temp,count]=presets[button.dataset.runCase];
    $('charge').value=charge;$('startTemp').value=temp;$('horizon').value=count;
    changeFault();
  };
  function read(f){
    for(const k of toggles)f[k]=$(k).checked;
    f.horizon=+$('horizon').value;
    f.resistanceOhm=+$('resistanceOhm').value;
  }
  function sync(f,active){
    for(const k of toggles)$(k).checked=f[k];
    $('short-walk').hidden=!!active;
    $('endurance-settings').hidden=!f.endurance;
    $('horizon').value=f.horizon;
    $('resistanceOhm').disabled=!f.sag;
    $('resistanceOhm').value=f.resistanceOhm;
    const ohms=num(f.resistanceOhm,'Ω');
    $('resistanceOhm-value').textContent=f.sag?ohms:'Kapalı';
    $('resistanceOhm').setAttribute('aria-valuetext',ohms);
    $('cell-note').textContent=(f.sag?'Gerilim şarja ve akıma bağlıdır.':'Kaynak 12 V sabit, iç kayıp sıfır.')+
      (f.thermal?' Eklem sınırı 55 °C’den sonra azalır.':' Isıl sınırlama kapalı.');
    for(const b of buttons){
      const [charge,temp,count]=presets[b.dataset.runCase];
      b.setAttribute('aria-pressed',String(charge===f.charge&&temp===f.startTemp&&count===f.horizon));
    }
  }
  function plot({summary:s,frames,end}){
    const lo=Math.floor(s.battery.minVoltage*10-0.01)/10;
    const hi=Math.ceil(Math.max(...frames.map(f=>f.battery.voltage))*10+0.01)/10;
    text('hi',num(hi,'V',1));text('lo',num(lo,'V',1));
    const bins=new Float64Array(601).fill(Infinity);
    for(const f of frames){
      const i=end?Math.round(600*f.t/end):0;
      bins[i]=Math.min(bins[i],f.battery.voltage);
    }
    let line='';
    bins.forEach((v,i)=>{
      if(Number.isFinite(v))line+=(line?'L':'M')+i+' '+(2+81*(hi-v)/(hi-lo)).toFixed(2);
    });
    get('path').setAttribute('d',end?line:line+'h600');
    get('plot').querySelector('svg').setAttribute('aria-label','Yük altında en düşük gerilim '+
      num(s.battery.minVoltage,'V',3)+' · '+num(s.battery.minVoltageTime,'s',3)+' anında.');
  }
  function setup(run){
    const {summary:s,options:o,end}=run,b=s.battery,r=s.range,p=r.forecast;
    const weak=s.walkMinContacts!=null&&s.walkMinContacts<2;
    const steps=s.strides.reduce((a,c)=>a+c.steps.length,0);
    const badStep=steps<3*r.cycles;
    const label=r.cycles+'/'+o.cycles+' çevrim · '+steps+' adım';
    text('status',label+(b.depleted?' · Pil bitti':s.stop?' · Durdu':weak?' · Destek azaldı':badStep?' · Eksik adım':''));
    get('status').classList.toggle('warn',weak||badStep||!!s.stop);
    text('limit',s.minLimit==null?'—':num(s.minLimit,'N·m',3));
    text('joint',legName(4,s.lowLeg)+' · '+axes[s.lowAxis]);
    text('voltage',num(b.minVoltage,'V',3));
    text('current','En yüksek akım '+num(b.peakCurrent,'A',3));
    text('drawn',num(b.drawWh*3600,'J',3));
    text('loss','İç kayıp '+num(b.lossWh*3600,'J',3));
    text('progress',s.walkDistance==null?'Yürüyüş başlamadı':
      'Net ilerleme '+num(s.walkDistance*1000,'mm')+' · En az '+s.walkMinContacts+' destek');
    get('sag').onclick=()=>inspect(b.minVoltageTime);
    get('weak').onclick=()=>inspect(s.minLimitTime);
    get('finish').onclick=()=>inspect(end);
    get('at').hidden=!p;
    get('at').onclick=p?()=>inspect(p.t):null;
    text('base',distance(p?.remainingM));
    text('phase',distance(p?.phaseM));
    text('actual',distance(r.actualM));
    text('error',deviation(r.errorPct));
    text('correction',deviation(r.phaseErrorPct));
    text('end',r.actualM!=null?num(end-p.t,'s')+' boyunca':!p?'Tahmin yok':b.depleted?'Kıyas geçersiz':'Pil bitmedi');
    let reason;
    if(!p)reason=r.cycles<3?'Üçüncü çevrim tamamlanmadı.':'İlk üç çevrimin sonunda yeterli sayıda kesintisiz, geçerli adım yok.';
    else if(r.actualM!=null)reason='İki tahmin '+num(p.t,'s',3)+' anında sabitlendi. Ölçüm, o andan batarya tükenene kadar gövdenin ileri yöndeki net hareketidir.';
    else if(b.depleted)reason='Tahmin sonrasında destek, adım sayısı veya net ilerleme doğrulama için yetersiz kaldı.';
    else if(s.stop)reason=s.stop;
    else reason='Batarya tükenmedi. Kalan mesafe, aynı adımların tekrarlanacağı varsayımıyla hesaplandı. Ölçüm için 36 J deneyini seçebilirsin.';
    if(weak)reason+=' Yürüyüşün '+num(1000*s.walkUnderTwo,'ms')+' bölümünde ikiden az destek vardı.';
    text('reason',reason);
    plot(run);
  }
  function update(run,f){
    if(!run?.options.endurance){panel.hidden=true;current=null;return}
    if(current!==run){current=run;panel.hidden=false;setup(run)}
    const b=f.battery,r=f.range;
    const x=run.end?600*f.t/run.end:0;
    for(const key of ['x1','x2'])get('cursor').setAttribute(key,x);
    text('live',num(b.voltage,'V',3)+' · '+num(b.current,'A',3));
    text('time',num(f.t,'s',3)+' / '+num(run.end,'s',3));
    text('now',run.summary.battery.overload&&f.t===run.end?'Güç talebi karşılanamadı.':
      !b.charge?'Kalan enerji 0 J':r.remainingM==null?'Bu anda '+r.count+'/2 geçerli çevrim var.':
      'Bu anda tahmini menzil '+distance(r.remainingM)+' · '+num(r.jPerM,'J/m',1)+' · Son '+r.count+' çevrim');
  }
  return {sync,read,update};
}
