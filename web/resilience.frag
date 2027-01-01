<style>
#ph-resilience-view{margin-top:12px;padding:14px 16px;color:#365565;font-size:14px;container-type:inline-size}
#ph-resilience-view[aria-busy=true]{opacity:.55}
#ph-resilience-view h2,#ph-resilience-view b,#ph-resilience-view dd{color:var(--ink)}
.rv-plan{color:#00665c;font-weight:650}
.rv-head{margin:9px 0 6px}
.rv-steps{display:grid;gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}
.rv-steps button{border:1px solid #c6d8db;border-radius:8px;padding:5px 3px;background:white;font-size:13px}
.rv-steps button:hover{border-color:var(--teal)}
.ta-long-steps{max-height:208px;overflow:auto;scrollbar-gutter:stable;overscroll-behavior:contain;padding:4px;align-content:start}
.ta-long-steps button{overflow-wrap:anywhere;min-width:0}
.ta-long-steps button:focus-visible{outline-offset:-3px}
.rv-steps button[aria-current=step]{background:#e5f6f2;border-color:var(--teal);box-shadow:inset 0 0 0 1px var(--teal)}
.rv-steps b{display:block;font-size:15px}
.rv-steps span{display:block;background:#e2ebee;height:5px;border-radius:4px;margin:4px;overflow:hidden}
.rv-steps i{display:block;height:100%;background:var(--teal);border-radius:4px}
.rv-choice{margin-top:7px;font-size:13px}
.rv-layout{display:grid;gap:10px;margin-top:10px}
.rv-layout>div{padding:9px 12px;background:#f1f6f6;border-radius:10px}
.rv-layout .t-row{gap:3px 8px}
.rv-layout dl{margin:5px 0 0;font-size:13px}
.rv-layout dl div,.rv-actions{display:flex;justify-content:space-between;align-items:baseline;gap:2px 8px;flex-wrap:wrap}
.rv-layout dd{margin:0;font-weight:650}
.rv-layout .ph-link{font-size:13px;min-height:32px}
.rv-actions{margin-top:4px;border-top:1px solid #d3e0e1}
.rv-active,.rv-response{color:#00665c;font-size:13px;font-weight:650}
.rv-warn{color:#9d421b}
.rv-outcome{margin-top:10px;font-weight:600}
@container(min-width:550px){.rv-layout{grid-template-columns:1fr 1fr}}
@container(min-width:645px){.rv-steps{grid-template-columns:repeat(var(--count),minmax(0,1fr))}}
@media(max-width:525px){#ph-resilience-view{padding:12px}}
</style>
<section id="ph-resilience-view" class="t-card" aria-labelledby="ph-resilience-title" hidden>
  <div class="t-row"><h2 id="ph-resilience-title">Adım planı ve toparlanma</h2>
    <span><span class="rv-plan"></span> · <span class="rv-time"></span></span>
  </div>
  <div class="t-row rv-head"><span>Adım hedefi · <b class="rv-stride"></b></span>
    <span class="rv-tip">Bir adım seçerek o ana git.</span>
  </div>
  <div class="rv-steps" role="group" aria-label="Yürüyüş adımları"></div>
  <div class="rv-choice"></div>
  <div class="rv-layout">
    <div>
      <div class="t-row"><b>Ayak kayması</b><span class="rv-active"></span></div>
      <dl>
        <div><dt>Bu ana kadar</dt><dd class="rv-distance"></dd></div>
        <div><dt>Deney toplamı</dt><dd class="rv-total"></dd></div>
        <div><dt>Kayma süresi</dt><dd class="rv-duration"></dd></div>
      </dl>
      <div class="rv-actions"><button type="button" class="ph-link rv-first">İlk kaymaya git</button></div>
    </div>
    <div>
      <div class="t-row"><b>Dış darbe</b><span class="rv-response"></span></div>
      <dl>
        <div><dt>Yön ve itki</dt><dd class="rv-vector"></dd></div>
        <div><dt>Tepe eğim · ilk 0,5 s</dt><dd class="rv-peak"></dd></div>
        <div><dt>Algılama gecikmesi</dt><dd class="rv-delay"></dd></div>
      </dl>
      <div class="rv-actions">
        <button type="button" class="ph-link rv-impact"></button>
        <button type="button" class="ph-link rv-recovery" title="Darbe anından itibaren geçen süre. Toparlanma için açı ve hızın 100 ms boyunca sınırlar içinde kalması ve en az iki ayağın yük taşıması gerekir."></button>
      </div>
    </div>
  </div>
  <div class="rv-outcome"></div>
</section>
