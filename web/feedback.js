// ARC-4 • 200 Hz ölçüm ve sıfır referanslı gövde denetleyicisi.
// Ölçüm ve iki eksenin PD çıkışı, iki örnek arasında sabit tutulur.
const TAfeedback=(()=>{
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const imu=node?require('./imu.js'):TAimu;
  const D=Math.PI/180;
  const kp=95,kd=.65;
  function create({noise=imu.defaults.noise,seed=imu.defaults.seed,stabilize},stride,plan){
    const sensor=imu.create({noise,seed});
    let count=0,sum=0,raw=0,reading,px=0,pz=0,peakControl=0;
    function measure(t,pitch,roll,pitchRate,rollRate){
      reading=sensor.sample(t,pitch,roll,pitchRate,rollRate);
      count++;
      // Gerçek açılar yalnızca kestirim hatası ölçümünde kullanılır.
      sum+=(reading.pitch-pitch)**2+(reading.roll-roll)**2;
      raw+=(reading.accPitch-pitch)**2+(reading.accRoll-roll)**2;
      if(stabilize){
        px=kp*reading.pitch+kd*reading.pitchRate;
        pz=kp*reading.roll+kd*reading.rollRate;
      }
    }
    // Gövdeye göre servo konumu (mm). 100 mm kol için boyutsuz yük düzeltmesi.
    function bias(foot){
      const value=Math.max(-.45,Math.min(.45,(px*foot[0]-pz*foot[2])/100));
      peakControl=Math.max(peakControl,Math.abs(value));
      return value;
    }
    function summary(){
      return {noise,seed,feedback:stabilize,autoStride:!!plan,stride,kp,kd,
        samples:count,rmse:Math.sqrt(sum/(2*count))/D,rawRmse:Math.sqrt(raw/(2*count))/D,peakControl};
    }
    return {measure,bias,summary,get next(){return count*imu.DT},get reading(){return reading}};
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=TAfeedback;
