(()=>{
'use strict';
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const configs=[
 ['height','Kalça yüksekliği',110,215,1,160,'mm'],
 ['travel','Yatay mesafe',10,100,1,60,'mm'],
 ['lift','Ayak kaldırma',5,65,1,30,'mm'],
 ['duty','Basış oranı',.01,.99,.001,.6,'%'],
 ['period','Çevrim süresi',.1,15,.01,4,'s'],
 ['upper','Üst kol',65,145,1,100,'mm'],
 ['lower','Alt kol',65,145,1,100,'mm']
];
const names={1:'Tek bacak',2:'İki ayaklı',4:'Dört bacaklı',8:'Sekiz bacaklı'};
const plans={1:'Sabit test sehpası. Ayak hedefini iki eklemle takip et.',2:'İki ayak sırayla ileri gelir. Gövde dengesi ve ayak bileği denetimi eklenmedi.',4:'Çapraz çiftler birlikte ilerler. Kısa kalça kolu her ayağı ileriye yöneltir.',8:'Dörder bacaklı iki grup yarım çevrim farkla hareket eder. Her bacak üç eksende döner.'};
const state={C:{},n:8,selected:1,phase:.18,tracks:true,yaw:34,elev:25,zoom:1},C=state.C;
const stage=createStage($('robot'),$('floor'));
const fmt=(x,n=1)=>x.toLocaleString('tr-TR',{maximumFractionDigits:n,useGrouping:false});
const legName=i=>state.n===1?'Tek':(i%2===0?'Sol ':'Sağ ')+(1+Math.floor(i/2));
let tab='sim',running=false,last=0,frame=0,source='',reachWarning=false;
function show(which){
 tab=which;pause();
 all('[data-tab]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.tab===which);$(b.dataset.tab).hidden=b.dataset.tab!==which});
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
 $('g'+k).oninput=()=>{C[k]=+$('g'+k).value;sliderUpdate(k,u);if(['duty','period'].includes(k))source='';rebuild()};
}
function center(){return [+$('cx').value,+$('cz').value]}
function survey(){
 const c=center();
 $('massx').textContent=c[0]+' mm';$('massz').textContent=c[1]+' mm';
 let count=0,area=0;
 for(let j=0;j<200;j++){
  const test=TAsupport.analyze(Array.from({length:state.n},(_,i)=>TAmodel.leg(state.n,i,j/200,C)),c);
  if(test.inside)count++;
  if(test.margin!==null)area++;
 }
 $('summary').textContent='Çevrimin 200 örneğinden '+area+' tanesinde alan oluştu. Merkez '+count+' örnekte alanın içinde kaldı.';
}
function supportView(poses){
 const c=center(),result=TAsupport.analyze(poses,c);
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
 $('use').textContent=plans[n];$('slabel').textContent='ARC / '+String(n).padStart(2,'0')+' · '+(n>=4?'3':'2')+' EKSEN';
 $('bars').replaceChildren();
 reachWarning=false;
 for(let i=0;i<n;i++){
  const b=document.createElement('button');b.className='barbtn';b.setAttribute('aria-pressed',i===state.selected);
  const shift=(i+Math.floor(i/2))%2*.5,d=C.duty;
  const stops=[0,1,(1-shift)%1,(d+1-shift)%1].sort((a,b)=>a-b);
  const seg=[];for(let j=1;j<stops.length;j++){
   const a=stops[j-1],z=stops[j];if(z-a<1e-8)continue;
   const c=((a+z)/2+shift)%1<d?'#118479':'#f5b659';
   seg.push(c+' '+100*a+'% '+100*z+'%');
  }
  b.innerHTML='<span>'+legName(i)+'</span><span class="track" style="background:linear-gradient(90deg,'+seg.join(',')+')"><i></i></span><span id="status'+i+'"></span>';
  b.onclick=()=>{state.selected=i;all('.barbtn').forEach((bb,j)=>bb.setAttribute('aria-pressed',j===i));paint()};$('bars').appendChild(b);
  for(let j=0;j<200;j++)if(!TAmodel.leg(n,i,j/200,C).valid){reachWarning=true;break}
 }
 $('notice').textContent=source+(reachWarning?'Bazı hedefler erişim dışında. Kalçayı alçalt veya kolları uzat.':C.duty<.5&&n>1?'Bazı evrelerde bütün ayaklar havada planlandı. Bu model serbest uçuşu hesaplamaz.':'Örneklenen çevrim geometrik olarak erişilebilir. Denge, çarpışma ve yük sınanmadı.');
 $('notice').classList.toggle('warn',reachWarning||C.duty<.5&&n>1);
 paint();
}
function paint(){
 if(tab!=='sim')return;
 const {n,phase,selected}=state;
 let pose=Array.from({length:n},(_,i)=>TAmodel.leg(n,i,phase,C));
 stage.draw(state,pose);supportView(pose);
 $('bars').style.setProperty('--at',100*phase+'%');
 let count=0,bad=0;
 for(const s of pose){
  if(s.valid&&s.down)count++;if(!s.valid)bad++;
  $('status'+s.i).textContent=!s.valid?'Erişilemez':s.down?'Basış':'Salınım';
 }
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
all('[data-count]').forEach(b=>b.onclick=()=>{state.n=+b.dataset.count;state.selected=state.n===1?0:1;state.zoom=1;rebuild()});
function reset(){
 pause();source='';$('cx').value=$('cz').value=0;Object.assign(state,{phase:.18,selected:state.n===1?0:1,tracks:true,yaw:34,elev:25,zoom:1});
 for(let [k,title,min,max,step,v,u]of configs){let g=$('g'+k);g.min=min;g.max=max;g.step=step;g.value=v;C[k]=v;sliderUpdate(k,u)}
 $('tracks').checked=true;rebuild()
}
$('resetAll').onclick=reset;$('tracks').onchange=()=>{state.tracks=$('tracks').checked;paint()};
document.addEventListener('applyGait',e=>{
 const {period,duty}=e.detail;if(!(Number.isFinite(period)&&period>0&&duty>0&&duty<1))return;
 for(let [k,v,u] of [['period',period,'s'],['duty',duty,'%']]){
  let g=$('g'+k);g.min=Math.min(+g.min,v);g.max=Math.max(+g.max,v);g.step='any';g.value=v;C[k]=v;sliderUpdate(k,u);
 }
 source='Ölçüm aktarıldı. Çevrim '+fmt(period,4)+' s, basış %'+fmt(100*duty,2)+'. ';
 state.phase=0;show('sim');rebuild();window.scrollTo(0,0);
});
function downloadFile(name,content,mime){
 const url=URL.createObjectURL(new Blob([content],{type:mime}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
$('gaitFile').onclick=()=>{
 if(C.period<.1||C.period>15||C.duty<.01||C.duty>.99){
   $('notice').classList.add('warn');$('notice').textContent='Unity aktarımı için çevrimi 0,1–15 saniye, basış oranını %1–99 aralığına getir.';return;
 }
 const data=JSON.stringify({schema:'ThemyArc/1',count:state.n,...C},null,2);
 downloadFile('ThemyArc-gait.json',data,'application/json');
 $('notice').textContent='JSON hazır. Unity içinde Tools → ThemyArc → JSON ile Demo Oluştur menüsünü açıp dosyayı seç.';
};
$('csvAll').onclick=()=>{
 const rows=['time_s,phase,leg_count,leg_index,foot_x_mm,foot_y_mm,foot_z_mm,stance,reachable,yaw_deg,pitch_deg,knee_deg,height_mm,travel_mm,lift_mm,duty,upper_mm,lower_mm'];
 const deg=r=>Number.isFinite(r)?(r/TAmodel.D).toFixed(6):'';
 for(let j=0;j<=400;j++)for(let i=0;i<state.n;i++){
  let s=TAmodel.leg(state.n,i,j/400,C);rows.push([(C.period*j/400).toFixed(8),j/400,state.n,i+1,...s.foot.map(v=>v.toFixed(5)),+s.down,+s.valid,state.n<4?'':deg(s.yaw),deg(s.q1),deg(s.q2),C.height,C.travel,C.lift,C.duty,C.upper,C.lower].join(','))
 }
 downloadFile('ThemyArc-'+state.n+'-bacak.csv',rows.join('\r\n'),'text/csv;charset=utf-8')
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
reset();ballistics();new ResizeObserver(()=>paint()).observe(cv);show('sim');
})();
