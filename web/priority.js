// ARC-4 • Her kalkışta bir kez çağrılır. Eşikler bu deney için seçilmiştir.
const TApriority=(()=>{
  'use strict';
  const limits=Object.freeze({
    error:3,errorClear:2,tilt:2.5,tiltClear:1.5,settle:2,
    charge:20,chargeClear:25,temp:50,tempClear:45
  });
  function create({priority}={}){
    if(priority===undefined)return null;
    if(!['auto','pace','balance','economy'].includes(priority))
      throw new RangeError('Öncelik seçimini kontrol et.');
    let balancing=false,quiet=0,low=false,warm=false;
    function choose({charge,temp,error,tilt,slip=false,disturbed=false,gripCut=0}={}){
      if(![charge,temp,error,tilt].every(Number.isFinite)||charge<0||charge>100||error<0||tilt<0||
         typeof slip!=='boolean'||typeof disturbed!=='boolean'||![0,3,6].includes(gripCut))
        throw new RangeError('Pil yüzdesi, sıcaklık, açı büyüklükleri ve adım uyarılarını kontrol et.');
      // Elle seçimde dahi adım sınırları ve yük izni ayrı uygulanır.
      if(priority!=='auto')return {mode:priority,reason:'manual'};

      // Denge öncelikliyken de ısı ve şarjın kendi eşiklerini izle.
      low=low?charge<limits.chargeClear:charge<=limits.charge;
      warm=warm?temp>limits.tempClear:temp>=limits.temp;
      const risk=error>=limits.error?'tracking':tilt>=limits.tilt?'tilt':
        slip?'slip':disturbed?'impact':gripCut>0?'grip':null;
      if(risk){
        balancing=true;
        quiet=0;
        return {mode:'balance',reason:risk};
      }
      if(balancing){
        quiet=error<=limits.errorClear&&tilt<=limits.tiltClear?quiet+1:0;
        if(quiet<limits.settle)return {mode:'balance',reason:'settling'};
        balancing=false;
      }
      if(low||warm)return {mode:'economy',reason:low?'charge':'heat'};
      return {mode:'pace',reason:'clear'};
    }
    return {choose};
  }
  return {create,limits};
})();
if(typeof module!=='undefined')module.exports=TApriority;
