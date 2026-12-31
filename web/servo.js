// ARC-4 • Komut açılarını mafsal başına hız ve ivme sınırlarıyla izle.
// Ayarlar °/s ve °/s², çözücüde açılar rad, zaman s, geometri mm.
const TAservo=(()=>{
  'use strict';
  const D=Math.PI/180;

  function pose(target,C,{yaw,hip:q1,knee:q2}){
    const {i,mount,down,p}=target,side=i%2?1:-1;
    const angle=(i<2?38:-38)*D+yaw;
    const ax=Math.sin(angle),az=side*Math.cos(angle);
    const u=C.upper*Math.sin(q1),v=C.upper*Math.cos(q1);
    const r=u+C.lower*Math.sin(q1+q2),d=v+C.lower*Math.cos(q1+q2);
    const hip=[mount[0]+28*ax,mount[1],mount[2]+28*az];
    const knee=[hip[0]+u*ax,hip[1]-v,hip[2]+u*az];
    const foot=[hip[0]+r*ax,hip[1]-d,hip[2]+r*az];
    return {i,mount:mount.slice(),hip,knee,foot,ax,az,q1,q2,yaw,down,p,
      valid:true,reach:Math.hypot(r,d)};
  }

  // J·q̇, gövdeye göre doğrusal hız (m/s). Sol ve sağda artan yaw +X'e döner.
  function velocity({i,mount,hip,knee,foot,ax,az},rates){
    const turn=(i%2?1:-1)*rates.yaw;
    const radial=(hip[1]-foot[1])*rates.hip+(knee[1]-foot[1])*rates.knee;
    const up=((foot[0]-hip[0])*ax+(foot[2]-hip[2])*az)*rates.hip+
      ((foot[0]-knee[0])*ax+(foot[2]-knee[2])*az)*rates.knee;
    return {x:(ax*radial+(foot[2]-mount[2])*turn)*.001,y:up*.001,
      z:(az*radial-(foot[0]-mount[0])*turn)*.001};
  }

  function create(C,{speed,accel,anticipate=false,tracking=false}){
    if(typeof tracking!=='boolean')throw new RangeError('Diz frenlemesi açık veya kapalı olmalı.');
    if(!(speed>0 && accel>0 && Number.isFinite(speed) && Number.isFinite(accel)))
      throw new RangeError('Servo hızı ve ivmesi pozitif ve sonlu olmalı.');
    const maxSpeed=speed*D,a=accel*D,legs=[];
    const axes=['yaw','hip','knee'];
    function track(target,dt,fullAssist=true,detour=false){
      const {i,yaw,q1,q2}=target;
      if(!target.valid||!Number.isInteger(i)||i<0||i>=4||!Number.isFinite(yaw)||
          !Number.isFinite(q1)||!Number.isFinite(q2)||!Number.isFinite(dt)||dt<0)
        throw new RangeError('ARC-4 için geçerli bir servo hedefi ve zaman adımı gerekli.');
      const goal={yaw,hip:q1,knee:q2};
      let leg=legs[i],limited=false,error=0;
      if(!leg)leg=legs[i]={q:{...goal},v:{yaw:0,hip:0,knee:0},last:goal,
        previous:{yaw:0,hip:0,knee:0},lastDt:0};
      const {q,v,last}=leg;
      for(const key of axes){
        if(dt>0){
          const dv=a*dt;
          const e=last[key]-q[key],request=(goal[key]-last[key])/dt;
          let brake=a,preview=0;
          if(anticipate||tracking){
            // İki ardışık hızın orta noktaları (dt + son dt)/2 kadar ayrık.
            // Hedef yavaşlarken geride kalan mafsala daha erken fren izni
            // ver. Hız sınırına yaklaştıkça daha çok ivme payı ayır.
            if(!target.down&&request*e>0&&leg.lastDt>0){
              const acc=2*(request-leg.previous[key])/(dt+leg.lastDt);
              const gain=fullAssist?1:.5;
              if(e*acc<0){
                if(anticipate)brake=Math.max(0,a-Math.abs(acc*v[key])*gain/maxSpeed);
                // Diz hedef yönünde ilerliyor ama geride kaldıysa hedefin
                // yavaşlamasını fren süresi |ω|/a kadar ileri taşı. Öngörü
                // kendi başına yönü tersine çeviremez. Küçük hataları ve
                // basan ayağın hareketini mevcut izleyiciye bırak.
                if(tracking&&detour&&key==='knee'&&v[key]*e>0&&Math.abs(e)>.2*D)
                  preview=-Math.sign(e)*Math.min(Math.abs(request),Math.abs(acc*v[key])/a);
              }
            }
            leg.previous[key]=request;
          }
          // Düzeltme hızı için |w|·dt + w²/(2·brake) = |hata|.
          const step=brake*dt;
          const correction=e===0||brake===0?0:2*brake*e/(Math.sqrt(step*step+2*brake*Math.abs(e))+step);
          let wanted=request+correction;
          if(preview)wanted+=preview;
          const w=Math.max(-maxSpeed,v[key]-dv,Math.min(maxSpeed,v[key]+dv,wanted));
          if(w!==wanted)limited=true;
          v[key]=w;
          q[key]+=w*dt;
        }
        error=Math.max(error,Math.abs(goal[key]-q[key]));
      }
      leg.last=goal;leg.lastDt=dt;
      const p=pose(target,C,q);
      return {p,v:velocity(p,v),rates:{...v},limited,error};
    }
    return {track};
  }
  return {create,pose,velocity};
})();
if(typeof module!=='undefined')module.exports=TAservo;
