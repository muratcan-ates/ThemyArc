// Dünya X ileri, Y yukarı, Z sağ. Yükseklik alanı ve temas normali aynı yüzeyden gelir.
const TAground = (() => {
  'use strict';
  const tau=2*Math.PI;
  const ridgeProfile=Object.freeze({center:.12,width:.075});
  // Gauss sırtı asimptotiktir. İniş ölçütü tepenin %5 yüksekliğidir.
  function ridgeBounds(fraction=.05){
    if(!Number.isFinite(fraction)||fraction<=0||fraction>=1)throw new RangeError('Geçerli sırt yükseklik oranı gerekli.');
    const {center,width}=ridgeProfile,edge=width*Math.sqrt(-Math.log(fraction));
    return {crestXMM:center*1000,entryXMM:(center-edge)*1000,exitXMM:(center+edge)*1000,descentFraction:fraction};
  }
  const ax=tau/.34, az=tau/.60, bx=tau/.55, bz=-tau/.38;

  // Genlik arayüzde mm. Girdi konumları ve yükseklik metre, kısmi türevler m/m.
  function create(terrain='ripples',roughness=12) {
    if (!['ripples','ridge','cross','flat'].includes(terrain))
      throw new RangeError('Geçersiz zemin türü.');
    if (!Number.isFinite(roughness) || roughness<0 || roughness>30)
      throw new RangeError('Engebe yüksekliği 0 ile 30 mm arasında olmalı.');
    const amplitude=roughness*.001;
    // Tümsek eksenine dik birim yön. Çapraz sırt sağdaki ayaklara daha erken ulaşır.
    const nx=terrain==='cross' ? .6 : 1, nz=terrain==='cross' ? .8 : 0;
    const {width,center}=ridgeProfile;
    return function sample(x,z) {
      if (!Number.isFinite(x) || !Number.isFinite(z))
        throw new RangeError('Zemin konumu sonlu olmalı.');
      if (terrain==='flat' || amplitude===0) return {height:0,dx:0,dz:0};
      if (terrain==='ripples') {
        // İki farklı yöndeki dalganın ağırlıkları toplamı bir.
        const a=ax*x+az*z, b=bx*x+bz*z;
        const da=.56*amplitude*Math.cos(a), db=.44*amplitude*Math.cos(b);
        return {
          height:amplitude*(.56*Math.sin(a)+.44*Math.sin(b)),
          dx:ax*da+bx*db, dz:az*da+bz*db
        };
      }
      const u=(nx*x+nz*z-center)/width;
      const height=amplitude*Math.exp(-u*u), derivative=-2*u*height/width;
      return {height,dx:nx*derivative,dz:nz ? nz*derivative : 0};
    };
  }

  // Rz(pitch) Rx(roll) ve tersi. Radyan, burun yukarı ve sağ taraf aşağı pozitif.
  function rotation(pitch,roll) {
    if (!Number.isFinite(pitch) || !Number.isFinite(roll))
      throw new RangeError('Gövde açıları sonlu olmalı.');
    const c=Math.cos(pitch), s=Math.sin(pitch), a=Math.cos(roll), b=Math.sin(roll);
    function world([x,y,z]) {
      const h=a*y-b*z;
      return [c*x-s*h,s*x+c*h,b*y+a*z];
    }
    function local([x,y,z]) {
      const h=c*y-s*x;
      return [c*x+s*y,a*h+b*z,a*z-b*h];
    }
    return {world,local};
  }
  return {create,rotation,ridgeBounds};
})();
if (typeof module!=='undefined') module.exports=TAground;
