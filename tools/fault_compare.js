// Node.js 18+. Her satırda yalnız bir bacak kaybolur.
// Aynı profil ve arıza zamanıyla iki ayrı koşu yap, erken duruşları da kaydet.
'use strict';
const {simulate,defaults}=require('../web/rough.js');
const {D}=require('../web/motion.js');
const profiles=[require('../examples/arc-8.json'),require('../examples/arc-4.json')];
const faultAt=.25;
console.log('legs,terrain,roughness_mm,failed_leg,fault_s,recover,reached_fault,completed,observed_after_s,post_x_mm,post_z_mm,post_tilt_deg,post_min_contacts,post_peak_n,post_peak_nm,post_slip_s,stop_reason');
for (const C of profiles) for (const terrain of ['ripples','flat','ridge','cross']) {
  const roughness=terrain==='flat'?0:defaults.roughness;
  for (let i=0;i<C.count;i++) for (const recover of [false,true]) {
    const {frames,summary:s}=simulate(C.count,C,{terrain,roughness,failedLeg:i,faultAt,recover});
    const end=frames.at(-1).t, reached=end>=s.faultTime, full=!s.stop&&end===(faultAt+1.5)*C.period;
    if (reached!==(s.postTilt!==null) || (!s.stop&&!full)) throw Error('Tutarsız deney süresi.');
    const post=reached?[end-s.faultTime,s.postDistance*1000,s.postDrift*1000,s.postTilt/D,
      s.postMinContacts,s.postPeakForce,s.postTorque,s.postSlipTime]:[];
    if (!post.every(Number.isFinite)) throw Error('Sonlu olmayan ölçüm.');
    const stats=reached?post.map((v,j)=>j===4?v:v.toFixed(6)):Array(8).fill('');
    console.log([C.count,terrain,roughness,i+1,s.faultTime,+recover,+reached,+full,...stats,
      s.stop?'"'+s.stop.replaceAll('"','""')+'"':''].join(','));
  }
}
