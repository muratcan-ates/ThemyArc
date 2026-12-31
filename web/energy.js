// ARC-4'te tek etkin bacağın anlık güçleri (W). Donanımla kalibre edilmemiş
// varsayımlar. Kütlesiz bacakta motor, dış yükün tersini uygular.
const TAenergy = (() => {
  'use strict';
  const defaults = Object.freeze({
    idle: .12,      // W / etkin motor
    loss: 2,        // W / (N·m)², tutma sırasında da oluşan ısı kaybı
    efficiency: .75 // pozitif mekanik güç dönüşüm verimi
  });
  const axes = ['yaw', 'hip', 'knee'];

  // Tork sınırı uygulandıktan sonraki dış moment (N·m) ve gerçek hız (rad/s).
  // Yüksüz bacakta üç tork da sıfırdır. Devre dışı bacak çağrıya dahil edilmez.
  function power(torques, rates) {
    let mechanical = 0, braking = 0, squared = 0;
    for (const key of axes) {
      const torque = torques?.[key], rate = rates?.[key];
      if (!Number.isFinite(torque) || !Number.isFinite(rate))
        throw new RangeError('Her eksen için sonlu bir tork ve açısal hız gerekli.');
      const watts = -torque * rate;
      if (watts > 0) mechanical += watts;
      else braking -= watts;
      squared += torque * torque;
    }
    // Frenleme enerjisi geri kazanılmaz. Motorlar birbirinin tüketimini düşürmez.
    const electric = axes.length * defaults.idle + defaults.loss * squared +
      mechanical / defaults.efficiency;
    if (!Number.isFinite(electric) || !Number.isFinite(braking))
      throw new RangeError('Motor gücü sayısal sınırın dışında.');
    return {mechanical, braking, electric};
  }
  return {power, defaults};
})();
if (typeof module !== 'undefined') module.exports = TAenergy;
