// Karma yüzey kontrolüyle birlikte çalışan ARC-4 parkur paneli.
function createRouteView(api){
  'use strict';
  const {$,legName,fmt,num,inspect,changeFault}=api;
  const panel=$('route-view'),get=k=>panel.querySelector('.fp-'+k);
  const text=(k,v)=>get(k).textContent=v;
  let current=null,index=-1;
  const sliders=[['postX','İleri konum',-200,320],['postZ','Sağ konum',-200,200],['postR','Yarıçap',1,30]];
  for(const [id,name,lo,hi] of sliders){
    $('route-custom').insertAdjacentHTML('beforeend','<label class="t-slider" for="ph-'+id+'"><span class="t-row">'+name+
      '<output id="ph-'+id+'-value" for="ph-'+id+'"></output></span><input type="range" id="ph-'+id+
      '" min="'+lo+'" max="'+hi+'" step="1"></label>');
    $(id).oninput=changeFault;
  }
  for(const key of ['route','avoid','economy'])$(key).onchange=changeFault;
  function read(f){
    f.route=$('route').value;
    for(const key of ['avoid','economy'])f[key]=$(key).checked;
    for(const [id] of sliders)f[id]=+$(id).value;
  }
  function sync(f,trial){
    const available=trial&&f.traction&&f.adaptive&&f.localControl&&f.online;
    const active=available&&!!f.route;
    $('route-controls').hidden=!available;
    $('route-settings').hidden=!active;
    $('route-custom').hidden=f.route!=='custom';
    $('route').value=f.route;
    for(const key of ['avoid','economy'])$(key).checked=f[key];
    for(const [id] of sliders){
      $(id).value=f[id];
      $(id+'-value').textContent=num(f[id],'mm');
      $(id).setAttribute('aria-valuetext',num(f[id],'mm'));
    }
    $('compare-economy').textContent=f.economy?'Enerji seçimi kapalıyken dene':'Enerji seçimi açıkken dene';
    $('compare-avoid').textContent=f.avoid?'Kaçınma kapalıyken dene':'Kaçınma açıkken dene';
    $('compare-avoid').hidden=f.route==='clear';
    $('compare-local').hidden=$('compare-online').hidden=active;
    $('route-warning').hidden=!(trial&&f.route&&!available);
  }
  function setup(run){
    const s=run.summary,r=s.route;
    const steps=s.strides.reduce((n,c)=>n+c.steps.length,0),goal=3*run.options.cycles;
    const ok=!s.stop&&s.walkMinContacts>=2&&steps===goal&&s.strides.every(c=>c.distance>0);
    text('verdict',r.hit?'Engelle kesişti':r.blocked?'Açık yol bulunamadı':s.stop?'Deney durdu':
      ok?steps+'/'+goal+' adım · Geçiş tamamlandı':'Adım veya destek eksik');
    get('verdict').dataset.ok=String(ok);
    text('margin',!r.nearest?'Engel yok':r.hit?'Temas':num(r.nearest.mm,'mm'));
    text('distance',s.walkDistance==null?'—':num(1000*s.walkDistance,'mm'));
    text('cost',r.perM==null?'—':num(r.perM,'J/m',1));
    text('energy',r.walkJ==null?'Yürüyüş başlamadı':'Yürüyüş enerjisi '+num(r.walkJ,'J'));
    const end=r.blocked??r.hit??r.nearest;
    const jump=get('jump');
    jump.hidden=!end;
    if(end){
      jump.textContent=(r.blocked?'Karara git':r.hit?'Kesişmeye git':'En yakın ana git')+' · '+num(end.t,'s',3);
      jump.onclick=()=>inspect(end.t);
    }
    text('note',s.stop?s.stop+' Tam parkur maliyeti hesaplanmadı.':
      'Her düğme bir kalkış kararını gösterir. Kesikli çizgi beklenen basışı ve sonrasındaki kayma payını gösterir. '+
      'Maliyet, üç ayaklı yürüyüşte harcanan enerjinin net ileri mesafeye oranıdır.');
    get('steps').replaceChildren(...r.plans.map((p,i)=>{
      const b=document.createElement('button'),v=document.createElement('b');
      b.type='button';b.append(String(i+1),v);
      const turn=p.side||p.arc;
      const forward=run.options.terrainPlan?p.xOffsetMM??0:0;
      v.textContent=p.blocked?'Dur':turn?((turn<0?'Sol ':'Sağ ')+fmt(Math.abs(turn))):forward?(forward<0?'Geri ':'İleri ')+fmt(Math.abs(forward)):'Düz';
      b.className=p.blocked?'fp-stop':turn||forward?'fp-turn':'';
      b.title=(i+1)+'. adım · '+legName(4,p.leg)+' · '+v.textContent+(turn||forward?' mm':'')+' · '+num(p.t,'s',3);
      b.setAttribute('aria-label',b.title);b.onclick=()=>inspect(p.t);
      return b;
    }));
    TAstepList.configure(get('steps'));
    index=-1;
  }
  function draw(run,i,preview){
    const s=run.summary,r=s.route,p=r.plans[i],d=s.resilience.decisions[i];
    const svg=get('map');
    const label=(preview?'Önizleme · ':'')+(i+1)+'. adım · '+legName(4,p.leg);
    text('title',label);
    const shift=p.side?num(Math.abs(p.side),'mm')+(p.side>0?' sağa':' sola'):'Orta çizgi';
    text('change',p.blocked?'Bu adım için güvenli aday yok.':!r.avoid?'Kaçınma kapalı.':shift+
      (p.arc?' · Ek yay '+num(p.arc,'mm'):'')+' · İleri '+num(d.stride,'mm')+(run.options.terrainPlan?' · X ofseti '+num(p.xOffsetMM??0,'mm'):''));
    text('scan',p.seen+' engel görüldü · '+p.count+' aday'+(p.baseGap!=null&&!p.blocked?
      ' · Planlanan açıklık '+num(p.baseGap,'mm',1)+' → '+num(p.gap,'mm',1):'')+
      (p.reserve>TAroute.margin?' · Önceki yanal sapma '+num(p.drift,'mm',1)+', istenen pay '+num(p.reserve,'mm',1):'')+
      (p.holdGap!=null?' · Kayma tekrarlanırsa basış açıklığı '+num(p.holdGap,'mm'):''));
    text('eco',d.priority?.mode==='balance'?'Denge hedefi '+num(d.terrainStride,'mm')+' · Son seçim '+num(d.stride,'mm'):
      d.eco?.limited?'Tek ön destek kaldığı için arazi sınırı korundu.':
      d.eco?'Arazi hedefi '+num(d.terrainStride,'mm')+(d.priority?.mode==='pace'?' · Hız hedefi ':' · Enerji hedefi ')+num(d.eco.target,'mm')+
      ' · Son seçim '+num(d.stride,'mm'):'Enerji seçimi kapalı.');
    const a=p.samples[0],scale=4,X=x=>+(66+scale*(x-a.x)).toFixed(2),Z=z=>+(111+scale*(z-a.z)).toFixed(2);
    const path=pts=>pts.map(q=>X(q.x)+','+Z(q.z)).join(' ');
    const trace=[],until=r.plans[i+3]?.t??Infinity;
    for(const f of run.frames){
      if(f.t<p.t)continue;
      if(f.t>=until)break;
      const q=TArough.pose(4,run.C,f)[p.leg].foot;
      trace.push({x:1000*f.x+q[0],z:1000*f.z+q[2]});
    }
    const b=p.samples[12],trail=trace.at(-1)??a;
    let art='<g stroke="#284857" stroke-width="1">';
    for(let x=26;x<440;x+=40)art+='<path d="M'+x+' 0v222"/>';
    for(let y=31;y<222;y+=40)art+='<path d="M0 '+y+'h440"/>';
    art+='</g>';
    for(const o of r.posts){
      art+='<g transform="translate('+X(o.x)+' '+Z(o.z)+')"><circle r="'+(o.r+TAroute.toe)*scale+
        '" fill="#f2964d" fill-opacity=".17" stroke="#f7b16a" stroke-dasharray="4 4"/><circle r="'+
        o.r*scale+'" fill="#f59d56" stroke="#ffd3a8" stroke-width="2"/></g>';
    }
    art+='<polyline points="'+path(p.samples)+'" fill="none" stroke="#c3dafa" stroke-width="3.5" stroke-dasharray="7 6"/>'+
      '<circle cx="'+X(b.x)+'" cy="'+Z(b.z)+'" r="7" fill="none" stroke="#c3dafa" stroke-width="2"/>'+
      '<polyline points="'+path(trace)+'" fill="none" stroke="#42dfc2" stroke-width="3.5"/>'+
      '<circle cx="66" cy="111" r="5" fill="#fff"/><circle cx="'+X(trail.x)+'" cy="'+Z(trail.z)+'" r="5" fill="#42dfc2"/>'+
      '<g fill="#deeff4" font-size="15" font-weight="600"><text x="14" y="21">İleri →</text><text x="14" y="212">10 mm</text></g>'+
      '<path d="M14 192h40" stroke="#deeff4" stroke-width="3"/>';
    svg.innerHTML=art;
    svg.setAttribute('aria-label',label+'. '+get('change').textContent+' '+get('scan').textContent);
    for(const [j,b] of [...get('steps').children].entries())b.setAttribute('aria-current',i===j?'step':'false');
    TAstepList.reveal(get('steps'),i);
  }
  function update(run,f){
    const r=run?.summary.route;
    if(!r){panel.hidden=true;current=null;return}
    if(run!==current){current=run;panel.hidden=false;setup(run)}
    const preview=!f.resilience.step;
    const at=preview?Math.max(0,r.plans.findIndex(p=>p.side||p.arc||p.blocked||p.baseGap!=null&&p.baseGap<0)):f.resilience.step-1;
    const key=at+(preview?'p':'');
    if(index===key)return;
    index=key;
    get('graphic').hidden=!r.plans.length;
    if(r.plans.length)draw(run,at,preview);
  }
  return {read,sync,update};
}
