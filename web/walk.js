// Dönmeyen noktasal gövde, kütlesiz ve hareketi önceden belirlenmiş bacaklar.
// C ve TAmodel milimetre, temas ve integrasyon SI birimleri kullanır.
const TAwalk = (() => {
  'use strict';
  const {leg} = typeof module === 'undefined' ? TAmodel : require('./motion.js');
  const {torques} = typeof module === 'undefined' ? TALoads : require('./loads.js');
  const tangent = 80; // N·s/m, ayak başına. Sıfıra yakın hızda yumuşatılmış Coulomb sürtünmesi.
  const defaults = Object.freeze({
    mass: 1, gravity: 9.81, mu: .65, stiffness: 1800, damping: 12, torque: 1.2
  });

  function check(n, C, options) {
    if (![1,2,4,8].includes(n) || !C ||
        !(C.gait === undefined || C.gait === 'paired' || (n >= 4 && C.gait === 'wave'))) {
      throw new RangeError('Bacak sayısı veya yürüyüş deseni geçersiz.');
    }
    function checkRange(input, ranges) {
      for (const [key, min, max] of ranges) {
        const x = input[key];
        if (!Number.isFinite(x) || x < min || x > max)
          throw new RangeError(key + ' için ' + min + ' ile ' + max + ' arasında bir sayı gerekli.');
      }
    }
    // Sıfır hareket, durağan temas testine izin verir.
    checkRange(C, [
      ['period', .1, 15], ['duty', .01, .99], ['height', 110, 215],
      ['travel', 0, 100], ['lift', 0, 65], ['upper', 65, 145], ['lower', 65, 145]
    ]);
    checkRange(options, [
      ['mass', .5, 5], ['gravity', 1.62, 12], ['mu', 0, 1.2],
      ['stiffness', 500, 4000], ['damping', 2, 50], ['torque', .05, 4]
    ]);
  }

  function unloaded() {
    return {fx:0, fy:0, peak:0, slip:false, limited:false};
  }

  // depth > 0 iken ayak esnek zemini sıkıştırır. Uzaklaşırken çekme kuvveti yoktur.
  function contact(pose, depth, vx, vy, options) {
    if (depth < 0) return unloaded();
    const normal = options.stiffness * depth - options.damping * vy;
    if (normal <= 0) return unloaded();
    const bound = options.mu * normal;
    const trial = -tangent * vx;
    const friction = Math.max(-bound, Math.min(bound, trial));
    const {peak} = torques(pose, friction, normal);
    const limited = peak > options.torque;
    // Aynı oran iki bileşeni de küçültür, sürtünme konisi ve moment sınırı korunur.
    const scale = limited ? options.torque / peak : 1;
    return {
      fx:friction * scale, fy:normal * scale, peak:limited ? options.torque : peak,
      slip:Math.abs(trial) > bound, limited
    };
  }

  // TAmodel içindeki kübik yatay adım ve sin² kaldırmanın zamana göre türevleri.
  function footVelocity(pose, C) {
    const duration = pose.down ? C.duty : 1 - C.duty;
    const u = (pose.down ? pose.p : pose.p - C.duty) / duration;
    const rate = .001 / (duration * C.period);
    return {
      x: (pose.down ? -1 : 1) * C.travel * 6 * u * (1-u) * rate,
      y: pose.down ? 0 : C.lift * Math.PI * Math.sin(2 * Math.PI * u) * rate
    };
  }

  function simulate(n, C, options = {}) {
    const params = {...defaults, ...options};
    check(n, C, params);
    const {mass, gravity, stiffness, damping} = params;
    const nominal = C.height * .001;
    // Adımı koşu başında seç. Hem en kısa evreyi hem de en sert toplu teması çöz.
    const intervals = 400;
    const dtMax = Math.min(.001, .75 * mass / (n * Math.max(damping, tangent)),
      .15 * Math.sqrt(mass / (n*stiffness)), C.period * Math.min(C.duty, 1-C.duty) / 32);
    const stride = Math.ceil(C.period / (intervals * dtMax));
    const steps = intervals * stride;
    const dt = C.period / steps;
    const frames = [];
    let x = 0, y = nominal, vx = 0, vy = 0;
    let low, high, forcePeak, torquePeak;
    let slips = 0, limits = 0, stop = null;
    for (let step = 0; step <= steps; step++) {
      const phase = step / steps;
      const legs = [];
      let fx = 0, fy = 0, peak = 0, contacts = 0, slip = 0, limited = 0;
      if (y <= 0) stop = 'Gövde zemine ulaştı.';
      for (let i = 0; i < n; i++) {
        const pose = leg(n, i, phase, C);
        const depth = nominal - y - pose.foot[1] * .001;
        if (!pose.valid) {
          stop = stop || (i+1) + '. bacağın hedefi erişim dışında.';
          legs.push(unloaded());
          continue;
        }
        if (pose.knee[1] * .001 + y - nominal < -1e-6)
          stop = stop || (i+1) + '. bacağın dizi zeminin altına geçti.';
        if (depth > .20 * nominal)
          stop = stop || 'Ayak zemine kalça yüksekliğinin %20’sinden fazla gömüldü. Destek yetersiz.';
        const v = footVelocity(pose, C);
        const load = contact(pose, depth, vx + v.x, vy + v.y, params);
        legs.push(load);
        fx += load.fx;
        fy += load.fy;
        peak = Math.max(peak, load.peak);
        if (load.fy > 0) contacts++;
        if (load.slip) slip++;
        if (load.limited) limited++;
      }
      const sample = stop || step % stride === 0;
      if (sample || y < low.y || y > high.y || fy > forcePeak.fy || peak > torquePeak.peak) {
        const frame = {t:phase*C.period, x, y, vx, vy, phase, fx, fy, peak, contacts, slip, limited, legs};
        if (sample) frames.push(frame);
        if (!low || y < low.y) low = frame;
        if (!high || y > high.y) high = frame;
        if (!forcePeak || fy > forcePeak.fy) forcePeak = frame;
        if (!torquePeak || peak > torquePeak.peak) torquePeak = frame;
      }
      if (stop || step === steps) break;
      // Birden çok ayak sınıra gelse bile o anın süresini yalnız bir kez say.
      if (slip) slips++;
      if (limited) limits++;
      // Yarı örtük Euler, sabit dt.
      vx += dt * fx / mass;
      vy += dt * (fy / mass - gravity);
      x += dt * vx;
      y += dt * vy;
    }
    // Kısa süreli uç değerler düzenli örnekler arasına düşebilir. Aynı adımı iki kez saklama.
    for (const frame of [low,high,forcePeak,torquePeak])
      if (!frames.includes(frame)) frames.push(frame);
    frames.sort((a,b)=>a.t-b.t);
    return {frames, summary:{distance:x, minHeight:low.y, maxHeight:high.y,
      maxForce:forcePeak.fy, maxTorque:torquePeak.peak, peakTime:forcePeak.t,
      torqueTime:torquePeak.t, minHeightTime:low.t, maxHeightTime:high.t,
      slipTime:slips*dt, limitTime:limits*dt, stop}};
  }
  return {simulate, contact, footVelocity, defaults, check, tangent};
})();
if (typeof module !== 'undefined') module.exports = TAwalk;
