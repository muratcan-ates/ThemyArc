// Ortak kinematik modeli • mm, +X ileri, +Y yukarı, +Z sağ.
// Görselleştirici ve sınamalar aynı fonksiyonu çağırır.
const TAmodel = (() => {
 const D=Math.PI/180;
 // Çiftler çapraz basar. Dalga sol önden arkaya, sağ arkadan öne döner.
 function offset(n,i,gait){
   const row=Math.floor(i/2);
   if(gait==='wave' && (n===4||n===8)){
     const rank=i%2===0?row:n-1-row;
     return (n-rank)%n/n;
   }
   return .5*((row+i)%2);
 }
 // Yerel evredeki t, basış ve salınım için ayrı ayrı 0'dan 1'e gider.
 function target(n,i,down,t,C){
   const x=C.travel*(.5-t*t*(3-2*t))*(down?1:-1), up=down?0:C.lift*Math.sin(Math.PI*t)**2;
   return pathXY(n,i,x,up,C);
 }
 // Yatay adım ve kaldırma yüksekliği mm. Plan değişse de aynı bağlantı geometrisini kullan.
 function pathXY(n,i,x,up,C,z=0){
   const row=Math.floor(i/2),side=i%2?1:-1;
   let mount=[0,C.height,n===1?0:32*side],hip=mount.slice(),foot=[x,up,mount[2]],dx=x,ax=1,az=0,yaw=0;
   if(n>=4){
     const r=n===4?1-2*row:1-2*row/3,theta=(n===4?38:57)*r*D;
     mount=[r*(n===4?46:75),C.height,36*side];
     const u=104*Math.sin(theta)+x,v=side*104*Math.cos(theta)+z,l=Math.hypot(u,v);
     ax=u/l;az=v/l;dx=l-28;yaw=Math.atan2(u,side*v)-theta;
     hip=[mount[0]+ax*28,C.height,mount[2]+az*28];foot=[mount[0]+u,up,mount[2]+v];
   }
   return {n,i,mount,hip,foot,dx,ax,az,yaw};
 }
 function footPath(n,i,C){
   // Basış doğrusal, salınım eğriseldir. Çok kısa salınımda da tepeyi örnekle.
   const path=[target(n,i,true,0,C).foot];
   for(let j=0;j<=32;j++)path.push(target(n,i,false,j/32,C).foot);
   return path;
 }
 function pathAt(n,i,phase,C){
   const shifted=phase+offset(n,i,C.gait),local=shifted-Math.floor(shifted);
   // Faz kaydırılırken oluşan yuvarlama hatası basışa bir örnek eklemesin.
   const p=Math.abs(local-C.duty)<=2*Number.EPSILON?C.duty:local,down=p<C.duty;
   const t=down?p/C.duty:(p-C.duty)/(1-C.duty);
   const {mount,hip,foot,dx,ax,az,yaw}=target(n,i,down,t,C);
   return {n,i,p,down,mount,hip,foot,dx,ax,az,yaw};
 }
 // Tek kullanımlık hedefi çözer. Düzeltme gövdenin yerel Y ekseninde ve mm cinsinden.
 function solve({n,i,p,down,mount,hip,foot,dx,ax,az,yaw},C,adjustment=0){
   foot[1]+=adjustment;
   const d=C.height-foot[1], reach=Math.hypot(dx,d), a=C.upper,b=C.lower;
   const valid=d>0 && reach<=a+b && reach>=Math.abs(a-b);
   const sol={i,p,down,mount,hip,foot,yaw,valid,reach,ax,az};
   if(!valid)return sol;
   const q2=(n>=4?-1:1)*Math.acos(Math.min(1,Math.max(-1,(reach*reach-a*a-b*b)/(2*a*b))));
   const q1=Math.atan2(dx,d)-Math.atan2(b*Math.sin(q2),a+b*Math.cos(q2));
   return {...sol,q1,q2,knee:[hip[0]+ax*a*Math.sin(q1),hip[1]-a*Math.cos(q1),hip[2]+az*a*Math.sin(q1)]};
 }
 function leg(n,i,phase,C,adjustment=0){
   return solve(pathAt(n,i,phase,C),C,adjustment);
 }
 return {leg,offset,footPath,pathAt,pathXY,solve,D};
})();
if(typeof module!=='undefined')module.exports=TAmodel;
