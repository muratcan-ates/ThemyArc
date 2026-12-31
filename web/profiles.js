// Aynı sınırlar arayüzü ve profil doğrulamasını besler. Süre saniye, boylar mm.
const TAprofiles = (() => {
 'use strict';
 const configs = [
   ['height','Kalça yüksekliği',110,215,1,160,'mm'],
   ['travel','Yatay mesafe',10,100,1,60,'mm'],
   ['lift','Ayak kaldırma',5,65,1,30,'mm'],
   ['duty','Basış oranı',.01,.99,.001,.6,'%'],
   ['period','Çevrim süresi',.1,15,.01,4,'s'],
   ['upper','Üst kol',65,145,1,100,'mm'],
   ['lower','Alt kol',65,145,1,100,'mm']
 ];
 const maxBytes=64*1024;
 function validate(obj){
   if(!obj||!['ThemyArc/1','ThemyArc/2'].includes(obj.schema))throw new Error('ThemyArc/1 veya ThemyArc/2 profili seç.');
   const count=obj.count;
   if(![1,2,4,8].includes(count))throw new Error('Bacak sayısı 1, 2, 4 veya 8 olmalı.');
   const legacy=obj.schema==='ThemyArc/1';
   if(legacy && obj.gait!=null && obj.gait!=='')throw new Error('Yürüyüş deseni için ThemyArc/2 gerekli.');
   const gait=legacy?'paired':obj.gait;
   if(!['paired','wave'].includes(gait))throw new Error('Yürüyüş deseni paired veya wave olmalı.');
   if(gait==='wave'&&count<4)throw new Error('Dalga düzeni 4 veya 8 bacak gerektirir.');
   // Yalnızca modelin okuduğu alanları geçir.
   const C={gait};
   for(const [key,label,min,max] of configs){
     const value=obj[key];
     if(!Number.isFinite(value)||value<min||value>max)throw new Error(label+' eksik veya izin verilen aralığın dışında.');
     C[key]=value;
   }
   return {count,C};
 }
 function serialize(count,C){
   // İki gruplu profilleri 0.1.0 ile de açılabilir tut.
   const out=C.gait==='wave'?{schema:'ThemyArc/2',count,gait:'wave'}:{schema:'ThemyArc/1',count};
   for(const [key] of configs)out[key]=C[key];
   validate(out);
   return JSON.stringify(out,null,2);
 }
 function parse(text){
   let obj;
   try{obj=JSON.parse(text.replace(/^\uFEFF/,''))}
   catch{throw new Error('Dosya geçerli bir JSON içermiyor.')}
   return validate(obj);
 }
 return {configs,maxBytes,parse,serialize};
})();
if(typeof module!=='undefined')module.exports=TAprofiles;
