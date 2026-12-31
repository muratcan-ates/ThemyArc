// Tek destek kaybından sonra sağlam ayakları sırayla kaldır. Zaman çevrim kesri,
// yerel ayak hedefleri mm, çözücüye dönen hızlar m/s.
const TArecovery=(()=>{
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const model=node?require('./motion.js'):TAmodel;
  const walk=node?require('./walk.js'):TAwalk;

  // Ara fazı monoton ilerlet. İki uçta doğrusal hız rampaları ve arada sabit
  // hız kullan. İstenen mesafe kısaysa rampaları daraltarak aşımı önle.
  function segment(t0,t1,a,b,startRate,endRate,rampRatio=.25){
    const span=t1-t0, delta=b-a;
    const ramp=Math.min(span*rampRatio,delta/(startRate+endRate||1));
    const rate=(delta-ramp*(startRate+endRate)/2)/(span-ramp);
    return t=>{
      const u=t-t0, v=t1-t;
      if(u<ramp){
        const change=(rate-startRate)*u/ramp;
        return [a+u*(startRate+change/2),startRate+change];
      }
      if(v<ramp){
        const change=(rate-endRate)*v/ramp;
        return [b-v*(endRate+change/2),endRate+change];
      }
      return [a+rate*u+.5*ramp*(startRate-rate),rate];
    };
  }

  function create(n,C,options={}){
    const {failedLeg,faultAt=.25,recover=true}=options;
    walk.check(n,C,{...walk.defaults,...options});
    if(!Number.isInteger(failedLeg)||failedLeg<0||failedLeg>=n||
       !Number.isFinite(faultAt)||faultAt<0||faultAt>.8||typeof recover!=='boolean')
      throw new RangeError('Arızalı bacak, arıza evresi veya yeniden planlama seçimi geçersiz.');
    const enabled=recover&&n>=4, m=n-1;
    if(enabled&&n===4&&options.tripod)
      return (node?require('./tripod.js'):TAtripod).create(C,{...options,faultAt:options.detectAt??faultAt});
    const transition=enabled ? .5 : 0, duty=enabled ? (n===8 ? .88 : .91) : C.duty;
    const order=[], schedules=[];
    // Basışın ortasında tüm destekler aynı hızla geriye gider. Kısa hız
    // rampaları, salınıma giriş ve çıkışta ayak hızını sıfıra indirir.
    const stance=segment(0,duty,0,duty,0,0,.025);
    if(enabled){
      // Mevcut basışı bitmeye en yakın bacak ilk sırada. Aynı evredeki
      // bacaklar arasından son kaldırılan noktaya en uzak olanı seç.
      const feet=Array.from({length:n},(_,i)=>model.pathAt(n,i,faultAt,C));
      const pending=feet.filter(q=>q.i!==failedLeg);
      let last=feet[failedLeg];
      const age=q=>q.down?q.p/C.duty:(q.p-1)/(1-C.duty);
      const separation=q=>Math.hypot(q.foot[0]-last.foot[0],q.foot[2]-last.foot[2]);
      while(pending.length){
        pending.sort((a,b)=>age(b)-age(a)||separation(b)-separation(a));
        last=pending.shift(); order.push(last.i);
      }
      // Eski evreyi yeni basış oranına taşı. Yerel eğri parametresi ve
      // türevi korunduğundan arıza anında sağlam ayakların hızı değişmez.
      const plans=order.map((i,j)=>{
        const q=feet[i], u=q.p/C.duty;
        const rate=q.down?6*u*(1-u)*duty/C.duty:(1-duty)/(1-C.duty);
        const start=q.down?duty*u*u*(3-2*u):1-(1-q.p)*rate;
        const phase=duty-j/m, [end,endRate]=stance(phase);
        return {i,start,end,rate,q,phase,endRate};
      });
      // Havadakiler önce basışlarını tamamlar. Yeni faza geçmek için ileri
      // alınması gereken ayaklar bundan sonra, tek tek yer değiştirir.
      const steps=plans.filter(p=>p.q.down&&p.start>=p.end);
      const settle=.14, slot=(transition-settle-.1)/(steps.length||1);
      for(const p of plans){
        const {i,start,end,rate,q,phase,endRate}=p;
        const legs=schedules[i]={phase};
        if(!q.down){
          // Kaybedilen desteğe yakın ayaklar daha erken yere ulaşsın.
          const gap=Math.hypot(q.foot[0]-feet[failedLeg].foot[0],q.foot[2]-feet[failedLeg].foot[2]);
          const land=Math.min(settle,1-q.p,.012+gap/3000);
          const swing=segment(0,land,start,1,rate,0);
          const step=segment(land,transition,0,end,0,endRate);
          legs.at=t=>t<land?swing(t):step(t);
        }else if(start<end){
          legs.at=segment(0,transition,start,end,rate,endRate);
        }else{
          const lift=settle+(steps.indexOf(p)+.05)*slot, land=lift+.9*slot;
          const first=segment(0,lift,start,duty,rate,0);
          const step=segment(land,transition,0,end,0,endRate);
          legs.at=t=>t<lift?first(t):t<land?
            [duty+(1-duty)*(t-lift)/(land-lift),(1-duty)/(land-lift)]:step(t);
        }
      }
    }
    const cfg={...C,duty};
    function path(i,phase){
      const disabled=i===failedLeg&&phase>=faultAt;
      if(disabled||!enabled||phase<faultAt){
        const q=model.pathAt(n,i,phase,C);
        return {q,v:disabled?{x:0,y:0}:walk.footVelocity(q,C),disabled};
      }
      const plan=schedules[i], t=phase-faultAt, joining=phase<faultAt+transition;
      const local=plan.phase+t-transition;
      let [p,rate]=joining?plan.at(t):[local-Math.floor(local),1];
      // Çevrim toplamındaki birkaç bitlik hata basışa bir örnek eklemesin.
      if(!joining){
        if(Math.abs(p-duty)<=4*Number.EPSILON)p=duty;
        if(1-p<=4*Number.EPSILON)p=0;
      }
      if(p<duty){
        const [s,ds]=joining?[p,rate]:stance(p);
        const q=model.pathXY(n,i,C.travel*(.5-s/duty),0,C);
        q.p=p; q.down=true;
        return {q,v:{x:-C.travel*.001*ds/(duty*C.period),y:0},disabled};
      }
      const q=model.pathAt(n,i,p-model.offset(n,i,cfg.gait),cfg);
      const v=walk.footVelocity(q,cfg);
      v.x*=rate;v.y*=rate;
      return {q,v,disabled};
    }
    return {path,order,duty,transition};
  }

  return {create};
})();
if(typeof module!=='undefined')module.exports=TArecovery;
