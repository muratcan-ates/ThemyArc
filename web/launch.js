// Sabit güç tavanı ve eşit yükseklikli iniş için ideal uçuş. SI birimleri.
const TAlaunch = (() => {
  'use strict';
  const gravity = 9.81;

  function compare({ energy, mass, angle, power, milliseconds }) {
    if (![energy, mass, angle, power, milliseconds].every(Number.isFinite) ||
        energy < 0 || mass <= 0 || angle < 0 || angle > 90 || power < 0 || milliseconds <= 0) {
      throw new RangeError('Uçuş girdilerini kontrol et.');
    }
    const rad = angle * Math.PI / 180;
    function shot(ms) {
      const joules = Math.min(energy, power * ms / 1000);
      const speed = Math.sqrt(2 * joules / mass);
      const vertical = speed * Math.sin(rad);
      const duration = 2 * vertical / gravity;
      const range = angle === 90 ? 0 : duration * speed * Math.cos(rad);
      return { ms, joules, speed, duration, range, height: vertical ** 2 / (2 * gravity) };
    }
    return { fast: shot(milliseconds), slow: shot(4 * milliseconds) };
  }

  // Süreler kalkıştan itibaren ölçülür. Erken inen gövde iniş noktasında kalır.
  function sample(shot, seconds) {
    if (!Number.isFinite(seconds)) throw new RangeError('Geçersiz uçuş süresi.');
    const phase = shot.duration ? Math.max(0, Math.min(1, seconds / shot.duration)) : 1;
    return { x: shot.range * phase, y: 4 * shot.height * phase * (1 - phase), landed: phase === 1 };
  }

  return { compare, sample };
})();
if (typeof module !== 'undefined') module.exports = TAlaunch;
