// Üstten görünüş. Noktasal temasların dışbükey zarfı ve işaretli doğru uzaklığı.
const TAsupport=(()=>{
 function orient(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
 function chain(points){
   const path=[];
   for(const p of points){
    while(path.length>1 && orient(path[path.length-2],path[path.length-1],p)<=1e-8)path.pop();
    path.push(p);
   }
   return path;
 }
 function hull(points){
   const pts=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   if(pts.length<2)return pts;
   return chain(pts).slice(0,-1).concat(chain(pts.reverse()).slice(0,-1));
 }
 function analyze(pose,center){
   const boundary=hull(pose.filter(s=>s.valid&&s.down).map(s=>[s.foot[0],s.foot[2]]));
   if(boundary.length<3)return {boundary,margin:null,inside:false};
   const margin=Math.min(...boundary.map((a,i)=>{
     const b=boundary[(i+1)%boundary.length];
     return orient(a,b,center)/Math.hypot(b[0]-a[0],b[1]-a[1]);
   }));
   return {boundary,margin,inside:margin>1e-6};
 }
 // Bir çevrimi [0,1) üzerinde tara. Yalnız erişilebilir basışlar temastır.
 function survey(n,C,center,leg,samples=200,onSample=null){
   if(!Number.isSafeInteger(samples)||samples<1)throw new RangeError('Örnek sayısı pozitif bir tam sayı olmalı.');
   let inside=0,area=0,minimumContacts=n,invalidFrames=0,minMargin=null;
   let worstPhase=0,worstPriority=-1;
   const pose=new Array(n);
   for(let j=0;j<samples;j++){
     const phase=j/samples;
     let contacts=0,invalid=false;
     for(let i=0;i<n;i++){
       const s=pose[i]=leg(n,i,phase,C);
       if(!s.valid)invalid=true;
       else if(s.down)contacts++;
     }
     minimumContacts=Math.min(minimumContacts,contacts);
     if(invalid)invalidFrames++;
     const result=analyze(pose,center);
     const margin=result.margin;
     if(onSample)onSample({phase,contacts,invalid,margin,inside:result.inside});
     if(result.inside)inside++;
     if(margin!==null)area++;
     // Önce erişim hatası, sonra alanın kaybı, sonra en küçük marj.
     // Eşit öncelikteki hatalarda ilk örneği koru.
     const priority=invalid?2:margin===null?1:0;
     const newMinimum=margin!==null&&(minMargin===null||margin<minMargin);
     if(priority>worstPriority||(priority===0&&worstPriority===0&&newMinimum)){
       worstPhase=phase;
       worstPriority=priority;
     }
     if(newMinimum)minMargin=margin;
   }
   return {samples,inside,area,minimumContacts,invalidFrames,minMargin,worstPhase};
 }
 return {analyze,hull,survey};
})();
if(typeof module!=='undefined')module.exports=TAsupport;
