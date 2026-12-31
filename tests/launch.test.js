// Node.js 18 veya üzeri. Varsayılan laboratuvar profili ve temel fizik kontrolleri.
const assert = require('node:assert/strict');
const { compare, sample } = require('../web/launch.js');
const cfg = { energy: 1.8, mass: 1, angle: 45, power: 10, milliseconds: 100 };
const near = (a, b) => assert(Math.abs(a - b) < 1e-10, a + ' ile ' + b + ' eşleşmedi.');

const base = compare(cfg);
near(base.fast.joules, 1);
near(base.slow.joules, 1.8);
near(base.fast.range, 2 / 9.81);
near(base.slow.range, 3.6 / 9.81);
near(base.fast.height, 0.5 / 9.81);
near(base.fast.duration, 2 / 9.81);
near(compare({ ...cfg, power: 4 }).slow.joules, 1.6);
near(compare({ ...cfg, power: 4.5 }).slow.joules, 1.8);
near(compare({ ...cfg, power: 18 }).fast.joules, 1.8);
near(compare({ ...cfg, power: 160 }).fast.range, base.slow.range);
near(compare({ ...cfg, milliseconds: 200 }).fast.range, base.slow.range);
near(compare({ ...cfg, mass: 2 }).slow.range, base.slow.range / 2);
near(compare({ ...cfg, angle: 30 }).slow.range, compare({ ...cfg, angle: 60 }).slow.range);
near(compare({ ...cfg, angle: 90 }).slow.range, 0);
near(compare({ ...cfg, angle: 90 }).slow.height, 1.8 / 9.81);
near(compare({ ...cfg, angle: 0 }).fast.duration, 0);
assert(sample(base.fast, base.fast.duration).landed);
assert(!sample(base.slow, base.fast.duration).landed);
assert.deepEqual(sample(base.fast, -1), { x: 0, y: 0, landed: false });
assert.deepEqual(sample(base.fast, 1), { x: base.fast.range, y: 0, landed: true });
for (const options of [{ energy: 0 }, { power: 0 }]) {
  const both = compare({ ...cfg, ...options });
  for (const shot of Object.values(both)) {
    assert.deepEqual(sample(shot, 0), { x: 0, y: 0, landed: true });
    near(shot.height, 0);
  }
}
for (const bad of [{ energy: -1 }, { mass: 0 }, { angle: 91 }, { angle: -1 }, { power: -1 },
                   { milliseconds: 0 }, { mass: Infinity }, { power: NaN }, { angle: '30' }]) {
  assert.throws(() => compare({ ...cfg, ...bad }), RangeError);
}
assert.throws(() => sample(base.fast, NaN), RangeError);

let cases = 0;
for (const energy of [0.1, 1.8, 8])
for (const power of [1, 5, 10, 18, 160])
for (const milliseconds of [50, 100, 500])
for (const mass of [0.5, 1, 5])
for (const angle of [5, 30, 45, 60, 85]) {
  const pair = compare({ energy, power, milliseconds, mass, angle });
  assert(pair.slow.range >= pair.fast.range);
  for (const shot of Object.values(pair)) {
    assert(shot.joules <= energy && shot.joules <= power * shot.ms / 1000);
    near(shot.joules, 0.5 * mass * shot.speed ** 2);
    near(sample(shot, shot.duration / 2).y, shot.height);
    const rad = angle * Math.PI / 180;
    for (const phase of [0, 0.25, 0.6, 0.9, 1]) {
      const t = shot.duration * phase;
      const { x, y } = sample(shot, t);
      near(x, shot.speed * Math.cos(rad) * t);
      near(y, shot.speed * Math.sin(rad) * t - 9.81 * t * t / 2);
    }
    cases++;
  }
}
console.log(cases + ' ideal uçuşta enerji sınırı, zaman ve yörünge denetimleri geçti.');
