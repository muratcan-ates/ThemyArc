<style>
#ph-clearance-view{margin-top:12px;padding:16px;font-size:14px;color:#28475a;container-type:inline-size}
#ph-clearance-view h2{margin:0}
#ph-clearance-view .t-row{flex-wrap:wrap;gap:6px 12px}
.cv-status{font-weight:700;color:#006456}.cv-status.warn{color:#914512}
.cv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
.cv-grid>div{display:grid;gap:4px;border-radius:10px;background:#eff6f5;padding:10px 12px;font-size:13px}
.cv-grid b{font-size:20px;color:#0f3442;font-variant-numeric:tabular-nums}
.cv-grid span{font-size:12px}
.cv-detail{padding:12px;border-radius:10px;background:#102f3c;color:#d9f3f0}
.cv-detail b,.cv-detail strong{color:#fff}
.cv-data{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
.cv-data div{border:1px solid #31515e;padding:7px 8px;border-radius:8px;display:grid;gap:3px;font-size:13px}
.cv-data strong{font-size:17px}
.cv-actions{display:flex;gap:8px 14px;flex-wrap:wrap;margin:10px 0}
.cv-result{border-left:3px solid #07816f;background:#f2f8f7;padding:9px 11px;margin:10px 0}
.cv-result p,.cv-note{font-size:13px;margin:5px 0;line-height:1.5}
.cv-replan{border:1px solid #bad6d0;background:#f1f8f6;border-radius:10px;padding:12px;margin:12px 0}
.cv-replan .cv-data div{border-color:#c0d8d4;background:#fff}
.cv-replan .cv-data strong{color:#16475a}
.cv-replan-result{margin-top:10px;font-size:13px;padding:9px;background:white;border-left:3px solid #07816f}
:is(.cv-events,.cv-mp-history){display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin:8px 0;max-height:240px;overflow-y:auto}
:is(.cv-events,.cv-mp-history) button{font:inherit;font-size:12px;border:1px solid #b9d4d2;border-radius:7px;color:#07594e;background:#e6f4ef;padding:5px 2px;min-width:0}
:is(.cv-events,.cv-mp-history) button.warn{background:#fff0df;color:#8b4418;border-color:#d5a477}
:is(.cv-events,.cv-mp-history) button[aria-current=step]{outline:2px solid #173c4d;outline-offset:-2px}
:is(.cv-events,.cv-mp-history) small{display:block;font-size:11px}
@container(max-width:560px){.cv-grid{grid-template-columns:1fr;gap:5px}.cv-grid>div{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:3px 8px;padding:6px 10px}.cv-grid b{font-size:17px}.cv-grid span{flex-basis:100%}:is(.cv-events,.cv-mp-history){grid-template-columns:repeat(4,minmax(0,1fr))}.cv-data strong{font-size:15px}}
.cv-tr-footrow{display:grid;gap:5px;padding:8px 0;border-bottom:1px solid #c0d8d4;font-size:13px}
.cv-tr-footlabel{display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 10px}
.cv-tr-track{position:relative;height:13px;border-radius:6px;background:#d4e9e4;overflow:hidden}
.cv-tr-marker{position:absolute;top:0;bottom:0;width:2px;background:#77521d}
.cv-tr-marker.exit{background:#00695c}
.cv-tr-dot{position:absolute;top:2px;bottom:2px;width:9px;border-radius:50%;transform:translateX(-50%);background:#213e59}
.cv-tr-dot.farthest{border:2px solid #213e59;background:#fff;box-sizing:border-box}
</style>
<section class="t-card" id="ph-clearance-view" hidden aria-labelledby="ph-clearance-title">
  <div class="t-row"><h2 id="ph-clearance-title">Engebede adım planlama</h2><span class="cv-status"></span></div>
  <div class="cv-grid">
    <div>Doğrulanan adım<b class="cv-steps"></b><span class="cv-distance"></span></div>
    <div>İkiden az destek<b class="cv-loss"></b><span class="cv-min"></span></div>
    <div>Uyarlanan plan<b class="cv-adapted"></b><span class="cv-detail-summary"></span></div>
  </div>
  <div class="cv-detail" hidden>
    <div class="t-row"><strong>Seçili adım</strong><span class="cv-time"></span></div>
    <p class="cv-note cv-reason"></p>
    <div class="cv-data">
      <div>Başlangıç kaldırma hedefi<strong class="cv-base"></strong></div>
      <div>Erken kaldırma ek komutu<strong class="cv-lift"></strong></div>
      <div>Arazi kot farkı / açıklık<strong class="cv-terrain"></strong></div>
      <div>Fizik doğrulaması<strong class="cv-plan"></strong></div>
    </div>
  </div>
  <div class="cv-actions">
    <button type="button" class="ph-link" id="ph-compare-clearance">v0.17 ile karşılaştır</button>
    <button type="button" class="ph-link cv-jump" hidden>İlk uyarlanan adıma git</button>
  </div>
  <div class="cv-result" hidden><strong>Aynı koşullar, yalnız adım planlama ayarı değişti</strong><p class="cv-comparison"></p></div>
  <section class="cv-replan" hidden aria-labelledby="ph-replan-title">
    <div class="t-row"><h3 id="ph-replan-title" style="margin:0;font-size:16px">Yüksek engelde yeniden planlama</h3><span class="cv-rp-status"></span></div>
    <div class="cv-data">
      <div>Toplam öngörülü kaydırma<strong class="cv-rp-shift"></strong></div>
      <div>Salınım / destek / iniş uyarlaması<strong class="cv-rp-count"></strong></div>
      <div>Seçili adım · yatay hedef<strong class="cv-rp-stride"></strong></div>
      <div>Seçili adım · kaldırma tepesi<strong class="cv-rp-peak"></strong></div>
    </div>
    <p class="cv-note cv-rp-reason"></p>
    <div class="cv-actions"><button type="button" id="ph-compare-replan" class="ph-link">v0.18 ile karşılaştır</button></div>
    <div class="cv-replan-result" hidden><strong>Aynı koşullar · yalnız yeniden planlama değişti</strong><p class="cv-rp-comparison"></p></div>
    <section class="cv-terrain-plan" hidden aria-labelledby="ph-terrain-plan-title">
      <div class="t-row"><h3 id="ph-terrain-plan-title" style="margin:8px 0 0;font-size:16px">Dengeli ayak yerleşimi</h3><span class="cv-tp-status"></span></div>
      <div class="cv-data">
        <div>En büyük gövde eğimi<strong class="cv-tp-tilt"></strong></div>
        <div>Ortalama net ileri hız<strong class="cv-tp-speed"></strong></div>
        <div>Seçili adım · X / Z hedefi<strong class="cv-tp-foothold"></strong></div>
        <div>Ek aktarım sınırlanan adım<strong class="cv-tp-limited"></strong></div>
      </div>
      <p class="cv-note cv-tp-note"></p>
      <div class="cv-actions"><button type="button" class="ph-link" id="ph-compare-terrain-plan">v0.19 ile karşılaştır</button></div>
      <div class="cv-replan-result cv-tp-result" hidden><strong>Aynı koşullar · yalnız dengeli yerleşim değişti</strong><p class="cv-tp-comparison"></p></div>
      <section class="cv-stability-plan" hidden aria-labelledby="ph-stability-plan-title">
        <div class="t-row"><h3 id="ph-stability-plan-title" style="margin:8px 0 0;font-size:16px">İniş/kalkış dengesi ve destek olayları</h3><span class="cv-sp-status"></span></div>
        <div class="cv-data">
          <div>Destek kesintisi sayısı<strong class="cv-sp-events"></strong></div>
          <div>En uzun kesinti<strong class="cv-sp-longest"></strong></div>
          <div>Sıfır temas süresi<strong class="cv-sp-free"></strong></div>
          <div>Ek yumuşatılan adım<strong class="cv-sp-cushioned"></strong></div>
          <div>Ek erken tepe<strong class="cv-sp-retimed"></strong></div>
        </div>
        <p class="cv-note cv-sp-note"></p>
        <div class="cv-actions">
          <button type="button" class="ph-link" id="ph-compare-stability-plan">v0.20 ile karşılaştır</button>
          <button type="button" class="ph-link cv-sp-jump" hidden>İlk destek kaybına git</button>
        </div>
        <div class="cv-replan-result cv-sp-result" hidden><strong>Aynı koşullar · yalnız iniş/kalkış dengesi değişti</strong><p class="cv-sp-comparison"></p></div>
        <section class="cv-replan cv-mobility-plan" hidden aria-labelledby="ph-mobility-plan-title">
          <div class="t-row"><h3 id="ph-mobility-plan-title" style="margin:0;font-size:16px">Net ilerleme ve duraklama</h3><span class="cv-mp-status"></span></div>
          <div class="cv-data">
            <div>Net ölçülen ilerleme<strong class="cv-mp-net"></strong></div>
            <div>Son üç geçerli çevrim ortalaması<strong class="cv-mp-recent"></strong></div>
            <div>İlerleme duraklaması<strong class="cv-mp-stall"></strong></div>
            <div>Çevrim doğrulaması<strong class="cv-mp-cycles"></strong></div>
            <div>Genişletilen arka ayak planı<strong class="cv-mp-adjusted"></strong></div>
            <div>Gerçek arka ayak teması / tümsek tepesi<strong class="cv-mp-crest"></strong></div>
          </div>
          <p class="cv-note cv-mp-note"></p>
          <p class="cv-note cv-mp-live"></p>
          <div class="cv-actions">
            <button type="button" class="ph-link" id="ph-compare-mobility-plan">v0.21 ile karşılaştır</button>
            <button type="button" class="ph-link cv-mp-jump" hidden>İlk ölçülen duraklamaya git</button>
          </div>
          <div class="cv-replan-result cv-mp-result" hidden><strong>Aynı koşullar · yalnız hareket uyarlaması değişti</strong><p class="cv-mp-comparison"></p></div>
          <details class="cv-mp-details"><summary>Çevrimlere göre gerçek gövde ilerlemesi</summary><div class="cv-mp-history" role="group" aria-label="İlerleme çevrimleri"></div></details>
          <section class="cv-replan cv-traverse-plan" hidden aria-labelledby="ph-traverse-plan-title">
            <div class="t-row"><h3 id="ph-traverse-plan-title" style="margin:0;font-size:16px">Tümsek geçişi kanıtı</h3><span class="cv-tr-status"></span></div>
            <div class="cv-data">
              <div>Arka ayak tepe kanıtı<strong class="cv-tr-crest"></strong></div>
              <div>Sağlam ayakların çıkış kanıtı<strong class="cv-tr-exit"></strong></div>
              <div>Gövde dünya X<strong class="cv-tr-body"></strong></div>
              <div>Geçiş durumu<strong class="cv-tr-result-status"></strong></div>
              <div>Uyarlanan basış planları<strong class="cv-tr-plans"></strong></div>
              <div>Ek ağırlık aktarımı<strong class="cv-tr-shift"></strong></div>
            </div>
            <p class="cv-note cv-tr-note"></p>
            <div class="cv-tr-footrows" aria-label="Sağlam ayak dünyadaki son yüklü konumu"></div>
            <p class="cv-note cv-tr-live"></p>
            <div class="cv-actions">
              <button type="button" class="ph-link" id="ph-compare-traverse-plan">v0.22 ile karşılaştır</button>
              <button type="button" class="ph-link cv-tr-jump" hidden>Geçiş kanıtına git</button>
            </div>
            <div class="cv-replan-result cv-tr-result" hidden><strong>Aynı koşullar · yalnız geçiş planı değişti</strong><p class="cv-tr-comparison"></p></div>
          </section>
        </section>
      </section>
    </section>
  </section>
  <div class="cv-history" hidden><div class="t-row"><strong>Adım planları</strong><span class="cv-history-label"></span></div><div class="cv-events" role="group" aria-label="Adım planı zaman çizelgesi"></div><p class="cv-note">Bir adımı seçerek ölçülen en büyük zemin açıklığına en yakın kayıt karesine git.</p></div>
</section>
