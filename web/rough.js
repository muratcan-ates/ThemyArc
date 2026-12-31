// Engebeli zeminde üç öteleme ve iki gövde açısı. X ileri, Y yukarı, Z sağ.
// Pozitif pitch burnu kaldırır, pozitif roll sağ tarafı indirir. Yön sabit.
// Geometri mm, çözücü ve kareler SI birimlerinde. Açılar radyan.
const TArough = (() => {
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const model=node?require('./motion.js'):TAmodel;
  const walk=node?require('./walk.js'):TAwalk;
  const ground=node?require('./ground.js'):TAground;
  const {torques}=node?require('./loads.js'):TALoads;
  const defaults=Object.freeze({...walk.defaults,terrain:'ripples',roughness:12,adapt:true,stabilize:true});

  // Çizim için yatay konumlar gövde merkezine, yükseklik dünya sıfırına göre.
  function pose(n,C,f) {
    const {world}=ground.rotation(f.pitch,f.roll);
    return f.legs.map((l,i)=>{
      const p=model.leg(n,i,f.phase,C,1000*l.adjustment);
      for (const key of ['mount','hip','knee','foot']) if (p[key]) {
        const [x,y,z]=p[key];
        p[key]=world([x,y-C.height,z]);
        p[key][1]+=1000*f.y;
      }
      return p;
    });
  }

  // Düz gövdedeki ayak izinin altından yüksekliği ve yol boyunca değişim hızını oku.
  // Ulaşılabilir bir adımı uzatırken veya kısaltırken bacağın erişim sınırında kal.
  function plan(n,i,phase,C,x,z,vx,vz,adapt,sample) {
    const q=model.pathAt(n,i,phase,C), v=walk.footVelocity(q,C);
    let adjustment=0, saturated=false;
    if (adapt) {
      const h=sample(x+q.foot[0]*.001,z+q.foot[2]*.001);
      const d=C.height-q.foot[1], dx2=q.dx*q.dx;
      const low2=(C.upper-C.lower)**2-dx2, high2=(C.upper+C.lower)**2-dx2;
      const wanted=d-1000*h.height;
      adjustment=h.height;
      v.y+=h.dx*(vx+v.x)+h.dz*vz;
      // Kırpmayı yalnız nominal yörünge erişilebilirken uygula.
      if (d*d>=low2 && d*d<=high2 && (wanted<=0 || wanted*wanted<low2 || wanted*wanted>high2)) {
        const length=wanted>d ? Math.sqrt(high2)-1e-6 : Math.sqrt(Math.max(0,low2))+1e-6;
        adjustment=(d-length)*.001;
        v.y=q.dx*q.ax*v.x/length;
        saturated=true;
      }
    }
    return {p:model.solve(q,C,1000*adjustment),v,adjustment,saturated};
  }

  function simulate(n,C,options={}) {
    const params={...defaults,...options};
    walk.check(n,C,params);
    const {terrain,roughness,adapt,stabilize,mass,gravity,mu,torque,stiffness,damping}=params;
    if (typeof adapt!=='boolean'||typeof stabilize!=='boolean')
      throw new RangeError('Ayak uyarlaması ve gövde dengeleme açık veya kapalı olmalı.');
    const sample=ground.create(terrain,roughness);
    const nominal=C.height*.001, crest=roughness*.001;
    const length={1:.05,2:.066,4:.124,8:.184}[n], width=n>=4?.078:n===2?.067:.022;
    const ix=mass*(width**2+.04**2)/12, iy=mass*(length**2+width**2)/12, iz=mass*(length**2+.04**2)/12;
    const dtMax=Math.min(.0005,C.period*Math.min(C.duty,1-C.duty)/32);
    const resistance=Math.max(walk.tangent,1.9*damping);
    let x=0,y=-Infinity,z=0,vx=0,vy=0,vz=0,pitch=0,roll=0,rollRate=0,pitchMomentum=0;
    // İki koşulda da ilk anda yaylar yüksüz. En yüksek hedef zemine değsin.
    for (let i=0;i<n;i++) {
      const {p}=plan(n,i,0,C,0,0,0,0,adapt,sample);
      y=Math.max(y,nominal+sample(p.foot[0]*.001,p.foot[2]*.001).height-p.foot[1]*.001);
    }
    let stop=null,slips=0,limits=0,saturations=0;
    let low,high,near,far,pitchPeak,rollPeak,tiltPeak,forcePeak,torquePeak,adjustPeak;
    const feet=Array.from({length:n},()=>({})), frames=[];
    let t=0,tick=0,next=0;
    for (;;) {
      const phase=t/C.period, cp=Math.cos(pitch), sp=Math.sin(pitch), cr=Math.cos(roll), sr=Math.sin(roll);
      const {world,local}=ground.rotation(pitch,roll);
      // Rz(pitch) Rx(roll) için açısal kinetik enerji = (Ip·pitchRate² + Ix·rollRate²)/2.
      const ip=iy*sr*sr+iz*cr*cr, pitchRate=pitchMomentum/ip;
      const tilt=Math.acos(Math.min(1,cp*cr)), clearance=y-sample(x,z).height;
      if (tilt>=Math.PI/4) stop='Gövde eğikliği 45° sınırına ulaştı. Devrilme riski.';
      if (clearance<=.5*(length*Math.abs(sp)+width*Math.abs(cp*sr))+.02*cp*cr)
        stop=stop || 'Gövde zemine ulaştı.';
      let normalSum=0,biasSum=0,saturated=0,adjustment=0,inverseMass=0;
      for (let i=0;i<n;i++) {
        const f=feet[i], target=plan(n,i,phase,C,x,z,vx,vz,adapt,sample), {p,v}=target;
        const [rx,ry,rz]=world([p.foot[0]*.001,p.foot[1]*.001-nominal,p.foot[2]*.001]);
        const h=sample(x+rx,z+rz);
        f.target=target; f.ground=h.height; f.normal=0;
        adjustment=Math.max(adjustment,Math.abs(target.adjustment));
        if (target.saturated) saturated++;
        if (!p.valid) {stop=stop || (i+1)+'. bacağın hedefi erişim dışında.';continue;}
        const [kx,ky,kz]=world([p.knee[0]*.001,p.knee[1]*.001-nominal,p.knee[2]*.001]);
        if (y+ky<crest && y+ky<sample(x+kx,z+kz).height-1e-6) stop=stop || (i+1)+'. bacağın dizi zeminin altına geçti.';
        if (y+ry>h.height+.0001) continue;
        // Temasa en fazla 0,1 mm uzak ayakların iki dönme kolunu hesaba kat.
        // Daha az ayağın bastığı evrelerde integrasyon adımını büyütebiliriz.
        inverseMass+=1/mass+(rx*rx+ry*ry)/ip+(rz*rz+(cp*ry-sp*rx)**2)/ix;
        if (!t || y+ry>h.height) continue;
        const ny=1/Math.sqrt(1+h.dx*h.dx+h.dz*h.dz), nx=-h.dx*ny,nz=-h.dz*ny;
        const depth=(h.height-y-ry)*ny;
        if (depth>.2*nominal) stop=stop || 'Ayak zemine kalça yüksekliğinin %20’sinden fazla gömüldü. Destek yetersiz.';
        // Dünya hızı = gövde hızı + ω × r + döndürülmüş yerel ayak hızı.
        const [ux,uy,uz]=world([v.x,v.y,0]);
        const sx=vx+ux-pitchRate*ry+sp*rollRate*rz;
        const sy=vy+uy+pitchRate*rx-cp*rollRate*rz;
        const sz=vz+uz+rollRate*(cp*ry-sp*rx);
        const vn=sx*nx+sy*ny+sz*nz;
        const normal=stiffness*depth-damping*vn;
        if (normal<=0) continue;
        f.normal=normal;
        f.nx=nx;f.ny=ny;f.nz=nz;
        f.tx=-walk.tangent*(sx-vn*nx);f.ty=-walk.tangent*(sy-vn*ny);f.tz=-walk.tangent*(sz-vn*nz);
        f.rx=rx;f.ry=ry;f.rz=rz;
        f.bias=stabilize?Math.max(-.45,Math.min(.45,220*(pitch*rx-roll*rz)/.1)):0;
        normalSum+=normal;
        biasSum+=normal*f.bias;
      }
      // Yükü sadece temas eden ayaklar arasında aktar. Tork sınırından önce
      // normal kuvvet büyüklüklerinin toplamı değişmez. Havada moment üretilemez.
      const center=normalSum?biasSum/normalSum:0;
      let fx=0,fy=0,fz=0,peak=0,contacts=0,limited=0,slip=0,pitchMoment=0,rollMoment=0;
      for (const f of feet) {
        if (!f.normal) continue;
        const normal=f.normal*(1+center-f.bias);
        const demand=Math.sqrt(f.tx*f.tx+f.ty*f.ty+f.tz*f.tz);
        f.slip=demand>mu*normal;
        const ratio=f.slip?mu*normal/demand:1;
        const ax=normal*f.nx+ratio*f.tx, ay=normal*f.ny+ratio*f.ty, az=normal*f.nz+ratio*f.tz;
        const [lx,ly,lz]=local([ax,ay,az]);
        const asked=torques(f.target.p,lx,ly,lz).peak;
        f.limited=asked>torque;
        const scale=f.limited?torque/asked:1;
        f.fx=ax*scale;f.fy=ay*scale;f.fz=az*scale;f.peak=Math.min(asked,torque);
        fx+=f.fx;fy+=f.fy;fz+=f.fz;
        pitchMoment+=f.rx*f.fy-f.ry*f.fx;
        rollMoment+=cp*(f.ry*f.fz-f.rz*f.fy)+sp*(f.rz*f.fx-f.rx*f.fz);
        peak=Math.max(peak,f.peak);
        contacts++;
        if (f.limited) limited++;
        if (f.slip) slip++;
      }
      const regular=stop || t===next;
      if (regular || y<low.y || y>high.y || clearance<near.clearance || clearance>far.clearance ||
          Math.abs(pitch)>Math.abs(pitchPeak.pitch) || Math.abs(roll)>Math.abs(rollPeak.roll) ||
          tilt>tiltPeak.tilt || fy>forcePeak.fy || peak>torquePeak.peak || adjustment>adjustPeak.adjustment) {
        const legs=feet.map(f=>({
          ground:f.ground,adjustment:f.target.adjustment,saturated:f.target.saturated,
          fx:f.normal?f.fx:0,fy:f.normal?f.fy:0,fz:f.normal?f.fz:0,peak:f.normal?f.peak:0,
          slip:!!f.normal&&f.slip,limited:!!f.normal&&f.limited
        }));
        const frame={t,phase,x,y,z,vx,vy,vz,pitch,roll,pitchRate,rollRate,
          pitchMoment,rollMoment,clearance,tilt,adjustment,saturated,fx,fy,fz,peak,contacts,limited,slip,legs};
        if (regular) frames.push(frame);
        if (!low||y<low.y) low=frame;
        if (!high||y>high.y) high=frame;
        if (!near||clearance<near.clearance) near=frame;
        if (!far||clearance>far.clearance) far=frame;
        if (!pitchPeak||Math.abs(pitch)>Math.abs(pitchPeak.pitch)) pitchPeak=frame;
        if (!rollPeak||Math.abs(roll)>Math.abs(rollPeak.roll)) rollPeak=frame;
        if (!tiltPeak||tilt>tiltPeak.tilt) tiltPeak=frame;
        if (!forcePeak||fy>forcePeak.fy) forcePeak=frame;
        if (!torquePeak||peak>torquePeak.peak) torquePeak=frame;
        if (!adjustPeak||adjustment>adjustPeak.adjustment) adjustPeak=frame;
      }
      if (stop || t===C.period) break;
      if (regular) next=++tick/400*C.period;
      const dt=Math.min(dtMax,1.55/(inverseMass*resistance),.16/Math.sqrt(1.9*stiffness*inverseMass),next-t);
      t=Math.min(next,t+dt);
      if (slip) slips+=dt;
      if (limited) limits+=dt;
      if (saturated) saturations+=dt;
      vx+=dt*fx/mass; vy+=dt*(fy/mass-gravity); vz+=dt*fz/mass;
      x+=dt*vx; y+=dt*vy; z+=dt*vz;
      pitchMomentum+=dt*pitchMoment;
      rollRate+=dt*(rollMoment+(iy-iz)*sr*cr*pitchRate*pitchRate)/ix;
      pitch+=dt*pitchMomentum/ip; roll+=dt*rollRate;
    }
    for (const f of [low,high,near,far,pitchPeak,rollPeak,tiltPeak,forcePeak,torquePeak,adjustPeak])
      if (!frames.includes(f)) frames.push(f);
    frames.sort((a,b)=>a.t-b.t);
    return {frames,summary:{distance:x,drift:z,minHeight:low.y,maxHeight:high.y,
      minHeightTime:low.t,maxHeightTime:high.t,minClearance:near.clearance,maxClearance:far.clearance,
      maxPitch:Math.abs(pitchPeak.pitch),maxRoll:Math.abs(rollPeak.roll),maxTilt:tiltPeak.tilt,tiltTime:tiltPeak.t,
      maxAdjustment:adjustPeak.adjustment,saturationTime:saturations,
      maxForce:forcePeak.fy,peakTime:forcePeak.t,maxTorque:torquePeak.peak,torqueTime:torquePeak.t,
      slipTime:slips,limitTime:limits,stop}};
  }
  return {simulate,pose,defaults};
})();
if (typeof module!=='undefined') module.exports=TArough;
