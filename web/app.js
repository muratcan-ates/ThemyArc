(()=>{
'use strict';
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const {configs}=TAprofiles;
const plans={1:'Sabit test sehpası. Ayak hedefini iki eklemle takip et.',2:'İki ayak sırayla ileri gelir. Fizik → Eğim ile gövdenin öne ve arkaya dönüşünü izle. Ayak bileği denetimi yok.',4:'Çapraz çiftler birlikte ilerler. Kısa kalça kolu her ayağı ileriye yöneltir.',8:'Dörder bacaklı iki grup yarım çevrim farkla hareket eder. Her bacak üç eksende döner.'};
const state={C:{gait:'paired'},n:8,selected:1,phase:.18,tracks:true,yaw:34,elev:25,zoom:1},C=state.C;
const stage=createStage($('robot'),$('floor'));
const fmt=(x,n=1)=>x.toLocaleString('tr-TR',{maximumFractionDigits:n,useGrouping:false});
const legName=i=>state.n===1?'Tek':(i%2===0?'Sol ':'Sağ ')+(1+Math.floor(i/2));
let tab='sim',running=false,last=0,frame=0,source='',reachWarning=false;
function show(which){
 tab=which;pause();
 all('[data-tab]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.tab===which);$(b.dataset.tab).hidden=b.dataset.tab!==which});
 if(which==='physics')physics.open();else physics.close();
 if(which!=='video')document.querySelectorAll('video').forEach(v=>v.pause());
 if(which==='one'&&!$('single').hasAttribute('srcdoc'))$('single').srcdoc=singleDocument;
 if(which==='sim') requestAnimationFrame(paint);
 if(which!=='one'&&$('single').hasAttribute('srcdoc')){let w=$('single').contentDocument;if(w&&w.getElementById('plabel')?.textContent==='Duraklat')w.getElementById('play').click()}
}
all('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
$('single').onload=()=>{const fr=$('single');let main=fr.contentDocument.querySelector('main');if(main)new ResizeObserver(()=>{if(main.offsetHeight)fr.style.height=(main.offsetHeight+6)+'px'}).observe(main)};
function sliderUpdate(k,u){
 let v=C[k];$('o'+k).textContent=u==='%'?'%'+fmt(v*100,2):fmt(v,3)+' '+u;
 $('g'+k).setAttribute('aria-valuetext',$('o'+k).textContent)
}
for(const [k,title,min,max,step,v,u]of configs){
 const label=document.createElement('label');label.className='t-slider';label.htmlFor='g'+k;
 label.innerHTML='<span class="t-row"><span>'+title+'</span><output id="o'+k+'" for="g'+k+'"></output></span><input type="range" id="g'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'">';
 $(k==='upper'||k==='lower'?'lengths':'controls').appendChild(label);
 $('g'+k).oninput=()=>{C[k]=+$('g'+k).value;sliderUpdate(k,u);if(['duty','period'].includes(k))source='';profileMessage('');rebuild()};
}
function center(){return [+$('cx').value,+$('cz').value]}
function survey(){
 const c=center(), n=state.n;
 $('massx').textContent=c[0]+' mm';$('massz').textContent=c[1]+' mm';
 $('compare').hidden=n<4;
 $('compareDuty').textContent=n+' bacak · %'+fmt(C.duty*100,2)+' basış';
 for(const gait of n<4?['paired']:['paired','wave']){
  const r=TAsupport.survey(n,{...C,gait},c,TAmodel.leg);
  const active=C.gait===gait;
  if(active){
   reachWarning=r.invalidFrames>0;
   $('summary').textContent=r.samples+' anın '+r.area+' tanesinde alan oluştu. Merkez '+r.inside+' anda alanın içinde kaldı.';
  }
  if(n<4)continue;
  const el=key=>$(gait+key);
  el('Stats').classList.toggle('active',active);
  el('Inside').textContent=r.inside+' / '+r.samples;
  el('Meter').style.width=(r.inside*100/r.samples)+'%';
  const margin=r.minMargin===null?'alan oluşmadı':'en düşük marj '+fmt(r.minMargin,2)+' mm';
  el('Details').textContent='En az '+r.minimumContacts+' temas · '+margin+(r.invalidFrames?' · '+r.invalidFrames+' anda erişim hatası':'');
  const reason=r.invalidFrames?'Erişim hatası':r.area<r.samples?'Alan kaybı':'En düşük marj';
  const jump=el('Jump');
  jump.textContent=reason+' · %'+fmt(100*r.worstPhase)+' anını aç';
  jump.setAttribute('aria-label',(gait==='paired'?'İki grup':'Dalga')+', '+jump.textContent);
  jump.onclick=()=>{
    pause();$('showSupport').checked=true;C.gait=gait;state.phase=r.worstPhase;profileMessage('');rebuild();
    $('robot').focus({preventScroll:true});
    $('robot').scrollIntoView({block:'center'});
  };
 }
}
function supportView(poses,c,result){
 const on=state.n>=4&&$('showSupport').checked;
 stage.draw(state,poses,on?result:null,c);
 const hint=$('stageHint');
 hint.textContent=!on?'Sürükleyerek döndür':result.margin===null?'Destek alanı yok':result.inside?'Merkez içeride · '+fmt(result.margin)+' mm':Math.abs(result.margin)<1e-6?'Merkez sınırda':'Merkez dışarıda · '+fmt(result.margin)+' mm';
 hint.classList.toggle('outside',on&&!result.inside);
 $('poly').setAttribute('stroke',result.inside?'#62e0c9':'#ffc06b');
 $('poly').setAttribute('fill',result.inside?'#37d4c32e':'#ffad4626');
 $('poly').setAttribute('points',result.boundary.map(([x,z])=>[245+x,180+z].join(',')).join(' '));
 $('points').innerHTML=poses.map(s=>'<circle cx="'+(245+s.foot[0])+'" cy="'+(180+s.foot[2])+'" r="6" stroke="'+(!s.valid?'#ff7160':s.down?'#4de5cb':'#ffbb61')+'" stroke-width="2" fill="'+(s.down&&s.valid?'#4de5cb':'#102839')+'"/>').join('');
 $('com').setAttribute('transform','translate('+(245+c[0])+' '+(180+c[1])+')');
 $('supportText').textContent=result.margin===null?'Bu anda destek alanı oluşmuyor.':result.inside?'Merkez içeride. En yakın kenara uzaklık '+fmt(result.margin)+' mm.':Math.abs(result.margin)<1e-6?'Merkez tam sınırda.':'Merkez destek alanının dışında.';
}
for(let axis of ['cx','cz'])$(axis).oninput=()=>{survey();paint()};
function rebuild(){
 survey();
 const {n}=state;
 all('[data-count]').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.count===n);b.setAttribute('aria-label',b.dataset.count+' bacak')});
 $('patterns').hidden=$('soloSwing').hidden=$('supportOption').hidden=n<4;
 all('[data-pattern]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pattern===C.gait));
 $('soloSwing').textContent='Tek tek kaldır · %'+fmt(100*(1-1/n))+' basış';
 $('use').textContent=C.gait==='wave'?'Sıra sol önden arkaya, ardından sağ arkadan öne ilerler. Ayaklar arasında 1/'+n+' çevrim fark var.':plans[n];
 $('slabel').textContent='ARC / '+String(n).padStart(2,'0')+' · '+(n>=4?'3':'2')+' EKSEN';
 $('bars').replaceChildren();
 for(let i=0;i<n;i++){
  const b=document.createElement('button');b.className='barbtn';b.setAttribute('aria-pressed',i===state.selected);
  const shift=TAmodel.offset(n,i,C.gait),d=C.duty;
  const stops=[0,1,(1-shift)%1,(d+1-shift)%1].sort((a,b)=>a-b);
  const seg=[];for(let j=1;j<stops.length;j++){
   const a=stops[j-1],z=stops[j];if(z-a<1e-8)continue;
   const c=((a+z)/2+shift)%1<d?'#118479':'#f5b659';
   seg.push(c+' '+100*a+'% '+100*z+'%');
  }
  b.innerHTML='<span>'+legName(i)+'</span><span class="track" style="background:linear-gradient(90deg,'+seg.join(',')+')"><i></i></span><span id="status'+i+'"></span>';
  b.onclick=()=>{state.selected=i;all('.barbtn').forEach((bb,j)=>bb.setAttribute('aria-pressed',j===i));paint()};$('bars').appendChild(b);
 }
 const flight=n>1&&C.duty<(C.gait==='wave'?1/n:.5);
 $('notice').textContent=source+(reachWarning?'Bazı hedefler erişim dışında. Kol boylarını ve gövde yüksekliğini kontrol et.':flight?'Bazı evrelerde bütün ayaklar havada planlandı. Bu model serbest uçuşu hesaplamaz.':'Örneklenen çevrim geometrik olarak erişilebilir. Denge, çarpışma ve yük sınanmadı.');
 $('notice').classList.toggle('warn',reachWarning||flight);
 paint();
}
function paint(){
 if(tab!=='sim')return;
 const {n,phase,selected}=state;
 let pose=Array.from({length:n},(_,i)=>TAmodel.leg(n,i,phase,C));
 const c=center();supportView(pose,c,TAsupport.analyze(pose,c));
 $('bars').style.setProperty('--at',100*phase+'%');
 let count=0,bad=0;
 for(const s of pose){
  if(s.valid&&s.down)count++;if(!s.valid)bad++;
  $('status'+s.i).textContent=!s.valid?'Erişilemez':s.down?'Basış':'Salınım';
 }
 const low=pose.filter(s=>s.valid&&s.knee[1]<-0.001);
 $('ground').hidden=!low.length;
 $('ground').textContent=low.length?'Diz zeminin altına geçiyor. '+low.map(s=>legName(s.i)+' ('+fmt(s.knee[1],2)+' mm)').join(', '):'';
 const cur=pose[selected],deg=r=>Number.isFinite(r)?fmt(r/TAmodel.D)+'°':'—';
 $('touch').textContent=count+' / '+n+' basışta'+(bad?' · '+bad+' erişilemez':'');
 $('touch').classList.toggle('bad',!!bad);
 $('chosen').textContent=legName(selected);$('gait').textContent=cur.valid?(cur.down?'Basış':'Salınım'):'Sınır dışı';
 $('yaw').textContent=n>=4?deg(cur.yaw):'—';$('hip').textContent=deg(cur.q1);$('knee').textContent=deg(cur.q2);
 $('progress').value=Math.round(phase*1000);$('time').textContent=fmt(C.period*phase,2)+' s  ·  %'+fmt(phase*100,1);
 $('progress').setAttribute('aria-valuetext',$('time').textContent);
}
function pause(){running=false;cancelAnimationFrame(frame);$('run').textContent='▶︎ Oynat'}
function tick(t){
 if(!running)return;
 if(!last)last=t;
 if(t-last>=(stage.gpu?1000/40:1000/16)){
  state.phase=(state.phase+(t-last)/(1000*C.period))%1;last=t;paint()
 }
 frame=requestAnimationFrame(tick);
}
$('run').onclick=()=>{if(running)return pause();running=true;last=0;$('run').textContent='Ⅱ Durdur';frame=requestAnimationFrame(tick)};
$('progress').oninput=()=>{pause();state.phase=+$('progress').value/1000;paint()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function setView(y,e,z=1){state.yaw=y;state.elev=Math.max(0,Math.min(90,e));state.zoom=Math.max(.6,Math.min(2.5,z));paint()}
$('top').onclick=()=>setView(0,90);$('side').onclick=()=>setView(0,0);
$('iso').onclick=()=>setView(34,25);
function zoom(d){setView(state.yaw,state.elev,state.zoom*d)}
$('out').onclick=()=>zoom(1/1.16);$('in').onclick=()=>zoom(1.16);
let drag=null;
const cv=$('robot');
cv.onpointerdown=e=>{drag=[e.clientX,e.clientY,state.yaw,state.elev];cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(drag)setView(drag[2]-(e.clientX-drag[0])*.5,drag[3]+(e.clientY-drag[1])*.4,state.zoom)};
cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=()=>{drag=null};
cv.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','+','=','-'].includes(e.key))return;e.preventDefault();
 if(['+','=','-'].includes(e.key))return zoom(e.key==='-'?.86:1.16);
 setView(state.yaw+(e.key==='ArrowLeft'?-5:e.key==='ArrowRight'?5:0),state.elev+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),state.zoom)};
all('[data-count]').forEach(b=>b.onclick=()=>{
 state.n=+b.dataset.count;state.selected=state.n===1?0:1;state.zoom=1;
 if(state.n<4)C.gait='paired';
 profileMessage('');rebuild();
});
all('[data-pattern]').forEach(b=>b.onclick=()=>{
 C.gait=b.dataset.pattern;profileMessage('');rebuild();
});
$('soloSwing').onclick=()=>{
 C.gait='wave';source='';profileMessage('');
 setParameter('duty',1-1/state.n);rebuild();
};
function setParameter(key,v){
 const [, ,min,max,step, ,unit]=configs.find(row=>row[0]===key);
 const g=$('g'+key);
 g.min=Math.min(min,v);g.max=Math.max(max,v);
 // Ölçümden gelen kesirli değerleri en yakın adıma yuvarlama.
 g.step=step;
 g.value=v;
 if(+g.value!==v){g.step='any';g.value=v}
 C[key]=v;sliderUpdate(key,unit);
}
function profileMessage(text,warn=false){
 $('profileInfo').textContent=text;
 $('profileInfo').classList.toggle('warn',warn);
}

function reset(){
 pause();source='';C.gait='paired';profileMessage('');$('cx').value=$('cz').value=0;Object.assign(state,{phase:.18,selected:state.n===1?0:1,tracks:true,yaw:34,elev:25,zoom:1});
 for(const [key,,,,,v] of configs)setParameter(key,v);
 $('tracks').checked=$('showSupport').checked=true;rebuild()
}
$('showSupport').onchange=paint;
$('resetAll').onclick=reset;$('tracks').onchange=()=>{state.tracks=$('tracks').checked;paint()};
document.addEventListener('applyGait',e=>{
 const {period,duty}=e.detail;if(!(Number.isFinite(period)&&period>0&&duty>0&&duty<1))return;
 profileMessage('');
 setParameter('period',period);setParameter('duty',duty);
 source='Ölçüm aktarıldı. Çevrim '+fmt(period,4)+' s, basış %'+fmt(100*duty,2)+'. ';
 state.phase=0;show('sim');rebuild();window.scrollTo(0,0);
});
function downloadFile(name,content,mime){
 const url=URL.createObjectURL(new Blob([content],{type:mime}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
$('loadProfile').onclick=()=>$('profile').click();
$('profile').onchange=async()=>{
 const input=$('profile'),file=input.files[0];input.value='';
 if(!file)return;
 if(file.size>TAprofiles.maxBytes)return profileMessage('Profil en fazla 64 KiB olabilir. Ayarlar korunuyor.',true);
 let parsed;
 try{parsed=TAprofiles.parse(await file.text())}
 catch(error){profileMessage('Profil açılmadı. '+error.message+' Ayarlar korunuyor.',true);return}
 // Dosyanın tamamı doğrulanana kadar hiçbir ayarı değiştirme.
 pause();source='';state.n=parsed.count;state.phase=0;
 state.selected=state.n===1?0:1;state.zoom=1;C.gait=parsed.C.gait;
 for(const [key] of configs)setParameter(key,parsed.C[key]);
 $('cx').value=$('cz').value=0;
 rebuild();profileMessage('Profil açıldı. '+state.n+' bacak · '+(C.gait==='wave'?'Dalga':state.n<4?'Standart':'İki grup')+'. Merkez gövdenin altına alındı.');
};
$('gaitFile').onclick=()=>{
 let data;
 try{data=TAprofiles.serialize(state.n,C)}
 catch(error){profileMessage(error.message+' Unity için çevrim 0,1–15 s, basış oranı %1–99 aralığında olmalı.',true);return}
 downloadFile(C.gait==='wave'?'ThemyArc-wave.json':'ThemyArc-gait.json',data,'application/json');
 profileMessage('JSON hazır. Unity içinde Tools → ThemyArc → JSON ile Demo Oluştur menüsünden dosyayı seç.');
};
$('compareCsv').onclick=()=>{
 const c=center(), n=state.n;
 const rows=['gait,leg_count,phase,time_s,contacts,unreachable_pose,area,inside,margin_mm,center_x_mm,center_z_mm,period_s,duty,height_mm,travel_mm,lift_mm,upper_mm,lower_mm'];
 for(const gait of ['paired','wave']){
  TAsupport.survey(n,{...C,gait},c,TAmodel.leg,200,({phase,contacts,invalid,margin,inside})=>{
   rows.push([gait,n,phase,(phase*C.period).toFixed(8),contacts,+invalid,+(margin!==null),+inside,
     margin===null?'':margin.toFixed(6),...c,C.period,C.duty,C.height,C.travel,C.lift,C.upper,C.lower].join(','));
  });
 }
 downloadFile('ThemyArc-'+n+'-destek.csv',rows.join('\r\n'),'text/csv;charset=utf-8');
};
$('csvAll').onclick=()=>{
 const rows=['time_s,phase,leg_count,leg_index,foot_x_mm,foot_y_mm,foot_z_mm,stance,reachable,yaw_deg,pitch_deg,knee_deg,height_mm,travel_mm,lift_mm,duty,upper_mm,lower_mm'];
 const deg=r=>Number.isFinite(r)?(r/TAmodel.D).toFixed(6):'';
 for(let j=0;j<=400;j++)for(let i=0;i<state.n;i++){
  let s=TAmodel.leg(state.n,i,j/400,C);rows.push([(C.period*j/400).toFixed(8),j/400,state.n,i+1,...s.foot.map(v=>v.toFixed(5)),+s.down,+s.valid,state.n<4?'':deg(s.yaw),deg(s.q1),deg(s.q2),C.height,C.travel,C.lift,C.duty,C.upper,C.lower].join(','))
 }
 downloadFile('ThemyArc-'+state.n+'-bacak'+(C.gait==='wave'?'-wave':'')+'.csv',rows.join('\r\n'),'text/csv;charset=utf-8')
};
function ballistics(){
 const v=k=>Number($('bo-'+k).value),E=Math.min(v('in')*v('charge'),v('cap'))*v('eff')/100,m=v('mass');
 const M=2*E/(m*9.81),theta=+$('ang').value*TAmodel.D,R=M*Math.sin(2*theta),H=M*.5*Math.sin(theta)**2;
 $('angVal').textContent=$('ang').value+'°';
 $('dist').textContent='Yatay mesafe '+fmt(100*R,2)+' cm · Tepe yüksekliği '+fmt(100*H,2)+' cm';
 $('jumpinfo').textContent='Hesaplanan kalkış hızı '+fmt(Math.sqrt(2*E/m),2)+' m/s. Aynı hızla en uzun ideal menzil 45° açıda '+fmt(100*M,2)+' cm.';
 const end=35+433*R/M,cy=239-H/M*433;
 $('arc').setAttribute('d','M35 239 Q '+((end+35)/2)+' '+(2*cy-239)+' '+end+' 239');
 $('landing').setAttribute('cx',end);$('xmax').textContent=fmt(M*100,1)+' cm';$('ymax').textContent=fmt(M*50,2)+' cm';
}
$('ang').oninput=ballistics;$('bo-fields').addEventListener('input',ballistics);$('bo-reset').addEventListener('click',()=>{$('ang').value=45;ballistics()});
const physics=createPhysicsLab({
 profile:()=>({n:state.n,C:{...C}}), goTo:show, download:downloadFile,
 nitro:()=>{
   const read=k=>Number($('bo-'+k).value);
   const energy=Math.min(read('in')*read('charge'),read('cap'))*read('eff')/100;
   const mass=read('mass'),angle=+$('ang').value;
   const shot=TAlaunch.compare({energy,mass,angle,power:read('limit'),milliseconds:read('release')}).fast;
   return {mass,angle,energy:shot.joules};
 }
});
reset();ballistics();new ResizeObserver(()=>paint()).observe(cv);show('sim');
})();
