<style>
#ph-predictive-view{margin-top:12px;padding:16px;color:#28475a;font-size:14px;line-height:1.45;container-type:inline-size}
#ph-predictive-view .t-row{gap:6px 12px;flex-wrap:wrap}
.pv-status{font-weight:700;color:#006456}.pv-status.warn{color:#914512}
.pv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
.pv-grid div{display:grid;align-content:start;gap:4px;border-radius:10px;background:#eff6f5;padding:10px 12px;font-size:13px}
.pv-grid b{font-size:20px;color:#0f3442;font-variant-numeric:tabular-nums}
.pv-monitor{padding:12px;border-radius:10px;background:#102f3c;color:#d9f3f0}
.pv-monitor b{color:#fff;font-variant-numeric:tabular-nums}
.pv-monitor .pv-risk{color:#ffd093;font-weight:600}
.pv-data{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;font-size:13px;margin:12px 0}
.pv-data div{border:1px solid #31515e;border-radius:8px;padding:7px;display:grid;gap:4px}
.pv-data strong{font-size:17px;color:#e8f5f4;font-variant-numeric:tabular-nums}
.pv-graph{display:block;width:100%;height:76px;margin:8px 0;background:repeating-linear-gradient(0deg,#31505a 0 1px,transparent 1px 25px)}
.pv-actions{display:flex;flex-wrap:wrap;gap:8px 14px;margin:8px 0}
.pv-cycles{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:5px;margin:8px 0;max-height:240px;overflow-y:auto}
.pv-cycles button{font:inherit;font-size:13px;padding:6px 2px;min-width:0;border-radius:7px;border:1px solid #b9d4d2;background:#e6f4ef;color:#07594e;cursor:pointer}
.pv-cycles button.warn{background:#fff0df;color:#8b4418;border-color:#d5a477}
.pv-cycles button[aria-current=step]{outline:2px solid #173c4d;outline-offset:-2px}
.pv-cycles small{display:block;font-size:11px}
.pv-result{border-left:3px solid #07816f;background:#f2f8f7;padding:9px 11px;margin:10px 0;line-height:1.55}
.pv-result p{margin:4px 0;font-size:13px}
.pv-note{font-size:13px;line-height:1.5;margin:7px 0}
.pv-cycle-label{font-size:13px;color:#355767}
@container(max-width:560px){
.pv-grid{grid-template-columns:1fr;gap:5px}
.pv-grid div{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:3px 8px;padding:6px 10px}
.pv-grid b{font-size:17px}.pv-grid span{flex-basis:100%}
.pv-cycles{grid-template-columns:repeat(5,minmax(0,1fr))}.pv-data strong{font-size:15px}
}
</style>
<section class="t-card" id="ph-predictive-view" hidden aria-labelledby="ph-predictive-title">
  <div class="t-row"><h2 id="ph-predictive-title">Öngörülü denge</h2><span class="pv-status"></span></div>
  <div class="pv-grid">
    <div>Doğrulanan adım<b class="pv-steps"></b><span class="pv-distance"></span></div>
    <div>İkiden az destek<b class="pv-loss"></b><span class="pv-min"></span></div>
    <div>Destek düzeltmesi<b class="pv-shift"></b><span class="pv-interventions"></span></div>
  </div>
  <div class="pv-monitor" hidden>
    <div class="t-row"><strong>Kalkış ve iniş tahmini</strong><span class="pv-risk"></span></div>
    <p class="pv-note pv-anchors"></p>
    <div class="pv-data">
      <div>Öngörülen en az yük<strong class="pv-forecast"></strong></div>
      <div>Salınım zamanlaması<strong class="pv-next"></strong></div>
      <div>İleri / geri kaydırma<strong class="pv-x"></strong></div>
      <div>Sağ / sol kaydırma<strong class="pv-z"></strong></div>
      <div>Ölçülen en az normal yük<strong class="pv-measured"></strong></div>
      <div>Planlanan kaldırma oranı<strong class="pv-lift"></strong></div>
    </div>
    <div class="t-row"><span>Ek gövde kaydırma büyüklüğü</span><b class="pv-peak"></b></div>
    <svg class="pv-graph" viewBox="0 0 600 76" role="img" preserveAspectRatio="none">
      <path class="pv-path" fill="none" stroke="#6de5d3" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
      <line class="pv-cursor" y1="0" y2="76" stroke="#ffd093" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="t-row"><span class="pv-time"></span><span class="pv-actual"></span></div>
  </div>
  <div class="pv-actions">
    <button type="button" class="ph-link" id="ph-compare-predictive">Öngörü kapalıyken karşılaştır</button>
    <button type="button" class="ph-link pv-jump" hidden>En düşük tahmine git</button>
    <button type="button" class="ph-link pv-first-loss" hidden>İlk destek kaybına git</button>
  </div>
  <div class="pv-result" hidden><strong>Aynı koşullar, yalnız öngörü ayarı değişti</strong><p class="pv-compare"></p></div>
  <div class="pv-cycle-box" hidden>
    <div class="t-row"><strong>Çevrim başına gözlenen destek</strong><span class="pv-cycle-label"></span></div>
    <div class="pv-cycles" role="group" aria-label="Ölçülen destek geçmişi"></div>
    <p class="pv-note">Her çevrimde pozitif yük taşıyan en az ayak sayısı gösterilir. Turuncu, ikiden az destek veya tamamlanmamış çevrim anlamına gelir.</p>
  </div>
  <p class="pv-note">Denetleyici, bir sonraki hareketten önce mevcut ayak konumu, yük ve gövde hareketini değerlendirir. Ek gövde kaydırması ve kontrollü iniş mafsal hedefleri üzerinden uygulanır. Destek sayısı fizik hesabından ölçülür.</p>
</section>
