// Ayağa etkiyen (+X ileri, +Y yukarı, +Z sağ) yerel kuvvetin eklem momentleri.
// JᵀF dış yükü verir. Statik durumda motor bunun tersini dengeler.
const TALoads = (() => {
  'use strict';
  function torques(s, fx, fy, fz=0) {
    if (!s || !s.valid || !Number.isFinite(fx) || !Number.isFinite(fy) || !Number.isFinite(fz))
      throw new RangeError('Moment için erişilebilir bir poz ve sonlu kuvvetler gerekli.');
    const { foot, hip, knee, mount, ax, az } = s;
    // Pozitif açı, düşey aşağıdan yerel radyal eksene döner.
    const along = ax*fx + az*fz;
    function pitch(pivot) {
      const radial = (foot[0]-pivot[0])*ax + (foot[2]-pivot[2])*az;
      return (radial*fy - (foot[1]-pivot[1])*along) * .001;
    }
    // Her iki tarafta da pozitif yatay dönüş +X yönündedir.
    const side = Math.sign(foot[2]-mount[2]);
    const yaw = (Math.abs(foot[2]-mount[2])*fx - side*(foot[0]-mount[0])*fz)*.001;
    const h = pitch(hip), k = pitch(knee);
    return {hip:h, knee:k, yaw, peak:Math.max(Math.abs(h), Math.abs(k), Math.abs(yaw))};
  }
  return {torques};
})();
if (typeof module !== 'undefined') module.exports = TALoads;
