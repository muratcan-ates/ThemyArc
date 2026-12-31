<style>
#ph-traction-view{margin-top:12px;padding:14px 16px;color:#365565;font-size:13px;container-type:inline-size}
#ph-traction-view .t-row{gap:4px 12px}
#ph-traction-view h2,#ph-traction-view dd{color:var(--ink)}
.tv-stage{color:#00665c;font-size:14px;font-weight:650}
.tv-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px;background:#f1f6f6;border-radius:10px;padding:10px 12px;margin:9px 0 6px}
.tv-metrics dd{font-size:17px;font-weight:650;margin:0}
.tv-lower{display:inline-block;font-weight:400;color:#365565;font-size:13px}
.tv-meter{display:block;height:5px;margin-top:4px;border-radius:4px;overflow:hidden;background:#cbdde0}
.tv-meter i{display:block;height:100%;background:var(--teal)}
.tv-steps{display:grid;gap:5px;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:5px}
.tv-steps button{background:white;border:1px solid #c6d8db;border-radius:8px;padding:4px 1px;overflow-wrap:anywhere}
.tv-steps b{display:block;color:#00665c}
.tv-steps button:hover{border-color:var(--teal)}
.tv-steps button[aria-current=step]{background:#e5f6f2;box-shadow:inset 0 0 0 1px var(--teal);border-color:var(--teal)}
.tv-stage[data-stage=blocked],.tv-steps .tv-blocked{color:#9d421b}
.tv-first{font-size:13px;min-height:32px}
.tv-surface{margin:10px 0 14px}
.tv-surface svg{display:block;width:100%;height:72px;margin:6px 0;background:#f6f8fa;border-radius:7px}
.tv-surface path,.tv-surface line{vector-effect:non-scaling-stroke;fill:none}
.tv-ground{color:#914511}
.tv-track{color:#00665c}
.tv-events{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(215px,100%),1fr));gap:6px;margin-bottom:6px}
.tv-events div{padding:5px 10px;border:1px solid #c6d8db;border-radius:8px}
.tv-events button{display:block;font-size:13px;min-height:32px;text-align:left}
@container(min-width:545px){.tv-metrics{grid-template-columns:1.45fr 1fr 1fr 1.2fr}}
@container(min-width:675px){.tv-steps{grid-template-columns:repeat(var(--count),minmax(0,1fr))}}
@media(max-width:525px){#ph-traction-view{padding:12px}}
</style>
<section id="ph-traction-view" class="t-card" aria-labelledby="ph-traction-title" hidden>
  <div class="t-row"><h2 id="ph-traction-title">Tutunma ve yük aktarımı</h2><span class="tv-stage"></span></div>
  <dl class="tv-metrics">
    <div><dt class="tv-kind">Sürtünme tahmini</dt><dd>μ <span class="tv-estimate"></span> <span class="tv-lower"></span></dd></div>
    <div><dt>Dik yük</dt><dd class="tv-normal"></dd></div>
    <div><dt>Zemin açıklığı</dt><dd class="tv-clearance"></dd></div>
    <div><dt>Diğer ayakların payı</dt><dd><span class="tv-share"></span>
      <span class="tv-meter" aria-hidden="true"><i></i></span></dd></div>
  </dl>
  <span class="tv-support"></span>
  <div class="tv-surface" hidden>
    <div class="t-row"><b class="tv-ground"></b><b class="tv-track"></b></div>
    <svg viewBox="0 0 1000 72" preserveAspectRatio="none" role="img" aria-label="Koşu boyunca sürtünme. Kesikli çizgi gerçek değeri, düz çizgi tahmini gösterir.">
      <path class="tv-actual" stroke="#ab551b" stroke-width="5" stroke-dasharray="5 4"></path>
      <path class="tv-sensed" stroke="#00796e" stroke-width="2"></path>
      <line class="tv-cursor" x1="0" x2="0" y1="0" y2="72" stroke="#1e3a50" stroke-width="1.5"></line>
    </svg>
    <div class="tv-events"></div>
    <span class="tv-response"></span>
  </div>
  <div class="t-row"><span class="tv-info"></span><button class="ph-link tv-first" type="button"></button></div>
  <div class="tv-steps" role="group" aria-label="Yatay hareket kararı ve bekleme süresi"></div>
</section>
