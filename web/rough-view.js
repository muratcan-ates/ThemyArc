// Engebe deneyinde hareketi, gövde açısını ve seçili ayağın düzeltmesini aynı karede göster.
function createTerrainPanel(api){
  'use strict';
  const {$,txt,num,legName,onSelect}=api;
  let selected=0, dialLimit=1, barLimit=1;
  const deg=r=>num(r/TAmodel.D,'°',3);
  const mm=m=>num(m*1000,'mm',2);

  function setup(run){
    const visible=run?.mode==='rough'||run?.mode==='fault';
    for(const key of ['level','rough-view','ground-key'])$(key).hidden=!visible;
    if(!visible)return;
    const {n,summary}=run;
    selected=Math.min(selected,n-1);
    // Sabit ölçek kullan, büyütme oynatma sırasında değişmesin.
    dialLimit=Math.max(.1,Math.ceil(10*summary.maxTilt/TAmodel.D)/10);
    txt('dial-limit',num(dialLimit,'°',1));
    barLimit=Math.max(1,run.options.roughness,summary.maxAdjustment*1000);
    const list=$('footsteps');
    list.replaceChildren();
    for(let i=0;i<n;i++){
      const button=document.createElement('button');
      button.type='button';button.className='ph-foot';
      button.innerHTML='<b></b><span class="ph-axis" aria-hidden="true"><i></i></span><span></span>';
      button.firstChild.textContent=legName(n,i);
      button.onclick=()=>{selected=i;onSelect()};
      list.appendChild(button);
    }
  }

  function draw(f,n){
    const lateral=f.roll/TAmodel.D, rise=f.pitch/TAmodel.D;
    const angle=Math.atan2(rise,lateral), radius=44*f.tilt/TAmodel.D/dialLimit;
    const x=radius*Math.cos(angle), y=-radius*Math.sin(angle);
    $('dot').setAttribute('cx',x);$('dot').setAttribute('cy',y);
    $('needle').setAttribute('d','M0 0L'+x+' '+y);
    $('dial').setAttribute('aria-label','Eğilme '+deg(f.tilt)+', dış halka '+num(dialLimit,'°',1));
    txt('pitch',deg(f.pitch));txt('roll',deg(f.roll));txt('tilt',deg(f.tilt));txt('z',mm(f.z));
    txt('foot-time',num(f.t,'s',4));
    for(const [i,l] of f.legs.entries()){
      const button=$('footsteps').children[i],bar=button.children[1].firstChild;
      const percent=50*l.adjustment*1000/barLimit;
      button.setAttribute('aria-pressed',String(i===selected));
      button.classList.toggle('offline',!!l.disabled);
      if(l.disabled){button.lastChild.textContent='Arızalı';continue}
      bar.style.left=(50+Math.min(0,percent))+'%';
      bar.style.width=Math.abs(percent)+'%';bar.classList.toggle('lower',percent<0);
      button.lastChild.textContent=(l.adjustment>=.000005?'+':'')+mm(l.adjustment);
    }
    const leg=f.legs[selected];
    if(leg.disabled){
      txt('foot-detail',legName(n,selected)+' devre dışı. Yük taşımıyor ve ayak konumu hesaplanmıyor.');
      return;
    }
    txt('foot-detail',legName(n,selected)+' · Zemin '+mm(leg.ground)+' · Düzeltme '+mm(leg.adjustment)+
      ' · Dikey yük '+num(leg.fy,'N')+' · Yanal kuvvet '+num(leg.fz,'N',3)+(leg.saturated?' · Erişim sınırında':''));
  }
  return {setup,draw,get selected(){return selected}};
}

// CSV'de konumlar ortak bir dünya başlangıcına göre verilir.
const TAroughCSV={
  fields:['terrain','roughness_mm','adapt','stabilize','z_m','vz_m_s','fz_n','pitch_deg','roll_deg','tilt_deg',
    'pitch_rate_rad_s','roll_rate_rad_s','pitch_moment_nm','roll_moment_nm','clearance_m'],
  footFields:['fz_n','ground_m','adjustment_m','saturated','foot_x_m','foot_y_m','foot_z_m'],
  body(f,o){
    return [o.terrain,o.terrain==='flat'?0:o.roughness,+o.adapt,+o.stabilize,f.z,f.vz,f.fz,f.pitch/TAmodel.D,f.roll/TAmodel.D,f.tilt/TAmodel.D,
      f.pitchRate,f.rollRate,f.pitchMoment,f.rollMoment,f.clearance];
  },
  leg(f,i,p){
    const l=f.legs[i];
    if(l.disabled)return [0,'','',0,'','',''];
    return [l.fz,l.ground,l.adjustment,+l.saturated,f.x+p.foot[0]/1000,p.foot[1]/1000,f.z+p.foot[2]/1000];
  }
};
