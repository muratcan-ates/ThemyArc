// Durum bantları tam deneyden bir kez üretilir. Oynatırken yalnız imleç ve etiketler değişir.
function createFaultView(api){
  'use strict';
  const {container,seek,legName,num}=api;
  container.innerHTML=`
    <style>
      #ph-fault-view{--fv-label:132px;--fv-red:#bd2941;--fv-gold:#ad5400;padding:17px 19px;margin:16px 0}
      .fv-tools,.fv-key,.fv-jumps{display:flex;flex-wrap:wrap;align-items:center;gap:7px 14px}
      .fv-tools{justify-content:space-between;margin:8px 0 13px}
      .fv-key,.fv-plan{font-size:14px;color:#365565}
      .fv-key i{display:inline-block;vertical-align:middle;width:15px;height:11px;border-radius:2px;margin-right:6px}
      .fv-key .fv-idle,.fv-strip{background:#dfe9ec;box-shadow:inset 0 0 0 1px #c1d3d8}
      .fv-key .fv-load,.fv-strip .fv-load{background:var(--teal)}
      .fv-key .fv-lost,.fv-strip .fv-lost{background:repeating-linear-gradient(-45deg,#fbe0e4 0 4px,#cb4154 4px 6px)}
      .fv-clock{font-size:15px;font-weight:650;color:var(--ink)}
      .fv-jumps{gap:6px}
      .fv-jumps button{font-size:13px;min-height:34px;padding:6px 10px}
      .fv-jumps button:before{content:'';display:inline-block;height:13px;vertical-align:-2px;border-left:2px dashed var(--fv-red);margin-right:7px}
      .fv-jumps [data-jump=transition]:before{border-color:var(--fv-gold)}
      .fv-slider{position:relative;user-select:none;touch-action:pan-y;cursor:crosshair}
      .fv-slider:focus-visible{outline:3px solid #2684db;outline-offset:4px}
      .fv-slider[aria-disabled=true]{cursor:default}
      .fv-row{display:grid;grid-template-columns:var(--fv-label) 1fr;align-items:center;min-height:28px;font-size:14px}
      .fv-name{display:flex;align-items:center;justify-content:space-between;line-height:1.3;padding-right:15px}
      .fv-row small{font-size:13px;color:var(--muted)}
      .fv-row .fv-load{color:var(--teal)}
      .fv-row .fv-lost{color:var(--fv-red);font-weight:650}
      .fv-strip{position:relative;height:18px;border-radius:4px;overflow:hidden}
      .fv-strip i{position:absolute;inset-block:0}
      .fv-marks{position:absolute;inset:0 0 0 var(--fv-label);pointer-events:none}
      .fv-marks i{position:absolute;top:0;bottom:0;border-left:2px dashed var(--fv-red);margin-left:-1px;box-shadow:0 0 0 1px #fff9}
      .fv-marks .fv-transition{border-color:var(--fv-gold)}
      .fv-marks .fv-cursor{border-left:2px solid var(--ink);box-shadow:0 0 0 1px white}
      .fv-cursor:before{content:'';position:absolute;left:-6px;top:-3px;border:5px solid transparent;border-top:7px solid var(--ink)}
      .fv-ticks{position:relative;display:flex;justify-content:space-between;margin:8px 0 0 var(--fv-label);font-size:13px;color:var(--muted)}
      .fv-ticks span:nth-child(2){position:absolute;left:50%;transform:translateX(-50%)}
      .fv-plan{border-top:1px solid var(--line);margin-top:12px;padding-top:10px}
      .fv-plan span{white-space:nowrap}
      @media(max-width:540px){
        #ph-fault-view{--fv-label:72px;padding:13px}
        .fv-row{min-height:38px}
        .fv-name{flex-direction:column;align-items:start;padding-right:3px}
        .fv-strip{height:23px}
        .fv-tools{gap:10px}
        .fv-jumps button{padding:6px 8px}
        .fv-ticks span:nth-child(2){display:none}
      }
    </style>
    <div class="t-row"><h2>Ayakların yük durumu</h2><span class="fv-clock"></span></div>
    <div class="fv-tools">
      <div class="fv-key">
        <span><i class="fv-load"></i>Yükte</span>
        <span><i class="fv-idle"></i>Yüksüz</span>
        <span><i class="fv-lost"></i>Kayıp</span>
      </div>
      <div class="fv-jumps">
        <button type="button" class="t-btn" data-jump="fault"></button>
        <button type="button" class="t-btn" data-jump="transition"></button>
      </div>
    </div>
    <div class="fv-slider" role="slider" tabindex="0" aria-label="Bacak yükleri, deney zamanı" aria-valuemin="0" aria-describedby="ph-fault-help">
      <div class="fv-rows"></div>
      <div class="fv-marks"><i class="fv-fault"></i><i class="fv-transition"></i><i class="fv-cursor"></i></div>
    </div>
    <div class="fv-ticks" aria-hidden="true"><span>0 s</span><span></span><span></span></div>
    <div class="fv-plan"></div>
    <p class="t-small" id="ph-fault-help">Zamanı seçmek için şeridi sürükle veya ok tuşlarıyla kare kare ilerle.</p>`;
  const get=key=>container.querySelector('.fv-'+key);
  const slider=get('slider'),marks=get('marks'),cursor=get('cursor'),clock=get('clock');
  const states={load:'Yükte',idle:'Yüksüz',lost:'Kayıp'};
  const state=leg=>leg.disabled?'lost':leg.fy>0?'load':'idle';
  let frames,end,rows,now;
  const position=t=>(end?100*t/end:0)+'%';

  function track(n,i){
    const row=document.createElement('div');
    row.className='fv-row';
    row.innerHTML='<div class="fv-name"><b></b><small></small></div><div class="fv-strip"></div>';
    const name=legName(n,i);
    row.querySelector('b').textContent=name;
    const strip=row.lastChild;
    // Yüksüz anlar şeridin zemin renginde kalır. Aralıklar kare süresine göre ölçeklenir.
    let start=0;
    while(start<frames.length){
      const mode=state(frames[start].legs[i]);
      let next=start+1;
      while(next<frames.length&&state(frames[next].legs[i])===mode)next++;
      if(mode!=='idle'){
        const band=document.createElement('i');
        band.className='fv-'+mode;
        band.style.left=position(frames[start].t);
        band.style.right=position(end-(frames[next]?.t??end));
        strip.appendChild(band);
      }
      start=next;
    }
    get('rows').appendChild(row);
    return {name,label:row.querySelector('small')};
  }

  function event(key,caption,time,visible,description=caption){
    const marker=get(key),button=container.querySelector('[data-jump="'+key+'"]');
    marker.hidden=button.hidden=!visible;
    if(!visible)return;
    marker.style.left=position(time);
    button.disabled=!end;
    const at=num(time,'s',4);
    button.textContent=caption+' · '+at;
    button.setAttribute('aria-label',description+' · '+at+' anına git');
    button.onclick=()=>seek(time);
  }

  function setup(run){
    const {n,summary,options}=run;
    const {faultTime,transitionEnd,order,recoveryDuty}=summary;
    frames=run.frames;end=run.end;
    get('rows').replaceChildren();
    rows=Array.from({length:n},(_,i)=>track(n,i));
    const reached=Number.isFinite(faultTime)&&faultTime<=end;
    const changes=reached&&order.length>0&&transitionEnd>faultTime;
    event('fault','Kayıp',faultTime,reached,'Kayıp, '+rows[options.failedLeg].name);
    event('transition','Geçiş sonu',transitionEnd,changes&&transitionEnd<=end);
    get('jumps').hidden=!reached;
    const ticks=get('ticks');
    ticks.hidden=!end;
    ticks.children[1].textContent=num(end/2,'s');
    ticks.lastChild.textContent=num(end,'s');
    slider.setAttribute('aria-valuemax',end);
    slider.setAttribute('aria-disabled',!end);
    container.querySelector('#ph-fault-help').hidden=!end;
    const plan=get('plan');
    if(!reached)plan.textContent='Deney, planlanan bacak kaybından önce sona erdi.';
    else if(changes){
      plan.textContent=transitionEnd>end?'Geçiş tamamlanamadı. Planlanan sıra':'Yeni adım sırası';
      order.forEach((leg,index)=>{
        const item=document.createElement('span');
        item.textContent=rows[leg].name;
        plan.append(index?' → ':' · ',item);
      });
      plan.append(' · Basış oranı %'+(100*recoveryDuty).toLocaleString('tr-TR',{maximumFractionDigits:3}));
    }else if(n===1)plan.textContent='Tek bacak kaybolduğunda destek kalmaz.';
    else if(n===2)plan.textContent='Kalan bacak önceki adım düzenini korur.';
    else plan.textContent='Sağlam bacaklar önceki adım düzenini korur.';
    draw(frames[0]);
  }

  function draw(f){
    now=f.t;
    cursor.style.left=position(now);
    clock.textContent=num(now,'s',4);
    slider.setAttribute('aria-valuenow',now);
    const text=rows.map(({name,label},i)=>{
      const key=state(f.legs[i]);
      if(label.textContent!==states[key]){
        label.textContent=states[key];label.className='fv-'+key;
      }
      return name+' '+states[key];
    });
    slider.setAttribute('aria-valuetext',clock.textContent+'. '+text.join(', '));
  }

  function scrub(e){
    const box=marks.getBoundingClientRect();
    if(box.width)seek(end*Math.min(1,Math.max(0,(e.clientX-box.left)/box.width)));
  }
  slider.onpointerdown=e=>{
    if(!end||!e.isPrimary||e.button!==0||e.clientX<marks.getBoundingClientRect().left)return;
    slider.focus({preventScroll:true});
    slider.setPointerCapture(e.pointerId);
    scrub(e);
  };
  slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))scrub(e)};
  slider.onkeydown=e=>{
    if(!end)return;
    const i=frames.findIndex(f=>f.t>=now),page=Math.max(1,Math.round(frames.length/10));
    const target={ArrowLeft:i-1,ArrowDown:i-1,ArrowRight:i+1,ArrowUp:i+1,PageDown:i-page,PageUp:i+page,Home:0,End:frames.length-1}[e.key];
    if(!Number.isFinite(target))return;
    e.preventDefault();
    seek(frames[Math.min(frames.length-1,Math.max(0,target))].t);
  };
  return {setup,draw};
}
