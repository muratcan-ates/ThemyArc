// Tarayıcıdaki aynı çözücüleri çevrimdışı bir Web Worker içinde çalıştır.
function runPhysicsCase({mode,n,C,options}){
  const solver={walk:TAwalk,land:TAlanding,balance:TAbalance,push:TApush,rough:TArough,fault:TArough}[mode];
  return solver.simulate(n,C,options);
}

function createPhysicsLab(api){
  'use strict';
  const {profile,goTo,download,nitro}=api;
  const $=key=>document.getElementById('ph-'+key);
  const txt=(key,text)=>{$(key).textContent=text};
  const fmt=(value,places=2)=>(Math.abs(value)<.5*10**(-places)?0:value).toLocaleString('tr-TR',{maximumFractionDigits:places,useGrouping:false});
  const num=(value,unit,digits=2)=>fmt(value,digits)+(unit==='°'?'':' ')+unit;
  const defaults={...TArough.defaults,energy:1,angle:45,slope:6,compression:30};
  const titles={walk:'YÜRÜYÜŞ',balance:'EĞİM',land:'İDEAL KALKIŞ',push:'BACAK İTİŞİ',rough:'ENGEBE',fault:'ARIZA'};
  const surfaces=Object.fromEntries(Array.from($('surface').options,o=>[o.value,o.text]));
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
    ['energy','Kalkış enerjisi',.05,8,.01,'J','energy-'],
    ['angle','Kalkış açısı',5,85,1,'°','energy-'],
    ['slope','Zemin eğimi',-12,12,.5,'°','slope-'],
    ['roughness','Engebe genliği',0,30,1,'mm','roughness-'],
    ['compression','İlk sıkışma',5,60,1,'mm','compression-']
  ];
  const curves={
    fy:['Dikey zemin kuvveti','N',1],
    peak:['En yüksek eklem torku','N·m',1],
    y:['Kalça yüksekliği','mm',1000],
    clearance:['Zemine dik uzaklık','mm',1000],
    error:['Zemine göre açı sapması','°',1],
    energy:['Hareket enerjisi','J',1],
    tilt:['Toplam eğilme','°',1/TAmodel.D],
    pitch:['Ön / arka açısı','°',1/TAmodel.D],
    roll:['Sağ / sol açısı','°',1/TAmodel.D],
    z:['Yanal konum','mm',1000],
    adjustment:['Ayak ayarı','mm',1000]
  };
  const canvas=$('robot'), plot=$('plot');
  const stage=createStage(canvas,$('floor'));
  const view={yaw:26,elev:18,zoom:1};
  const refs={};
  let opts={...defaults},mode='walk',curve='fy',active=false,running=false;
  let current=null,worker=null,job=0,timer=0,playingAt=0,animation=0,instant=0,index=0;
  let fromNitro=false,canvasRect=null,drag=null,focusLaunch=false;
  const uneven=()=>mode==='rough'||mode==='fault';
  const faultDefaults={failedLeg:0,faultAt:.25,recover:true,shift:true,cycles:1,drive:false,paced:true,
    imu:false,autoStride:false,autoLimit:36,...TAimu.defaults,...TAdrive.defaults,
    resilience:false,traction:false,adaptive:false,patch:'',surfaceLeg:'',
    localControl:false,autoRescue:true,independent:false,footMu:[.65,.25,.45,.55],dropLeg:0,dropMM:0,dropPct:45,
    route:'',avoid:true,economy:true,postX:190,postZ:102,postR:4,
    endurance:false,predictive:false,clearance:false,replan:false,terrainPlan:false,stabilityPlan:false,mobilityPlan:false,traversePlan:false,thermal:true,sag:true,resistanceOhm:.25,horizon:6,
    power:false,priority:'auto',tracking:true,charge:80,startTemp:25,
    ...TAresilience.defaults,impactPct:100*TAresilience.defaults.impactAt};
  const fault={...faultDefaults};
  function inputFor(overrides={}){
    const {n,C}=profile();
    const extra=mode==='fault'?{failedLeg:fault.failedLeg,faultAt:fault.faultAt,recover:n>=4&&fault.recover}:{};
    if(mode==='fault'&&n===4)Object.assign(extra,{tripod:true,shift:fault.shift,cycles:fault.cycles,
      drive:fault.drive,paced:fault.paced,speed:fault.speed,accel:fault.accel,delay:fault.delay,maxStride:fault.maxStride});
    if(extra.drive&&(overrides.paced??extra.paced)){
      extra.imu=fault.imu;
      if(extra.imu)Object.assign(extra,{noise:fault.noise,seed:fault.seed});
      extra.autoStride=overrides.autoStride??fault.autoStride;
      if(extra.autoStride)extra.maxStride=fault.autoLimit;
      if(fault.resilience&&extra.imu&&extra.autoStride&&(overrides.recover??extra.recover))
        Object.assign(extra,{resilience:true,traction:fault.traction,adaptive:fault.traction&&fault.adaptive,
          surfaceMu:fault.patch===''?undefined:+fault.patch,online:fault.online,reflex:fault.reflex,axis:fault.axis,
          impulse:fault.impulse,impactAt:fault.impactPct/100});
    }
    if(extra.resilience&&extra.traction&&(overrides.adaptive??extra.adaptive)){
      const local=overrides.localControl??fault.localControl;
      Object.assign(extra,{localControl:local,autoRescue:local&&(overrides.autoRescue??fault.autoRescue),
        footMu:fault.independent?fault.footMu.slice():undefined,
        surfaceLeg:fault.patch!==''&&fault.surfaceLeg!==''?+fault.surfaceLeg:undefined,
        dropLeg:fault.dropLeg,dropMM:fault.dropMM,dropAt:fault.dropPct/100});
      if(local&&fault.route&&(overrides.online??extra.online)){
        Object.assign(extra,{route:fault.route,avoid:fault.avoid});
        if(fault.power)Object.assign(extra,{power:true,priority:fault.priority,tracking:fault.tracking,
          charge:fault.charge,startTemp:fault.startTemp});
        else extra.economy=fault.economy;
        if(fault.power&&fault.endurance)Object.assign(extra,{endurance:true,cycles:fault.horizon,
          thermal:fault.thermal,sag:fault.sag,resistanceOhm:fault.resistanceOhm,
          predictive:!!((overrides.predictive??fault.predictive)&&(overrides.shift??fault.shift))});
        if(extra.endurance){
          extra.clearance=!!(extra.predictive&&(overrides.clearance??fault.clearance));
          extra.replan=!!(extra.clearance&&(overrides.replan??fault.replan));
          extra.terrainPlan=!!(extra.replan&&(overrides.terrainPlan??fault.terrainPlan));
          extra.stabilityPlan=!!(extra.terrainPlan&&(overrides.stabilityPlan??fault.stabilityPlan));
          extra.mobilityPlan=!!(extra.stabilityPlan&&(overrides.mobilityPlan??fault.mobilityPlan));
          extra.traversePlan=!!(extra.mobilityPlan&&(overrides.traversePlan??fault.traversePlan));
        }
        if(fault.route==='custom')extra.obstacles=[{x:fault.postX,z:fault.postZ,r:fault.postR}];
      }
    }
    return {mode,n,C,options:{...opts,...extra,...overrides}};
  }
  const jumping=()=>mode==='land'||mode==='push';
  const defaultCurve=()=>mode==='balance'?'error':uneven()?'tilt':'fy';
  const pattern=(n,C)=>n<4?(n===1?'Tek bacak':'Dönüşümlü'):(C.gait==='wave'?'Dalga':'İki grup');
  const legName=(n,i)=>n===1?'Tek bacak':(i%2?'Sağ ':'Sol ')+(1+Math.floor(i/2));
  const buttonState=(key,on)=>$(key).setAttribute('aria-pressed',String(on));
  const visit=tab=>{goTo(tab);window.scrollTo(0,0)};
  const terrainPanel=createTerrainPanel({$,txt,num,legName,onSelect(){
    pause();selectCurve('adjustment');paint();
  }});
  const routeView=createRouteView({$,legName,num,fmt,inspect,changeFault});
  const predictiveView=createPredictiveView({$,legName,num,fmt,inspect,changeFault});
  const clearanceView=createClearanceView({$,legName,num,fmt,inspect,changeFault});
  const enduranceView=createEnduranceView({$,legName,num,fmt,inspect,changeFault});
  const powerView=createPowerView({$,legName,num,fmt,inspect,changeFault});
  const contactView=createContactView({$,txt,legName,num,fmt,inspect,changeFault});
  const faultPanel=createFaultView({container:$('fault-view'),seek:inspect,legName,num});
  const shiftPanel=createShiftView({container:$('shift-view'),num,legName});
  const drivePanel=createDriveView({container:$('drive-view'),num,legName});
  const motorControls=[['speed','Hız sınırı',60,1200,20,'°/s'],
    ['accel','İvme sınırı',1000,100000,1000,'°/s²'],['delay','Arıza algılama',0,200,1,'ms'],
    ['maxStride','Adım boyu sınırı',12,36,1,'mm','stride'],
    ['autoLimit','Otomatik üst sınır',12,36,1,'mm','auto'],
    ['impulse','Darbe itkisi',-.6,.6,.01,'N·s','trial'],
    ['impactPct','İlk yürüyüş çevriminde',0,95,.1,'%','trial'],
    ['noise','Gürültü çarpanı',0,3,.1,'×','noise'],['seed','Gürültü tohumu',0,999,1,'','noise']];
  for(const [key,label,min,max,step,,group='motor'] of motorControls){
    const id='ph-motor-'+key;
    $(group+'-controls').insertAdjacentHTML('beforeend','<label class="t-slider" for="'+id+'"><span class="t-row">'+label+
      '<output id="'+id+'-value" for="'+id+'"></output></span><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>');
    $('motor-'+key).oninput=()=>{fault[key]=+$('motor-'+key).value;changeFault()};
  }

  function updateFaultFields(n,C){
    const select=$('failed-leg');
    if(select.options.length!==n){
      select.replaceChildren(...Array.from({length:n},(_,i)=>new Option(legName(n,i),i)));
      if(fault.failedLeg>=n)fault.failedLeg=0;
    }
    select.value=fault.failedLeg;
    const label='%'+fmt(100*fault.faultAt)+' · '+num(C.period*fault.faultAt,'s',4);
    $('fault-at').value=100*fault.faultAt;
    $('fault-at').setAttribute('aria-valuetext',label);
    txt('fault-when',label);
    $('recover').checked=n>=4&&fault.recover;
    $('recover').disabled=$('compare-recovery').hidden=n<4;
    $('tripod').hidden=n!==4;
    $('drive').checked=fault.drive;
    $('motor-detail').hidden=!fault.drive;
    $('paced').checked=fault.paced;
    $('feedback-settings').hidden=!fault.paced;
    $('imu').checked=fault.imu;
    $('sensor-settings').hidden=!fault.imu;
    $('autoStride').checked=fault.autoStride;
    $('stride-controls').hidden=fault.autoStride;
    $('auto-controls').hidden=!fault.autoStride;
    $('compare-paced').hidden=fault.paced&&(fault.imu||fault.autoStride);
    const cap=fault.traction&&fault.resilience&&fault.imu&&fault.recover?
      TAtraction.strideLimit(fault.autoLimit):fault.autoLimit;
    const plan=n===4&&fault.drive&&fault.paced&&fault.autoStride?
      TAstride.plan(C,TAground.create(opts.terrain,opts.roughness),cap):null;
    const available=!!plan&&fault.imu&&fault.recover;
    const trial=available&&fault.resilience;
    $('trial').hidden=!available;
    $('trial-settings').hidden=!trial;
    $('compare-stride').hidden=trial;
    if(trial)$('compare-recovery').hidden=true;
    for(const key of ['resilience','online','reflex','traction'])$(key).checked=fault[key];
    $('adaptive-settings').hidden=!fault.traction;
    $('adaptive').checked=fault.adaptive;
    $('compare-traction').hidden=fault.traction&&fault.adaptive;
    txt('compare-adaptive',fault.adaptive?'v0.11 ile karşılaştır':'v0.12 ile karşılaştır');
    $('patch').value=fault.patch;
    const entry=(fault.faultAt+1)*C.period+fault.delay/1000;
    txt('patch-note',fault.patch===''||opts.mu===+fault.patch?'Koşu boyunca μ '+fmt(opts.mu)+'.':
      'Başlangıçta μ '+fmt(opts.mu)+'. '+num(entry,'s')+' sonra μ '+fmt(+fault.patch)+
      (fault.cycles>1?', '+num(entry+C.period,'s')+' sonra yeniden μ '+fmt(opts.mu):'')+'.');
    txt('compare-traction',fault.traction?'v0.10 ile karşılaştır':'Yük denetimiyle karşılaştır');
    $('reflex').disabled=$('compare-reflex').hidden=!opts.stabilize;
    if(!opts.stabilize)$('reflex').checked=false;
    $('axis').value=fault.axis;
    txt('online-note',fault.online?'Kalkıştan önce üç ayak izi taranır. Kayma ve IMU uyarıları bir sonraki adımı kısaltabilir.':
      'İlk hedef korunur. Araziye göre yükseklik ayarı ve kayma ölçümü sürer.');
    txt('compare-online',fault.online?'Sabit adımla karşılaştır':'Her adımda seçimi karşılaştır');
    txt('slippery',opts.mu===.25?'Başlangıç sürtünmesine dön · 0,65':'Kaygan zemini dene · μ 0,25');
    const impactTime=(fault.faultAt+.5+fault.impactPct/100)*C.period+fault.delay/1000;
    const direction=fault.axis==='x'?(fault.impulse>0?'ileri':'geri'):(fault.impulse>0?'sağa':'sola');
    txt('impact-note',fault.impulse?num(impactTime,'s',4)+' anında '+direction+' doğru tek darbe. Kapatmak için itkiyi sıfırla.':
      'Dış darbe kapalı. Kayma ölçümü sürer.');
    $('selection').hidden=!plan;
    if(plan)txt('selection',plan.candidates.length+' adaydan '+num(plan.stride,'mm')+' seçildi. Bu adımda en dik eğim %'+
      fmt(100*plan.slope,1)+', en büyük kot farkı '+num(plan.relief,'mm')+'. '+
      (trial&&fault.online?'Geçişten sonra her kalkışta yeniden seçilir.':'Seçim koşu boyunca sabit.')+
      (trial&&fault.traction?' Yük denetiminde etkin sınır '+num(cap,'mm')+'.':''));
    const configured=fault.paced?TAdrive.profile(C,plan?Math.max(12,plan.stride):fault.maxStride):C;
    txt('motor-profile','Başlangıçta %'+fmt(100*configured.duty)+' basış, '+num(configured.travel,'mm')+
      ' adım ve '+num(configured.lift,'mm')+' kaldırma. '+(fault.paced?'Uyarlama ilk adımdan itibaren etkin.':'3B modeldeki yürüyüş korunur.'));
    for(const [key,,,,,unit] of motorControls){
      const el=$('motor-'+key),label=num(fault[key],unit);
      el.value=fault[key];el.setAttribute('aria-valuetext',label);
      txt('motor-'+key+'-value',label);
    }
    $('shift').checked=fault.shift&&fault.recover;
    $('cycles').value=fault.cycles;
    routeView.sync(fault,trial);
    powerView.sync(fault);
    const endurance=inputFor().options.endurance;
    enduranceView.sync(fault,endurance);
    predictiveView.sync(fault,endurance);
    clearanceView.sync(fault,endurance&&fault.shift&&fault.predictive);
    contactView.sync(fault,opts,(fault.faultAt+.5)*C.period+fault.delay/1000,C.period,trial);
    $('shift').disabled=$('compare-shift').hidden=!fault.recover;
    txt('shift-note',!fault.recover?'Ağırlık kaydırmayı denemek için adımları yeniden planla.':
      fault.shift?'Gövde, kalkacak ayağın yükünü diğer iki ayağa aktarmak için hareket eder.':
      'Yatay kaydırma kapalı. Gövde aynı miktarda alçalır, adım sırası ve süresi korunur.');
    txt('recovery-note',n<4?'Yeni adım sırası için 4 veya 8 bacaklı modeli seç.':
      fault.recover?'Sağlam ayaklar yarım çevrimde yeni sıraya geçer. Sonra birer birer kalkar.':
        'Sağlam ayaklar eski adım sırasını korur.');
  }

  for(const [key,label,min,max,step,,prefix=''] of controls){
    const group=document.createElement('label');
    group.htmlFor='ph-'+key;
    group.className='t-slider';
    group.innerHTML='<span class="t-row"><span id="ph-title-'+key+'">'+label+'</span><output id="ph-value-'+key+'" for="ph-'+key+'"></output></span>'+
      '<input id="ph-'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'">';
    $(prefix+'controls').appendChild(group);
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
    const push=mode==='push',balance=mode==='balance',rough=uneven();
    $('fault-options').hidden=$('break').hidden=mode!=='fault';
    $('steady').hidden=mode!=='fault'||n<4||!fault.recover;
    $('swing').hidden=mode!=='fault'||n!==4||!fault.recover;
    $('motor-settings').hidden=mode!=='fault'||n!==4;
    $('detect').hidden=$('power-peak').hidden=$('motor-settings').hidden||!fault.drive;
    if(mode==='fault')updateFaultFields(n,C);
    else $('mu').disabled=false;
    txt('profile',n+' bacak · '+(push?'Eş zamanlı itiş':jumping()?'Eş zamanlı iniş':pattern(n,C)));
    const start=mode==='fault'&&n===4&&fault.drive&&fault.paced?TAdrive.profile(C,fault.maxStride):C;
    txt('params',(jumping()?'':fmt(C.period,4)+' s · %'+fmt(start.duty*100,2)+' basış · ')+'Kalça '+fmt(C.height)+' mm');
    txt('title-energy',push?'İtiş enerjisi':'Kalkış enerjisi');
    txt('title-angle',push?'Hedef açı':'Kalkış açısı');
    txt('source',(fromNitro?'Kütle, açı ve enerji Nitro’daki kısa salımdan alındı. ':'')+
      (push?'Bacaklar sıkışık başlar. Gövdeyi yükseltmek için harcanan iş bu enerjiden düşülür.':'Enerjinin tamamı kalkış anındaki hareket enerjisidir.'));
    txt('height-title',rough?'Dikey açıklık':balance?'Zemine uzaklık':'Kalça yüksekliği');
    document.querySelector('[data-curve="y"]').textContent=rough?'Açıklık':balance?'Uzaklık':'Yükseklik';
    $('nitro').hidden=!jumping();
    $('grade').hidden=!balance&&!rough;
    $('slope-controls').hidden=!balance;
    $('surface').value=opts.terrain;
    $('roughness-controls').hidden=opts.terrain==='flat';
    $('terrain-options').hidden=$('compare-adapt').hidden=$('front').hidden=$('most-tilt').hidden=!rough;
    $('adapt').checked=opts.adapt;
    const sensing=mode==='fault'&&n===4&&fault.drive&&fault.paced&&fault.imu;
    const slot=$(sensing?'feedback-switch':'grade-switch');
    if($('balance-group').parentElement!==slot)slot.appendChild($('balance-group'));
    txt('stabilize-label',sensing?'Kapalı çevrim denge':'Gövdeyi dengele');
    txt('compare',sensing?'Geri beslemeyi karşılaştır':'Dengelemeyi karşılaştır');
    txt('goal',sensing?'Açı ve açısal hız tahminleri basan ayakların yükünü ayarlar. Kontrolü kapatırsan IMU ölçmeye devam eder.':
      rough?'Ayak uyumu her bacağın yüksekliğini ayrı ayarlar. Dengeleme gerçek gövde açısına göre yükü paylaştırır.':
      'Hedef gövdeyi zemine paralel tutmak. Negatif eğim iniş, pozitif eğim çıkış demek.');
    $('stabilize').checked=opts.stabilize;
    $('compression-controls').hidden=!push;
    $('deviation').hidden=!balance;
    $('feature').hidden=mode==='walk';
    $('thrust').hidden=$('takeoff').hidden=!push;
    $('impact').hidden=!jumping();
    for(const key of Object.keys(titles))buttonState(key,mode===key);
    for(const key of ['error','energy','pitch','roll','tilt','z','adjustment'])
      document.querySelector('[data-curve="'+key+'"]').hidden=key==='error'?!balance:key==='energy'?!push:!rough;
  }

  function message(text,warn=false){
    txt('state',text);$('state').classList.toggle('warn',warn);
  }
  function lock(locked){
    for(const k of ['play','time','start','impact','thrust','takeoff','deviation','compare','most-tilt','compare-adapt','peak','torque-peak','end','pin','clear','csv','break','steady','compare-recovery'])$(k).disabled=locked;
    for(const b of document.querySelectorAll('[data-curve]'))b.disabled=locked;
    $('robot').setAttribute('aria-busy',String(locked));
    for(const key of ['rough-view','level','fault-view','shift-view','drive-view','feedback-view'])$(key).setAttribute('aria-busy',String(locked));
    $('compare-online').disabled=$('compare-reflex').disabled=$('compare-stride').disabled=locked;
    $('resilience-view').setAttribute('aria-busy',String(locked));
    $('traction-view').setAttribute('aria-busy',String(locked));
    $('compare-traction').disabled=$('compare-adaptive').disabled=locked;
    $('compare-local').disabled=$('compare-rescue').disabled=locked;
    $('contact-view').setAttribute('aria-busy',String(locked));
    $('compare-economy').disabled=$('compare-avoid').disabled=locked;
    $('route-view').setAttribute('aria-busy',String(locked));
    $('power-view').setAttribute('aria-busy',String(locked));
    $('predictive-view').setAttribute('aria-busy',String(locked));
    $('clearance-view').setAttribute('aria-busy',String(locked));
    $('compare-clearance').disabled=locked;
    $('compare-replan').disabled=locked;
    $('compare-terrain-plan').disabled=locked;
    $('compare-stability-plan').disabled=locked;
    $('compare-mobility-plan').disabled=locked;
    $('compare-traverse-plan').disabled=locked;
    $('compare-predictive').disabled=locked;
    $('compare-tracking').disabled=locked;
    $('detect').disabled=$('power-peak').disabled=$('compare-paced').disabled=locked;
    $('swing').disabled=$('compare-shift').disabled=locked;
    $('fault-view').inert=locked;
    if(mode!=='fault')$('fault-view').hidden=true;
    for(const b of $('footsteps').children)b.disabled=locked;
    if(locked){
      drivePanel.setup(null);
      TAfeedbackView.update(null);
      TAresilienceView.update(null);
      TAtractionView.update(null);
      contactView.update(null);
      routeView.update(null);
      powerView.update(null);
      enduranceView.update(null);
      predictiveView.update(null);
      clearanceView.update(null);
      $('trial-key').hidden=true;
      if(mode!=='fault'||profile().n!==4)shiftPanel.setup(null);
      $('shift-result').hidden=true;
      if(!uneven())terrainPanel.setup(null);
      $('angles').hidden=$('velocity').hidden=$('energy-view').hidden=$('gain').hidden=$('phases').hidden=true;
      txt('hint','');
    }
  }
  function cancel(){
    clearTimeout(timer);job++;
    if(worker){worker.terminate();worker=null}
    pause();
  }
  function request(delay=0){
    if(!active)return;
    const input=inputFor();
    cancel();
    if(current && JSON.stringify(input)===current.id){
      lock(false);showRun();return;
    }
    const ticket=job;
    lock(true);message(input.options.endurance?'Yürüyüş hesaplanıyor · '+input.options.cycles+' çevrim…':'Kuvvetler hesaplanıyor…');
    const failed=reason=>{
      if(ticket!==job)return;
      lock(true);
      message(reason,true);
      terrainPanel.setup(null);
      shiftPanel.setup(null);
      $('fault-view').hidden=true;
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
      instant=0;index=0;focusLaunch=false;
      canvas.style.visibility=$('floor').style.visibility='';
      lock(false);showRun();
    };
    if(!jumping()&&(input.C.period<.1||input.C.period>15||input.C.duty<.01||input.C.duty>.99)){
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
    const slope=mode==='balance'?input.options.slope*TAmodel.D:0;
    for(const f of frames){
      if(mode==='balance')f.error=(f.pitch-slope)/TAmodel.D;
      if(mode==='push')f.energy=input.options.mass*(f.vx*f.vx+f.vy*f.vy)/2;
    }
    const end=frames[frames.length-1].t;
    if(mode==='fault')summary.postDuration=summary.postTilt===null?null:end-summary.faultTime;
    const minX=Math.min(...frames.map(f=>f.x))*1000,maxX=Math.max(...frames.map(f=>f.x))*1000;
    const minZ=Math.min(...frames.map(f=>f.z??0))*1000,maxZ=Math.max(...frames.map(f=>f.z??0))*1000;
    const span=Math.min(370,Math.max(maxX-minX,maxZ-minZ));
    const ground=uneven()?TAground.create(input.options.terrain,input.options.roughness):null;
    const ceiling=Math.min(500,Math.max(...frames.map(f=>1000*(f.y-f.x*Math.tan(slope)))));
    const maxLeg=Math.max(.001,...frames.map(f=>Math.max(...f.legs.map(l=>Math.hypot(l.fx,l.fy,l.fz??0)))));
    const trace=frames.filter((_,i)=>i%3===0||i===frames.length-1).map(f=>[f.x*1000,f.y*1000,(f.z??0)*1000]);
    const marks=mode==='push'&&summary.airtime?[1000*summary.takeoffX,1000*summary.impactX]:
      mode==='land'?[0,1000*summary.range]:[0];
    return {...input,...result,id:JSON.stringify(input),end,minX,maxX,minZ,maxZ,span,ceiling,slope,ground,
      forceScale:Math.min(260,82/maxLeg),trace,marks};
  }

  function showRun(){
    const {n,frames,summary:s,end}=current;
    $('impact').disabled=!s.airtime;
    $('takeoff').disabled=$('thrust').disabled=!s.takeoffTime;
    $('deviation').disabled=!end;
    $('most-tilt').disabled=!end;
    terrainPanel.setup(current);
    shiftPanel.setup(current);
    drivePanel.setup(current);
    $('detect').disabled=!(s.detectTime<=end);
    $('power-peak').disabled=s.powerTime==null;
    $('fault-view').hidden=mode!=='fault';
    if(mode==='fault'){
      faultPanel.setup(current);
      $('break').disabled=$('most-tilt').disabled=s.postTilt===null;
      $('steady').disabled=!s.order.length||s.transitionEnd>end;
      $('swing').disabled=!s.swing||s.transitionEnd+s.swing/2>end;
      txt('hint',s.postTilt===null?'Planlanan arıza anına ulaşılamadı.':
        legName(n,current.options.failedLeg)+' · '+num(s.faultTime,'s',4)+' anında devre dışı · Kırmızı çarpı bağlantı yerini gösterir.');
    }
    $('angles').hidden=mode!=='balance';
    $('velocity').hidden=mode!=='push';
    $('phases').hidden=mode!=='push'||!s.airtime;
    if(mode==='balance')txt('hint',s.stop?'Deney erken durdu. Son an düğmesiyle durma konumunu incele.':
      'En büyük açı sapması '+num(s.maxError/TAmodel.D,'°',3)+' · '+num(s.errorTime,'s',4));
    if(mode==='push')txt('hint',s.airtime?'İtiş '+num(s.takeoffTime*1000,'ms',1)+' · Uçuş '+num(s.airtime*1000,'ms',1):'Kalkış gerçekleşmedi.');
    if(mode==='land')txt('hint',s.airtime?'İlk temas '+num(s.airtime*1000,'ms',1)+' sonra.':'Uçuş hesaplanamadı.');
    if(mode==='rough')txt('hint',surfaces[opts.terrain]+' · En büyük eğilme '+num(s.maxTilt/TAmodel.D,'°',3)+' · '+num(s.tiltTime,'s',4));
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
      mode==='fault'?'Arızadan sonraki '+num(end-s.faultTime,'s',4)+' içinde ileri eksendeki hareket '+num(s.postDistance*1000,'mm')+', en büyük eğilme '+num(s.postTilt/TAmodel.D,'°',3)+'.':
      uneven()?'Gövdenin ileri eksenindeki yer değişimi '+num(s.distance*1000,'mm')+', yanal yer değişimi '+num(s.drift*1000,'mm')+'. En büyük ayak düzeltmesi '+num(s.maxAdjustment*1000,'mm')+'.':
      mode==='push'?'Kalkışta '+num(s.takeoffEnergy,'J',4)+' hareket enerjisi kaldı. Kalkış açısı '+fmt(s.takeoffAngle)+'°, uçuş mesafesi '+num(s.range*100,'cm')+'.':
      mode==='land'?'İlk temasta aşağı yönlü hız '+num(s.impactSpeed,'m/s')+'. En yüksek dikey kuvvet gövde ağırlığının '+fmt(s.maxForce/(opts.mass*opts.gravity),2)+' katı.':
      mode==='balance'?fmt(opts.slope)+'° eğimde dengeleme '+(opts.stabilize?'açık':'kapalı')+'. Bir çevrimde yatay yer değişimi '+num(s.distance*1000,'mm')+'. Zemine en yakın anda gövde merkezinin uzaklığı '+num(s.minClearance*1000,'mm')+'.':
      'Bir çevrimde yatay yer değişimi '+num(s.distance*1000,'mm')+'. Ortalama hız '+num(s.distance*1000/end,'mm/s')+'.';
    const limit=s.limitTime>0||s.torqueBound;
    const note=mode==='push'&&!s.torqueBound?' İnişte en az bir eklem tork sınırına ulaştı.':' En az bir eklem tork sınırına ulaştı.';
    const clipped=s.saturationTime>0?' Erişim sınırı nedeniyle en az bir ayak ayarı '+num(s.saturationTime*1000,'ms',1)+' boyunca kısıtlandı.':'';
    message(reason+clipped+(limit?note:''),!!s.stop||limit||!!clipped);
    updateSummary();
    index=Math.min(index,frames.length-1);
    paint();
  }

  function description(run){
    const {n,options:o}=run;
    const C=o.drive&&o.paced?{...TAdrive.profile(run.C,o.maxStride),travel:run.summary.initialTravel}:run.C;
    const gait=run.mode==='land'||run.mode==='push'?
      num(o.energy,'J',4)+' · '+fmt(o.angle)+'°'+(run.mode==='push'?' · sıkışma '+num(o.compression,'mm'):''):
      pattern(n,C)+' · %'+fmt(C.duty*100)+' · '+num(C.period,'s',4)+' · adım '+num(C.travel,'mm')+' · kaldırma '+num(C.lift,'mm')+
      (['rough','fault'].includes(run.mode)?' · '+surfaces[o.terrain]+(o.terrain==='flat'?'':' '+num(o.roughness,'mm'))+
        ' · ayak uyumu '+(o.adapt?'açık':'kapalı')+' · dengeleme '+(o.stabilize?'açık':'kapalı'):
        run.mode==='balance'?' · eğim '+fmt(o.slope)+'° · dengeleme '+(o.stabilize?'açık':'kapalı'):'');
    const loss=run.mode==='fault'?' · '+legName(n,o.failedLeg)+' arızası '+num(run.summary.faultTime,'s',4)+
      ' · '+(o.recover?'yeni adım sırası':'eski adım sırası')+
      (o.tripod?' · '+o.cycles+' çevrim'+(o.recover?' · kaydırma '+(o.shift?'açık':'kapalı'):''):''):'';
    const motor=o.drive?' · '+num(o.speed,'°/s')+' · '+num(o.accel,'°/s²')+' · gecikme '+num(o.delay,'ms')+
      (o.paced?' · uyarlanmış adım':'')+(o.autoStride?' · otomatik':'')+
      (o.imu?' · IMU '+fmt(o.noise)+'× · tohum '+o.seed:'')+
      (o.resilience?' · yük denetimi '+(o.traction?'açık':'kapalı')+(o.adaptive?' · değişen tutunmaya uyum':'')+' · '+(o.online?'her adımda seçim':'sabit hedef')+' · '+o.axis.toUpperCase()+' '+num(o.impulse,'N·s')+
        ' · %'+fmt(100*o.impactAt)+' · ek sönüm '+(o.reflex&&o.stabilize?'açık':'kapalı'):''):'';
    const grip=o.footMu?o.footMu.map(v=>fmt(v)).join(' / '):fmt(o.mu);
    const patch=o.surfaceMu!=null&&(o.footMu||o.surfaceMu!==o.mu)?
      (o.surfaceLeg!=null?' · '+legName(n,o.surfaceLeg):'')+' → '+fmt(o.surfaceMu)+
      (o.cycles>1?' → '+(o.surfaceLeg!=null?fmt(o.footMu?.[o.surfaceLeg]??o.mu):grip):''):'';
    const course=o.route?' · '+$('route').selectedOptions[0].text+' · kaçınma '+(o.avoid?'açık':'kapalı')+
      (o.power?' · '+powerView.labels[o.priority]+' · diz frenlemesi '+(o.tracking?'uyarlamalı':'standart'):
      ' · enerji seçimi '+(o.economy?'açık':'kapalı')):'';
    const contact=course+(o.localControl?' · bağımsız ölçüm':'')+(o.dropMM?' · '+legName(n,o.dropLeg)+
      ' altında '+num(o.dropMM,'mm')+' düşüş · kurtarma '+(o.autoRescue?'açık':'kapalı'):'');
    return n+' bacak · '+gait+loss+motor+' · '+num(o.mass,'kg')+' · μ '+grip+patch+contact+' · '+num(o.torque,'N·m')+
      ' · '+num(o.stiffness,'N/m')+' · '+num(o.damping,'N·s/m')+' · '+num(o.gravity,'m/s²')+
      ' · '+fmt(C.upper)+' + '+fmt(C.lower)+' mm · kalça '+fmt(C.height)+' mm'+(run.summary.stop?' · erken durdu':'');
  }
  function energyBudget(s){
    const o=current.options;
    const lift=Math.max(0,s.work-s.takeoffEnergy), unused=Math.max(0,o.energy-s.work);
    txt('budget-total',num(o.energy,'J',4));
    txt('energy-out',num(s.takeoffEnergy,'J',4));
    txt('energy-lift',num(lift,'J',4));
    txt('energy-left',num(unused,'J',4));
    $('kinetic-bar').style.width=(100*s.takeoffEnergy/o.energy)+'%';
    $('lift-bar').style.width=(100*lift/o.energy)+'%';
    const ideal=2*o.energy*Math.sin(2*o.angle*TAmodel.D)/(o.mass*o.gravity);
    const flight=s.airtime?'Bacak itişiyle havada '+num(s.range*100,'cm')+' yol alındı.':'İtiş başlamadığı için enerji harcanmadı.';
    const angle=s.frictionBound?' Sürtünme sınırı kalkışı dikleştirdi.':s.reachBound?' Yatayda 50 mm erişim sınırı kalkışı dikleştirdi.':'';
    txt('comparison','Aynı enerji ve hedef açıyla ideal uçuş mesafesi '+num(ideal*100,'cm')+'. '+flight+
      angle+(s.torqueBound?' Tork sınırı nedeniyle enerjinin tamamı aktarılamadı.':''));
  }

  function updateSummary(){
    const old=refs[current.mode], s=current.summary;
    $('gain').hidden=true;
    // Tek bir seçeneğin değiştiği tam çevrimlerde etkiyi ayrı hesapla.
    const rough=uneven(),loss=mode==='fault';
    txt('summary-title',loss?'Arıza sonrası':'Deney özeti');
    const toggle=old&&(rough||mode==='balance')&&(loss?['recover','stabilize','adapt','shift','paced','autoStride','online','reflex','traction','adaptive','localControl','autoRescue','avoid','economy','tracking']:['stabilize','adapt']).find(k=>
      old.id===JSON.stringify(inputFor({[k]:!current.options[k]})));
    if(toggle&&loss){
      const [on,off]=current.options[toggle]?[s,old.summary]:[old.summary,s];
      const label={recover:'Yeniden planlama',adapt:'Ayak uyumu',stabilize:s.imu?'Geri besleme':'Dengeleme',
        shift:'Ağırlık kaydırma',paced:'Servoya uyarlama',autoStride:'Otomatik adım',
        online:'Her adımda seçim',reflex:'Ek sönüm',traction:'Yük denetimi',adaptive:'Değişen tutunmaya uyum',
        localControl:'Bağımsız ölçüm ve motor uyarlaması',autoRescue:'Otomatik kurtarma',
        avoid:'Engelden kaçınma',economy:'Enerjiye göre seçim',tracking:'Uyarlamalı diz frenlemesi'}[toggle];
      if(toggle==='avoid'||toggle==='economy'||toggle==='tracking'){
        const result=r=>r.route.hit?'engelle kesişme '+num(r.route.hit.t,'s',3):r.route.blocked?'geçit kapalı':
          r.stop?'erken durdu':num(1000*r.walkDistance,'mm')+' ilerleme, '+num(r.route.walkJ,'J')+
          (r.route.perM==null?'':', '+num(r.route.perM,'J/m',1))+
          ', en büyük servo hatası '+num(r.maxError/TAmodel.D,'°');
        txt('gain',label+' kapalıyken '+result(off)+'. Açıkken '+result(on)+'.');
        $('gain').hidden=false;
        return;
      }
      const result=r=>r.postTilt===null?'arıza öncesi durdu':
        num(r.postTilt/TAmodel.D,'°',3)+' eğilme ve '+num(r.postDistance*1000,'mm')+' ileri eksen hareketi'+(r.stop?' (erken durdu)':'');
      let extra='';
      if(!on.stop&&!off.stop){
        if(toggle==='paced')extra=' Tüketim '+num(off.energy,'J')+' → '+num(on.energy,'J')+
          ', en büyük takip hatası '+num(off.maxError/TAmodel.D,'°')+' → '+num(on.maxError/TAmodel.D,'°')+'.';
        if(on.walkDistance!=null&&off.walkDistance!=null){
          if(['online','traction','adaptive','localControl'].includes(toggle))extra=' Geçiş sonrası ilerleme '+num(1000*off.walkDistance,'mm')+' → '+num(1000*on.walkDistance,'mm')+
            ', doğrulanan kayma '+num(1000*off.resilience.slip.distance,'mm')+' → '+num(1000*on.resilience.slip.distance,'mm')+'.';
          if(toggle==='adaptive'||toggle==='localControl')extra+=' En büyük takip hatası '+num(off.maxError/TAmodel.D,'°')+' → '+num(on.maxError/TAmodel.D,'°')+
            ', ikiden az temasla geçen süre '+num(1000*off.walkUnderTwo,'ms',3)+' → '+num(1000*on.walkUnderTwo,'ms',3)+'.';
          if(toggle==='autoRescue'){
            const elapsed=r=>!r.drop?.lost?'kayıp yok':r.drop.restoredAt==null?'doğrulanmadı':num(1000*(r.drop.restoredAt-r.drop.t),'ms');
            extra=' Yükün doğrulanması '+elapsed(off)+' → '+elapsed(on)+'.';
          }
          if(['traction','adaptive','localControl','autoRescue'].includes(toggle)){
            const count=r=>r.strides.reduce((n,c)=>n+c.steps.length,0);
            extra+=' Doğrulanan adım sayısı '+count(off)+' → '+count(on)+'.';
          }
          if(toggle==='reflex'){
            const elapsed=({resilience:{impact:a}})=>!a.applied?'darbe yok':a.recoveredAt==null?'ölçülemedi':num((a.recoveredAt-a.t)*1000,'ms');
            extra=' Toparlanma süresi '+elapsed(off)+' → '+elapsed(on)+'.';
          }
          if(toggle==='autoStride')extra=' Geçiş sonrası net ilerleme '+num(off.stride,'mm')+' adımla '+num(off.walkDistance*1000,'mm')+
            ', '+num(on.stride,'mm')+' adımla '+num(on.walkDistance*1000,'mm')+'.';
          if(toggle==='stabilize'&&s.imu)extra=' Geçiş sonrası en büyük eğilme '+num(off.walkTilt/TAmodel.D,'°',3)+
            ' → '+num(on.walkTilt/TAmodel.D,'°',3)+', en az yüklü ayak sayısı '+off.walkMinContacts+' → '+on.walkMinContacts+'.';
        }
      }
      txt('gain',label+' kapalıyken '+result(off)+', açıkken '+result(on)+'.'+extra+
        (on.stop||off.stop?' Deney erken durduğu için fark hesaplanmadı.':''));
      $('gain').hidden=false;
    }else if(toggle&&!s.stop&&!old.summary.stop){
      const key=rough?'maxTilt':'maxError';
      const [on,off]=opts[toggle]?[s[key],old.summary[key]]:[old.summary[key],s[key]];
      const change=off>1e-9?100*(on/off-1):0;
      const what=toggle==='adapt'?'Ayak uyumu':'Dengeleme';
      const result=Math.abs(change)>=.05?' En büyük '+(rough?'eğilmeyi':'sapmayı')+' %'+fmt(Math.abs(change),1)+(change<0?' azalttı.':' artırdı.'):'';
      txt('gain',what+' kapalıyken en büyük '+(rough?'eğilme ':'sapma ')+num(off/TAmodel.D,'°',3)+
        ', açıkken '+num(on/TAmodel.D,'°',3)+'.'+result);
      $('gain').hidden=false;
    }
    $('energy-view').hidden=mode!=='push';
    if(mode==='push')energyBudget(s);
    $('clear').hidden=$('key-old').hidden=!old;
    txt('pin',old?'Referansı değiştir':'Referans al');
    txt('saved',old?'Referans · '+description(old):'Bu sonucu referans alıp tek bir ayarı değiştirerek etkisini görebilirsin.');
    const metrics=loss?[
      ['postTilt','En büyük eğilme','°',1/TAmodel.D],['postDistance','İleri eksende hareket','mm',1000],
      ['postDrift','Yanal yer değişimi','mm',1000],['postMinContacts','En az yüklü ayak','ayak',1],
      ['postPeakForce','Dikey kuvvet tepesi','N',1],['postTorque','Tork tepesi','N·m',1],
      ['postSlipTime','Sürtünme sınırında','s',1],['postDuration','İzlenen süre','s',1]
    ]:[
      ...(jumping()?[['range','Uçuş mesafesi','cm',100],['maxCompression','İnişte sıkışma','mm',1000]]:
        rough?[['maxTilt','En büyük eğilme','°',1/TAmodel.D],['maxPitch','Ön / arka tepe','°',1/TAmodel.D],
          ['maxRoll','Sağ / sol tepe','°',1/TAmodel.D],['maxAdjustment','En büyük ayak ayarı','mm',1000],
          ['distance','İleri eksende hareket','mm',1000],['drift','Yanal yer değişimi','mm',1000]]:
        [['distance','Yatay yer değişimi','mm',1000],mode==='balance'?['maxError','En büyük sapma','°',1/TAmodel.D]:
          ['minHeight','En düşük kalça','mm',1000]]),
      ['maxForce','Dikey kuvvet tepesi','N',1],['maxTorque','Tork tepesi','N·m',1]
    ];
    const panel=$('metrics');
    panel.replaceChildren();
    for(const [key,label,unit,scale] of metrics){
      const places=unit==='N·m'||unit==='°'||unit==='s'?3:2;
      const item=document.createElement('div');
      const title=document.createElement('dt');title.textContent=label;
      const value=document.createElement('dd');
      const missing=s[key]==null||(jumping()&&!s.airtime&&['range','maxCompression'].includes(key));
      value.textContent=missing?'—':num(s[key]*scale,unit,places);
      if(old&&!missing&&!(loss&&(s.stop||old.summary.stop))&&!(jumping()&&!old.summary.airtime&&['range','maxCompression'].includes(key))){
        const small=document.createElement('small');
        const diff=(s[key]-old.summary[key])*scale;
        small.textContent='Fark '+(diff>0.5*10**(-places)?'+':'')+num(diff,unit,places);
        value.appendChild(small);
      }
      item.append(title,value);panel.appendChild(item);
    }
    $('shift-result').hidden=!s.swing;
    if(s.swing){
      const plan=(s.resilience?.online?'Başlangıç seçimi ':'Adım ')+num(s.stride,'mm')+' · Kaldırma '+num(s.lift,'mm')+' · Salınım '+num(s.swing*1000,'ms')+'. ';
      const steps=s.strides.reduce((count,row)=>count+row.steps.length,0);
      const count=s.strides.length?' Tamamlanan '+s.strides.length+' çevrimde '+steps+' adım doğrulandı.':'';
      const distances=current.options.drive&&s.strides.length?' Çevrim başına ilerleme '+
        s.strides.map(row=>num(row.distance*1000,'mm')).join(' / ')+'.'+
        (s.strides.some(row=>row.distance<=0)?' En az bir çevrimde ileri hareket yok.':''):'';
      txt('shift-result',plan+(s.walkDistance==null?'Geçiş tamamlanamadı.':
        'Geçişten sonra '+num(1000*s.walkDistance,'mm')+' net ilerleme, '+num(s.walkTilt/TAmodel.D,'°',3)+
        ' en büyük eğilme ve en az '+s.walkMinContacts+' yüklü ayak.')+count+distances+
        (s.freeTime>0?' Arıza sonrası toplam '+num(s.freeTime*1000,'ms')+' boyunca yük taşıyan ayak yoktu.':''));
    }
    if(loss){
      txt('times',s.postTilt===null?'Arızadan önce durdu. Arıza sonrası ölçüm yok.':
        'Ölçüm arıza anında başlar ve geçişi kapsar. Sürtünme süresi, en az bir ayağın sınıra ulaştığı aralıkların toplamıdır.'+
        (s.stop||old?.summary.stop?' Erken duruşta yalnız izlenen süre dikkate alınır.':''));
      return;
    }
    const thrust=mode==='push'&&s.airtime?'Dikey itiş '+num(s.maxPushForce,'N')+' · İlk temas '+num(s.impactTime*1000,'ms',1)+' · ':'';
    const info=jumping()&&s.airtime?thrust+'Uçuş '+num(s.airtime*1000,'ms',1)+' · Son konum '+num(s.distance*100,'cm')+' · ':'';
    txt('times',info+'Sürtünme sınırında '+num(s.slipTime*1000,'ms',1)+' · Tork sınırında '+num(s.limitTime*1000,'ms',1)+
      '. Süreler en az bir ayağın sınıra ulaştığı aralıkların toplamıdır.'+(s.stop||old?.summary.stop?' Erken duran deneyde sonuçlar yalnız hesaplanan aralığı kapsar.':''));
  }

  function scene(f){
    const {n,C,span,ceiling,minX,maxX,forceScale,trace,marks,slope}=current;
    const x=1000*f.x,h=1000*f.y;
    const pose=uneven()?TArough.pose(n,C,f):mode==='balance'?TAbalance.pose(n,C,f):
      jumping()?TApush.pose(n,C,f):Array.from({length:n},(_,i)=>{
        const s=TAmodel.leg(n,i,f.phase,C);
        for(const joint of ['mount','hip','knee','foot'])if(s[joint])s[joint][1]+=h-C.height;
        return s;
      });
    for(const [i,s] of pose.entries()){
      s.load=f.legs[i];s.down=s.load.fy>0;
    }
    // Sabit ölçekle başla, görüş alanından uzun uçuşlarda hareketi izle.
    const focus=(lo,hi,v)=>hi-lo<=span?(lo+hi)/2:Math.max(lo+span/2,Math.min(hi-span/2,v));
    const focusX=focus(minX,maxX,x);
    const dynamic={x,ceiling,focusX,span,forceScale,trace,marks,pitch:f.pitch||0,
      rise:Math.max(0,h-x*Math.tan(slope)-ceiling)};
    if(mode==='balance'){
      dynamic.slope=slope;
      dynamic.maxPitch=Math.abs(slope)+current.summary.maxError;
    }
    if(uneven()){
      const {ground,summary,options,minZ,maxZ}=current;
      Object.assign(dynamic,{ground,z:1000*f.z,focusZ:focus(minZ,maxZ,1000*f.z),showCenter:mode==='fault'&&n===4,
        roll:f.roll,maxPitch:summary.maxPitch,maxRoll:summary.maxRoll,
        roughness:options.terrain==='flat'?0:options.roughness,rise:0,ceiling:summary.maxHeight*1000});
    }
    if(f.resilience){
      const a=current.summary.resilience.impact;
      dynamic.slipping=f.resilience.active;
      dynamic.posts=current.summary.route?.posts;
      if(f.dropped)dynamic.drop=current.summary.drop;
      // Bir kez uygulanan itkinin yön işareti oynatmada 200 ms görünür.
      if(a.applied&&f.t>=a.t&&f.t-a.t<.2)dynamic.kick=a;
    }
    stage.draw({...view,n,C:{...C,height:h},selected:uneven()?terrainPanel.selected:-1,tracks:false,dynamic},pose);
  }

  function faultStage(f,s){
    if(f.t<s.faultTime)return 'before';
    if(f.t<s.detectTime)return 'waiting';
    if(!s.order.length)return 'unchanged';
    return f.t<s.transitionEnd?'transition':'replanned';
  }
  function paint(){
    if(!active||!current)return;
    const {frames,summary:s,n,end}=current;
    const f=frames[index];
    TAfeedbackView.update(current,f);
    TAresilienceView.update(current,f,inspect);
    TAtractionView.update(current,f,inspect);
    contactView.update(current,f);
    routeView.update(current,f);
    powerView.update(current,f,refs[mode]);
    enduranceView.update(current,f);
    predictiveView.update(current,f,refs[mode]);
    clearanceView.update(current,f,refs[mode]);
    $('trial-key').hidden=!f.resilience;
    const flight=mode==='push'?f.stage==='flight':mode==='land'&&f.t<s.airtime;
    const impact=jumping()&&s.airtime&&f.t===(s.impactTime??s.airtime);
    const stageName=mode==='fault'?faultStage(f,s):null;
    const lost=mode==='fault'&&stageName!=='before';
    txt('label','ARC / 0'+n+' · '+titles[mode]);
    const hit=s.resilience?.impact;
    const sliding=f.resilience?.active;
    const step=s.route?.plans[f.resilience?.step-1];
    txt('status',s.stop&&index===frames.length-1?'Deney durdu':
      step&&(step.side||step.arc)&&f.t-step.t<.25?legName(n,step.leg)+' · Engelden kaçınma':
      s.drop?.lost&&Math.abs(f.t-s.drop.t)<1e-8?legName(n,s.drop.leg)+' · Temas kaybı':
      f.rescue?.stage==='searching'?legName(n,f.rescue.leg)+' · Kurtarma adımı':
      s.drop?.restoredAt===f.t?legName(n,s.drop.leg)+' · Yük doğrulandı':
      hit?.applied&&f.t===hit.t?'Darbe · '+num(Math.abs(hit.impulse),'N·s'):
      f.traction?.stage==='blocked'?legName(n,f.traction.leg)+' · İleri salınım engellendi':
      f.traction?.stage==='released'?legName(n,f.traction.leg)+' · Yük aktarıldı':
      sliding?'Kayma · '+f.legs.map((_,i)=>sliding&(1<<i)?legName(n,i):'').filter(Boolean).join(', '):
      f.resilience?.reacting?'IMU · ek sönüm':
      hit?.recoveredAt===f.t?'Gövde dengelendi':
      stageName?{before:'Arıza öncesi',waiting:'Algılama bekleniyor',transition:'Yeni sıraya geçiş',replanned:'Yeni adım sırası',unchanged:'Eski adım sırası'}[stageName]:
      f.stage==='push'?'Bacak itişi':flight?(f.t===s.takeoffTime?'Kalkış':'Serbest uçuş'):
      impact?'İlk temas':jumping()&&f.y>current.C.height/1000+1e-9?'Sekme':
      f.limited?'Tork sınırında':f.slip?'Sürtünme sınırında':f.contacts?'Zemin teması':f.t===0?'Başlangıç':'Yüksüz');
    txt('contact',lost&&n===1?'Destek yok':f.contacts+' / '+(lost?n-1:n)+' yükte');
    $('contact').classList.toggle('bad',!!f.limited);
    txt('x',num(1000*f.x,'mm',1));txt('y',num(1000*(f.clearance??f.y),'mm',1));
    if(uneven())terrainPanel.draw(f,n);
    if(mode==='fault'){faultPanel.draw(f);if(n===4){shiftPanel.draw(f);drivePanel.draw(f)}}
    if(mode==='balance'){
      txt('terrain',fmt(current.options.slope)+'°');txt('body',fmt(f.pitch/TAmodel.D,3)+'°');
      txt('error',fmt(f.error,3)+'°');
    }
    if(mode==='push'){
      txt('vx',num(f.vx,'m/s',3));txt('vy',num(f.vy,'m/s',3));txt('kinetic',num(f.energy,'J',4));
    }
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
      card.classList.toggle('offline',!!leg.disabled);
      card.firstChild.lastChild.textContent=leg.disabled?'Arızalı':sliding&(1<<i)?'Kayıyor':leg.limited?'Tork sınırı':leg.slip?'Sürtünme sınırı':leg.fy?'Temas':'Yüksüz';
      card.children[1].firstChild.style.width=Math.min(100,100*leg.peak/current.options.torque)+'%';
      card.lastChild.textContent=num(leg.fy,'N')+' · '+num(leg.peak,'N·m',3);
    });
    scene(f);chart();
  }

  function chart(){
    if(!current||!active||current.mode!==mode)return;
    const w=plot.clientWidth,h=plot.clientHeight;
    if(!w||!h)return;
    const field=(mode==='balance'||uneven())&&curve==='y'?'clearance':curve;
    const [label,unit,scale]=curves[field], foot=terrainPanel.selected;
    const name=field==='adjustment'?legName(current.n,foot)+' · '+label:
      uneven()&&field==='clearance'?'Dikey açıklık':label;
    const old=field==='adjustment'&&refs[mode]?.n!==current.n?null:refs[mode];
    $('key-old').hidden=!old;
    const missing=f=>field==='adjustment'&&f.legs[foot].disabled;
    const reading=f=>scale*(field==='adjustment'?f.legs[foot].adjustment:f[field]);
    const runs=old?[old,current]:[current];
    const until=r=>r.summary.airtime?Math.min(r.end,r.summary.impactTime+.05):0;
    if(focusLaunch&&current.frames[index].t>until(current))focusLaunch=false;
    const max=Math.max(.001,...runs.map(r=>focusLaunch?until(r):r.end));
    const samples=r=>focusLaunch?r.frames.filter(f=>f.t<=max):r.frames;
    const peak=Math.max(.01,...runs.map(r=>Math.max(...samples(r).map(reading))));
    const min=Math.min(0,...runs.map(r=>Math.min(...samples(r).map(reading))));
    const ctx=plot.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);
    if(plot.width!==Math.round(w*dpr)||plot.height!==Math.round(h*dpr)){
      plot.width=Math.round(w*dpr);plot.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const left=w<370?48:62,right=w-20,top=14,bottom=h-28;
    canvasRect={left,right,max};
    const x=t=>left+(right-left)*t/max;
    const y=v=>bottom-(bottom-top)*(v-min)/(peak-min);
    if(mode==='push'&&current.summary.airtime){
      const {takeoffTime,impactTime}=current.summary;
      for(const [start,end,color] of [[0,takeoffTime,'#d5eee7'],[takeoffTime,impactTime,'#fff0d9'],[impactTime,current.end,'#ebf1f3']]){
        ctx.fillStyle=color;
        ctx.fillRect(x(start),top,x(Math.min(end,max))-x(start),bottom-top);
      }
      buttonState('window',focusLaunch);
      txt('window',focusLaunch?'Tüm süreyi göster':'İtiş ve ilk temasa yakınlaş');
    }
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
    if(mode==='fault'){
      const {faultTime,transitionEnd}=current.summary;
      ctx.setLineDash([4,4]);
      if(faultTime<=current.end)line(x(faultTime),top,x(faultTime),bottom,'#bd2941',1.5);
      if(transitionEnd>faultTime&&transitionEnd<=current.end)
        line(x(transitionEnd),top,x(transitionEnd),bottom,'#ad5400',1.5);
      ctx.setLineDash([]);
    }
    const draw=(r,reference)=>{
      ctx.setLineDash(reference?[5,4]:[]);
      ctx.strokeStyle=reference?'#ae5717':'#00796e';
      ctx.lineWidth=reference?2:2.3;
      ctx.beginPath();
      samples(r).forEach((f,i)=>{
        if(missing(f))return;
        const px=x(f.t),py=y(reading(f));
        if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);
      });
      ctx.stroke();ctx.setLineDash([]);
    };
    for(const run of runs)draw(run,run!==current);
    const f=current.frames[index],px=x(f.t),value=reading(f);
    line(px,top,px,bottom,'#102839',1.3);
    if(!missing(f)){
      ctx.beginPath();ctx.arc(px,y(value),5,0,2*Math.PI);ctx.fillStyle='#102839';ctx.fill();
      ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke();
    }
    const shown=missing(f)?'Devre dışı':num(value,unit,unit==='°'||['peak','energy'].includes(curve)?3:2);
    const caption=name+' · '+shown+' · Zaman (s)';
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
  $('impact').onclick=()=>inspect(current.summary.impactTime??current.summary.airtime);
  $('takeoff').onclick=()=>{selectCurve('energy');inspect(current.summary.takeoffTime)};
  $('thrust').onclick=()=>{selectCurve('fy');inspect(current.summary.pushPeakTime)};
  $('deviation').onclick=()=>{selectCurve('error');inspect(current.summary.errorTime)};
  $('most-tilt').onclick=()=>{selectCurve('tilt');inspect(current.summary.postTiltTime??current.summary.tiltTime)};
  $('break').onclick=()=>inspect(current.summary.faultTime);
  $('detect').onclick=()=>inspect(current.summary.detectTime);
  $('power-peak').onclick=()=>inspect(current.summary.powerTime);
  $('steady').onclick=()=>inspect(current.summary.transitionEnd);
  $('swing').onclick=()=>inspect(current.summary.transitionEnd+current.summary.swing/2);
  $('window').onclick=()=>{
    pause();
    focusLaunch=!focusLaunch;
    if(focusLaunch&&current.frames[index].t>current.summary.impactTime+.05)seek(0);
    else chart();
  };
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
  $('pin').onclick=()=>{refs[mode]=current;updateSummary();chart();predictiveView.update(current,current.frames[index],refs[mode]);clearanceView.update(current,current.frames[index],refs[mode])};
  $('clear').onclick=()=>{refs[mode]=null;if(current){updateSummary();chart();predictiveView.update(current,current.frames[index],null);clearanceView.update(current,current.frames[index],null)}};
  for(const key of ['stabilize','adapt','surface'])$(key).onchange=()=>{
    if(key==='surface')opts.terrain=$('surface').value;
    else opts[key]=$(key).checked;
    $('preset').value='custom';
    updateFields();request();
  };
  function changeFault(){
    fault.failedLeg=+$('failed-leg').value;
    fault.faultAt=+$('fault-at').value/100;
    if(!$('recover').disabled)fault.recover=$('recover').checked;
    if(!$('shift').disabled)fault.shift=$('shift').checked;
    fault.drive=$('drive').checked;
    fault.imu=$('imu').checked;
    fault.autoStride=$('autoStride').checked;
    fault.resilience=$('resilience').checked;
    fault.traction=$('traction').checked;
    fault.adaptive=fault.traction&&$('adaptive').checked;
    fault.patch=$('patch').value;
    contactView.read(fault);
    routeView.read(fault);
    powerView.read(fault);
    enduranceView.read(fault);
    predictiveView.read(fault);
    clearanceView.read(fault);
    fault.online=$('online').checked;
    if(!$('reflex').disabled)fault.reflex=$('reflex').checked;
    fault.axis=$('axis').value;
    if(!$('paced').disabled)fault.paced=$('paced').checked;
    fault.cycles=+$('cycles').value;
    $('preset').value='custom';
    updateFields();request(120);
  }
  $('failed-leg').onchange=$('recover').onchange=$('fault-at').oninput=changeFault;
  $('drive').onchange=$('paced').onchange=$('shift').onchange=$('cycles').onchange=changeFault;
  $('imu').onchange=$('autoStride').onchange=changeFault;
  for(const key of ['resilience','online','reflex','axis','traction','adaptive','patch'])$(key).onchange=changeFault;
  $('slippery').onclick=()=>{opts.mu=opts.mu===.25?defaults.mu:.25;changeFault()};
  for(const [button,toggle] of [['compare','stabilize'],['compare-adapt','adapt'],['compare-recovery','recover'],['compare-shift','shift'],['compare-paced','paced'],['compare-stride','autoStride'],['compare-online','online'],['compare-reflex','reflex'],['compare-traction','traction'],['compare-adaptive','adaptive'],['compare-local','localControl'],['compare-rescue','autoRescue'],['compare-avoid','avoid'],['compare-economy','economy'],['compare-tracking','tracking'],['compare-predictive','predictive'],['compare-clearance','clearance'],['compare-replan','replan'],['compare-terrain-plan','terrainPlan'],['compare-stability-plan','stabilityPlan'],['compare-mobility-plan','mobilityPlan'],['compare-traverse-plan','traversePlan']])$(button).onclick=()=>{
    refs[mode]=current;
    selectCurve(defaultCurve());
    $(toggle).click();
  };
  $('csv').onclick=()=>{
    const {n,C,options:o,frames,summary}=current;
    const cols=['mode','leg_count','gait','time_s','x_m','y_m','vx_m_s','vy_m_s','fx_n','fy_n','peak_nm','contacts','slipping','torque_limited',
      'mass_kg','gravity_m_s2','friction','stiffness_n_m','damping_ns_m','torque_limit_nm','energy_j','angle_deg','height_mm','upper_mm','lower_mm',
      'travel_mm','lift_mm','period_s','duty','early_stop'];
    const incline=mode==='balance',push=mode==='push',rough=uneven();
    if(rough)cols.push(...TAroughCSV.fields);
    if(mode==='fault')cols.push('failed_leg','fault_time_s','recover','transition_end_s','recovery_duty','fault_stage','planned_order');
    if(o.tripod)cols.push('shift_enabled','cycles','shift_target_x_m','shift_target_z_m','support_margin_m','stride_mm','swing_lift_mm','swing_duration_s','crouch_mm');
    if(o.drive)cols.push('servo_paced','stride_limit_mm','initial_duty','initial_travel_mm','initial_lift_mm','speed_limit_deg_s','accel_limit_deg_s2','delay_ms','detection_s',
      'speed_deg_s','tracking_error_deg','servo_limited','power_w','electric_j','positive_work_j','braking_j');
    if(o.imu||o.autoStride)cols.push('auto_stride','stride_slope','stride_relief_mm','stride_score_mm');
    if(o.imu)cols.push('feedback','imu_seed','imu_noise','imu_time_s','acc_pitch_deg','acc_roll_deg',
      'gyro_pitch_deg_s','gyro_roll_deg_s','imu_pitch_deg','imu_roll_deg','imu_pitch_deg_s','imu_roll_deg_s','control_abs','load_transfer_share');
    if(o.resilience)cols.push('online','reflex','swing_number','swing_leg','target_stride_mm','terrain_stride_mm',
      'target_slope','target_relief_mm','slip_warning','imu_warning','slip_events','slip_path_m','slip_union_s',
      'impact_axis','scheduled_s','impulse_ns','impact_now','reacting','impact_detected','recovered');
    if(o.resilience)cols.push('traction_enabled','mu_estimate','mu_lower_bound','mu_samples',
      'transfer_stage','transfer_leg','transfer_load_n','transfer_clearance_m','other_load_share',
      'adaptive','initial_friction','mu_changes','grip_cut_mm','under_two_ms','local_control','auto_rescue','drop_leg','drop_mm',
      'drop_active','rescue_stage','rescue_leg','rescue_x_mm','rescue_y_mm','rescue_crouch_mm',
      'lift_peak_ms','horizontal_end_ms','swing_shape');
    if(o.route)cols.push('course','posts_mm','avoid','economy','scan_posts','candidate_paths','side_mm','arc_mm',
      'lateral_drift_mm','required_gap_mm','straight_gap_mm','planned_gap_mm','actual_gap_mm','nearest_leg','path_blocked','obstacle_hit','eco_target_mm',
      'eco_candidates','estimated_j_per_m','walk_j','walk_j_per_m');
    if(o.power)cols.push('knee_tracking','priority_setting','priority_mode','priority_reason',
      'decision_error_deg','decision_tilt_deg','decision_temp_c','decision_charge_pct',
      'capacity_wh','initial_charge_pct','initial_temp_c','charge_pct','used_wh',
      'hottest_c','hottest_leg','hottest_axis','battery_empty','hold_gap_mm');
    if(o.endurance)cols.push('thermal_enabled','sag_enabled','resistance_ohm','open_v','terminal_v','current_a',
      'voltage_factor','loss_wh','draw_wh','range_cycles','range_j_per_m','range_m','spread_j_per_m',
      'forecast_m','phase_forecast_m','actual_m','error_pct','phase_error_pct','battery_overload');
    if(o.endurance)cols.push('predictive_enabled');
    if(o.predictive)cols.push('clearance_enabled','audit_step','audit_leg','audit_release_s','audit_clear_s','audit_reland_s',
      'audit_peak_gap_mm','audit_peak_time_s','audit_confirmed');
    if(o.clearance)cols.push('replan_enabled');
    if(o.replan)cols.push('terrain_plan_enabled');
    if(o.terrainPlan)cols.push('stability_plan_enabled','support_loss_event','support_loss_start_s','support_loss_end_s','support_loss_duration_ms','support_loss_free_ms','support_loss_min_contacts','support_loss_start_mask','support_loss_min_mask');
    if(o.stabilityPlan)cols.push('stability_cushion','stability_retimed',
      'mobility_plan_enabled','progress_cycle','progress_completed_cycles','progress_status','progress_event','progress_stalled','progress_stall_age','progress_last_cycle_mm','progress_last_three_mean_mm','progress_net_final_mm','ridge_crest_x_mm','rear_min_last_x_mm','rear_min_max_x_mm','mobility_adjusted','mobility_advance_mm','mobility_x_limit_mm');
    if(o.mobilityPlan)cols.push('traverse_plan_enabled','traverse_status','traverse_body_x_mm','traverse_crest_x_mm','traverse_exit_x_mm','traverse_remaining_rear_mm','traverse_remaining_feet_exit_mm','traverse_hold_s','traverse_all_rear_crest_reached','traverse_all_crest_s','traverse_confirmed_exit_s','traverse_safe_full','traverse_foot_last_x_mm','traverse_foot_max_x_mm','traverse_events','traverse_state','traverse_adjusted','traverse_lower_mm','traverse_upper_mm','traverse_com_goal_mm','traverse_com_correction_mm','traverse_com_rate_mm_s');
    if(o.terrainPlan)cols.push('terrain_x_offset_mm','terrain_z_offset_mm','terrain_previous_x_offset_mm','terrain_previous_z_offset_mm','terrain_candidate_count','terrain_score','terrain_adjusted','terrain_transfer_reduction_mm','terrain_transfer_entry');
    if(o.replan)cols.push('replan_step','replan_leg','replan_base_peak_phase','replan_peak_phase','replan_base_stride_mm','replan_stride_mm',
      'replan_spread_mm','replan_predicted_gap_mm','replan_previous_gap_mm','replan_observed_gap_mm','replan_terrain_cut_mm','replan_reason','replan_support_factor','replan_anchor_spread_mm',
      'replan_support_cap_mm','replan_extra_goal_mm','replan_support_active','replan_landing_extra_cushion');
    if(o.clearance)cols.push('clearance_plan_leg','clearance_base_lift_mm','clearance_lift_upper_bound_mm','clearance_early_boost_mm',
      'clearance_relief_mm','clearance_desired_gap_mm','clearance_predicted_gap_mm','clearance_observed_gap_mm','clearance_reason');
    if(o.predictive)cols.push('next_leg','anchor_legs','seconds_to_swing','predicted_min_load_n','predicted_risk',
      'com_correction_x_mm','com_correction_z_mm','com_goal_x_mm','com_goal_z_mm','predictive_lift_factor',
      'predictive_geometry_factor','predictive_correcting');
    if(incline)cols.push('slope_deg','stabilize','pitch_deg','error_deg','omega_rad_s','moment_nm','clearance_m');
    if(push)cols.push('compression_mm','stage','kinetic_j','work_j','takeoff_s','takeoff_energy_j','takeoff_angle_deg',
      'impact_s','flight_range_m','torque_bound','friction_bound','reach_bound');
    const legCols=['fx_n','fy_n','peak_nm','slip','limited'];
    if(rough)legCols.push(...TAroughCSV.footFields);
    if(mode==='fault')legCols.push('disabled');
    if(o.tripod)legCols.push('trim_m');
    if(o.resilience)legCols.push('normal_n','tangent_m_s','confirmed_slip','friction',
      'mu_estimate','mu_lower','mu_samples','mu_changes');
    const axes=['yaw','hip','knee'];
    if(o.drive){
      legCols.push('power_w','servo_limited','tracking_error_deg');
      for(const axis of axes)legCols.push(axis+'_goal_deg',axis+'_actual_deg',axis+'_deg_s',axis+'_external_nm');
    }
    if(o.endurance)for(const axis of axes)legCols.push(axis+'_limit_nm');
    for(let i=1;i<=n;i++)for(const k of legCols)cols.push('leg_'+i+'_'+k);
    const posts=summary.route?.posts.map(p=>[p.x,p.z,p.r].join('/')).join('|');
    const lines=[cols.join(',')];
    for(const f of frames){
      const row=[mode,n,jumping()?'':C.gait,f.t,f.x,f.y,f.vx,f.vy,f.fx,f.fy,f.peak,f.contacts,f.slip,f.limited,
        o.mass,o.gravity,f.traction?(f.traction.actualMu??''):o.mu,o.stiffness,o.damping,o.torque,jumping()?o.energy:'',jumping()?o.angle:'',C.height,C.upper,C.lower,
        ...(jumping()?['','','','']:[C.travel,C.lift,C.period,C.duty]),Number(!!summary.stop)];
      if(incline)row.push(o.slope,+o.stabilize,f.pitch/TAmodel.D,f.error,f.omega,f.moment,f.clearance);
      // İtişte kuvvet sabit. İş, her karede o ana kadar ilerlenen yol üzerinden birikir.
      if(push)row.push(o.compression,f.stage,f.energy,f.stage==='push'?f.fx*f.x+f.fy*(f.y-frames[0].y):summary.work,
        ...(summary.airtime?[summary.takeoffTime,summary.takeoffEnergy,summary.takeoffAngle,summary.impactTime,summary.range]:['','','','','']),
        +summary.torqueBound,+summary.frictionBound,+summary.reachBound);
      const pose=rough?TArough.pose(n,C,f):null;
      if(rough)row.push(...TAroughCSV.body(f,o));
      if(mode==='fault')row.push(o.failedLeg+1,summary.faultTime,+o.recover,summary.transitionEnd,
        summary.recoveryDuty,faultStage(f,summary),summary.order.map(i=>i+1).join('>'));
      if(o.tripod)row.push(+(o.shift&&o.recover),o.cycles,f.shiftX,f.shiftZ,f.margin??'',
        summary.stride??'',summary.lift??'',summary.swing??'',summary.crouch??'');
      if(o.drive)row.push(+o.paced,o.paced?(o.traction?TAtraction.strideLimit(o.maxStride):o.maxStride):'',summary.initialDuty,summary.initialTravel,summary.initialLift,o.speed,o.accel,o.delay,summary.detectTime,
        f.speed/TAmodel.D,f.error/TAmodel.D,+f.servoLimited,f.power,f.energy,f.work,f.braking);
      if(o.imu||o.autoStride){
        const p=summary.stridePlan;
        row.push(+o.autoStride,p?.slope??'',p?.relief??'',p?.score??'');
      }
      if(o.imu){
        const m=f.imu,d=TAmodel.D;
        row.push(+o.stabilize,o.seed,o.noise,m.t,m.accPitch/d,m.accRoll/d,m.gyroPitch/d,m.gyroRoll/d,
          m.pitch/d,m.roll/d,m.pitchRate/d,m.rollRate/d,f.control,f.transfer);
      }
      if(o.resilience){
        const r=f.resilience,{impact:a,decisions}=summary.resilience,d=decisions[r.step-1];
        row.push(+o.online,+(o.reflex&&o.stabilize),r.step,d?d.leg+1:'',r.stride,d?.terrainStride??'',
          d?.slope??'',d?.relief??'',d?+d.slip:'',d?+d.disturbed:'',r.events,r.distance,r.duration,
          a.axis,a.t,a.impulse,+(a.applied&&f.t===a.t),+r.reacting,
          +(a.detectedAt!==null&&f.t>=a.detectedAt),+(a.recoveredAt!==null&&f.t>=a.recoveredAt));
        const g=f.traction,active=g.leg!==null;
        row.push(+o.traction,g.estimate??'',g.lower,g.samples,g.stage,active?g.leg+1:'',
          active?g.normal:'',active?g.clearance:'',active?g.share:'',+o.adaptive,summary.traction.mixed?'':o.mu,g.changes??'',d?.gripCut??'',1000*f.underTwo);
        const e=f.rescue,plan=summary.traction.steps[r.step-1];
        row.push(+!!o.localControl,+!!e,o.dropMM?o.dropLeg+1:'',o.dropMM??0,+!!f.dropped,
          e?.stage??'off',e?.leg!=null?e.leg+1:'',e?.x??'',e?.y??'',e?.crouch??'',
          plan?1000*summary.swing*plan.peak:'',plan?1000*summary.swing*(plan.swingEnd??.88):'',plan?plan.shape??0:'');
        if(o.route){
          const path=summary.route,p=path.plans[r.step-1],h=f.route,done=f===frames.at(-1);
          row.push(o.route,posts,+o.avoid,o.power?'':+o.economy,p?.seen??'',p?.count??'',p?.side??'',p?.arc??'',
            p?.drift??'',p?.reserve??'',p?.baseGap??'',p?.gap??'',h.mm??'',h.leg==null?'':h.leg+1,+(p?.blocked??false),
            +(path.hit?.t===f.t),d?.eco?.target??'',d?.eco?.candidates??'',d?.eco?.expectedJPerM??'',
            done?path.walkJ??'':'',done?path.perM??'':'');
        }
      }
      if(o.power){
        const b=f.battery,start=summary.battery;
        const p=summary.resilience.decisions[f.resilience.step-1]?.priority;
        row.push(+o.tracking,o.priority,p?.mode??'',p?.reason??'',p?.error??'',p?.tilt??'',p?.temp??'',p?.charge??'',
          start.capacityWh,start.startCharge,start.startTemp,b.charge,b.usedWh,b.temp,b.leg+1,b.axis,+(b.charge===0),
          summary.route.plans[f.resilience.step-1]?.holdGap??'');
      }
      if(o.endurance){
        const b=f.battery,r=f.range,s=summary.range,final=f===frames.at(-1);
        const p=f.t>=s.forecast?.t?s.forecast:null;
        row.push(+o.thermal,+o.sag,o.resistanceOhm,b.openV,b.voltage,b.current,b.voltageFactor,b.lossWh,b.drawWh,
          r.count,r.jPerM,r.remainingM,r.spread,p?.remainingM,p?.phaseM,final?s.actualM:'',
          final?s.errorPct:'',final?s.phaseErrorPct:'',+(final&&summary.battery.overload));
      }
      if(o.endurance)row.push(+!!o.predictive);
      if(o.predictive){
        const a=summary.stepAudit?.steps?.findLast(p=>p.t<=f.t+1e-9);
        const at=v=>v!=null&&v<=f.t+1e-9?v:'';
        row.push(+!!o.clearance,a?a.step+1:'',a?a.leg+1:'',
          at(a?.releasedAt),at(a?.clearAt),at(a?.landAt),
          at(a?.maxGapAt)===''?'':a.maxGapMM,at(a?.maxGapAt),
          a?+(!!a.confirmed&&at(a.releasedAt)!==''&&at(a.clearAt)!==''&&at(a.landAt)!==''):'');
      }
      if(o.clearance)row.push(+!!o.replan);
      if(o.replan)row.push(+!!o.terrainPlan);
      if(o.terrainPlan){
        const ev=summary.supportLossAudit?.events??[],index=ev.findIndex(e=>f.t>=e.start&&f.t<e.end),e=ev[index];
        row.push(+!!o.stabilityPlan,index>=0?index+1:'',e?.start??'',e?.end??'',e?1000*e.duration:'',e?1000*e.freeDuration:'',e?.minContacts??'',e?.startMask??'',e?.minMask??'');
      }
      if(o.stabilityPlan){
        const pa=f.progressAudit,q=summary.progressAudit,route=summary.route?.plans?.[f.resilience?.step-1],final=f===frames.at(-1);
        const rear=q?.rearContacts??[],progressEvent=q?.events?.find(e=>Math.abs(e.t-f.t)<1e-9);
        const minRear=k=>rear.length&&rear.every(r=>Number.isFinite(r[k]))?Math.min(...rear.map(r=>r[k])):'';
        row.push(f.predictive?.stabilityCushion??'',f.replanControl?.reason==null?'':+(f.replanControl.reason==='stability'),
          +!!o.mobilityPlan,pa?.cycle??'',pa?.completedCycles??'',pa?.status??'',progressEvent?.type??'',pa?.stalled==null?'':+pa.stalled,pa?.stallAge??'',
          pa?.lastCycleAdvanceMM??'',pa?.lastThreeMeanMM??'',final?q?.netAdvanceMM??'':'',q?.ridgeCrestXMM??'',
          final?minRear('lastContactXMM'):'',final?minRear('maxContactXMM'):'',
          route?.mobilityAdjusted==null?'':+route.mobilityAdjusted,route?.mobilityAdvanceMM??'',route?.mobilityXLimitMM??'');
      }
      if(o.mobilityPlan){
        const v=summary.traverseAudit,a=f.traverseAudit,p=summary.route?.plans[f.resilience?.step-1],last=f===frames.at(-1);
        const footValues=k=>v?.applicable?v.feet.map(r=>(r.leg+1)+':'+(r[k]??'')).join('|'):'';
        row.push(+!!o.traversePlan,a?.status??'',a?.bodyXMM??'',v?.crestXMM??'',v?.exitXMM??'',
          a?.remainingRearMM??'',a?.remainingFeetExitMM??'',a?.holdSec??'',
          a?.allRearCrestReached==null?'':+a.allRearCrestReached,a?.firstAllCrestAt??'',a?.confirmedExitAt??'',
          last&&v?+!!v.safeFullTraversal:'',last?footValues('lastLoadedXMM'):'',last?footValues('maxLoadedXMM'):'',
          last?v?.events?.map(e=>e.type+':'+e.t).join('|')??'':'',p?.traverseState??'',
          p?.traverseAdjusted==null?'':+p.traverseAdjusted,p?.traverseLowerMM??'',p?.traverseUpperMM??'',f.predictive?.traverseGoalX??'',f.predictive?.traverseCorrectionX??'',f.predictive?.traverseCorrectionVX??'');
      }
      if(o.terrainPlan){
        const p=summary.route?.plans[f.resilience?.step-1];
        row.push(p?.xOffsetMM??'',p?.side??'',p?.previousXOffsetMM??'',p?.previousSideMM??'',p?.terrainCandidateCount??'',p?.terrainScore??'',p?.terrainAdjusted==null?'':+p.terrainAdjusted,
          f.predictive?.terrainTransferReductionMM??'',f.predictive?.terrainTransferEntry??'');
      }
      if(o.replan){
        const r=f.replanControl;
        row.push(r?.step==null?'':r.step+1,r?.leg==null?'':r.leg+1,
          r?.basePeak??'',r?.peak??'',r?.baseStrideMM??'',r?.strideMM??'',
          r?.spreadMM??'',r?.predictedGapMM??'',r?.previousGapMM??'',r?.observedGapMM??'',r?.terrainCut??'',r?.reason??'',
          f.predictive?.supportFactor??'',f.predictive?.supportSpreadMM??'',f.predictive?.supportCapMM??'',
          f.predictive?.supportExtraGoalMM??'',f.predictive?.supportActive==null?'':+f.predictive.supportActive,f.predictive?.landingExtraCushion??'');
      }
      if(o.clearance){
        const a=f.clearanceControl;
        row.push(a?.leg==null?'':a.leg+1,a?.baseLiftMM??'',a?.liftMM??'',a?.boostMM??'',
          a?.reliefMM??'',a?.desiredGapMM??'',a?.predictedGapMM??'',a?.observedGapMM??'',a?.reason??'');
      }
      if(o.predictive){
        const p=f.predictive;
        row.push(p?.nextLeg==null?'':p.nextLeg+1,p?.anchors?.map(i=>i+1).join('|')??'',
          p?.secondsToSwing,p?.predictedMinLoad,p?.risk==null?'':+p.risk,
          p?.correctionX,p?.correctionZ,p?.goalX,p?.goalZ,p?.liftFactor,p?.geometryFactor,p?.correcting==null?'':+p.correcting);
      }
      for(const [i,l] of f.legs.entries()){
        row.push(l.fx,l.fy,l.peak,+l.slip,+l.limited);
        if(rough)row.push(...TAroughCSV.leg(f,i,pose[i]));
        if(mode==='fault')row.push(+l.disabled);
        if(o.tripod)row.push(l.disabled?'':l.trim??0);
        if(o.resilience){
          const m=f.traction.perFoot?.[i];
          row.push(l.normal,l.slipSpeed,(f.resilience.active>>i)&1,l.mu,m?.estimate??'',m?.lower??'',m?.samples??'',m?.changes??'');
        }
        if(o.drive){
          row.push(l.power,+l.servoLimited,l.actual?l.error/TAmodel.D:'');
          for(const key of axes){
            if(l.actual)row.push(l.goal[key]/TAmodel.D,l.actual[key]/TAmodel.D,l.rates[key]/TAmodel.D,l.load[key]);
            else row.push('','','','');
          }
        }
        if(o.endurance)for(const axis of axes)row.push(l.caps?.[axis]??'');
      }
      lines.push(row.join(','));
    }
    download('ThemyArc-'+n+'-'+mode+'.csv',lines.join('\r\n'),'text/csv;charset=utf-8');
  };

  // İlk karede duran deneyi de farklı açılardan incelemek mümkün.
  const canDraw=()=>current&&active&&current.mode===mode&&canvas.getAttribute('aria-busy')==='false';
  function camera(yaw,elev){
    view.yaw=yaw;view.elev=Math.min(90,Math.max(0,elev));
    if(canDraw())scene(current.frames[index]);
  }
  $('iso').onclick=()=>uneven()?camera(32,22):camera(26,18);
  $('front').onclick=()=>camera(90,0);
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
    if(mode==='fault'&&key==='default')Object.assign(fault,faultDefaults);
    if(mode==='fault'&&(key==='ice'||key==='free'))fault.independent=false;
    const {terrain,roughness,adapt,stabilize}=opts;
    const chosen=uneven()&&key!=='default'?{terrain,roughness,adapt,stabilize}:{};
    opts={...defaults,...presets[key],...chosen};fromNitro=false;$('preset').value=key;
    updateFields();request();
  }
  function resetView(){
    view.yaw=mode==='balance'?0:uneven()?32:26;
    view.elev=mode==='balance'?14:uneven()?22:18;
  }
  function choose(next){
    if(next!==mode){
      const previous=mode;
      mode=next;
      if([previous,next].some(k=>['balance','rough','fault'].includes(k)))resetView();
      $('speed').value=jumping()?'.25':'1';
      selectCurve(defaultCurve());
    }
    updateFields();
    if(active)request();
  }
  function importJump(next){
    Object.assign(opts,nitro());fromNitro=true;$('preset').value='custom';choose(next);
  }
  for(const key of Object.keys(titles))$(key).onclick=()=>choose(key);
  $('import').onclick=()=>importJump(mode);
  $('preset').onchange=()=>preset($('preset').value);
  $('reset').onclick=()=>{
    pause();instant=0;index=0;resetView();
    refs[mode]=null;selectCurve(defaultCurve());
    $('speed').value=jumping()?'.25':'1';
    preset('default');
  };
  $('model').onclick=()=>visit('sim');
  document.getElementById('walkNow').onclick=()=>{choose('walk');visit('physics')};
  document.getElementById('roughNow').onclick=()=>{choose('rough');visit('physics')};
  document.getElementById('faultNow').onclick=()=>{choose('fault');visit('physics')};
  document.getElementById('tripodNow').onclick=()=>{
    document.querySelector('[data-count="4"]').click();
    Object.assign(fault,faultDefaults);
    refs.fault=null;
    choose('fault');visit('physics');
  };
  function openDrive(sensing,resilience=false,traction=false,adaptive=false,localControl=false,route='',power=false,endurance=false,predictive=false,clearance=false,replan=false,terrainPlan=false,stabilityPlan=false,mobilityPlan=false,traversePlan=false){
    document.querySelector('[data-count="4"]').click();
    Object.assign(fault,faultDefaults,{drive:true,resilience,traction},sensing?{failedLeg:3,cycles:3,imu:true,autoStride:true}:{});
    refs.fault=null;
    opts={...defaults};if(sensing)opts.terrain='ridge';
    if(traction)opts.mu=.25;
    if(adaptive)Object.assign(fault,{adaptive,axis:'z',patch:'0.65'});
    if(localControl){
      opts.mu=.65;
      if(endurance&&!predictive)Object.assign(opts,{terrain:'flat',roughness:0});
      Object.assign(fault,{localControl,route,power,endurance,predictive,clearance,replan,terrainPlan,stabilityPlan,mobilityPlan,traversePlan,independent:!route,dropMM:route?0:9,axis:'x',patch:''});
    }
    if(predictive)fault.horizon=30;
    if(clearance)opts.roughness=stabilityPlan?25:terrainPlan?30:replan?25:18;
    if(stabilityPlan){opts.terrain='ripples';fault.seed=99;}
    if(mobilityPlan){opts.terrain='ridge';opts.roughness=30;fault.seed=42;}
    $('preset').value=sensing?'custom':'default';fromNitro=false;
    choose('fault');visit('physics');
  }
  document.getElementById('driveNow').onclick=()=>openDrive(false);
  document.getElementById('feedbackNow').onclick=()=>openDrive(true);
  document.getElementById('resilienceNow').onclick=()=>openDrive(true,true);
  document.getElementById('routeNow').onclick=()=>openDrive(true,true,true,true,true,'pair');
  document.getElementById('traversePlanNow').onclick=()=>openDrive(true,true,true,true,true,'clear',true,true,true,true,true,true,true,true,true);
  document.getElementById('mobilityPlanNow').onclick=()=>openDrive(true,true,true,true,true,'clear',true,true,true,true,true,true,true,true);
  document.getElementById('stabilityPlanNow').onclick=()=>openDrive(true,true,true,true,true,'clear',true,true,true,true,true,true,true);
  document.getElementById('terrainPlanNow').onclick=()=>openDrive(true,true,true,true,true,'clear',true,true,true,true,true,true);
  document.getElementById('replanNow').onclick=()=>openDrive(true,true,true,true,true,'clear',true,true,true,true,true);
  document.getElementById('clearanceNow').onclick=()=>openDrive(true,true,true,true,true,'clear',true,true,true,true);
  document.getElementById('predictiveNow').onclick=()=>openDrive(true,true,true,true,true,'clear',true,true,true);
  document.getElementById('enduranceNow').onclick=()=>openDrive(true,true,true,true,true,'clear',true,true);
  document.getElementById('powerNow').onclick=()=>openDrive(true,true,true,true,true,'pair',true);
  document.getElementById('contactNow').onclick=()=>openDrive(true,true,true,true,true);
  document.getElementById('adaptiveNow').onclick=()=>openDrive(true,true,true,true);
  document.getElementById('tractionNow').onclick=()=>openDrive(true,true,true);
  document.getElementById('landNow').onclick=()=>{importJump('land');visit('physics')};
  document.getElementById('pushNow').onclick=()=>{importJump('push');visit('physics')};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  const resize=new ResizeObserver(()=>{if(canDraw())paint()});
  resize.observe(canvas);resize.observe(plot);
  return {
    open(){active=true;updateFields();request()},
    close(){active=false;cancel()}
  };
}
