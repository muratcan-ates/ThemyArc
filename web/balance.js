// Düzlemde öteleme ve gövde dönüşü. Dünya X ileri, Y yukarı, pozitif açı burun yukarı.
// Ayak yolu gövdeye bağlıdır. Temaslar eğim eksenlerinde, eklem momentleri gövdede çözülür.
const TAbalance = (() => {
  'use strict';
  const model = typeof module === 'undefined' ? TAmodel : require('./motion.js');
  const walk = typeof module === 'undefined' ? TAwalk : require('./walk.js');
  const {torques} = typeof module === 'undefined' ? TALoads : require('./loads.js');
  const defaults = Object.freeze({...walk.defaults, slope:6, stabilize:true});
  const clamp = (v, bound) => Math.max(-bound, Math.min(bound,v));
  const empty = Object.freeze({fx:0,fy:0,peak:0,slip:false,limited:false});

  // Çizim mm cinsinden, yatayda kütle merkezine göre, düşeyde dünya konumunda.
  function pose(n,C,f) {
    const c=Math.cos(f.pitch), s=Math.sin(f.pitch);
    function rotate([x,y,z]) {
      return [x*c-(y-C.height)*s,1000*f.y+x*s+(y-C.height)*c,z];
    }
    return Array.from({length:n},(_,i)=>{
      const p=model.leg(n,i,f.phase,C);
      for (const key of ['mount','hip','knee','foot']) if (p[key]) p[key]=rotate(p[key]);
      return p;
    });
  }

  function simulate(n,C,options={}) {
    const params={...defaults,...options};
    walk.check(n,C,params);
    const {slope,stabilize,mass,gravity,mu,torque,stiffness,damping}=params;
    if (!Number.isFinite(slope) || Math.abs(slope)>12 || typeof stabilize!=='boolean')
      throw new RangeError('Eğim −12° ile 12° arasında, dengeleyici açık veya kapalı olmalı.');

    const alpha=slope*model.D, c=Math.cos(alpha), s=Math.sin(alpha);
    const nominal=C.height*.001;
    // Ekrandaki gövdenin uzunluğunda, 40 mm kalınlıkta homojen kutu. Bacaklar kütlesiz.
    const length={1:.05,2:.066,4:.124,8:.184}[n];
    const inertia=mass*(length*length+.04**2)/12;
    // Dönme nedeniyle ayağın etkin ters kütlesi en çok 1/m + r²/I olur.
    const reachX=(n===8?.163:n===4?.111:0)+C.travel*.0005;
    const inv=n*(1/mass+(nominal**2+reachX**2)/inertia);
    const maxDt=Math.min(.001,1.25/(inv*Math.max(walk.tangent,1.9*damping)),
      .15/Math.sqrt(1.9*stiffness*inv), C.period*Math.min(C.duty,1-C.duty)/32);
    const stride=Math.ceil(C.period/(400*maxDt)), steps=400*stride, dt=C.period/steps;
    let x=0, y=nominal/c, vx=0, vy=0, pitch=alpha, omega=0;
    let slips=0, limits=0, stop=null;
    let low, high, forcePeak, torquePeak, tiltPeak, near, far;
    const frames=[], feet=Array.from({length:n},()=>({}));
    for (let step=0;step<=steps;step++) {
      const phase=step/steps;
      const error=pitch-alpha, a=Math.cos(error), b=Math.sin(error);
      const clearance=y*c-x*s;
      const vt=vx*c+vy*s, vn=vy*c-vx*s;
      if (Math.abs(error)>=Math.PI/4) stop='Gövdenin zemine göre açısı 45° sınırına ulaştı. Devrilme riski.';
      if (clearance<=length*.5*Math.abs(b)+.02*a) stop=stop || 'Gövde zemine ulaştı.';
      let total=0, weighted=0;
      for (let i=0;i<n;i++) {
        const f=feet[i], p=model.leg(n,i,phase,C);
        f.normal=0;
        if (!p.valid) {
          stop=stop || (i+1)+'. bacağın hedefi erişim dışında.';
          continue;
        }
        // Ayak konumu ve hızı zeminin teğet ve normal eksenlerinde. ω × r dahil.
        const qx=p.foot[0]*.001, qy=(p.foot[1]-C.height)*.001;
        const rx=a*qx-b*qy, ry=b*qx+a*qy;
        const depth=-clearance-ry;
        if (clearance+.001*(b*p.knee[0]+a*(p.knee[1]-C.height)) < -1e-6)
          stop=stop || (i+1)+'. bacağın dizi zeminin altına geçti.';
        if (depth>.2*nominal) stop=stop || 'Ayak zemine kalça yüksekliğinin %20’sinden fazla gömüldü. Destek yetersiz.';
        if (step===0 || depth<0) continue; // İlk konumda yaylar yüksüz.
        const v=walk.footVelocity(p,C);
        const normal=stiffness*depth-damping*(vn+b*v.x+a*v.y+omega*rx);
        if (normal<=0) continue;
        f.p=p; f.rx=rx; f.ry=ry;
        f.normal=normal;
        f.speed=vt+a*v.x-b*v.y-omega*ry;
        f.arm=clamp(rx/.1,1);
        total+=normal;
        weighted+=normal*f.arm;
      }
      // Burun yukarıdaysa ön ayağın isteğini azaltıp yükü arkaya aktar.
      // Ağırlıklı merkez çıkarıldığı için moment sınırı öncesi toplam normal yük değişmez.
      // Kazanç 0,10–1,90 aralığında. Temas yoksa dengeleyici itki üretemez.
      const bias=stabilize ? clamp(220*error,.45) : 0;
      const center=total ? weighted/total : 0;
      let fx=0, fy=0, peak=0, moment=0, contacts=0, slip=0, limited=0;
      const legs=[];
      for (const f of feet) {
        if (!f.normal) {legs.push(empty); continue;}
        let normal=f.normal*(1-bias*(f.arm-center));
        const trial=-walk.tangent*f.speed;
        let tangent=clamp(trial,mu*normal);
        const sliding=Math.abs(trial)>mu*normal;
        const demand=torques(f.p,a*tangent+b*normal,a*normal-b*tangent).peak;
        const capped=demand>torque;
        if (capped) {
          const scale=torque/demand;
          normal*=scale;
          tangent*=scale;
          limited++;
        }
        const load={fx:c*tangent-s*normal,fy:s*tangent+c*normal,
          peak:Math.min(demand,torque),slip:sliding,limited:capped};
        legs.push(load);
        contacts++;
        if (sliding) slip++;
        fx+=load.fx; fy+=load.fy;
        peak=Math.max(peak,load.peak);
        moment+=f.rx*normal-f.ry*tangent;
      }
      const sample=stop || step%stride===0;
      if (sample || y<low.y || y>high.y || fy>forcePeak.fy || peak>torquePeak.peak ||
          Math.abs(error)>Math.abs(tiltPeak.pitch-alpha) || clearance<near.clearance || clearance>far.clearance) {
        const frame={t:phase*C.period,x,y,vx,vy,phase,pitch,omega,moment,clearance,fx,fy,peak,contacts,slip,limited,legs};
        if (sample) frames.push(frame);
        if (!low || y<low.y) low=frame;
        if (!high || y>high.y) high=frame;
        if (!forcePeak || fy>forcePeak.fy) forcePeak=frame;
        if (!torquePeak || peak>torquePeak.peak) torquePeak=frame;
        if (!tiltPeak || Math.abs(error)>Math.abs(tiltPeak.pitch-alpha)) tiltPeak=frame;
        if (!near || clearance<near.clearance) near=frame;
        if (!far || clearance>far.clearance) far=frame;
      }
      if (stop || step===steps) break;
      if (slip) slips++;
      if (limited) limits++;
      // Yarı örtük Euler. Dönüşü yalnızca ayakların gövde merkezine göre momenti belirler.
      vx+=dt*fx/mass;
      vy+=dt*(fy/mass-gravity);
      omega+=dt*moment/inertia;
      x+=dt*vx;
      y+=dt*vy;
      pitch+=dt*omega;
    }
    for (const frame of [low,high,forcePeak,torquePeak,tiltPeak,near,far])
      if (!frames.includes(frame)) frames.push(frame);
    frames.sort((a,b)=>a.t-b.t);
    return {frames,summary:{distance:x,minHeight:low.y,maxHeight:high.y,minHeightTime:low.t,maxHeightTime:high.t,
      minClearance:near.clearance,maxClearance:far.clearance,maxError:Math.abs(tiltPeak.pitch-alpha),errorTime:tiltPeak.t,
      maxForce:forcePeak.fy,peakTime:forcePeak.t,maxTorque:torquePeak.peak,torqueTime:torquePeak.t,
      slipTime:slips*dt,limitTime:limits*dt,stop}};
  }
  return {simulate,pose,defaults};
})();
if (typeof module !== 'undefined') module.exports=TAbalance;
