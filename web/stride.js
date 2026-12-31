// ARC-4 için koşu öncesi adım seçimi. Geometri mm, zemin sorgusu SI.
const TAstride=(()=>{
  'use strict';
  const model=typeof module!=='undefined'&&module.exports?require('./motion.js'):TAmodel;

  function plan(C,ground,limit=36,exclude,inset=0,singleInset=inset){
    if(!Number.isFinite(limit)||limit<12||limit>36)
      throw new RangeError('Otomatik adım sınırı 12–36 mm arasında olmalı.');
    if(!C||!Number.isFinite(C.travel)||C.travel<0||C.travel>100||
       !Number.isFinite(C.lift)||C.lift<0||C.lift>65||typeof ground!=='function')
      throw new RangeError('Adım boyu, kaldırma yüksekliği veya zemin geçersiz.');
    if(exclude!==undefined&&(!Number.isInteger(exclude)||exclude<0||exclude>3))
      throw new RangeError('Devre dışı ayak 0–3 arasında bir tam sayı olmalı.');
    // Başlangıçta dört izi tara. Arıza algılandıktan sonraki seçimlerde
    // kayıp ayağın altındaki araziyi hesaba katma.
    const feet=Array.from({length:4},(_,i)=>model.pathXY(4,i,0,0,C,
      exclude!==undefined&&i%2!==exclude%2?(i===(exclude^1)?singleInset:inset):0).foot).filter((_,i)=>i!==exclude);
    const max=Math.min(C.travel,limit),lift=Math.max(1,Math.min(8,C.lift));
    function evaluate(stride){
      let slope=0,relief=0;
      for(const [x,,z] of feet){
        let lo=Infinity,hi=-Infinity;
        for(let j=0;j<=12;j++){
          const h=ground((x+stride*(j/12-.5))*.001,z*.001);
          if(!h||!Number.isFinite(h.height)||!Number.isFinite(h.dx)||!Number.isFinite(h.dz))
            throw new RangeError('Zemin örneğinin yüksekliği ve eğimleri sonlu olmalı.');
          slope=Math.max(slope,Math.hypot(h.dx,h.dz));
          lo=Math.min(lo,h.height);
          hi=Math.max(hi,h.height);
        }
        relief=Math.max(relief,1000*(hi-lo));
      }
      // Sezgisel puan (mm). Uzun adım ilerlemeyi artırır. Sabit salınım
      // süresinde hız maliyetini karesel varsay. Düzde tepe 36 mm'dedir.
      // En dik yön yanal kaymayı da kapsar. İzdeki gerçek yükseklik farkına
      // iki kat ağırlık ver. Ölçek üç ayak planının kaldırışı (en az 1 mm).
      const score=stride-stride**2/(2*36)-((stride*slope)**2+2*relief**2)/lift;
      return {stride,score,slope,relief};
    }
    const candidates=[];
    for(let d=12;d<max;d+=3)candidates.push(evaluate(d));
    // Sınır ızgaraya denk gelmeyebilir. Kısa veya sıfır adımı da büyütme.
    candidates.push(evaluate(max));
    const best=candidates.reduce((a,b)=>b.score>a.score?b:a);
    return {...best,candidates};
  }
  return {plan};
})();
if(typeof module!=='undefined')module.exports=TAstride;
