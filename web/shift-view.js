// Üstten sabit dünya görünümü. 3B sahnedeki Üst açısıyla aynı yönler, X ileri ve Z sağ.
function createShiftView(api){
  'use strict';
  const {container,num,legName}=api;
  container.innerHTML=`
    <style>
      #ph-shift-view{margin-top:12px;padding:14px 16px}
      #ph-shift-view[aria-busy=true]{opacity:.55}
      .sv-body{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin-top:12px}
      .sv-map{display:block;flex:1 1 256px;width:100%;max-height:232px;background:#102d40;border-radius:10px}
      .sv-map text{fill:#eff9fc;font-size:14px;font-weight:600;paint-order:stroke;stroke:#102d40;stroke-width:3px;stroke-linejoin:round}
      .sv-map .sv-contact circle{stroke:#d1e6eb;stroke-width:2;fill:#102d40}
      .sv-map .sv-contact.loaded circle{stroke:#d6ffff;fill:#25ccaf;stroke-width:1.5}
      .sv-map .sv-contact.lost circle{stroke:#ffe3e0;fill:#d22f46;stroke-width:1.5}
      .sv-map .sv-contact:not(.lost) .sv-cross,.sv-map .sv-contact.lost text{display:none}
      .sv-data{flex:1 1 230px;min-width:0;font-size:14px;color:#365565}
      .sv-status{font-weight:650;font-size:16px;color:var(--ink)}
      .sv-status.in{color:#00665c}.sv-status.out{color:#9d421b}
      .sv-data dl{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin:10px 0}
      .sv-data dl div:first-child{grid-column:1/-1;display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:0 8px;padding-bottom:7px;border-bottom:1px solid var(--line)}
      .sv-data dd{margin:0;color:var(--ink);font-size:17px;font-weight:650}
      .sv-key{display:flex;align-items:center;flex-wrap:wrap;gap:4px 14px;margin-top:10px;color:#365565;font-size:13px}
      .sv-key span{display:flex;align-items:center;gap:6px}
      .sv-key i{display:inline-grid;place-items:center;border-radius:50%;width:12px;height:12px;font-style:normal;font-weight:700;line-height:1}
      .sv-key .sv-plus{background:#ffc457;color:#102839;width:16px;height:16px;border:1px solid #102839;font-size:15px}
      .sv-key .sv-on{background:#00796e}.sv-key .sv-off{border:2px solid #547080}
      .sv-key .sv-loss{background:#c93045;color:white;width:15px;height:15px;font-size:14px}
      @media(max-width:525px){#ph-shift-view{padding:12px}.sv-map{max-height:216px}.sv-data dl{margin:7px 0}}
    </style>
    <div class="t-row"><h2>Ağırlık merkezi ve destek</h2><span class="t-small sv-time"></span></div>
    <div class="sv-body">
      <svg class="sv-map" viewBox="0 0 320 222" role="img" aria-label="Üstten görünüm">
        <path class="sv-grid" stroke="#295065" fill="none" stroke-width="1"/>
        <path class="sv-support" stroke="#61ebd2" stroke-width="2" stroke-linejoin="round"/>
        <path class="sv-chassis" fill="#b9d7df" fill-opacity=".17" stroke="#b9d7df" stroke-width="1.3"/>
        <path class="sv-trace" stroke="#ffc457" stroke-width="2.5" fill="none"/>
        <g class="sv-feet"></g>
        <g class="sv-center"><circle r="9" fill="#ffc457" stroke="#102839" stroke-width="2"/>
          <path d="M-5 0H5M0 -5V5" stroke="#102839" stroke-width="2.5"/></g>
        <text x="11" y="18">Üstten</text>
        <text x="278" y="18" text-anchor="end">İleri</text>
        <path d="M285 13H308M302 8L308 13L302 18" stroke="#cae4e8" fill="none" stroke-width="2"/>
      </svg>
      <div class="sv-data">
        <div class="sv-status"></div>
        <dl>
          <div><dt>Kenar payı</dt><dd class="sv-margin"></dd></div>
          <div><dt>İleri / geri hedefi</dt><dd class="sv-x"></dd></div>
          <div><dt>Sağ / sol hedefi</dt><dd class="sv-z"></dd></div>
        </dl>
        <div class="sv-info"></div>
      </div>
    </div>
    <div class="sv-key">
      <span><i class="sv-plus" aria-hidden="true">+</i>Ağırlık merkezi</span>
      <span><i class="sv-on"></i>Yükte</span>
      <span><i class="sv-off"></i>Yüksüz</span>
      <span><i class="sv-loss" aria-hidden="true">×</i>Arızalı bağlantı</span>
    </div>
    <p class="t-small">Sarı iz gövdenin izlediği yolu gösterir. Kaydırma hedeflerinde eksi değerler geriye ve sola doğrudur.</p>`;
  const get=k=>container.querySelector('.sv-'+k);
  const path=(k,d)=>get(k).setAttribute('d',d);
  const marks=get('feet');
  for(let i=0;i<4;i++)marks.insertAdjacentHTML('beforeend',`
    <g class="sv-contact">
      <circle r="6.5"/><path class="sv-cross" d="M-3 -3L3 3M-3 3L3 -3" stroke="white" stroke-width="1.8"/>
      <text text-anchor="middle" y="${i%2?21:-12}">${legName(4,i)}</text>
    </g>`);
  const coords=(x,z)=>[x.toFixed(2),z.toFixed(2)].join(' ');
  const move=(node,pt)=>node.setAttribute('transform','translate('+pt+')');
  const mm=v=>(v>=.000005?'+':'')+num(v*1000,'mm',2);
  let points=new Map(),screen;
  function setup(run){
    container.hidden=run?.mode!=='fault'||run.n!==4;
    points.clear();
    if(container.hidden)return;
    // Tüm deney için tek ölçek. Ayakların ve merkezin hareketleri aynı referansta kalır.
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const f of run.frames){
      const x=f.x*1000,z=f.z*1000;
      const feet=TArough.pose(4,run.C,f).map((s,i)=>{
        const p=f.legs[i].disabled?s.mount:s.foot;
        const u=x+p[0],v=z+p[2];
        left=Math.min(left,u,x-64);right=Math.max(right,u,x+64);
        top=Math.min(top,v,z-40);bottom=Math.max(bottom,v,z+40);
        return [u,v];
      });
      points.set(f,{x,z,feet});
    }
    const scale=Math.min(264/(right-left),148/(bottom-top));
    const cx=160-scale*(left+right)/2,cy=122-scale*(top+bottom)/2;
    screen=(x,z)=>coords(cx+x*scale,cy+z*scale);
    const grid=Math.max(1,Math.ceil(16/(40*scale)))*40*scale;
    let d='';
    for(let x=(cx%grid+grid)%grid;x<320;x+=grid)d+='M'+x+' 0V222';
    for(let y=(cy%grid+grid)%grid;y<222;y+=grid)d+='M0 '+y+'H320';
    path('grid',d);
    let prev=null,length=0;
    const trail=[];
    for(const item of points.values()){
      if(prev)length+=scale*Math.hypot(item.x-prev.x,item.z-prev.z);
      item.length=length;
      trail.push(screen(item.x,item.z));
      prev=item;
    }
    path('trace','M'+trail.join('L'));
    draw(run.frames[0]);
  }

  function draw(f){
    if(container.hidden||!points.has(f))return;
    const {x,z,feet,length}=points.get(f);
    const {world}=TAground.rotation(f.pitch,f.roll);
    const outline=[[-62,-27],[-50,-39],[50,-39],[62,-27],[62,27],[50,39],[-50,39],[-62,27]];
    path('chassis','M'+outline.map(([dx,dz])=>{
      const [u,,v]=world([dx,0,dz]);
      return screen(x+u,z+v);
    }).join('L')+'Z');
    get('trace').setAttribute('stroke-dasharray',length+' 100000');
    move(get('center'),screen(x,z));
    const contacts=[],names=[];
    f.legs.forEach((leg,i)=>{
      const loaded=!leg.disabled&&leg.fy>0;
      const mark=marks.children[i];
      mark.classList.toggle('loaded',loaded);
      mark.classList.toggle('lost',leg.disabled);
      move(mark,screen(...feet[i]));
      if(loaded)contacts.push(feet[i]);
      names.push(legName(4,i)+(leg.disabled?' arızalı':loaded?' yükte':' yüksüz'));
    });
    const hull=TAsupport.hull(contacts);
    const area=hull.length>=3,known=contacts.length===3&&area&&Number.isFinite(f.margin);
    const support=get('support');
    path('support',hull.length>=2?'M'+hull.map(p=>screen(...p)).join('L')+(area?'Z':''):'');
    support.setAttribute('fill',area?'#17dbc233':'none');
    support.setAttribute('stroke-dasharray',area?'none':'6 4');
    const state=get('status');
    state.classList.toggle('in',known&&f.margin>0);
    state.classList.toggle('out',known&&f.margin<0);
    state.textContent=known?f.margin>0?'Merkez üçgenin içinde':f.margin<0?'Merkez üçgenin dışında':'Merkez kenarda':
      contacts.length?contacts.length+' ayak yükte':'Yük taşıyan ayak yok';
    get('info').textContent=known?'Kenar payı en yakın kenara uzaklığı gösterir. Merkez üçgenin dışındaysa pay negatiftir.':
      area?'Kenar payı arızadan sonra üç ayak yük taşırken hesaplanır.':
      hull.length===2?'İki temas bir çizgi oluşturur. Destek alanı ve kenar payı yoktur.':
      'Destek alanı için en az üç ayrı temas gerekir.';
    get('margin').textContent=known?mm(f.margin):'—';
    get('x').textContent=mm(f.shiftX??0);
    get('z').textContent=mm(f.shiftZ??0);
    get('time').textContent=num(f.t,'s',4);
    get('map').setAttribute('aria-label','Üstten görünüm. '+state.textContent+'. '+names.join(', ')+'.');
  }
  return {setup,draw};
}
