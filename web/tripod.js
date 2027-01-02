// Üç ayakla yürüyüş. +X ileri, +Z sağ. Ayak konumları mm, süre s.
// Gövdenin konumu ve açısı burada atanmaz. Onları temas kuvvetleri belirler.
const TAtripod=(()=>{
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const model=node?require('./motion.js'):TAmodel;
  const walk=node?require('./walk.js'):TAwalk;
  const clip=u=>Math.max(0,Math.min(1,u));
  const smooth=u=>u*u*(3-2*u);
  const slope=u=>6*u*(1-u);

  // Konum ve hız iki uçta da verilidir. Süre dolduğunda hedefe tutun.
  function join(a,v,b,w,t,h){
    const u=clip(t/h), r=1-u;
    return [a+smooth(u)*(b-a)+h*u*r*(r*v-u*w),
      slope(u)*(b-a)/h+r*(1-3*u)*v+u*(3*u-2)*w];
  }

  function create(C,{failedLeg:k,faultAt=.25,shift=true,drive=false,paced=false,traction=false,terrainPlan=false,stabilityPlan=false,mobilityPlan=false,traversePlan=false,terrain,roughness,route,avoid=true}){
    // Çaprazdaki, aynı sıradaki ve aynı taraftaki ayak.
    const order=[k^3,k^1,k^2], sx=k<2?1:-1, sz=k%2?1:-1;
    const P=C.period, transition=.5, T=P*transition;
    const adapted=drive&&paced;
    const swing=Math.min(adapted ? .090 : .065,P/8), duty=1-swing/P, stride=adapted?C.travel:Math.min(C.travel,40);
    const lift=Math.min(C.lift,adapted?8:9), crouch=10, omega=2*Math.PI/P;
    const onset=adapted?Math.min(.010,T*.1):0;
    const biasX=shift?sx*35:0,biasZ=shift?sz*32:0;
    const init=Array.from({length:4},(_,i)=>{
      const q=model.pathAt(4,i,faultAt,C), v=walk.footVelocity(q,C);
      const x=q.foot[0]-model.pathXY(4,i,0,0,C).foot[0];
      return {x,y:q.foot[1],vx:1000*v.x,vy:1000*v.y,down:q.down};
    });

    // Arıza anında alçalan köşe daha hızlı destek ister. Diğer yönde
    // eğilme varsa yük taşıyan ayağı birden yere itme.
    let move,land;
    function start(pitch,roll,vx=0,vz=0){
      if(adapted){
        move=land=Math.min(.070,T*.7);
        return;
      }
      const rise=sx*Math.sin(pitch)-sz*Math.cos(pitch)*Math.sin(roll);
      // Kayıp köşeye doğru hız (m/s). Gövde o yöne hızla gidiyorsa
      // eğim tek başına yanıltıcıdır. Yük aktarımını daha erken bitir.
      const toward=(sx*vx+sz*vz)*Math.SQRT1_2;
      const urgency=smooth(clip((toward-.08)/.02));
      const gentle=rise>.1 ? .35 : 0;
      move=Math.min(T*.65,(1-urgency)*(gentle||.027)+urgency*.020);
      land=Math.min(T,(1-urgency)*(gentle||.024)+urgency*.024);
    }
    start(0,0);

    // Ayaklar gövdeye göre ötelenir. Basan uçlar zeminde kaldığında
    // gövde ters yönde hareket eder. Her salınımdan önce yükü öbür
    // iki ayağa yaklaştır. Sinüs türevleri de temas hesabına girer.
    function sway(t){
      if(!shift)return {x:0,z:0,vx:0,vz:0};
      const a=omega*(t-swing/2),b=a-2*Math.PI/3,c=a-4*Math.PI/3;
      const ca=Math.cos(a),sa=Math.sin(a);
      return {x:10*sx*(Math.cos(b)-ca),z:10*sz*(Math.cos(c)-ca),
        vx:10*sx*omega*(sa-Math.sin(b)),vz:10*sz*omega*(sa-Math.sin(c))};
    }
    const first=sway(0);
    // Bir ayak için her kalkışta bir karar. Dizideki ilk değer geçişteki
    // adımdır. Yeni karar geçmiş basışları veya başka bir ayağı değiştirmez.
    let targets,lateral;
    const lifts=Array.from({length:4},()=>[]);
    function waitForLift(step){
      lifts[step.leg].push(step);
    }
    // Mevcut salınımın hedefini, henüz ayak kalkmadan incele. Başka
    // ayağın veya önceki kalkışın komutları değiştirilmez.
    function clearancePreview(i){
      const cycle=lifts[i].length-1, command=lifts[i][cycle];
      if(!command)return null;
      const history=targets?.[i], before=history?.[cycle]??stride, after=history?.[cycle+1]??before;
      const plans=lateral?.[i];
      let side=0,forward=0;
      if(plans)for(let j=cycle-1;j>=0;j--){
        if(lifts[i][j]?.at==null||lifts[i][j]?.blockedAt!=null)continue;
        side=plans[j]?.sideMM??0;forward=plans[j]?.forwardMM??0;
        break;
      }
      const nextForward=plans?.[cycle]?(plans[cycle].forwardMM??0):forward;
      return {t:command.t,cycle,peak:command.peak??.5,spanMM:(before+after)*.5+nextForward-forward,beforeMM:before,afterMM:after,
        sideMM:(plans?.[cycle]?.sideMM??side)-side,arcMM:plans?.[cycle]?.swingArcMM??0};
    }
    function clearancePlan(i,t,boostMM,end=.6){
      const command=lifts[i].at(-1);
      if(!command||command.t!==t||command.at!==null||command.blockedAt!==null)
        throw new RangeError('Kaldırma yüksekliği kalkıştan önce ayarlanmalı.');
      if(!Number.isFinite(boostMM)||boostMM<0||boostMM>2||!Number.isFinite(end)||end<.5||end>.7)
        throw new RangeError('Erken kaldırma en fazla 2 mm ve %50–70 salınım aralığında olmalı.');
      if(boostMM>0)command.clearance={boostMM,end};
    }
    // Yük aktarımının önce tamamlanmasına izin ver; riskli salınımda
    // tepeyi daha erken ve inişi daha yumuşak seç. Toplam süre değişmez.
    function replanPeak(i,t,peak){
      const command=lifts[i].at(-1);
      if(!command||command.t!==t||command.at!==null||command.blockedAt!==null)
        throw new RangeError('Salınım tepesi kalkıştan önce ayarlanmalı.');
      const nominal=command.peak??.5;
      if(!Number.isFinite(peak)||peak<.30||peak>nominal||nominal-peak>.12+1e-9)
        throw new RangeError('Salınım tepesini en çok %12 öne al.');
      if(peak!==nominal)command.peak=peak;
    }
    function retarget(i,mm,sideMM=0,swingArcMM=0,forwardMM=0){
      if(!adapted||!order.includes(i)||!Number.isFinite(mm)||mm<0||mm>36)
        throw new RangeError('Yeni adım için servoya uyarlanmış sağlam bir ayak ve 0–36 mm hedef gerekli.');
      if(!Number.isFinite(sideMM)||Math.abs(sideMM)>30||!Number.isFinite(swingArcMM)||Math.abs(swingArcMM)>30)
        throw new RangeError('Yanal hedef ve salınım yayı −30 ile 30 mm arasında olmalı.');
      const mobility=mobilityPlan===true&&stabilityPlan===true&&terrainPlan===true&&k>=2;
      const crossing=traversePlan===true&&mobility&&terrain==='ridge'&&roughness>=23&&route==='clear'&&avoid===true;
      const minForward=mobility&&(i>=2||crossing)?-30:-18;
      const maxForward=crossing&&i>=2?30:18;
      if(!Number.isFinite(forwardMM)||forwardMM<minForward||forwardMM>maxForward)
        throw new RangeError('İleri basış ofseti '+minForward+' ile '+maxForward+' mm arasında olmalı.');
      if(!targets)targets=Array.from({length:4},()=>[stride]);
      if(!lateral&&(sideMM||swingArcMM||forwardMM))lateral=Array.from({length:4},()=>[]);
      if(lateral)lateral[i][targets[i].length-1]={sideMM,swingArcMM,...(forwardMM?{forwardMM}:{})};
      targets[i].push(mm);
    }
    function offset(t){
      if(t>=T){
        const w=sway(t-T);
        w.x+=biasX;w.z+=biasZ;
        return w;
      }
      const g=clip((t-onset)/move);
      const [x,vx]=join(0,0,first.x,first.vx,t,T);
      const [z,vz]=join(0,0,first.z,first.vz,t,T);
      // Arka destek kaybında gövdeyi öne taşımayı geçişe yay. Ön
      // desteğin kaybında burnun düşmemesi için geri aktarımı geciktirme.
      const forward=traction&&k>=2;
      const span=forward ? .75*T : move;
      const u=forward?clip((t-.10*T)/span):g;
      return {x:x+biasX*smooth(u),z:z+biasZ*smooth(g),
        vx:vx+biasX*slope(u)/span,vz:vz+biasZ*slope(g)/move};
    }

    function path(i,phase,shared){
      const disabled=i===k&&phase>=faultAt;
      if(disabled||phase<faultAt){
        const q=model.pathAt(4,i,phase,C);
        return {q,v:disabled?{x:0,y:0,z:0}:walk.footVelocity(q,C),disabled};
      }
      const t=(phase-faultAt)*P,j=order.indexOf(i),w=shared||offset(t);
      let x,y,vx,vy,p,down,side=0,sideRate=0,forward=0,forwardRate=0,detour=false;
      if(phase<faultAt+transition-(targets||traction?1e-12:0)){
        const a=init[i],g=clip(t/move);
        const end=stride*(j/3-.5+swing/(2*P));
        [x,vx]=join(a.x,a.vx,end,-stride/P,t,T);
        [y,vy]=join(a.y,a.vy,0,0,t,land);
        if(adapted){
          // Önce gövdeyi alçaltarak ayakların yükünü azalt, ardından
          // yürüyüş yüksekliğine yavaşça dön. Hız iki birleşimde de sürekli.
          const h=onset+move, settle=Math.min(.32,T-h);
          const u=clip(t/h),v=clip((t-h)/settle),drop=20;
          y+=drop*smooth(u)+(crouch-drop)*smooth(v);
          vy+=drop*slope(u)/h+(crouch-drop)*slope(v)/settle;
        }else{
          y+=crouch*smooth(g);vy+=crouch*slope(g)/move;
        }
        vx+=w.vx;
        down=a.down||t>=land;
        p=down?0:duty;
      }else{
        let local=(t-T)/P-j/3;
        // Olay saati faza çevrilirken birkaç ulp kayabilir. İki taraftan
        // da aynı kalkışa ve aynı çevrim numarasına ulaş.
        if((targets||traction)&&Math.abs(local-Math.round(local))<1e-12)local=Math.round(local);
        const cycle=Math.floor(local);
        let r=(local-cycle)*P;
        if(P-r<=8*Number.EPSILON*P)r=0;
        if(Math.abs(r-swing)<=8*Number.EPSILON*P)r=swing;
        const u=clip(r/swing);
        // Ayak yerden uzaklaşmadan hızlı yatay hareketi başlatma.
        const command=lifts[i][cycle];
        const gate=adapted ? .16 : .24;
        const heldBack=command?.at===null;
        const delay=command&&!heldBack?command.at-command.t:gate*swing;
        const span=command?swing*(command.swingEnd??.88)-delay:(1-2*gate)*swing;
        const h=command?(heldBack?0:clip((r-delay)/span)):clip((u-gate)/(1-2*gate));
        // Zamanın iki ucunda da sorunsuz birleşen asimetrik geçiş.
        // |shape| <= 3 olduğunda türevin işareti değişmez.
        const shape=command?.shape??0;
        const curved=smooth(h)+shape*h*h*(1-h)*(1-h);
        const turn=(slope(h)+2*shape*h*(1-h)*(1-2*h))/span;
        if(lateral&&cycle>=0){
          // Engellenen kalkış yeni bir basış noktası oluşturmaz. Son
          // izinli sapmayı her ayağın kendi geçmişinden bul.
          const plans=lateral[i];
          for(let j=Math.min(cycle,plans.length)-1;j>=0;j--){
            const lift=lifts[i][j];
            if(lift&&(lift.at==null||lift.blockedAt!=null))continue;
            side=plans[j]?.sideMM??0;forward=plans[j]?.forwardMM??0;
            break;
          }
          const plan=plans[cycle];
          if(plan&&!heldBack&&command?.blockedAt==null){
            // Yatay yay tamamlanınca ayak hâlâ alçalıyor. İniş bitene
            // kadar aynı frenleme kuralını koru.
            detour=!!plan.swingArcMM&&r<swing;
            // Yatay komutla birlikte ilerle. Ek yay iki uçta sıfır
            // hızla birleşir ve orta noktada tam genliğine ulaşır.
            const delta=plan.sideMM-side,arc=16*plan.swingArcMM*h*(1-h);
            side+=delta*curved+arc*h*(1-h);
            sideRate=delta*turn+2*arc*(1-2*h)/span;
            const dx=(plan.forwardMM??0)-forward;
            forward+=dx*curved;forwardRate=dx*turn;
          }
        }
        const history=targets?.[i];
        const before=history?history[Math.max(0,Math.min(cycle,history.length-1))]:stride;
        const after=history?.[cycle+1]??before;
        if(command?.blockedAt!=null&&r>=command.blockedAt-command.t){
          // İzin gelmezse hızlı salınımı atla. Sonraki çevrime kadar
          // basışın başlangıç konumuna yumuşakça dön.
          const held=command.blockedAt-command.t;
          [x,vx]=join(before*(-.5-(held-swing/2)/P),-before/P,
            after*(-.5+swing/(2*P)),-after/P,r-held,P-held);
          vx+=w.vx;
        }else if(before===after){
          x=before*(curved-(r-swing/2)/P-.5);
          vx=before*(turn-1/P)+w.vx;
        }else{
          // Eski basışın devamından yeni basışın başlangıcına geç.
          // Katsayı türevi iki uçta sıfırdır. Yatay hıza zincir kuralı
          // ile eklenir. Kalkış ve iniş boyunca konum ve hız süreklidir.
          const f=(r-swing/2)/P, a=before*(-.5-f), b=after*(.5-f);
          const mix=curved,rate=turn;
          x=a+mix*(b-a);
          vx=rate*(b-a)-(before+mix*(after-before))/P+w.vx;
        }
        // Dar destek ekseninde kaldırmayı erken tamamla. İki parça
        // tepe noktasında sıfır düşey hızla birleşir.
        const peak=command?.peak??.5;
        const rate=u<peak ? .5/peak : .5/(1-peak);
        const vertical=u<peak?rate*u:1-rate*(1-u);
        // Riskli kalkış için önceden seçilen yükseklik çarpanı tüm
        // salınımda sabit kalır; inişin hızı da aynı oranda değişir.
        const swingLift=lift*(w.predictiveLift?.[i]??1);
        y=crouch+swingLift*Math.sin(Math.PI*vertical)**2;
        vy=u===1?0:swingLift*Math.PI*Math.sin(2*Math.PI*vertical)*rate/swing;
        // Yetersiz açıklık öngörüldüğünde yalnız erken kaldırma yayını
        // yükselt. Ek yay uçlarda sıfır konum ve hızla birleşir;
        // inişin son bölümü ve mevcut öngörülü yumuşatma korunur.
        const extra=command?.clearance;
        if(extra&&u<extra.end){
          const a=Math.PI*u/extra.end;
          y+=extra.boostMM*Math.sin(a)**2;
          vy+=extra.boostMM*Math.PI*Math.sin(2*a)/(extra.end*swing);
        }
        down=r>=swing;
        p=down?(r-swing)/P:duty+r/P;
      }
      if(forward)x+=forward;
      if(forwardRate)vx+=forwardRate;
      if(w.extraCrouch!==undefined){
        y+=w.extraCrouch;
        vy+=w.extraCrouchRate;
      }
      // Kurtarma hareketi de gerçek mafsal, hız ve ivme sınırlarından geçer.
      const search=w.rescue?.offset(phase*P,i);
      if(search){
        x+=search.x;y+=search.y;vx+=search.vx;vy+=search.vy;
      }
      const narrow=i%2!==k%2&&w.inset!==undefined;
      const single=j===1&&w.singleInset!==undefined;
      let z=w.z+(single?w.singleInset:narrow?w.inset:0);
      let vz=w.vz+(single?w.singleRate:narrow?w.insetRate:0);
      if(side)z+=side;
      if(sideRate)vz+=sideRate;
      const q=model.pathXY(4,i,x+w.x,y,C,z);
      q.p=p;q.down=down;
      const result={q,v:{x:vx*.001,y:vy*.001,z:vz*.001},disabled:false};
      if(side)result.zMM=z;
      if(detour)result.detour=true;
      return result;
    }
    return {start,offset,path,retarget,waitForLift,clearancePreview,clearancePlan,replanPeak,transition,duty,order,stride,lift,swing,crouch};
  }
  // Sayım için yalnız komut yeterli değil. Yüklenmiş ayağın yerden en az
  // 1 mm ayrıldığını ve sıradaki salınımdan önce yeniden yük aldığını doğrula.
  function measure(frames,order,start,period,cycles,pose){
    const results=[];
    let cursor=0;
    for(let cycle=0;cycle<cycles;cycle++){
      const a=start+cycle*period,b=a+period;
      const tol=period*1e-10;
      if(frames.at(-1).t<b-tol)break;
      while(cursor<frames.length&&frames[cursor].t<a-tol)cursor++;
      const entry=frames[cursor];
      const steps=[];
      for(let j=0;j<3;j++){
        const i=order[j],end=a+(j+1)*period/3;
        // Kalkış iki kayıt arasındaysa son basış bir önceki karede kalır.
        let loaded=cursor>0&&frames[cursor-1].legs[i].fy>0,clear=false,landed=false;
        let controlled=false,released=false;
        while(cursor<frames.length&&frames[cursor].t<end-tol){
          const f=frames[cursor++],leg=f.legs[i];
          if(f.traction?.leg===i){
            controlled=true;
            released||=f.traction.stage==='released';
          }
          if(leg.fy>0){
            if(clear)landed=true;
            loaded=true;
          }else if(loaded&&!clear&&!leg.step.down){
            clear=pose(f)[i].foot[1]-1000*leg.ground>=1;
          }
        }
        if(landed&&(!controlled||released))steps.push(i);
      }
      const last=frames[cursor]??frames.at(-1);
      results.push({distance:last.x-entry.x,steps});
    }
    return results;
  }
  return {create,measure};
})();
if(typeof module!=='undefined')module.exports=TAtripod;
