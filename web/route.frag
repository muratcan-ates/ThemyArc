<style>
#ph-route-view{margin-top:12px;padding:15px 16px;container-type:inline-size;font-size:14px;color:#355366}
#ph-route-view h2{color:var(--ink)}
#ph-route-view .t-row{gap:6px 12px}
.fp-verdict{font-weight:700;color:#00665c}
.fp-verdict[data-ok=false]{color:#a2351a}
.fp-metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.fp-metrics div{min-width:0;padding:10px 12px;background:#eef6f6;border-radius:10px;font-size:13px}
.fp-metrics b{display:block;color:#0f303f;font-size:18px;font-variant-numeric:tabular-nums;margin-top:4px}
.fp-graphic[hidden]{display:none}.fp-graphic{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(165px,1fr);gap:15px;align-items:center}
.fp-map{display:block;width:100%;border-radius:12px;background:#102c3b}
.fp-info{display:grid;gap:5px;line-height:1.45}
.fp-title{font-weight:700;color:#123646;font-size:16px}
.fp-legend{display:flex;flex-wrap:wrap;gap:5px 13px;font-size:13px;margin-top:7px}
.fp-legend span{display:flex;align-items:center;gap:6px}
.fp-legend span:before{content:"";width:17px;border-top:3px solid #007669}
.fp-legend span:nth-child(2):before{border-top:2px dashed #577394}
.fp-legend span:nth-child(3):before{width:9px;height:9px;border-radius:50%;border:2px solid #b85115;background:#ffdebc}
.fp-steps{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:5px;margin:12px 0 6px}
.fp-steps button{border:1px solid #c8d8e0;border-radius:8px;padding:6px 2px;font:inherit;line-height:1.28;color:#204758;background:#fff}
.fp-steps b{display:block;font-size:13px}
.fp-steps .fp-turn{border-color:#539b8d;background:#e2f6ef;color:#00574e}
.fp-steps .fp-stop{border-color:#c77339;background:#fff2e7;color:#8f340c}
.fp-steps button[aria-current=step]{background:#00665c;color:white;border-color:#00665c}
.fp-note{font-size:13px;line-height:1.5;margin:7px 0}
#ph-route-controls{padding:5px 0;border-bottom:1px solid #c2dfd5}
#ph-route-controls input[type=range]{width:100%;accent-color:var(--teal)}
@container(max-width:595px){.fp-graphic{grid-template-columns:1fr;gap:8px}.fp-steps{grid-template-columns:repeat(3,1fr)}.fp-metrics b{font-size:15px}.fp-metrics div{padding:8px}.fp-steps b{display:inline;margin-left:5px}}
@container(max-width:350px){.fp-metrics{grid-template-columns:1fr;gap:3px}.fp-metrics div{display:flex;align-items:center;justify-content:space-between;gap:5px}.fp-metrics b{margin:0}}
</style>
<section class="t-card" id="ph-route-view" hidden aria-labelledby="ph-route-title">
  <div class="t-row"><h2 id="ph-route-title">Basış planı ve enerji</h2><span class="fp-verdict"></span></div>
  <div class="fp-metrics">
    <div>En dar açıklık<b class="fp-margin"></b></div>
    <div>Net ilerleme<b class="fp-distance"></b></div>
    <div>Yürüyüş maliyeti<b class="fp-cost"></b></div>
  </div>
  <div class="fp-graphic">
    <div>
      <svg class="fp-map" viewBox="0 0 440 222" role="img" aria-label="Üstten ayak izi, ileri yön sağa, sağ taraf aşağıya"></svg>
      <div class="fp-legend"><span>Gerçek iz</span><span>Plan</span><span>Engel ve ayak payı</span></div>
    </div>
    <div class="fp-info"><span class="fp-title"></span><span class="fp-change"></span><span class="fp-scan"></span><span class="fp-eco"></span></div>
  </div>
  <div class="fp-steps" role="group" aria-label="Adımın karar anına git"></div>
  <div class="t-row"><button type="button" class="ph-link fp-jump"></button><span class="fp-energy"></span></div>
  <p class="fp-note"></p>
</section>
