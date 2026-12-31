// Ayağa etkiyen (+X ileri, +Y yukarı) zemin kuvvetinin eklem momentleri.
// JᵀF dış yükü verir. Statik durumda motor bunun tersini dengeler.
const TALoads = (() => {
  'use strict';
  function torques(s, fx, fy) {
    if (!s || !s.valid || !Number.isFinite(fx) || !Number.isFinite(fy))
      throw new RangeError('Moment için erişilebilir bir poz ve sonlu kuvvetler gerekli.');
    const { foot, hip, knee, mount, ax, az } = s;
    // Pozitif açı, düşey aşağıdan yerel radyal eksene döner. Fz = 0.
    function pitch(pivot) {
      const radial = (foot[0]-pivot[0])*ax + (foot[2]-pivot[2])*az;
      return (radial*fy - (foot[1]-pivot[1])*ax*fx) * .001;
    }
    // Her iki tarafta da pozitif yatay dönüş +X yönündedir.
    const yaw = Math.abs(foot[2]-mount[2])*fx*.001;
    const h = pitch(hip), k = pitch(knee);
    return {hip:h, knee:k, yaw, peak:Math.max(Math.abs(h), Math.abs(k), Math.abs(yaw))};
  }
  return {torques};
})();
if (typeof module !== 'undefined') module.exports = TALoads;
