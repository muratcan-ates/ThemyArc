// Node 18+ ve .NET 8. Web ve Unity aynı profilleri ve CSV fazlarını örnekler.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {readdirSync, readFileSync} = require('node:fs');
const {join} = require('node:path');
const {leg} = require('../../web/motion.js');
const {torques} = require('../../web/loads.js');

const dir = join(__dirname, '../../examples');
const names = readdirSync(dir).filter(f => /^arc-.*\.json$/.test(f)).sort();
assert(names.length >= 6, 'Örnek profiller eksik.');
const profiles = names.map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')));
const output = execFileSync('dotnet', ['run', '--', '--emit-poses'], {
  cwd: __dirname, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  input: profiles.map(p => JSON.stringify(p)).join('\n')
});
const sets = output.split(/\r?\n/).filter(s => s.startsWith('POSES ')).map(s => JSON.parse(s.slice(6)));
assert.equal(sets.length, profiles.length);

let tested = 0, maxMm = 0, maxRad = 0, maxNm = 0;
profiles.forEach((p, index) => {
  const poses = sets[index];
  assert.equal(poses.length, 401 * p.count);
  for (let k = 0; k <= 400; k++) for (let i = 0; i < p.count; i++) {
    const web = leg(p.count, i, k / 400, p);
    const unity = poses[k * p.count + i];
    const label = names[index] + ', örnek ' + k + ', bacak ' + (i + 1);
    assert.equal(web.down, unity.stance, label);
    assert.equal(web.valid, unity.reachable, label);
    const mm = Math.hypot(...web.foot.map((x, axis) => x - unity.foot[axis]));
    assert(mm < 0.001, label + ' • ayak konumu ' + mm + ' mm');
    maxMm = Math.max(maxMm, mm);
    if (web.valid) {
      const rad = Math.max(...[web.yaw, web.q1, web.q2].map((x, axis) => Math.abs(x - unity.angles[axis])));
      assert(rad < 0.00001, label + ' • eklem açısı ' + rad + ' rad');
      maxRad = Math.max(maxRad, rad);
      const m = torques(web, i%2===0 ? 4.5 : -3.75, 9.81);
      const nm = Math.max(...[m.hip, m.knee, m.yaw, m.peak].map((x, axis) => Math.abs(x - unity.loads[axis])));
      assert(nm < 0.00001, label + ' • eklem momenti ' + nm + ' N·m');
      maxNm = Math.max(maxNm, nm);
    }
    tested++;
  }
});
console.log('Web ve Unity C# uyumlu. ' + tested + ' pozda en büyük fark '
  + maxMm.toFixed(7) + ' mm, ' + maxRad.toFixed(8) + ' rad ve ' + maxNm.toFixed(9) + ' N·m.');
