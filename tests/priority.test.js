// ARC-4 • Otomatik seçim, eşiklerde gidip gelme ve dengeye dönüş.
'use strict';
const assert=require('node:assert/strict');
const {create}=require('../web/priority.js');
const sample={charge:80,temp:25,error:0,tilt:0,slip:false,disturbed:false,gripCut:0};
const next=(p,changes,mode,reason)=>assert.deepEqual(p.choose({...sample,...changes}),{mode,reason});
const auto=()=>create({priority:'auto'});
assert.equal(create(),null);
assert.equal(create({priority:undefined}),null);
for(const priority of [null,false,0,'','fast','AUTO','toString',{}])
  assert.throws(()=>create({priority}),RangeError);
for(const mode of ['pace','balance','economy']){
  const p=create({priority:mode});
  next(p,{},mode,'manual');
  next(p,{charge:10,temp:70,error:4,tilt:5,slip:true,disturbed:true,gripCut:6},mode,'manual');
}
for(const [warning,reason] of [[{error:3},'tracking'],[{tilt:2.5},'tilt'],[{slip:true},'slip'],
  [{disturbed:true},'impact'],[{gripCut:3},'grip'],[{gripCut:6},'grip']]){
  const p=auto();
  next(p,{error:2.99,tilt:2.49},'pace','clear');
  next(p,warning,'balance',reason);
  next(p,{},'balance','settling');
  next(p,{error:2.01},'balance','settling');
  next(p,{tilt:1.51},'balance','settling');
  next(p,{error:2,tilt:1.5},'balance','settling');
  next(p,{error:2,tilt:1.5},'pace','clear');
}
const p=auto();
next(p,{charge:20.1,temp:49.9},'pace','clear');
next(p,{charge:20},'economy','charge');
next(p,{charge:24.9},'economy','charge');
next(p,{charge:25},'pace','clear');
next(p,{temp:50},'economy','heat');
next(p,{temp:45.1},'economy','heat');
next(p,{temp:45},'pace','clear');
// Isı uyarısı dengeleme sürerken gelir. Pil dolsa bile sıcaklık etkisi sürer.
next(p,{charge:10,slip:true},'balance','slip');
next(p,{charge:10,temp:52},'balance','settling');
next(p,{charge:24,temp:47,disturbed:true},'balance','impact');
next(p,{charge:24,temp:47},'balance','settling');
next(p,{charge:24,temp:47},'economy','charge');
next(p,{charge:25,temp:47},'economy','heat');
next(auto(),{charge:24,temp:47},'pace','clear');
next(p,{charge:100,temp:45},'pace','clear');
// Hatalı veri, beklenen iki sakin kalkıştan biri sayılmaz.
next(p,{slip:true},'balance','slip');
for(const bad of [{charge:-1},{charge:101},{charge:NaN},{temp:Infinity},{error:-1},{tilt:undefined},
  {tilt:-.2},{error:'0'},{disturbed:1},{slip:'false'},{gripCut:2}])
  assert.throws(()=>p.choose({...sample,...bad}),RangeError);
next(p,{},'balance','settling');
next(p,{},'pace','clear');
console.log('Üç sabit öncelik, otomatik seçim, şarj ve ısı eşikleri, uyarılar ve iki sakin kalkış doğrulandı.');
