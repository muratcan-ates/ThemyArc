// Tarayıcıdaki aynı çözücüleri çevrimdışı bir Web Worker içinde çalıştır.
function runPhysicsCase({mode,n,C,options}){
  const solver=mode==='land'?TAlanding:TAwalk;
  return solver.simulate(n,C,options);
}

function createPhysicsLab(api){
  'use strict';
  const {profile,goTo,download,nitro}=api;
  const $=key=>document.getElementById('ph-'+key);
  const txt=(key,text)=>{$(key).textContent=text};
  const fmt=(value,places=2)=>value.toLocaleString('tr-TR',{maximumFractionDigits:places,useGrouping:false});
  const num=(value,unit,digits=2)=>fmt(value,digits)+' '+unit;
  const defaults={...TAwalk.defaults,energy:1,angle:45};
  const presets={
    default:{},free:{mu:0},ice:{mu:.02},weak:{torque:.05},soft:{stiffness:600,damping:4},moon:{gravity:1.62}
  };
  const controls=[
    ['mass','Gövde kütlesi',.5,5,.1,'kg'],
    ['torque','Tork sınırı',.05,4,.05,'N·m'],
    ['mu','Sürtünme katsayısı',0,1.2,.01,''],
    ['stiffness','Yay sertliği',500,4000,50,'N/m'],
    ['damping','Sönüm',2,50,1,'N·s/m'],
    ['gravity','Yer çekimi',1.62,12,.01,'m/s²'],
    ['energy','Kalkış enerjisi',.05,8,.01,'J'],
    ['angle','Kalkış açısı',5,85,1,'°']
  ];
  const curves={
    fy:['Dikey zemin kuvveti','N',1],
    peak:['En yüksek eklem torku','N·m',1],
    y:['Kalça yüksekliği','mm',1000]
  };
  const canvas=$('robot'), plot=$('plot');
  const stage=createStage(canvas,$('floor'));
  const view={yaw:26,elev:18,zoom:1};
  const refs={walk:null,land:null};
  let opts={...defaults},mode='walk',curve='fy',active=false,running=false;
  let current=null,worker=null,job=0,timer=0,playingAt=0,animation=0,instant=0,index=0;
  let fromNitro=false,canvasRect=null,drag=null;
  const landing=()=>mode==='land';
  const pattern=(n,C)=>n<4?(n===1?'Tek bacak':'Dönüşümlü'):(C.gait==='wave'?'Dalga':'İki grup');
  const legName=(n,i)=>n===1?'Tek bacak':(i%2?'Sağ ':'Sol ')+(1+Math.floor(i/2));
  const buttonState=(key,on)=>$(key).setAttribute('aria-pressed',String(on));
  const visit=tab=>{goTo(tab);window.scrollTo(0,0)};

  for(const [key,label,min,max,step] of controls){
    const group=document.createElement('label');
    group.htmlFor='ph-'+key;
    group.className='t-slider';
    group.innerHTML='<span class="t-row"><span>'+label+'</span><output id="ph-value-'+key+'" for="ph-'+key+'"></output></span>'+
      '<input id="ph-'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'">';
    $(key==='energy'||key==='angle'?'energy-controls':'controls').appendChild(group);
    $(key).oninput=()=>{
      opts[key]=+$(key).value;
      if(['mass','energy','angle'].includes(key))fromNitro=false;
      $('preset').value='custom';
      updateFields();request(120);
    };
  }

  function updateFields(){
    for(const [k,,,,step,unit] of controls){
      const input=$(k);
      input.step=step;input.value=opts[k];
      if(Math.abs(+input.value-opts[k])>1e-9){input.step='any';input.value=opts[k]}
      const label=num(opts[k],unit,4).trim();
      txt('value-'+k,label);input.setAttribute('aria-valuetext',label);
    }
    const {n,C}=profile();
    txt('profile',n+' bacak · '+(landing()?'Eş zamanlı iniş':pattern(n,C)));
    txt('params',(landing()?'':fmt(C.period,4)+' s · %'+fmt(C.duty*100,2)+' basış · ')+'Kalça '+fmt(C.height)+' mm');
    txt('source',fromNitro?'Kütle, açı ve enerji Nitro’daki kısa salımdan alındı.':'Enerji, kalkış anındaki net hareket enerjisidir.');
    $('nitro').hidden=!landing();
    buttonState('walk',!landing());buttonState('land',landing());
  }

  function message(text,warn=false){
    txt('state',text);$('state').classList.toggle('warn',warn);
  }
  function lock(locked){
    for(const k of ['play','time','start','impact','peak','torque-peak','end','pin','clear','csv'])$(k).disabled=locked;
    for(const b of document.querySelectorAll('[data-curve]'))b.disabled=locked;
    $('robot').setAttribute('aria-busy',String(locked));
    $('impact').hidden=!landing();
  }
  function cancel(){
    clearTimeout(timer);job++;
    if(worker){worker.terminate();worker=null}
    pause();
  }
  function request(delay=0){
    if(!active)return;
    const input={mode,...profile(),options:{...opts}};
    cancel();
    if(current && JSON.stringify(input)===current.id){
      lock(false);showRun();return;
    }
    const ticket=job;
    lock(true);message('Kuvvetler hesaplanıyor…');
    const failed=reason=>{
      if(ticket!==job)return;
      lock(true);
      message(reason,true);
      $('robot').setAttribute('aria-busy','false');
      for(const k of ['label','status','contact','x','y','f','tau','now','times','at','key','saved'])txt(k,'—');
      for(const k of ['legs','metrics'])$(k).replaceChildren();
      current=null;
      canvas.style.visibility=$('floor').style.visibility='hidden';
      $('time').value='0';
      $('clear').hidden=$('key-old').hidden=true;
      plot.width=1;
    };
    const done=payload=>{
      if(ticket!==job)return;
      if(payload.error){failed(payload.error);return}
      current=prepare(input,payload);
      instant=0;index=0;
      canvas.style.visibility=$('floor').style.visibility='';
      lock(false);showRun();
    };
    if(mode==='walk'&&(input.C.period<.1||input.C.period>15||input.C.duty<.01||input.C.duty>.99)){
      failed('Fizik deneyi için 3B modelde çevrim süresini 0,1–15 saniye, basış oranını %1–99 arasına getir.');
      return;
    }
    const inline=()=>{
      if(ticket!==job)return;
      try{done(runPhysicsCase(input))}catch(err){failed(err.message)}
    };
    timer=setTimeout(()=>{
      // Ağ bağlantısı veya ek betik dosyası gerekmez. Worker kapalıysa aynı kod ana iş parçacığında çalışır.
      let url;
      try{
        const src=document.getElementById('ta-solvers').textContent;
        const receive='self.onmessage=e=>{try{postMessage(runPhysicsCase(e.data))}catch(err){postMessage({error:err.message})}}';
        url=URL.createObjectURL(new Blob([src,'\n',runPhysicsCase.toString(),'\n',receive],{type:'text/javascript'}));
        const w=worker=new Worker(url);
        w.onmessage=e=>{
          w.terminate();if(ticket!==job)return;
          worker=null;done(e.data);
        };
        w.onerror=e=>{
          e.preventDefault();w.terminate();if(ticket!==job)return;
          worker=null;inline();
        };
        w.postMessage(input);
      }catch{inline()}finally{if(url)URL.revokeObjectURL(url)}
    },delay);
  }

  function prepare(input,result){
    const {frames,summary}=result;
    const end=frames[frames.length-1].t;
    const minX=Math.min(...frames.map(f=>f.x))*1000,maxX=Math.max(...frames.map(f=>f.x))*1000;
    const span=Math.min(370,maxX-minX);
    const ceiling=Math.min(500,summary.maxHeight*1000);
    const maxLeg=Math.max(.001,...frames.map(f=>Math.max(...f.legs.map(l=>Math.hypot(l.fx,l.fy)))));
    const trace=frames.filter((_,i)=>i%3===0||i===frames.length-1).map(f=>[f.x*1000,f.y*1000]);
    const marks=landing()?[0,1000*summary.range]:[0];
    return {...input,...result,id:JSON.stringify(input),end,minX,maxX,span,ceiling,
      forceScale:Math.min(260,82/maxLeg),trace,marks};
  }

  function showRun(){
    const {n,frames,summary:s,end}=current;
    $('impact').disabled=!s.airtime;
    $('peak').disabled=!s.maxForce;
    $('torque-peak').disabled=!s.maxTorque;
    $('play').disabled=$('time').disabled=!end;
    $('time').max=Math.max(end,1e-6);
    $('time').step='any';
    const list=$('legs');
    list.replaceChildren();
    for(let i=0;i<n;i++){
      const leg=document.createElement('div');leg.className='ph-leg';
      leg.innerHTML='<div class="t-row"><strong>'+legName(n,i)+'</strong><span></span></div><div class="meter"><i></i></div><span></span>';
      list.appendChild(leg);
    }
    const reason=s.stop?'Deney '+fmt(end,4)+' s anında durdu. '+s.stop:
      landing()?'İlk temasta aşağı yönlü hız '+num(s.impactSpeed,'m/s')+'. En yüksek dikey kuvvet gövde ağırlığının '+fmt(s.maxForce/(opts.mass*opts.gravity),2)+' katı.':
      'Bir çevrimde yatay yer değişimi '+num(s.distance*1000,'mm')+'. Ortalama hız '+num(s.distance*1000/end,'mm/s')+'.';
    message(reason+(s.limitTime>0?' En az bir eklem tork sınırına ulaştı.':''),!!s.stop||s.limitTime>0);
    updateSummary();
    index=Math.min(index,frames.length-1);
    paint();
  }

  function description(run){
    const {n,C,options:o}=run;
    const gait=run.mode==='land'?num(o.energy,'J',4)+' · '+fmt(o.angle)+'°':pattern(n,C)+' · %'+fmt(C.duty*100)+' · '+num(C.period,'s',4)+' · adım '+num(C.travel,'mm')+' · kaldırma '+num(C.lift,'mm');
    return n+' bacak · '+gait+' · '+num(o.mass,'kg')+' · μ '+fmt(o.mu)+' · '+num(o.torque,'N·m')+
      ' · '+num(o.stiffness,'N/m')+' · '+num(o.damping,'N·s/m')+' · '+num(o.gravity,'m/s²')+
      ' · '+fmt(C.upper)+' + '+fmt(C.lower)+' mm · kalça '+fmt(C.height)+' mm'+(run.summary.stop?' · erken durdu':'');
  }
  function updateSummary(){
    const old=refs[current.mode], s=current.summary;
    $('clear').hidden=$('key-old').hidden=!old;
    txt('pin',old?'Referansı değiştir':'Referans al');
    txt('saved',old?'Referans · '+description(old):'Bu sonucu referans alıp tek bir ayarı değiştirerek etkisini görebilirsin.');
    const metrics=[
      ...(landing()?[['range','İlk temasa kadar','cm',100],['maxCompression','En fazla sıkışma','mm',1000]]:
         [['distance','Yer değişimi','mm',1000],['minHeight','En düşük kalça','mm',1000]]),
      ['maxForce','Dikey kuvvet tepesi','N',1],['maxTorque','Tork tepesi','N·m',1]
    ];
    const panel=$('metrics');
    panel.replaceChildren();
    for(const [key,label,unit,scale] of metrics){
      const places=key==='maxTorque'?3:2;
      const item=document.createElement('div');
      const title=document.createElement('dt');title.textContent=label;
      const value=document.createElement('dd');
      value.textContent=num(s[key]*scale,unit,places);
      if(old){
        const small=document.createElement('small');
        const diff=(s[key]-old.summary[key])*scale;
        small.textContent='Fark '+(diff>0.5*10**(-places)?'+':'')+num(diff,unit,places);
        value.appendChild(small);
      }
      item.append(title,value);panel.appendChild(item);
    }
    const info=landing()?'Uçuş '+num(s.airtime*1000,'ms',1)+' · Son konum '+num(s.distance*100,'cm')+' · ':'';
    txt('times',info+'Sürtünme sınırında '+num(s.slipTime*1000,'ms',1)+' · Tork sınırında '+num(s.limitTime*1000,'ms',1)+
      '. Süreler en az bir ayağın sınıra ulaştığı aralıkların toplamıdır.'+(s.stop||old?.summary.stop?' Erken duran deneyde sonuçlar yalnız hesaplanan aralığı kapsar.':''));
  }

  function scene(f){
    const {n,C,span,ceiling,minX,maxX,forceScale,trace,marks}=current;
    const x=1000*f.x,h=1000*f.y;
    const cfg=landing()?{...C,height:Math.max(.001,Math.min(C.height,h)),travel:0,lift:0,duty:.8,gait:'paired'}:C;
    const dy=h-cfg.height;
    const pose=Array.from({length:n},(_,i)=>{
      const s=TAmodel.leg(n,i,f.phase||0,cfg);
      for(const joint of ['mount','hip','knee','foot'])if(s[joint])s[joint][1]+=dy;
      s.load=f.legs[i];s.down=s.load.fy>0;
      return s;
    });
    // Sabit ölçekle başla, görüş alanından uzun uçuşlarda hareketi izle.
    const focusX=Math.max(minX+span/2,Math.min(maxX-span/2,x));
    const dynamic={x,ceiling,focusX,span,forceScale,trace,marks,rise:Math.max(0,h-ceiling)};
    stage.draw({...view,n,C:{...C,height:h},selected:-1,tracks:false,dynamic},pose);
  }

  function paint(){
    if(!active||!current)return;
    const {frames,summary:s,n,end}=current;
    const f=frames[index];
    const flying=landing()&&(f.t<s.airtime||f.y>current.C.height/1000+1e-9);
    txt('label','ARC / 0'+n+' · '+(landing()?'İNİŞ':'YÜRÜYÜŞ'));
    txt('status',s.stop&&index===frames.length-1?'Deney durdu':flying?(f.t<s.airtime?'Serbest uçuş':'Sekme'):
      f.limited?'Tork sınırında':f.slip?'Sürtünme sınırında':f.contacts?'Zemin teması':f.t===0?'Başlangıç':'Yüksüz');
    txt('contact',f.contacts+' / '+n+' yükte');
    $('contact').classList.toggle('bad',!!f.limited);
    txt('x',num(1000*f.x,'mm',1));txt('y',num(1000*f.y,'mm',1));
    txt('f',num(f.fy,'N'));txt('tau',num(f.peak,'N·m',3));
    const when=fmt(f.t,4)+' / '+fmt(end,4)+' s';
    txt('now',when);txt('at',num(f.t,'s',4));
    $('time').value=f.t;
    $('time').setAttribute('aria-valuetext',when);
    txt('play',running?'Durdur':index===frames.length-1&&index>0?'Tekrar':index?'Sürdür':'Oynat');
    const cards=$('legs').children;
    f.legs.forEach((leg,i)=>{
      const card=cards[i];
      card.classList.toggle('limited',leg.limited);
      card.firstChild.lastChild.textContent=leg.limited?'Tork sınırı':leg.slip?'Kayma':leg.fy?'Temas':'Yüksüz';
      card.children[1].firstChild.style.width=Math.min(100,100*leg.peak/current.options.torque)+'%';
      card.lastChild.textContent=num(leg.fy,'N')+' · '+num(leg.peak,'N·m',3);
    });
    scene(f);chart();
  }

  function chart(){
    if(!current||!active||current.mode!==mode)return;
    const w=plot.clientWidth,h=plot.clientHeight;
    if(!w||!h)return;
    const [name,unit,scale]=curves[curve], old=refs[mode];
    const runs=old?[old,current]:[current];
    const max=Math.max(.001,...runs.map(r=>r.end));
    const peak=Math.max(.01,...runs.map(r=>Math.max(...r.frames.map(f=>f[curve]*scale))));
    const min=Math.min(0,...runs.map(r=>Math.min(...r.frames.map(f=>f[curve]*scale))));
    const ctx=plot.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);
    if(plot.width!==Math.round(w*dpr)||plot.height!==Math.round(h*dpr)){
      plot.width=Math.round(w*dpr);plot.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const left=w<370?48:62,right=w-20,top=14,bottom=h-28;
    canvasRect={left,right,max};
    const x=t=>left+(right-left)*t/max;
    const y=v=>bottom-(bottom-top)*(v-min)/(peak-min);
    const line=(ax,ay,bx,by,color,width=1)=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
    };
    ctx.font='12px system-ui,sans-serif';ctx.fillStyle='#466174';ctx.textBaseline='middle';
    ctx.textAlign='right';
    for(let i=0;i<=4;i++){
      const value=min+(peak-min)*i/4,py=y(value);
      line(left,py,right,py,'#dce6e7');
      ctx.fillText(fmt(value,peak>100?1:peak<.5?3:2),left-8,py);
    }
    ctx.textAlign='center';
    const ticks=w<490?3:6;
    for(let i=0;i<=ticks;i++){
      const t=max*i/ticks;
      line(x(t),top,x(t),bottom,'#e9efef');
      ctx.fillText(fmt(t,max<.1?4:2),x(t),h-12);
    }
    const draw=(r,reference)=>{
      ctx.setLineDash(reference?[5,4]:[]);
      ctx.strokeStyle=reference?'#ae5717':'#00796e';
      ctx.lineWidth=reference?2:2.3;
      ctx.beginPath();
      r.frames.forEach((f,i)=>{
        const px=x(f.t),py=y(f[curve]*scale);
        if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);
      });
      ctx.stroke();ctx.setLineDash([]);
    };
    for(const run of runs)draw(run,run!==current);
    const f=current.frames[index],px=x(f.t),value=f[curve]*scale;
    line(px,top,px,bottom,'#102839',1.3);
    ctx.beginPath();ctx.arc(px,y(value),5,0,2*Math.PI);ctx.fillStyle='#102839';ctx.fill();
    ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke();
    const caption=name+' · '+num(value,unit,curve==='peak'?3:2)+' · Zaman (s)';
    txt('key',caption);plot.setAttribute('aria-label',caption+' · '+num(f.t,'s',4));
  }

  function seek(t){
    const {frames,end}=current;
    instant=Math.max(0,Math.min(end,t));
    let lo=0,hi=frames.length-1;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(frames[mid].t<instant)lo=mid+1;else hi=mid;
    }
    index=lo>0 && instant-frames[lo-1].t<frames[lo].t-instant?lo-1:lo;
    paint();
  }
  function pause(){
    running=false;cancelAnimationFrame(animation);
    if(current)txt('play',index===current.frames.length-1&&index>0?'Tekrar':index?'Sürdür':'Oynat');
  }
  function tick(now){
    if(!active||!running)return;
    const step=(now-playingAt)*.001;
    if(step>=(stage.gpu ? .024 : .06)){
      playingAt=now;
      const next=instant+step*Number($('speed').value);
      if(next>=current.end)pause();
      seek(next);
    }
    if(running)animation=requestAnimationFrame(tick);
  }
  $('play').onclick=()=>{
    if(running)return pause();
    if(!current?.end)return;
    if(index===current.frames.length-1)seek(0);
    running=true;playingAt=performance.now();txt('play','Durdur');
    animation=requestAnimationFrame(tick);
  };
  $('time').oninput=()=>{pause();seek(+$('time').value)};
  $('time').onkeydown=e=>{
    const direction=['ArrowLeft','ArrowDown'].includes(e.key)?-1:['ArrowRight','ArrowUp'].includes(e.key)?1:0;
    if(direction){
      e.preventDefault();pause();
      seek(current.frames[Math.min(current.frames.length-1,Math.max(0,index+direction))].t);
    }
  };
  function inspect(t){
    pause();seek(t);
    if(canvas.getBoundingClientRect().bottom<90)canvas.scrollIntoView({block:'center'});
  }
  $('start').onclick=()=>inspect(0);
  $('end').onclick=()=>inspect(current.end);
  $('peak').onclick=()=>{selectCurve('fy');inspect(current.summary.peakTime)};
  $('torque-peak').onclick=()=>{
    selectCurve('peak');
    inspect(current.frames.reduce((best,f)=>f.peak>best.peak?f:best).t);
  };
  $('impact').onclick=()=>inspect(current.summary.airtime);
  plot.onpointerdown=e=>{
    if(!current||!canvasRect||$('time').disabled)return;
    const px=e.clientX-plot.getBoundingClientRect().left,{max,left,right}=canvasRect;
    pause();seek(max*(px-left)/(right-left));
  };
  function selectCurve(key){
    curve=key;
    for(const item of document.querySelectorAll('[data-curve]'))item.setAttribute('aria-pressed',String(item.dataset.curve===key));
    chart();
  }
  for(const b of document.querySelectorAll('[data-curve]'))b.onclick=()=>selectCurve(b.dataset.curve);
  $('pin').onclick=()=>{refs[mode]=current;updateSummary();chart()};
  $('clear').onclick=()=>{refs[mode]=null;if(current){updateSummary();chart()}};
  $('csv').onclick=()=>{
    const {n,C,options:o,frames,summary}=current;
    const cols=['mode','leg_count','gait','time_s','x_m','y_m','vx_m_s','vy_m_s','fx_n','fy_n','peak_nm','contacts','slipping','torque_limited',
      'mass_kg','gravity_m_s2','friction','stiffness_n_m','damping_ns_m','torque_limit_nm','energy_j','angle_deg','height_mm','upper_mm','lower_mm',
      'travel_mm','lift_mm','period_s','duty','early_stop'];
    for(let i=1;i<=n;i++)for(const k of ['fx_n','fy_n','peak_nm','slip','limited'])cols.push('leg_'+i+'_'+k);
    const lines=[cols.join(',')];
    for(const f of frames){
      const row=[mode,n,landing()?'':C.gait,f.t,f.x,f.y,f.vx,f.vy,f.fx,f.fy,f.peak,f.contacts,f.slip,f.limited,
        o.mass,o.gravity,o.mu,o.stiffness,o.damping,o.torque,landing()?o.energy:'',landing()?o.angle:'',C.height,C.upper,C.lower,
        ...(landing()?['','','','']:[C.travel,C.lift,C.period,C.duty]),Number(!!summary.stop)];
      for(const l of f.legs)row.push(l.fx,l.fy,l.peak,+l.slip,+l.limited);
      lines.push(row.join(','));
    }
    download('ThemyArc-'+n+'-'+mode+'.csv',lines.join('\r\n'),'text/csv;charset=utf-8');
  };

  function camera(yaw,elev){
    view.yaw=yaw;view.elev=Math.min(90,Math.max(0,elev));
    if(current&&!$('time').disabled)scene(current.frames[index]);
  }
  $('iso').onclick=()=>camera(26,18);
  $('side').onclick=()=>camera(0,0);
  $('top').onclick=()=>camera(0,90);
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,view.yaw,view.elev];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(drag)camera(drag[2]-(e.clientX-drag[0])*.5,drag[3]+(e.clientY-drag[1])*.4)};
  canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    camera(view.yaw+(e.key==='ArrowLeft'?-5:e.key==='ArrowRight'?5:0),view.elev+(e.key==='ArrowDown'?-5:e.key==='ArrowUp'?5:0));
  };
  function preset(key){
    opts={...defaults,...presets[key]};fromNitro=false;$('preset').value=key;
    updateFields();request();
  }
  function choose(next){
    if(next!==mode){mode=next;$('speed').value=landing()?'.25':'1'}
    updateFields();
    if(active)request();
  }
  function importJump(){
    Object.assign(opts,nitro());fromNitro=true;$('preset').value='custom';choose('land');
  }
  $('walk').onclick=()=>choose('walk');
  $('land').onclick=()=>choose('land');
  $('import').onclick=importJump;
  $('preset').onchange=()=>preset($('preset').value);
  $('reset').onclick=()=>{
    pause();instant=0;index=0;view.yaw=26;view.elev=18;
    refs[mode]=null;selectCurve('fy');
    $('speed').value=landing()?'.25':'1';
    preset('default');
  };
  $('model').onclick=()=>visit('sim');
  document.getElementById('walkNow').onclick=()=>{choose('walk');visit('physics')};
  document.getElementById('landNow').onclick=()=>{importJump();visit('physics')};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  const resize=new ResizeObserver(()=>{if(current&&active&&!$('time').disabled)paint()});
  resize.observe(canvas);resize.observe(plot);
  return {
    open(){active=true;updateFields();request()},
    close(){active=false;cancel()}
  };
}
