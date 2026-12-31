// ARC-4 • Ani yük kaybında bir kez ileri ve aşağı yoklama.
// Olay zamanları s, konum düzeltmeleri mm, hızlar mm/s.
const TArescue=(()=>{
  'use strict';
  const clip=u=>Math.max(0,Math.min(1,u));
  const limits=Object.freeze({load:.5,prior:.012,loss:.001,wait:.010,dwell:.020,timeout:.150,
    reach:12,advance:2,forward:.016,down:.036,softDown:.046,brace:.050});
  function create(order,start,period,swing){
    let stage='idle',leg=null,candidate=null,ev=null,x=0,y=0,reload=null,crouch=0;
    const events=[],seen=[],gap=[];
    const load=f=>f.normal>0?f.actualNormal:0;
    function offset(t,i){
      if(!ev||t<ev.detectedAt)return null;
      const elapsed=t-ev.detectedAt;
      // Yeni kotu ayak uzaması ve ortak çömelme arasında paylaş.
      // Çapraz ayak merkeze yakındır. Komşu ayaklarda yürüyüşe
      // dönmeden önce gövdeyi alçaltarak eklem erişimini koru.
      const share=leg===order[0]?0:1;
      const rise=ev.restoredAt===null?0:clip((t-Math.max(ev.detectedAt+.080,ev.restoredAt))/.250);
      crouch=share*-ev.y*rise*rise*(3-2*rise);
      const rate=share*-ev.y*6*rise*(1-rise)/.250;
      if(i!==leg){
        // Boşalan ayağın iki desteğini kısa süreyle en çok 0,5 mm uzat.
        const w=Math.PI*clip(elapsed/limits.brace);
        const h=elapsed<limits.brace ? .5 : 0;
        return {x:0,y:crouch-h*Math.sin(w)**2,vx:0,vy:rate-h*Math.PI/limits.brace*Math.sin(2*w)};
      }
      // Son sıradaki ayak veya tek ön destek inerken gövdenin
      // geri sekmesini azaltmak için düşey harekete ek süre ver.
      const soft=leg===order[2]||(leg===order[1]&&leg<2);
      const down=soft?limits.softDown:limits.down;
      const u=clip(elapsed/limits.forward),v=clip(elapsed/down);
      // İleri düzeltmeyi yeni basıştan sonra yumuşakça geri al.
      const r=clip((elapsed-.180)/.450);
      x=ev.x*(u*u*(3-2*u)-r*r*(3-2*r));
      y=ev.y*v*v*(3-2*v)+crouch;
      return {x,y,vx:ev.x*(6*u*(1-u)/limits.forward-6*r*(1-r)/.450),
        vy:ev.y*6*v*(1-v)/down+rate};
    }
    function observe(t,feet){
      if(stage==='idle'){
        const phase=(t-start)%(period/3);
        // Olağan salınımların dışında, bir sonraki kalkışa yeterli
        // zaman kalmışken ve iki ayrı destek varken aramayı başlat.
        if(t<start||phase<swing+.030||phase>=period/3-limits.timeout-.010){
          seen.fill(null);candidate=null;
          return false;
        }
        if(candidate){
          const {i,lostAt,depth}=candidate;
          // İlk yük aktarımında bir destek kısa süreliğine hafifleyebilir.
          // İki temas sürüyorsa ölçümü sakla, yeterli yükü yeniden doğrula.
          if(load(feet[i])>0||!(feet[i].clearance>.0005)||t-lostAt>limits.wait||
             order.some(j=>j!==i&&!(load(feet[j])>0))){
            candidate=null;
            seen.fill(null);
            return false;
          }
          if(order.some(j=>j!==i&&load(feet[j])<limits.load))candidate.ready=null;
          else candidate.ready??=t;
          if(candidate.ready!==null&&t-candidate.ready>=limits.loss-1e-12){
            leg=i;
            ev={leg,lostAt,detectedAt:t,landedAt:null,restoredAt:null,failedAt:null,x:limits.advance,y:-depth};
            events.push(ev);
            stage='searching';
            candidate=null;
            return true;
          }
          return false;
        }
        for(const i of order){
          const f=feet[i],n=load(f),h=f.clearance;
          if(n>=limits.load){
            seen[i]??=t;
            gap[i]=h;
          }else{
            if(n===0&&seen[i]!=null&&t-seen[i]>=limits.prior&&h>.0005&&h-gap[i]>=.001&&
               order.every(j=>j===i||load(feet[j])>0)){
              // Sadece gözlenen açıklık değişimi. 0,5 mm çözünürlük.
              const depth=Math.min(limits.reach,Math.round(2000*(h-gap[i]))/2);
              const ready=order.every(j=>j===i||load(feet[j])>=limits.load)?t:null;
              candidate={i,lostAt:t,depth,ready};
            }
            seen[i]=null;
          }
        }
      }else if(stage==='searching'){
        const hadLoad=reload!==null;
        if(load(feet[leg])>=limits.load)reload??=t;
        else reload=null;
        if(reload!==null&&t-reload>=limits.dwell-1e-12){
          ev.landedAt=reload;ev.restoredAt=t;stage='landed';
        }else if(t-ev.detectedAt>=limits.timeout){stage='failed';ev.failedAt=t}
        return stage!=='searching'||hadLoad!==(reload!==null);
      }
      return false;
    }
    return {offset,observe,frame:()=>({stage,leg,x,y,crouch}),summary:()=>({events})};
  }
  return {create,limits};
})();
if(typeof module!=='undefined')module.exports=TArescue;
