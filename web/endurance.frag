<style>
#ph-endurance-view{margin-top:12px;padding:16px;color:#28475a;font-size:14px;line-height:1.45;container-type:inline-size}
#ph-endurance-view .t-row{gap:6px 12px;flex-wrap:wrap}
.ev-status{color:#006456;font-weight:700}.ev-status.warn{color:#914512}
.ev-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:12px 0}
.ev-grid div{display:grid;align-content:start;gap:4px;border-radius:10px;background:#eff6f5;padding:10px 12px;font-size:13px;min-width:0}
.ev-grid b{color:#0f3442;font-size:19px;font-variant-numeric:tabular-nums}
.ev-chart{background:#102f3c;color:#d9f3f0;border-radius:10px;padding:12px;font-size:13px}
.ev-live{color:#ffd093;font-variant-numeric:tabular-nums}
.ev-plot{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;margin:10px 0}
.ev-plot svg{width:100%;height:85px;background:repeating-linear-gradient(0deg,#31505a 0 1px,transparent 1px 21px)}
.ev-plot span{display:grid;align-content:space-between;font-variant-numeric:tabular-nums}
.ev-actions{display:flex;gap:4px 14px;flex-wrap:wrap;margin:7px 0 12px}
.ev-trial{padding-top:12px;border-top:1px solid #d5e4e6}
.ev-validation{padding:10px 12px;border-left:3px solid #07816f;background:#f2f8f7}
.ev-validation p,#ph-endurance-view .ev-note{font-size:13px;margin:6px 0}
.ev-validation b{color:#0c5149}
.ev-presets{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
.ev-presets button{font-size:13px;white-space:normal;max-width:100%}
.ev-presets [aria-pressed=true]{background:#00685c;color:#fff}
@container(max-width:570px){
.ev-grid{grid-template-columns:1fr;gap:4px}
.ev-grid div{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 6px;padding:6px 10px}
.ev-grid b{font-size:16px}
.ev-grid span{width:100%}
}
</style>
<section class="t-card" id="ph-endurance-view" hidden aria-labelledby="ph-endurance-title">
  <div class="t-row"><h2 id="ph-endurance-title">Tork ve menzil</h2><span class="ev-status"></span></div>
  <div class="ev-grid">
    <div>En düşük tork sınırı<b class="ev-limit"></b><span class="ev-joint"></span></div>
    <div>En düşük gerilim<b class="ev-voltage"></b><span class="ev-current"></span></div>
    <div>Bataryadan çekilen<b class="ev-drawn"></b><span class="ev-loss"></span></div>
  </div>
  <div class="ev-chart">
    <div class="t-row"><strong>Yük altındaki gerilim</strong><span class="ev-live"></span></div>
    <div class="ev-plot">
      <span aria-hidden="true"><b class="ev-hi"></b><b class="ev-lo"></b></span>
      <svg viewBox="0 0 600 85" role="img" preserveAspectRatio="none">
        <path class="ev-path" fill="none" stroke="#6de5d3" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
        <line class="ev-cursor" y1="0" y2="85" stroke="#ffd093" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>
    </div>
    <div class="t-row"><span class="ev-time"></span><span class="ev-progress"></span></div>
  </div>
  <div class="ev-actions">
    <button type="button" class="ph-link ev-sag">En düşük gerilime git</button>
    <button type="button" class="ph-link ev-weak">En düşük tork sınırına git</button>
    <button type="button" class="ph-link ev-finish">Deney sonuna git</button>
  </div>
  <div class="ev-trial">
    <div class="t-row"><strong>3. çevrimden pil bitimine kadar</strong>
      <button type="button" class="ph-link ev-at">Tahmin anına git</button></div>
    <div class="ev-grid">
      <div>Ortalama tüketimle<b class="ev-base"></b><span class="ev-error"></span></div>
      <div>Adım evresiyle<b class="ev-phase"></b><span class="ev-correction"></span></div>
      <div>Simülasyonda ölçülen<b class="ev-actual"></b><span class="ev-end"></span></div>
    </div>
    <div class="ev-validation"><b class="ev-now"></b><p class="ev-reason"></p></div>
    <div class="ev-presets" role="group" aria-label="Şarj, sıcaklık ve çevrim sayısı">
      <button class="t-btn" data-run-case="verify">36 J ile doğrula</button>
      <button class="t-btn" data-run-case="hot">80 °C ile başlat</button>
      <button class="t-btn" data-run-case="normal">6 çevrim</button>
      <button class="t-btn" data-run-case="long">30 çevrim</button>
    </div>
    <p class="ev-note">Bu düğmeler şarjı, ilk motor sıcaklığını ve çevrim sayısını değiştirir. Uzun deneyin hesaplanması zaman alabilir.</p>
    <details><summary>Tahmin nasıl hesaplanıyor?</summary>
      <p>Geçişten sonra art arda iki veya üç tam çevrimin tüketimi net ileri mesafeye bölünür. Dış darbe, eksik adım ya da ikiden az destek hesabı sıfırlar.</p>
      <p>İkinci tahmin, pilin son adımın hangi evresinde biteceğini geçmiş çevrimlerin enerji tüketiminden kestirir. İki tahmin de 3. çevrim sonunda sabitlenir. Hata yüzdesi pozitifse tahmin ölçümden uzundur.</p>
      <p>Gerilim ve sıcaklık modeli örnek değerlere dayanır. Kısa bir yürüyüşten çıkarılan menzil, gerçek robot için doğrulanmadı.</p>
    </details>
  </div>
</section>
