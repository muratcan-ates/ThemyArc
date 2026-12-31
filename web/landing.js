// Nitro enerjisi kalkış anındaki net kinetik enerjidir. Gövde dönmez.
// Yatayda +X, düşeyde +Y. Fizik SI, kinematiğe geçişte uzunluklar mm.
const TAlanding = (() => {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const model = node ? require('./motion.js') : TAmodel;
  const walk = node ? require('./walk.js') : TAwalk;

  function simulate(n, C, input = {}) {
    const options = {...walk.defaults, energy:1, angle:45, ...input};
    const { mass, gravity:g, energy, angle } = options;
    const bounds = {
      mass:[.5,5], gravity:[1.62,12], mu:[0,1.2], stiffness:[500,4000],
      damping:[0,50], torque:[.05,4], energy:[0,8], angle:[0,90]
    };
    for (const [key,[lo,hi]] of Object.entries(bounds)) {
      const v = options[key];
      if (!Number.isFinite(v) || v < lo || v > hi)
        throw new RangeError('İniş parametresi aralık dışında. ' + key);
    }
    if (![1,2,4,8].includes(n) || !C || !Number.isFinite(C.height) || C.height < 110 || C.height > 215 ||
        ![C.upper,C.lower].every(v => Number.isFinite(v) && v >= 65 && v <= 145))
      throw new RangeError('İniş geometrisini ve bacak sayısını kontrol et.');

    const height = C.height / 1000;
    const cfg = {...C, travel:0, lift:0, duty:.8, gait:'paired'};
    const speed = Math.sqrt(2*energy/mass);
    const ux = angle === 90 ? 0 : speed*Math.cos(angle*model.D);
    const uy = speed*Math.sin(angle*model.D);
    const airtime = 2*uy/g;
    const empty = Object.freeze({fx:0, fy:0, peak:0, slip:false, limited:false});
    const unloaded = {fx:0, fy:0, peak:0, contacts:0, slip:0, limited:0, legs:Array(n).fill(empty)};
    const summary = {
      distance:0, minHeight:height, maxHeight:height, maxForce:0, maxTorque:0,
      slipTime:0, limitTime:0, stop:null, airtime:0, range:0, impactSpeed:0,
      maxCompression:0, peakTime:0
    };

    // Ayaklar yatayda gövdeyi izler. Sıkışma bacak boyundan düşer.
    // Sol ve sağ ayakların X ve Y yükleri aynı, radyal eksenleri aynalanmış.
    function reactions(y,vx,vy) {
      if (y > height) return unloaded;
      if (y <= 0) {
        summary.stop = 'Gövde zemine ulaştı. Hesap son geçerli konumda durdu.';
        return null;
      }
      cfg.height = y*1000;
      const legs = [];
      let fx=0, fy=0, peak=0, contacts=0, slip=0, limited=0;
      for (let i=0; i<n; i+=2) {
        const pose = model.leg(n,i,0,cfg);
        if (!pose.valid || pose.knee[1] < -.001) {
          summary.stop = !pose.valid
            ? 'İniş konumu bacakların erişim sınırı dışında. Kol boylarını ve yüksekliği kontrol et.'
            : 'İniş sırasında diz zemine ulaştı. Hesap son geçerli konumda durdu.';
          return null;
        }
        const leg = walk.contact(pose,height-y,vx,vy,options);
        const count = n === 1 ? 1 : 2;
        for (let k=0;k<count;k++) legs.push(leg);
        fx += count*leg.fx;
        fy += count*leg.fy;
        peak = Math.max(peak,leg.peak);
        if (leg.fy > 0) contacts += count;
        if (leg.slip) slip += count;
        if (leg.limited) limited += count;
      }
      return {fx,fy,peak,contacts,slip,limited,legs};
    }

    // İlk temas örneği sönümleyicinin anlık yükünü de içerir.
    const first = reactions(height,ux,-uy);
    if (!first) return {frames:[{t:0,x:0,y:height,vx:0,vy:0,...unloaded}],summary};
    summary.airtime = airtime;
    summary.range = ux*airtime;
    summary.impactSpeed = uy;
    summary.maxHeight = height + uy*uy/(2*g);
    const frames = [];
    if (airtime > 0) {
      for (let k=0;k<200;k++) {
        const t = airtime*k/200;
        frames.push({t,x:ux*t,y:height+t*(uy-.5*g*t),vx:ux,vy:uy-g*t,...unloaded});
      }
    }

    let f = {t:airtime,x:summary.range,y:height,vx:ux,vy:-uy,...first};
    let highestForce = f, highestTorque = f, deepest = f, highest = f;
    const dt = .0005, end = airtime+1.2;
    let step = 0;
    for (;;) {
      if (f.fy > highestForce.fy) highestForce = f;
      if (f.peak > highestTorque.peak) highestTorque = f;
      if (f.y < deepest.y) deepest = f;
      if (f.y > highest.y) highest = f;
      if (step % 8 === 0) frames.push(f);
      if (end-f.t < 1e-12) break;
      let h = Math.min(dt,end-f.t);
      let x, y, vx, vy;
      if (f.y > height || (f.y === height && f.vy > 0)) {
        // Sekmede serbest uçuşu tam çöz. Tekrar yere değilen anda adımı böl.
        const v = Math.sqrt(f.vy*f.vy + 2*g*(f.y-height));
        const hit = f.vy < 0 ? 2*(f.y-height)/(v-f.vy) : (f.vy+v)/g;
        if (hit <= h) {
          h = hit;
          y = height;
          vy = -v;
        } else {
          y = Math.max(height,f.y + h*(f.vy-.5*g*h));
          vy = f.vy-g*h;
        }
        x = f.x+f.vx*h;
        vx = f.vx;
      } else {
        // Önce anlık ivmeyle konum ve hızı öngör, sonra ortalama ivmeyle hızı düzelt.
        const ax = f.fx/mass, ay = f.fy/mass-g;
        y = f.y + h*(f.vy+.5*h*ay);
        // Yayın açıldığı anı geçip havada fazladan itki üretme.
        if (y > height && f.y < height) {
          const rise = height-f.y;
          h = 2*rise / (f.vy + Math.sqrt(f.vy*f.vy + 2*ay*rise));
          y = height;
        }
        x = f.x + h*(f.vx+.5*h*ax);
        const trial = reactions(y,f.vx+h*ax,f.vy+h*ay);
        if (!trial) break;
        vx = Math.max(0,f.vx + .5*h*(ax+trial.fx/mass));
        vy = f.vy + .5*h*(ay+trial.fy/mass-g);
      }
      const loads = reactions(y,vx,vy);
      if (!loads) break;
      if (f.slip) summary.slipTime += h;
      if (f.limited) summary.limitTime += h;
      const next = {t:f.t+h,x,y,vx,vy,...loads};
      if (!f.contacts && next.contacts) frames.push(next);
      f = next;
      step++;
    }

    summary.distance = f.x;
    summary.minHeight = deepest.y;
    summary.maxHeight = Math.max(summary.maxHeight,highest.y);
    summary.maxCompression = height-deepest.y;
    summary.maxForce = highestForce.fy;
    summary.peakTime = highestForce.t;
    summary.maxTorque = highestTorque.peak;
    // Seyreltilmiş grafikte de uç değerler ve durma anı tam örnekleriyle bulunur.
    frames.push(f,highestForce,highestTorque,deepest,highest);
    frames.sort((a,b)=>a.t-b.t);
    return {frames:frames.filter((r,i)=>i===0 || r.t>frames[i-1].t),summary};
  }

  return {simulate};
})();
if (typeof module !== 'undefined') module.exports = TAlanding;
