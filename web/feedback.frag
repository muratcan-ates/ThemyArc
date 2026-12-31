<style>
#ph-feedback-view{margin-top:12px;padding:14px 16px;color:#365565;font-size:14px}
#ph-feedback-view[aria-busy=true]{opacity:.55}
#ph-feedback-view h2,#ph-feedback-view dd{color:var(--ink)}
.fb-axis{margin:0}
.fb-axis button{min-height:34px;white-space:nowrap;padding:5px 10px}
.fb-toggle{display:flex;align-items:center;gap:6px;cursor:pointer;font-size:13px}
.fb-toggle input{width:18px;height:18px;accent-color:var(--teal);margin:0}
.fb-layout{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin:12px 0 0}
.fb-chart{flex:2 1 335px;min-width:0}
.fb-values{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:0 0 10px;text-align:center;font-size:13px}
.fb-values.errors{grid-template-columns:1fr 1fr}
.fb-values dt:before{content:"";display:inline-block;width:14px;vertical-align:middle;margin-right:5px;border-top:3px solid var(--ink)}
.fb-values div:nth-child(2) dt:before{border-color:#bc671f;border-width:2px}
.fb-values div:nth-child(3) dt:before{border-top:3px dashed var(--teal)}
.fb-values dd{font-size:16px;font-weight:650;margin:0}
.fb-graph{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 10px;font-size:13px}
.fb-scale{display:flex;flex-direction:column;justify-content:space-between;text-align:right;line-height:1}
.fb-plot{position:relative;margin-block:6px}
.fb-plot svg{width:100%;height:98px;display:block;overflow:visible}
.fb-plot path{vector-effect:non-scaling-stroke}
.fb-dot{position:absolute;transform:translate(-50%,-50%);width:10px;height:10px;border-radius:50%;background:var(--teal);box-shadow:0 0 0 2px white}
.fb-time{grid-column:2;display:flex;justify-content:space-between}
.fb-time b{color:var(--ink)}
.fb-summary{flex:1 1 223px;min-width:0;padding:10px 12px;border-radius:10px;background:#f1f6f6}
.fb-state{font-weight:650;color:#00665c}
.fb-state.off{color:#88400d}
.fb-summary dl{display:grid;gap:5px;margin:6px 0 0;font-size:13px}
.fb-summary dl div{display:flex;align-items:baseline;justify-content:space-between;gap:2px 8px;flex-wrap:wrap}
.fb-summary dd{font-weight:650;margin:0}
.fb-meter{flex-basis:100%;height:6px;margin-block:3px;background:#cedce1;border-radius:4px;overflow:hidden}
.fb-meter i{display:block;height:100%;background:var(--teal)}
.fb-note{margin-top:10px;border-top:1px solid var(--line);padding-top:8px;font-size:13px}
@media(max-width:525px){#ph-feedback-view{padding:12px}.fb-axis{flex:1 1 auto}.fb-values dt:before{width:11px;margin-right:3px}}
</style>
<section id="ph-feedback-view" class="t-card" aria-labelledby="ph-feedback-title" hidden>
  <div class="t-row"><h2 id="ph-feedback-title">IMU ve denge</h2>
    <label class="fb-toggle"><input type="checkbox" id="ph-feedback-error">Açı hatalarını göster</label>
    <div class="choice fb-axis" role="group" aria-label="İzlenecek gövde açısı">
      <button type="button" aria-pressed="true">Ön / arka</button>
      <button type="button" aria-pressed="false">Sağ / sol</button>
    </div>
  </div>
  <div class="fb-layout">
    <div class="fb-chart">
      <dl class="fb-values">
        <div class="fb-reference"><dt>Gövde</dt><dd class="fb-body"></dd></div>
        <div><dt class="fb-raw-label">İvmeölçer</dt><dd class="fb-accel"></dd></div>
        <div><dt class="fb-est-label">Tahmin</dt><dd class="fb-filter"></dd></div>
      </dl>
      <div class="fb-graph" role="img">
        <div class="fb-scale"><span class="fb-max"></span><span>0°</span><span class="fb-min"></span></div>
        <div class="fb-plot">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" fill="none" stroke-linejoin="round" aria-hidden="true">
            <path d="M0 0H1000M0 100H1000" stroke="#c6d8db"/>
            <path d="M0 50H1000" stroke="#93aeb7"/>
            <path class="fb-raw" stroke="#bc671f" stroke-width="1.2" opacity=".72"/>
            <path class="fb-truth" stroke="#102839" stroke-width="1.6"/>
            <path class="fb-estimate" stroke="#00796e" stroke-width="2.8" stroke-dasharray="6 4"/>
            <path class="fb-cursor" stroke="#102839" stroke-width="1.25"/>
          </svg>
          <span class="fb-dot"></span>
        </div>
        <div class="fb-time"><span>0 s</span><b class="fb-now"></b><span class="fb-end"></span></div>
      </div>
    </div>
    <div class="fb-summary">
      <div class="fb-state"></div>
      <dl>
        <div class="fb-command"><dt>Ham komut / sınır</dt><dd class="fb-control"></dd>
          <span class="fb-meter" aria-hidden="true"><i></i></span></div>
        <div title="Tork sınırı uygulanmadan önce ayaklar arasında paylaştırılan toplam normal yük oranı"><dt>Aktarılan yük</dt><dd class="fb-transfer"></dd></div>
        <div><dt>Adım hedefi</dt><dd class="fb-stride"></dd></div>
        <div><dt>İvmeölçer hatası (RMSE)</dt><dd class="fb-raw-rmse"></dd></div>
        <div><dt>Tahmin hatası (RMSE)</dt><dd class="fb-rmse"></dd></div>
        <div><dt>Gürültü çarpanı</dt><dd class="fb-noise"></dd></div>
        <div><dt>IMU örneği</dt><dd class="fb-samples"></dd></div>
      </dl>
    </div>
  </div>
  <div class="fb-note">Tahmin, ivmeölçer ve jiroskop verilerini birleştirir. RMSE, iki eksende tüm ölçüm anlarındaki hata kareleri ortalamasının kareköküdür.
    <span class="fb-explain" hidden>Grafikte son ölçüm ve tahminin o karedeki gövde açısından farkı gösterilir.</span>
  </div>
</section>
