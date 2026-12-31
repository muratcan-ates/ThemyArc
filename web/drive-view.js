// Servo hedefleri ile gerçekleşen açıları karşılaştır. Grafik kayıtlı kareleri,
// deney toplamları ve tepe değerleri ise çözücünün bütün adımlarını kullanır.
function createDriveView(api){
  'use strict';
  const {container,num,legName}=api;
  const deg=180/Math.PI;
  const series=[
    ['error','Açı hatası','En büyük eklem takip hatası','°',deg,3],
    ['speed','Hız','En yüksek eklem hızı','°/s',deg,1],
    ['power','Güç','Tahmini elektrik gücü','W',1,2],
    ['energy','Enerji','Birikimli elektrik tüketimi','J',1,3]
  ];
  container.classList.add('dv-panel');
  container.innerHTML=`
    <style>
      .dv-panel{margin-top:12px;padding:14px 16px;font-size:14px;color:#365565}
      .dv-panel[aria-busy=true]{opacity:.55}
      .dv-panel h2,.dv-panel b{color:var(--ink)}
      .dv-panel .dv-layout{display:flex;flex-wrap:wrap;gap:10px 16px;margin-top:12px}
      .dv-panel .dv-main{flex:2 1 385px;min-width:0}
      .dv-panel .dv-options{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
      .dv-panel button{background:white;color:#365565;border:1px solid var(--line);border-radius:8px;padding:5px 2px;font-size:13px}
      .dv-panel button:hover{border-color:var(--teal)}
      .dv-panel button[aria-pressed=true]{background:#e8f7f3;color:#005e55;border-color:#559c93}
      .dv-panel button b{display:block;font-size:15px;font-weight:650;overflow-wrap:anywhere}
      .dv-panel .dv-chart{display:grid;grid-template-columns:auto 1fr;gap:0 10px;font-size:13px;margin-top:12px}
      .dv-panel .dv-scale{display:flex;flex-direction:column;justify-content:space-between;text-align:right;line-height:1}
      .dv-panel .dv-plot{position:relative;margin-block:6px}
      .dv-panel svg{display:block;width:100%;height:84px;overflow:visible}
      .dv-panel svg path{vector-effect:non-scaling-stroke}
      .dv-panel .dv-dot{position:absolute;transform:translate(-50%,-50%);width:10px;height:10px;border-radius:50%;background:#112e44;box-shadow:0 0 0 2px white}
      .dv-panel .dv-axis{grid-column:2;display:flex;justify-content:space-between}
      .dv-panel .dv-events{display:flex;flex-wrap:wrap;gap:3px 14px;font-size:13px;margin-top:4px}
      .dv-panel .dv-events span:before{content:"";display:inline-block;vertical-align:middle;height:13px;border-left:3px solid #b63941;margin-right:5px}
      .dv-panel .dv-events .dv-sense:before{border-left:3px dashed #9e5600}
      .dv-panel .dv-summary{flex:1 1 210px;min-width:0;padding:10px 12px;border-radius:10px;background:#f1f6f6}
      .dv-panel .dv-summary dl{margin:5px 0 0;font-size:13px;display:grid;gap:3px 18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,195px),1fr))}
      .dv-panel .dv-summary dl div{display:flex;justify-content:space-between;align-items:baseline;gap:4px 8px;flex-wrap:wrap}
      .dv-panel dd{margin:0;font-weight:650;color:var(--ink)}
      .dv-panel .dv-status{font-weight:600;color:#00665c}
      .dv-panel .dv-status.wait{color:#9a411c}
      .dv-panel .dv-bottom{display:flex;flex-wrap:wrap;gap:2px 16px;border-top:1px solid var(--line);padding-top:8px;margin-top:10px;font-size:13px}
      @media(max-width:435px){
        .dv-panel{padding:12px}
        .dv-panel .dv-options{grid-template-columns:1fr 1fr}
        .dv-panel button{padding:5px 8px;min-height:36px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0 5px}
        .dv-panel button b{font-size:14px}
      }
    </style>
    <div class="t-row"><h2>Servo takibi ve enerji</h2><span class="dv-time"></span></div>
    <div class="dv-layout">
      <div class="dv-main">
        <div class="dv-options" role="group" aria-label="Grafikte izle">${series.map(([,name,label])=>
          '<button type="button" title="'+label+'">'+name+'<b></b></button>').join('')}</div>
        <div class="dv-chart" role="img">
          <div class="dv-scale"><span class="dv-top"></span><span>0</span></div>
          <div class="dv-plot">
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 0H1000M0 50H1000M0 100H1000" stroke="#c6d8db"/>
              <path class="dv-wait" fill="#ffebc9"/>
              <path class="dv-fill" fill="#00796e22"/>
              <path class="dv-line" fill="none" stroke="#00796e" stroke-width="2" stroke-linejoin="round"/>
              <path class="dv-fault" stroke="#b63941" stroke-width="2"/>
              <path class="dv-detect" stroke="#9e5600" stroke-width="2" stroke-dasharray="4 3"/>
              <path class="dv-cursor" stroke="#112e44" stroke-width="1.5"/>
            </svg>
            <span class="dv-dot"></span>
          </div>
          <div class="dv-axis"><span>0 s</span><span class="dv-end"></span></div>
        </div>
        <div class="dv-events"><span class="dv-loss"></span><span class="dv-sense"></span></div>
      </div>
      <div class="dv-summary"><b>Deney özeti</b><dl>
        <div><dt>Tahmini tüketim</dt><dd class="dv-energy"></dd></div>
        <div><dt>Pozitif mekanik iş</dt><dd class="dv-work"></dd></div>
        <div><dt>Frenleme enerjisi</dt><dd class="dv-braking"></dd></div>
        <div><dt>En yüksek güç</dt><dd class="dv-maxPower"></dd></div>
        <div><dt>En yüksek hız</dt><dd class="dv-maxSpeed"></dd></div>
        <div><dt>En büyük hata</dt><dd class="dv-maxError"></dd></div>
        <div><dt>Sınırda geçen süre</dt><dd class="dv-limit"></dd></div>
      </dl></div>
    </div>
    <div class="dv-bottom"><span class="dv-status"></span><span class="dv-legs"></span></div>`;
  const get=key=>container.querySelector('.dv-'+key);
  const text=(key,value)=>{get(key).textContent=value};
  const path=(key,d)=>get(key).setAttribute('d',d);
  const buttons=Array.from(get('options').children);
  const fields=buttons.map(b=>b.querySelector('b'));
  const reading=(v,unit,scale=1,digits=2)=>Number.isFinite(v)?num(v*scale,unit,digits):'—';
  const duration=t=>reading(t,'s',1,4);
  const value=(v,[,,,unit,scale,digits])=>reading(v,unit,scale,digits);
  let current,frame,active=0,end,ceiling;
  const x=t=>end>0?1000*t/end:0;
  const y=v=>100-100*(v??0)/ceiling;
  const mark=t=>Number.isFinite(t)&&t<=end?'M'+x(t)+' 0V100':'';

  function chart(){
    const data=series[active], [key,,label]=data;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
    // Kullanıcı ekranı yeniden boyutlandırdığında eksen yazıları sabit kalır.
    const {frames}=current;
    const peak=frames.reduce((max,f)=>Math.max(max,f[key]??0),0);
    ceiling=peak||1/data[4];
    text('top',value(ceiling,data));
    const d=frames.map(f=>x(f.t).toFixed(3)+' '+y(f[key]).toFixed(3)).join('L');
    path('line','M'+d);
    path('fill','M'+d+'L'+x(end)+' 100H0Z');
    get('chart').setAttribute('aria-label',label+'. Kayıtlardaki en yüksek değer '+value(peak,data)+'. Süre '+duration(end)+'.');
    draw(frame);
  }
  buttons.forEach((b,i)=>b.onclick=()=>{if(current){active=i;chart()}});

  function setup(run){
    container.hidden=run?.mode!=='fault'||run.n!==4||!run.options.drive||!run.frames.length;
    current=container.hidden?null:run;
    if(!current)return;
    frame=run.frames[0];
    end=run.frames.at(-1).t;
    const s=run.summary,{faultTime:a,detectTime:b}=s;
    const reached=Number.isFinite(a)&&a<=end, detected=Number.isFinite(b)&&b<=end;
    text('end',duration(end));
    path('fault',mark(a));
    path('detect',b!==a?mark(b):'');
    path('wait',reached&&b>a?'M'+x(a)+' 0H'+x(Math.min(b,end))+'V100H'+x(a)+'Z':'');
    text('loss',!reached?'Arızadan önce durdu':b===a?'Arıza ve algılama '+duration(a):'Arıza '+duration(a));
    get('sense').hidden=!reached||a===b;
    text('sense',detected?'Algılama '+duration(b)+' (+'+num(run.options.delay,'ms')+')':'Algılanmadan durdu');
    for(const key of ['energy','work','braking'])text(key,reading(s[key],'J',1,3));
    text('maxError',value(s.maxError,series[0]));
    text('maxSpeed',value(s.maxSpeed,series[1]));
    text('maxPower',value(s.maxPower,series[2]));
    text('limit',duration(s.limitDuration));
    chart();
  }

  function draw(f){
    if(!current)return;
    frame=f;
    const {faultTime,detectTime}=current.summary;
    const before=f.t<faultTime, waiting=!before&&(!Number.isFinite(detectTime)||f.t<detectTime);
    const state=before?'Arıza öncesi':waiting?'Algılama bekleniyor':'Arıza algılandı';
    get('status').classList.toggle('wait',waiting);
    text('status',state);
    text('time',duration(f.t));
    const names=[];
    f.legs.forEach((l,i)=>{if(!l.disabled&&l.servoLimited)names.push(legName(4,i))});
    text('legs',names.length?names.join(', ')+' hız veya ivme sınırında.':'Etkin servolar hız ve ivme sınırları içinde.');
    series.forEach((data,i)=>{fields[i].textContent=value(f[data[0]],data)});
    path('cursor','M'+x(f.t)+' 0V100');
    const dot=get('dot');
    dot.style.left=x(f.t)/10+'%';
    dot.style.top=y(f[series[active][0]])+'%';
  }
  return {setup,draw};
}
