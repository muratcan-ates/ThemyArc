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
 return {analyze,hull};
})();
if(typeof module!=='undefined')module.exports=TAsupport;
