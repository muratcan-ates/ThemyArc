<style>
#ph-power-view{margin-top:12px;padding:15px 16px;container-type:inline-size;color:#355366;font-size:14px}
#ph-power-view h2{color:var(--ink)}
#ph-power-view .t-row{gap:6px 12px}
#ph-power-view .pw-heading{font-weight:700;color:#006558}
#ph-power-view .pw-cells{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.pw-cells div{padding:9px 11px;border:1px solid #d9e6e7;border-radius:9px;display:grid;gap:4px;font-size:13px;min-width:0}
.pw-cells b{font-size:19px;font-variant-numeric:tabular-nums;color:#123646}
.pw-chart{padding:12px;background:#102f3c;color:#daf2f1;border-radius:10px}
.pw-chart svg{display:block;width:100%;height:84px;margin:7px 0}
.pw-chart .t-row{font-size:13px}
.pw-chart .pw-delta{color:#ffd197}
.pw-choices{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:4px;margin-top:10px}
.pw-choices button,.pw-presets button{font:inherit;line-height:1.25;padding:6px 2px;cursor:pointer;border-radius:7px;min-width:0;border:1px solid #bdd2d6;background:white;color:#214b58}
.pw-choices button{border-top:4px solid var(--band);font-size:13px}
.pw-choices b{display:block}
.pw-choices [aria-current=step]{outline:2px solid #133f54;outline-offset:-2px;background:#e0eff1}
.pw-explain{color:#173b4c;line-height:1.55;margin:9px 0}
.pw-presets{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:7px 0;font-size:13px}
.pw-presets [aria-pressed=true]{background:#00675f;border-color:#00675f;color:white}
#ph-power-settings{border-left:3px solid #79b7ac;padding:0 6px 0 10px;margin:6px 0 10px}
#ph-power-settings output{font-variant-numeric:tabular-nums}
#ph-power-view .pw-caption{font-size:13px;line-height:1.45;margin:5px 0}
#ph-power-view .pw-result{color:#245063;font-weight:600}
@container(max-width:600px){.pw-choices{grid-template-columns:repeat(3,1fr)}.pw-choices b{display:inline;margin-left:6px}#ph-power-view .pw-cells{grid-template-columns:1fr;gap:4px}.pw-cells div{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px;padding:6px 9px}.pw-cells b{font-size:16px}.pw-cells span{flex-basis:100%}}
</style>
<section class="t-card" id="ph-power-view" hidden aria-labelledby="ph-power-title">
  <div class="t-row"><h2 id="ph-power-title">Sürüş ve batarya</h2><span class="pw-heading"></span></div>
  <div class="pw-cells">
    <div>Son şarj<b class="pw-charge"></b><span class="pw-used"></span></div>
    <div>En sıcak motor<b class="pw-heat"></b><span class="pw-joint"></span></div>
    <div>En büyük hata<b class="pw-error"></b><span class="pw-time"></span></div>
  </div>
  <div class="pw-chart">
    <div class="t-row"><strong>Servo takip hatası</strong><span class="pw-delta"></span></div>
    <svg viewBox="0 0 600 84" preserveAspectRatio="none" role="img" aria-label="Zamana göre servo hatası">
      <path stroke="#39606d" d="M0 5H600M0 42H600M0 79H600"/>
      <path class="pw-fill" fill="#40c9b1" opacity=".28"/>
      <path class="pw-line" fill="none" stroke="#66ebd5" stroke-width="1.8" vector-effect="non-scaling-stroke"/>
      <line class="pw-marker" y1="0" y2="84" stroke="#ffbc75" stroke-width="2" stroke-dasharray="4 3"/>
      <line class="pw-cursor" y1="0" y2="84" stroke="#fff" stroke-width="2"/>
    </svg>
    <div class="t-row"><span class="pw-now"></span><span class="pw-read"></span></div>
  </div>
  <div class="pw-choices" role="group" aria-label="Adıma göre sürüş önceliği"></div>
  <p class="pw-explain"></p>
  <div class="t-row"><button type="button" class="ph-link pw-jump">En büyük hataya git</button>
    <span class="pw-caption">Turuncu çizgi tepe anını gösterir.</span></div>
  <p class="pw-result" role="status"></p>
  <div class="pw-caption">Sıcaklık ve şarj, simülasyondaki 12 motor üzerinden tahmin edilir. Isıl katsayılar henüz donanımla doğrulanmadı.</div>
</section>
