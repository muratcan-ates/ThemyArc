// Node.js 18+. Sekiz bacaklı aynı profilde dört yüzey ve iki bağımsız seçenek.
// Çıktıyı kaydetmek için: node tools/terrain_compare.js > engebe.csv
const {simulate, defaults}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const profile=require('../examples/arc-8.json');

console.log('terrain,roughness_mm,adapt,stabilize,elapsed_s,early_stop,max_tilt_deg,max_pitch_deg,max_roll_deg,x_mm,z_mm,max_adjustment_mm,max_force_n,max_torque_nm');
for (const terrain of ['flat','ripples','ridge','cross']) {
  const roughness=terrain==='flat'?0:defaults.roughness;
  for (const adapt of [false,true]) for (const stabilize of [false,true]) {
    const {summary:s,frames}=simulate(profile.count,profile,{terrain,roughness,adapt,stabilize});
    const values=[s.maxTilt/D,s.maxPitch/D,s.maxRoll/D,s.distance*1000,s.drift*1000,
      s.maxAdjustment*1000,s.maxForce,s.maxTorque];
    if (!values.every(Number.isFinite)) throw new Error('Sonlu olmayan değer. '+terrain);
    console.log([terrain,roughness,+adapt,+stabilize,frames.at(-1).t,+!!s.stop,
      ...values.map(v=>v.toFixed(6))].join(','));
    if (s.stop) {
      console.error(terrain,adapt,stabilize,s.stop);
      process.exitCode=1;
    }
  }
}
