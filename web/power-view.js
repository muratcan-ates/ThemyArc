// ARC-4 • Ayarlar ve karar geçmişi aynı fizik kaydını kullanır.
function createPowerView(api){
  'use strict';
  const {$,legName,num,fmt,inspect,changeFault}=api;
  const labels={auto:'Otomatik',balance:'Denge',pace:'Hız',economy:'Enerji'};
  const hints={
    auto:'Önce denge uyarıları dikkate alınır. Şarj %20 veya altındaysa ya da motor 50 °C’ye ulaşırsa enerjiye öncelik verilir. Diğer koşullarda hız seçilir.',
    balance:'Araziye göre seçilen adım boyu korunur. Yük ve kayma uyarıları adımı kısaltabilir.',
    pace:'Zemin ve erişim uygunsa adım en fazla 6 mm uzar. Çevrim süresi aynı kalır.',
    economy:'Metre başına tahmini tüketim düşerse adım en fazla 3 mm uzar.'};
  const reasons={clear:'Uyarı yok',manual:'Elle seçim',tilt:'Gövde eğimi arttı',impact:'Darbe algılandı',
    slip:'Kayma algılandı',grip:'Tutunma azaldı',settling:'İki sakin ölçüm bekleniyor',
    tracking:'Önceki aralıkta servo hatası yükseldi',charge:'Şarj düşük',heat:'Motor sıcak'};
  const cases={normal:[80,25],low:[20.04,25],warm:[80,55],empty:[.05,25]};
  const axis={yaw:'yön',hip:'kalça',knee:'diz'};
  const colors={pace:'#2675b0',balance:'#00816c',economy:'#bd6314'};
  const panel=$('power-view'),get=k=>panel.querySelector('.pw-'+k),text=(k,s)=>get(k).textContent=s;
  const presets=$('power-settings').querySelectorAll('[data-power-case]');
  const pct=v=>'%'+fmt(v,3);
  let current=null,index=-1;
  for(const id of ['power','priority','tracking'])$(id).onchange=changeFault;
  for(const id of ['charge','startTemp'])$(id).oninput=changeFault;
  for(const b of presets)b.onclick=()=>{
    const [charge,temp]=cases[b.dataset.powerCase];
    $('charge').value=charge;$('startTemp').value=temp;
    changeFault();
  };
  function read(f){
    for(const id of ['power','tracking'])f[id]=$(id).checked;
    f.priority=$('priority').value;
    for(const id of ['charge','startTemp'])f[id]=+$(id).value;
  }
  function sync(f){
    $('power').checked=f.power;
    $('power-settings').hidden=!f.power;
    $('legacy-economy').hidden=f.power;
    $('priority').value=f.priority;
    $('policy-hint').textContent=hints[f.priority];
    $('tracking').checked=f.tracking;
    $('compare-tracking').textContent=f.tracking?'Standart frenlemeyle karşılaştır':'Uyarlamalı frenlemeyle karşılaştır';
    for(const id of ['charge','startTemp']){
      $(id).value=f[id];
      const value=id==='charge'?pct(f.charge):num(f.startTemp,'°C');
      $(id+'-value').textContent=value;
      $(id).setAttribute('aria-valuetext',value);
    }
    for(const b of presets){
      const [charge,temp]=cases[b.dataset.powerCase];
      b.setAttribute('aria-pressed',String(f.charge===charge&&f.startTemp===temp));
    }
  }
  function mark(key,x){
    get(key).setAttribute('x1',x);
    get(key).setAttribute('x2',x);
  }
  function chart(run){
    const {summary:s,frames,end}=run;
    // Sıkıştırma sırasında kısa zirveler kaybolmasın. Her sütunun en büyük hatasını tut.
    const bins=new Float64Array(601),scale=end?600/end:0;
    for(const f of frames){
      const j=Math.round(scale*f.t);
      bins[j]=Math.max(bins[j],f.error);
    }
    const points=Array.from(bins,(err,x)=>x+' '+(79-74*err/Math.max(s.maxError,1e-12)).toFixed(2));
    const line='M'+points.join('L');
    get('line').setAttribute('d',line);
    get('fill').setAttribute('d',line+'L600 79H0Z');
    mark('marker',scale*s.errorTime);
    get('chart').querySelector('svg').setAttribute('aria-label','Servo hatası. En yüksek değer '+
      num(s.maxError/TAmodel.D,'°')+', zamanı '+num(s.errorTime,'s',3)+'.');
  }
  function setup(run,ref){
    const {summary:s,options:o}=run,b=s.battery;
    text('heading',b.overload?'Aşırı güç talebi':b.depleted?'Batarya tükendi':labels[o.priority]+' · '+(o.tracking?'Uyarlamalı fren':'Standart fren'));
    text('charge',pct(b.charge));
    text('used',num(1000*b.usedWh,'mWh',3)+(o.endurance?' · motorlar':' tüketildi'));
    text('heat',num(b.peakTemp,'°C'));
    text('joint',b.peakTime===0?'Başlangıç sıcaklığı':legName(4,b.peakLeg)+' · '+axis[b.peakAxis]);
    text('error',num(s.maxError/TAmodel.D,'°'));
    text('time',num(s.errorTime,'s',3)+' anında');
    get('jump').onclick=()=>inspect(s.errorTime);
    const note=get('result');
    note.hidden=true;
    if(ref?.summary.battery&&ref.id===JSON.stringify({mode:run.mode,n:run.n,C:run.C,options:{...o,tracking:!o.tracking}})){
      const prev=ref.summary;
      note.hidden=false;
      note.textContent=prev.stop||s.stop?'En az bir deney erken durdu. Tam parkur kıyası yapılmadı.':
        !s.route.plans.some(p=>p.arc)?'Ek yay gerekmedi. Standart frenleme korundu.':
        'Önceki hata '+num(prev.maxError/TAmodel.D,'°')+' → '+num(s.maxError/TAmodel.D,'°')+
        ' · İlerleme '+num(prev.walkDistance*1000,'mm')+' → '+num(s.walkDistance*1000,'mm')+'.';
    }
    const items=s.resilience.decisions.map((d,i)=>{
      const button=document.createElement('button'),strong=document.createElement('b'),p=d.priority;
      button.type='button';
      strong.textContent=labels[p.mode];
      button.append(String(i+1),strong);
      button.style.setProperty('--band',colors[p.mode]);
      button.title=(i+1)+'. adım · '+labels[p.mode]+' · '+reasons[p.reason]+' · '+num(d.stride,'mm');
      button.setAttribute('aria-label',button.title);
      button.onclick=()=>inspect(d.t);
      return button;
    });
    get('choices').replaceChildren(...items);
    TAstepList.configure(get('choices'));
    chart(run);
    index=-1;
  }
  function update(run,f,ref){
    if(!run?.options.priority){panel.hidden=true;current=null;return}
    if(current!==run){current=run;panel.hidden=false;setup(run,ref)}
    const b=f.battery,k=f.resilience.step;
    mark('cursor',run.end?600*f.t/run.end:0);
    text('delta',num(f.error/TAmodel.D,'°')+' · '+num(f.t,'s',3));
    text('now','Şarj '+pct(b.charge)+' · '+num(b.temp,'°C'));
    text('read',legName(4,b.leg)+' · '+axis[b.axis]);
    if(k===index)return;
    index=k;
    const ds=run.summary.resilience.decisions;
    const d=ds[k?k-1:0],p=d?.priority;
    text('explain',!p?run.summary.stop||'Kalkış kararı yok.':
      (k?k+'. adım':'İlk karar')+' · '+labels[p.mode]+' · '+reasons[p.reason]+
      '. Hedef '+num(d.stride,'mm')+'. Önceki en büyük hata '+num(p.error,'°')+
      ', eğim '+num(p.tilt,'°')+', şarj '+pct(p.charge)+', sıcaklık '+num(p.temp,'°C')+'.');
    for(const [i,button] of [...get('choices').children].entries())
      button.setAttribute('aria-current',i===(k||1)-1?'step':'false');
    TAstepList.reveal(get('choices'),(k||1)-1);
  }
  return {labels,read,sync,update};
}
