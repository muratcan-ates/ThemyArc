// Sabit ayaklarla doğrusal, eş zamanlı itiş. İş bütçesi gövdeyi kaldırmayı da kapsar.
// Gövde dönmez. Uzunluklar SI, arayüz ve ters kinematik mm kullanır.
const TApush = (() => {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const model = node ? require('./motion.js') : TAmodel;
  const {torques} = node ? require('./loads.js') : TALoads;
  const {defaults} = node ? require('./walk.js') : TAwalk;
  const landing = node ? require('./landing.js') : TAlanding;

  // Başlangıçta öndeki ayak, gövde ilerledikçe nötr konuma gelir.
  // Gövdeye göre yatay koordinatlar, dünya sistemine göre düşey koordinatlar.
  function pose(n,C,f) {
    const height = Math.min(f.y*1000,C.height);
    const cfg = {...C, height, travel:2000*(f.shift || 0), lift:0, duty:.8, gait:'paired'};
    const rise = f.y*1000-height;
    return Array.from({length:n},(_,i)=>{
      const p = model.leg(n,i,-model.offset(n,i,cfg.gait),cfg);
      if (rise) for (const key of ['mount','hip','knee','foot']) if (p[key]) p[key][1]+=rise;
      if (f.legs) {
        p.load=f.legs[i];
        p.down=p.load.fy>0;
      }
      return p;
    });
  }

  function simulate(n,C,input={}) {
    const options = {...defaults, energy:1, angle:45, compression:30, ...input};
    const bounds = {
      mass:[.5,5], gravity:[1.62,12], mu:[0,1.2], stiffness:[500,4000],
      damping:[0,50], torque:[.05,4], energy:[0,8], angle:[0,90], compression:[5,60]
    };
    for (const [key,[lo,hi]] of Object.entries(bounds)) {
      const v=options[key];
      if (!Number.isFinite(v) || v<lo || v>hi)
        throw new RangeError('İtiş parametresi aralık dışında. '+key);
    }
    if (![1,2,4,8].includes(n) || !C || !Number.isFinite(C.height) || C.height<110 || C.height>215 ||
        ![C.upper,C.lower].every(v=>Number.isFinite(v) && v>=65 && v<=145))
      throw new RangeError('İtiş geometrisini ve bacak sayısını kontrol et.');

    const {mass,gravity,mu,torque,compression,energy,angle}=options;
    const stroke=compression/1000, start=(C.height-compression)/1000;
    const weight=mass*gravity, lift=weight*stroke, budget=energy-lift;
    function stopped(reason,shift=0) {
      const legs=Array.from({length:n},()=>({fx:0,fy:0,peak:0,slip:false,limited:false}));
      const f={stage:'push', t:0, x:0, y:start, vx:0, vy:0, shift,
        fx:0, fy:0, peak:0, contacts:0, slip:0, limited:0, legs};
      return {frames:[f],summary:{
        distance:0, minHeight:start, maxHeight:start, maxForce:0, maxTorque:0,
        peakTime:0, limitTime:0, slipTime:0, stop:reason, work:0, takeoffX:0,
        takeoffTime:0, takeoffEnergy:0, takeoffAngle:0, maxPushForce:0, pushPeakTime:0,
        impactTime:0, impactX:0, impactSpeed:0, airtime:0, range:0, maxCompression:0,
        torqueBound:false, reachBound:false, frictionBound:false
      }};
    }
    if (budget<=1e-9)
      return stopped('İş bütçesi sıkışmış gövdeyi kaldırıp hız kazandırmaya yetmiyor. Enerjiyi artır veya sıkışmayı azalt.');

    // r = Δx/Δy. En çok 50 mm öne uzan. K = net iş, L = mg·Δy.
    // Sabit ivmede Fx/Fy = Kr/(K+L+Lr²). Sınır aşılırsa daha dik kökü seç.
    const requested=angle===90 ? 0 : 1/Math.tan(angle*model.D);
    let r=Math.min(.05/stroke,requested);
    const frictionBound=budget*r>mu*(energy+lift*r*r);
    const reachBound=!frictionBound && r<requested;
    if (frictionBound)
      r=2*mu*energy/(budget+Math.sqrt(Math.max(0,budget**2-4*mu**2*lift*energy)));
    const advance=stroke*r;
    const support=weight/n, driveY=budget/(n*stroke*(1+r*r)), driveX=r*driveY;
    const steps=200;
    const frames=[];
    let lo=0, hi=1;
    // Her eklem için -τmax ≤ τağırlık + λ·τivme ≤ τmax. Tüm örneklerin
    // izin verdiği ortak λ, itiş boyunca yönü ve sabit ivmeyi korur.
    for (let j=0;j<=steps;j++) {
      const u=(j/steps)**2;
      const f={stage:'push', x:advance*u, y:start+stroke*u, shift:advance*(1-u)};
      for (const p of pose(n,C,f)) {
        if (!p.valid) return stopped('İtiş yolu bacakların erişimi dışında. Yüksekliği veya kol boylarını değiştir.',advance);
        if (p.knee[1]<-.001) return stopped('İtiş yolunda diz zemine ulaşıyor. Sıkışmayı azalt.',advance);
        const base=torques(p,0,support), drive=torques(p,driveX,driveY);
        for (const axis of ['hip','knee','yaw']) {
          const a=base[axis], b=drive[axis];
          if (b===0) {
            if (Math.abs(a)>torque) hi=0;
          } else {
            const left=(-torque-a)/b, right=(torque-a)/b;
            lo=Math.max(lo,Math.min(left,right));
            hi=Math.min(hi,Math.max(left,right));
          }
        }
      }
      if (j<steps) frames.push(f);
    }
    if (lo>hi || hi*budget<=1e-9)
      return stopped('Tork sınırı bu itiş yolunda kalkışa yetmiyor. Kütleyi azalt veya tork sınırını artır.',advance);

    const takeoffEnergy=hi*budget, takeoffAngle=Math.atan2(1,r)/model.D;
    const vy=Math.sqrt(2*takeoffEnergy/(mass*(1+r*r))), vx=r*vy;
    const takeoffTime=2*stroke/vy;
    const fx=hi*driveX, fy=support+hi*driveY;
    const slip=angle<90 && Math.abs(fx-mu*fy)<1e-12;
    let pushTorque=0, limitedSteps=0;
    for (const [j,f] of frames.entries()) {
      const u=j/steps;
      const legs=pose(n,C,f).map(p=>{
        const peak=Math.min(torque,torques(p,fx,fy).peak);
        return {fx,fy,peak,slip,limited:peak>=torque-1e-12};
      });
      const peak=Math.max(...legs.map(l=>l.peak)), limited=legs.filter(l=>l.limited).length;
      Object.assign(f,{t:takeoffTime*u,vx:vx*u,vy:vy*u,fx:n*fx,fy:n*fy,
        peak,contacts:n,slip:slip?n:0,limited,legs});
      if (limited) limitedSteps++;
      pushTorque=Math.max(pushTorque,peak);
    }

    // Kalkıştan sonraki uçuş ve esnek temas için tek bir çözücü kullan.
    const result=landing.simulate(n,C,{...options,energy:takeoffEnergy,angle:takeoffAngle});
    const s=result.summary, maxPushForce=n*fy;
    for (const f of result.frames) {
      frames.push({...f,stage:f.t<s.airtime?'flight':'landing',x:f.x+advance,t:f.t+takeoffTime});
    }
    return {frames,summary:{
      ...s, takeoffTime, takeoffEnergy, takeoffAngle, takeoffX:advance, work:lift+takeoffEnergy,
      torqueBound:hi<1, reachBound, frictionBound,
      maxPushForce, pushPeakTime:0, impactTime:takeoffTime+s.airtime, impactX:advance+s.range,
      distance:advance+s.distance, minHeight:Math.min(start,s.minHeight),
      maxTorque:Math.max(pushTorque,s.maxTorque), maxForce:Math.max(maxPushForce,s.maxForce),
      peakTime:maxPushForce>=s.maxForce?0:takeoffTime+s.peakTime,
      limitTime:s.limitTime+limitedSteps*takeoffTime/steps, slipTime:s.slipTime+(slip?takeoffTime:0)
    }};
  }
  return {simulate,pose};
})();
if (typeof module !== 'undefined') module.exports = TApush;
