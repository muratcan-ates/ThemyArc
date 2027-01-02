<style>
@media(max-width:525px){.nav{display:grid;grid-template-columns:repeat(3,1fr);gap:0}.nav button{font-size:14px;min-height:39px}}
@media(max-width:880px) and (min-width:791px){.nav button{padding-left:5px;padding-right:5px}}
.ph-launch{padding:12px 0 0;flex-wrap:wrap}.ph-launch p{font-size:15px;color:var(--muted);margin:0}
#physics{--ph-orange:#a55213;--ph-bg:#edf5f4}
#physics .t-head p{max-width:570px}
#physics .t-head .t-actions{grid-template-columns:1fr 1fr}
#physics .t-row{flex-wrap:wrap}
.ph-form{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;align-items:start}
.ph-stage{min-width:0}.ph-mode{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:11px 15px;gap:8px}.ph-mode .choice{margin:0;flex:1;max-width:480px;min-width:390px}
.ph-mode .choice button{white-space:nowrap;flex:auto;padding-inline:8px}
.ph-balance-check{font-size:15px;display:flex;align-items:center;gap:8px;cursor:pointer;margin-block:8px}
.ph-balance-check input{width:19px;height:19px;accent-color:var(--teal);margin:0}
.ph-extra{background:#f0f6f6;border-radius:10px;margin-top:8px;padding:4px 12px 10px}
.ph-extra .t-small{color:#365565}
.ph-reading{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;justify-content:space-between;padding:10px 15px;border-top:1px solid var(--line);font-size:14px;color:#375663}
.ph-reading b{font-weight:650;color:var(--ink)}
#ph-energy-view{margin-top:16px;border-top:1px solid var(--line);padding-top:14px}
.ph-budget{display:flex;height:12px;border-radius:6px;overflow:hidden;background:#cedce1;margin:10px 0}
.ph-budget i:first-child,.ph-dot.kinetic{background:#00796e}
.ph-budget i:nth-child(2),.ph-dot.lift{background:#c36b21}
.ph-dot{display:inline-block;width:10px;height:10px;margin-right:5px;border-radius:2px;background:#cedce1}
.ph-budget-key{display:flex;flex-wrap:wrap;gap:6px 20px;font-size:14px;color:#365565}
#ph-phases{font-size:14px;color:#365565;gap:8px 15px;margin-top:8px}
#ph-phases span{display:flex;align-items:center;gap:14px}
#ph-phases i{font-style:normal;display:flex;gap:6px;align-items:center}
#ph-phases i:before{content:'';width:11px;height:11px;background:#ebf1f3;border:1px solid #a7bbc4}
#ph-phases i:first-child:before{background:#d5eee7;border-color:#58aa9e}
#ph-phases i:nth-child(2):before{background:#fff0d9;border-color:#c69964}
#ph-events{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#ph-events button{font-size:13px;min-height:34px;padding:6px 10px}
#ph-feature{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap;margin-top:10px}
#ph-feature span{font-size:14px;color:#3b5966;flex:1 1 205px}
.ph-settings{padding:17px 18px}.ph-settings h2{margin-bottom:8px}
.ph-settings .t-row,.ph-settings .t-small{gap:4px}
.ph-settings .t-slider{margin:8px 0 0}.ph-settings .t-slider input{height:24px}
.ph-profile{padding:11px 13px;background:#eff6f5;border-radius:10px;font-size:14px;margin:8px 0}.ph-profile p{margin:3px 0;color:#465f6b}
.ph-link{color:#00675d;padding:4px 0;background:none;font-size:14px;font-weight:600;text-decoration:underline;text-underline-offset:3px;border:none}.ph-link:hover{color:#104337}
#physics .t-select{width:100%;margin:6px 0;padding:7px 10px}
.ph-mode .ph-link{font-size:13px}
.ph-stage .stage{height:clamp(325px,32vw,415px)}
.ph-stage .cam{z-index:1}.ph-stage .overlay{font-size:14px}
.ph-stage .slabel{display:block;max-width:52%;letter-spacing:.9px}
.ph-stage .under{gap:12px;padding:11px 16px}.ph-stage .under>.t-select{width:85px!important;margin:0!important}
.ph-stage .t-stats b{font-size:clamp(16px,1.6vw,21px)}
.ph-stage .t-stats{padding:11px 0}
#physics button:disabled{opacity:.52;cursor:default}
#ph-state{margin-bottom:0}.ph-legends{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;font-size:13px;gap:4px 12px;color:#48626e;padding:10px 0 0}.ph-legends b{color:var(--ink);font-weight:600}
.ph-chart{padding:17px 19px 15px;margin:16px 0}.ph-chart .choice{min-width:285px;margin:0;flex-wrap:wrap}.ph-chart .choice button{flex:auto;font-size:14px;padding:6px 12px;min-height:35px}
.ph-chart .choice button[aria-pressed=true]{background:#e3f4ef;color:#005d55;border-color:#7aada8}
.ph-graph{position:relative;min-width:0;height:192px;margin:10px 0 0}.ph-graph canvas{width:100%;height:100%;touch-action:pan-y;cursor:crosshair;display:block}
.ph-keys,.ph-timeline{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:14px;align-items:center;margin-top:8px}.ph-timeline button{font-size:14px;padding:7px 12px}
.ph-mark{display:inline-block;width:16px;height:3px;background:var(--teal);vertical-align:middle;margin-right:5px}
.ph-mark.saved{background:var(--ph-orange)}
.ph-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:12px 0}
.ph-metrics div{background:#f1f6f6;border-radius:11px;padding:13px 15px;min-width:0}
.ph-metrics dt{font-size:14px;color:#3b5966}.ph-metrics dd{margin:2px 0 0;font-size:clamp(19px,2.2vw,26px);font-weight:700;letter-spacing:-.55px}
.ph-metrics small{display:block;font-size:13px;letter-spacing:0;color:var(--ph-orange);font-weight:500}
.ph-results{padding:18px 20px;margin-top:16px}.ph-details{padding:14px 18px;font-size:15px;margin-bottom:20px;color:#345365}.ph-details summary{cursor:pointer;font-weight:650;color:var(--ink)}
.ph-legs{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:12px 0 0}.ph-leg{border:1px solid #d3dfdf;border-radius:9px;padding:9px 11px}.ph-leg strong{font-size:14px}.ph-leg span{font-size:13px;color:#435f6e}.ph-leg.limited{border-color:#ca7248;background:#fff4e8}.ph-leg .meter{height:6px;margin:6px 0}.ph-leg .meter i{background:var(--teal)}.ph-leg.limited .meter i{background:#b05022}
#ph-saved{font-size:14px;color:#88400d}.ph-labelling{font-size:14px;font-weight:600;color:#31566a;margin-top:12px;display:block}
@media(max-width:990px){.ph-form{grid-template-columns:minmax(0,1fr) 284px;gap:12px}.ph-settings{padding:14px}.ph-mode .choice{min-width:213px}.ph-mode .choice button{font-size:13px}.ph-legs{grid-template-columns:repeat(2,1fr)}.ph-stage .t-stats div{padding:0 8px}.ph-stage .t-stats span{font-size:12px}}
@media(max-width:790px){.ph-form{grid-template-columns:1fr}.ph-settings .ph-sliders{display:grid;grid-template-columns:1fr 1fr;gap:0 18px}.ph-stage .stage{height:clamp(282px,61vw,400px)}.ph-metrics{grid-template-columns:repeat(2,1fr);gap:8px}.ph-stage .under{padding:10px;gap:8px}.ph-stage .under .t-row{gap:3px}.ph-stage .under .t-row label{display:none}.ph-stage .under button{min-width:88px}.ph-stage .under>.t-select{width:77px!important;padding:6px!important}.ph-chart,.ph-results{padding:15px}.ph-metrics div{padding:10px}.ph-results .t-actions{width:auto}.ph-settings .t-slider span{font-size:14px}.ph-chart .choice{width:100%}.ph-chart .choice button{padding:5px}.ph-mode{padding:10px 12px}}
@media(max-width:525px){.ph-stage .slabel{font-size:11px;max-width:45%;top:16px}.ph-stage .t-stats{grid-template-columns:1fr 1fr;gap:9px}.ph-stage .t-stats div{padding:0 13px}.ph-stage .t-stats div:nth-child(3){border:0}.ph-mode .choice{max-width:100%;min-width:100%}.ph-stage .overlay{font-size:12px;gap:3px}.ph-stage .overlay span{max-width:55%}.ph-mode .ph-link{padding:0}.ph-settings .ph-sliders{gap:0 14px}.ph-legs{gap:7px}.ph-leg{padding:8px}.ph-timeline{gap:6px}.ph-timeline button{padding:6px 9px;font-size:13px}.ph-metrics dd{font-size:18px}.ph-metrics dt{font-size:13px}}
@media(max-width:365px){.ph-settings .ph-sliders{grid-template-columns:1fr}.ph-leg span{font-size:12px}.ph-stage .under{gap:5px;padding:9px 7px}.ph-stage .under>.t-select{width:69px!important}.ph-stage .under .t-row{font-size:11px}.ph-stage .under button{min-width:76px;font-size:13px}.ph-chart .choice{min-width:0}}
@media(max-width:1100px) and (min-width:791px){.ph-mode .choice{max-width:100%;min-width:100%}}
@media(max-width:610px){.ph-mode .choice{max-width:100%;min-width:100%}}
@media(max-width:448px){.ph-mode .choice{display:grid;grid-template-columns:1fr 1fr}.ph-reading{padding:8px 12px}.ph-extra .ph-sliders{grid-template-columns:1fr}.ph-reading b{white-space:nowrap}.ph-mode .choice button{white-space:normal}.ph-chart .choice:has(button[data-curve="error"]:not([hidden]),button[data-curve="energy"]:not([hidden])){display:grid;grid-template-columns:1fr 1fr}}
.ph-mode .choice{max-width:620px;min-width:min(530px,100%)}
.ph-stage:has(:is(#ph-rough,#ph-fault)[aria-pressed=true]) .slabel{max-width:38%}
#ph-rough-view{margin-top:12px;padding:14px 16px}
.ph-level{display:flex;align-items:center;gap:15px;padding:10px 14px;border-top:1px solid var(--line)}
.ph-level svg{width:80px;flex:none}
.ph-level figure{margin:0;text-align:center;line-height:1.1}.ph-level figcaption{font-size:12px;color:#415f6d;margin-top:2px}
#ph-rough-view[aria-busy=true],#ph-level[aria-busy=true]{opacity:.55}
.ph-level dl{margin:0;display:grid;grid-template-columns:repeat(4,1fr);flex:1;gap:10px}
.ph-level dt{font-size:13px;color:#415f6d}.ph-level dd{margin:1px 0 0;font-weight:650;font-size:18px}
#ph-footsteps{display:grid;grid-template-columns:1fr 1fr;gap:5px 10px;margin-top:10px}
.ph-foot{display:grid;align-items:center;grid-template-columns:46px minmax(30px,1fr) 75px;gap:7px;min-height:38px;color:var(--ink);padding:5px 10px;border-radius:8px;border:1px solid var(--line);background:white;font-size:14px;text-align:left}
.ph-foot span:last-child{text-align:right;white-space:nowrap}.ph-foot:hover{border-color:var(--teal)}
.ph-foot[aria-pressed=true]{background:#fff5e6;border-color:#c78038}
.ph-axis{position:relative;background:#e1ebee;height:7px;border-radius:5px}
.ph-axis:after{content:"";left:50%;position:absolute;top:-3px;height:13px;width:1px;background:#425866}
.ph-axis i{position:absolute;top:0;height:100%;background:#00796e;border-radius:3px}
.ph-axis i.lower{background:#476daa}
#ph-foot-detail{font-size:14px;color:#234c5b;margin:10px 0 0}
#ph-ground-key{display:inline-flex;align-items:center;gap:6px}
#ph-ground-key i{width:56px;height:8px;border-radius:4px;background:linear-gradient(90deg,#112d48,#268586,#61d8c2)}
#ph-compare-adapt{display:block}.ph-extra input[type=range]:disabled{opacity:.45}
@media(max-width:1100px) and (min-width:791px), (max-width:650px){.ph-mode .choice{min-width:100%;max-width:100%}}
@media(max-width:940px) and (min-width:791px), (max-width:585px){.ph-level dl{grid-template-columns:1fr 1fr}.ph-level dd{font-size:16px}.ph-foot{padding:5px;grid-template-columns:40px minmax(24px,1fr) 67px;gap:4px;font-size:13px}}
@media(max-width:525px){.ph-mode .choice{display:grid;grid-template-columns:repeat(6,1fr)}.ph-mode .choice button{grid-column:span 2;padding:5px 3px}.ph-level{padding:10px;gap:10px}.ph-level svg{width:62px}.ph-level dt{font-size:12px}.ph-level dd{font-size:15px}.ph-stage:has(:is(#ph-rough,#ph-fault)[aria-pressed=true]) .slabel{font-size:10px;max-width:32%;left:11px}.ph-stage .cam{gap:3px;right:8px}.ph-stage .cam button{padding:5px 7px}#ph-rough-view{padding:12px}#ph-footsteps{gap:6px}.ph-foot{grid-template-columns:auto 1fr;padding:6px}.ph-axis{grid-column:1/-1;grid-row:2}.ph-chart .choice:has(button[data-curve="tilt"]:not([hidden])){display:grid;grid-template-columns:1fr 1fr}}
.ph-leg.offline,.ph-foot.offline{background:#fff2ef;border-color:#cb7868;color:#952f21}
.ph-leg.offline span{color:#952f21}.ph-foot.offline .ph-axis{visibility:hidden}
#ph-fault-options{background:#fff5ed;border:1px solid #f1d5bd}
#ph-fault-options .ph-labelling{margin-top:6px}
#ph-fault-view[aria-busy=true]{opacity:.5}
#ph-break{color:#963322;border-color:#dba094}
#routeNow,#contactNow,#adaptiveNow,#tractionNow,#resilienceNow,#feedbackNow,#driveNow,#tripodNow,#roughNow{margin-inline-end:10px}
#routeNow{font-weight:750}
#ph-trial{background:#eff8f5;border:1px solid #bbdbcf}
#ph-trial .ph-link{display:block;margin:6px 0}
#ph-trial .ph-labelling{margin:8px 0 2px}
#ph-trial .t-small{margin:7px 0}
#ph-trial input[type=checkbox]{flex:none}
#ph-trial-settings{border-top:1px solid #c2dfd5}
#ph-feedback-settings{border-block:1px solid #bfd7da;padding:4px 0 10px}
#ph-feedback-settings .t-small{color:#365565}
#ph-selection{border-left:3px solid #00796e;padding-left:8px}
#ph-motor-settings{margin-top:12px;background:#eef6f7;border:1px solid #cee1e3;border-radius:10px;padding:0 12px 10px}
#ph-motor-settings .ph-link{display:block;margin-top:7px}
#ph-motor-settings p{margin:6px 0}
#ph-motor-settings input[type=checkbox]{flex:none}
#ph-tripod{border-top:1px solid #e8cbaf;padding-top:4px;margin-top:8px}
#ph-tripod .ph-link{display:block}
#ph-tripod input{flex:none}
#ph-shift-result{margin-block:6px;color:#294659}
@media(max-width:865px) and (min-width:791px), (max-width:560px){.ph-mode .choice{display:grid;grid-template-columns:repeat(3,1fr)}.ph-mode .choice button{grid-column:span 1;padding:6px 3px;white-space:normal}}
</style>
<div class="t-row t-head"><div><h1>Hareket ve zemin kuvvetleri</h1><p>Engebede ayakları izle, bir bacağı devre dışı bırak veya sıçrama yüklerini ölç.</p></div>
<div class="t-actions"><button class="t-btn" id="ph-reset">Sıfırla</button><button class="t-btn" id="ph-csv">Fizik CSV’si ↓</button></div></div>
<div class="ph-form">
<div class="ph-stage">
<div class="t-card studio">
<div class="ph-mode"><div class="choice" role="group" aria-label="Fizik deneyi"><button id="ph-walk" aria-pressed="true">Yürüyüş</button><button id="ph-balance" aria-pressed="false">Eğim</button><button id="ph-rough" aria-pressed="false">Engebe</button><button id="ph-fault" aria-pressed="false">Arıza</button><button id="ph-push" aria-pressed="false">Bacak itişi</button><button id="ph-land" aria-pressed="false">İdeal kalkış</button></div>
<button class="ph-link" id="ph-model">3B modeli değiştir</button></div>
<div class="stage">
<canvas aria-hidden="true" id="ph-floor"></canvas><canvas id="ph-robot" aria-label="Fizik deneyi. Sürükleyerek veya ok tuşlarıyla bakış açısını değiştir." tabindex="0"></canvas>
<div class="slabel" id="ph-label"></div><div class="cam"><button id="ph-iso">3B</button><button id="ph-side">Yan</button><button id="ph-front" hidden>Ön</button><button id="ph-top">Üst</button></div>
<div class="overlay"><span id="ph-status"></span><strong id="ph-contact"></strong></div>
</div>
<div class="under"><button class="t-btn t-primary" id="ph-play">Oynat</button>
<div><div class="t-row"><label for="ph-time">Deney süresi</label><span id="ph-now"></span></div>
<input id="ph-time" type="range" min="0" max="1000" step="any" value="0" aria-label="Deney süresi"></div>
<select id="ph-speed" aria-label="Oynatma hızı" class="t-select"><option value=".1">0,1×</option><option value=".25">0,25×</option><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></div>
<div class="t-stats">
<div><span>Yatay konum</span><b id="ph-x">—</b></div><div><span id="ph-height-title">Kalça yüksekliği</span><b id="ph-y">—</b></div><div><span>Dikey kuvvet</span><b id="ph-f">—</b></div><div><span>En yüksek tork</span><b id="ph-tau">—</b></div></div>
<div id="ph-angles" class="ph-reading" hidden><span>Zemin <b id="ph-terrain"></b></span><span>Gövde <b id="ph-body"></b></span><span>Sapma <b id="ph-error"></b></span></div>
<div id="ph-level" class="ph-level" hidden>
<figure><svg viewBox="-48 -48 96 96" role="img" aria-label="Gövde eğilmesi" id="ph-dial">
<circle r="44" fill="#e7f5f2" stroke="#9bbdb7"/><circle r="22" fill="none" stroke="#a7c8c1" stroke-dasharray="3 2"/>
<path d="M0 -44V44M-44 0H44" stroke="#89aba6" fill="none"/><path id="ph-needle" d="M0 0" stroke="#00796e" stroke-width="2"/>
<circle id="ph-dot" r="5" fill="#006258" stroke="white" stroke-width="1.5"/>
</svg><figcaption>Dış halka <b id="ph-dial-limit"></b></figcaption></figure>
<dl><div><dt>Ön / arka</dt><dd id="ph-pitch"></dd></div><div><dt>Sağ / sol</dt><dd id="ph-roll"></dd></div><div><dt>Toplam eğilme</dt><dd id="ph-tilt"></dd></div><div><dt>Yanal konum</dt><dd id="ph-z"></dd></div></dl></div>
<div id="ph-velocity" class="ph-reading" hidden><span>Yatay hız <b id="ph-vx"></b></span><span>Dikey hız <b id="ph-vy"></b></span><span>Hareket enerjisi <b id="ph-kinetic"></b></span></div>
</div>
<div id="ph-feature" hidden><span id="ph-hint"></span><div id="ph-events">
<button class="t-btn" id="ph-deviation" hidden>En büyük sapma</button>
<button class="t-btn" id="ph-break" hidden>Arıza anı</button>
<button class="t-btn" id="ph-detect" hidden>Algılama</button>
<button class="t-btn" id="ph-power-peak" hidden>En yüksek güç</button>
<button class="t-btn" id="ph-steady" hidden>Geçiş sonu</button>
<button class="t-btn" id="ph-swing" hidden>İlk adım</button>
<button class="t-btn" id="ph-most-tilt" hidden>En büyük eğilme</button>
<button class="t-btn" id="ph-thrust" hidden>İtiş başlangıcı</button>
<button class="t-btn" id="ph-takeoff" hidden>Kalkış</button>
<button class="t-btn" id="ph-impact" hidden>İlk temas</button></div></div>
<div class="ph-legends"><span><b>↑</b> Zemin tepkisi · kırmızı ayak tork sınırında</span><span id="ph-trial-key" hidden>Mor ok darbe yönünü, çift halka kayan ayağı gösterir</span><span id="ph-ground-key" hidden>Alçak <i></i> Yüksek</span><span>Yatay ızgara 40 mm</span></div>
<p class="t-note" role="status" id="ph-state"></p>
@@CLEARANCEPANEL@@
@@PREDICTIVEPANEL@@
@@ENDURANCEPANEL@@
@@POWERPANEL@@
@@ROUTEPANEL@@
@@CONTACT@@
@@TRACTION@@
@@RESILIENCE@@
@@FEEDBACK@@
<section id="ph-drive-view" class="t-card" hidden></section>
<section id="ph-shift-view" class="t-card" hidden></section>
<section class="t-card" id="ph-rough-view" hidden>
<div class="t-row"><h2>Ayak yüksekliği ayarı</h2><span class="t-small" id="ph-foot-time"></span></div>
<p class="t-small">Her çubuk o ayağın normal adımına eklenen düzeltmeyi gösterir. Artı yukarı, eksi aşağı demek. Bir ayak seçerek grafikte izle.</p>
<div id="ph-footsteps" role="group" aria-label="İzlenecek ayak"></div>
<p id="ph-foot-detail"></p>
</section>
</div>
<aside class="t-card ph-settings">
<h2>Deney ayarları</h2>
<div class="ph-profile"><strong id="ph-profile"></strong><p id="ph-params"></p></div>
<label for="ph-preset" class="ph-labelling">Deney koşulu</label>
<select class="t-select" id="ph-preset"><option value="default">Başlangıç</option><option value="free">Sürtünmesiz</option><option value="ice">Düşük sürtünme</option><option value="weak">Düşük tork sınırı</option><option value="soft">Yumuşak temas</option><option value="moon">Düşük yer çekimi</option><option value="custom" disabled>Özel ayarlar</option></select>
<div id="ph-trial" class="ph-extra" hidden>
<label class="ph-balance-check"><input id="ph-resilience" type="checkbox">Darbe ve kayma deneyi</label>
<div id="ph-trial-settings" hidden>
<div id="ph-route-controls" hidden>
<label class="ph-labelling" for="ph-route">Engel parkuru</label>
<select id="ph-route" class="t-select">
<option value="">Kapalı</option><option value="clear">Açık yol</option>
<option value="post">Tek engel</option><option value="pair">İki engel</option>
<option value="wall">Kapalı geçit</option><option value="custom">Engeli konumlandır</option>
</select>
<div id="ph-route-settings" hidden>
<div id="ph-route-custom" hidden></div>
<p class="t-small">Turuncu halkalar ayak merkezinin girmemesi gereken bölgeleri gösterir. Robot her kalkışta 72 mm ileriye bakar.</p>
<label class="ph-balance-check"><input type="checkbox" id="ph-avoid">Engelden kaçın</label>
<button type="button" class="ph-link" id="ph-compare-avoid"></button>
<label class="ph-balance-check"><input type="checkbox" id="ph-power">Sürüş önceliği ve batarya</label>
<div id="ph-power-settings" hidden>
<label for="ph-priority" class="ph-labelling">Sürüş önceliği</label>
<select class="t-select" id="ph-priority">
<option value="auto">Otomatik</option><option value="pace">Hız</option>
<option value="balance">Denge</option><option value="economy">Enerji</option>
</select>
<p class="t-small" id="ph-policy-hint"></p>
<label class="ph-balance-check"><input type="checkbox" id="ph-tracking">Ayak yay çizerken diz frenlemesini uyarla</label>
<button id="ph-compare-tracking" type="button" class="ph-link"></button>
<label class="t-slider" for="ph-charge"><span class="t-row">Başlangıç şarjı <output id="ph-charge-value" for="ph-charge"></output></span>
<input type="range" min="0" max="100" step="0.01" id="ph-charge"></label>
<label class="t-slider" for="ph-startTemp"><span class="t-row">İlk motor sıcaklığı <output id="ph-startTemp-value" for="ph-startTemp"></output></span>
<input type="range" min="15" max="80" step="1" id="ph-startTemp"></label>
<div class="pw-presets" role="group" aria-label="Şarj ve motor sıcaklığı senaryoları">
<button type="button" data-power-case="normal">Normal</button>
<button type="button" data-power-case="low">Şarj eşiği</button>
<button type="button" data-power-case="warm">Sıcak motor</button>
<button type="button" data-power-case="empty">Son 18 J</button>
</div>
<p class="t-small">10 Wh örnek batarya · Ortam 25 °C. Sensörlerin ve bilgisayarın tüketimi hesaba katılmaz.</p>
<label class="ph-balance-check"><input type="checkbox" id="ph-endurance">Tork ve menzil deneyi</label>
<div id="ph-endurance-settings" hidden>
<label class="ph-labelling" for="ph-horizon">Geçişten sonraki yürüyüş</label>
<select class="t-select" id="ph-horizon"><option value="3">3 çevrim</option><option value="6">6 çevrim</option><option value="12">12 çevrim</option><option value="15">15 çevrim</option><option value="30">30 çevrim</option></select>
<label class="ph-balance-check"><input type="checkbox" id="ph-thermal">Motor ısındıkça torku sınırla</label>
<label class="ph-balance-check"><input type="checkbox" id="ph-sag">Yük altında gerilimi hesapla</label>
<label class="t-slider" for="ph-resistanceOhm"><span class="t-row">İç direnç <output id="ph-resistanceOhm-value" for="ph-resistanceOhm"></output></span>
<input type="range" id="ph-resistanceOhm" min="0" max="1" step="0.05"></label>
<p class="t-small" id="ph-cell-note"></p>
<label class="ph-balance-check"><input type="checkbox" id="ph-predictive">Öngörülü denge ve dinamik ağırlık kaydırma</label>
<p class="t-small" id="ph-predictive-note"></p>
<label class="ph-balance-check"><input type="checkbox" id="ph-clearance">Araziye uyarlanan salınım ve adım planlama</label>
<p class="t-small" id="ph-clearance-note"></p>
<label class="ph-balance-check"><input type="checkbox" id="ph-replan">Yüksek engelde destek aktarımı ve yeniden planlama</label>
<p class="t-small" id="ph-replan-note"></p>
<label class="ph-balance-check"><input type="checkbox" id="ph-terrainPlan">Araziye göre dengeli ayak yerleşimi</label>
<p class="t-small" id="ph-terrainPlan-note"></p>
<label class="ph-balance-check"><input type="checkbox" id="ph-stabilityPlan">Yüksek zeminde iniş/kalkış dengelemesi</label>
<p class="t-small" id="ph-stabilityPlan-note"></p>
<label class="ph-balance-check"><input type="checkbox" id="ph-mobilityPlan">Ölçülen ilerlemeye göre hareket uyarlaması</label>
<p class="t-small" id="ph-mobilityPlan-note"></p>
<label class="ph-balance-check"><input type="checkbox" id="ph-traversePlan">Tümsek geçişi ve ağırlık aktarımı</label>
<p class="t-small" id="ph-traversePlan-note"></p>
</div>
</div>
<div id="ph-legacy-economy">
<label class="ph-balance-check"><input type="checkbox" id="ph-economy">Adımı enerjiye göre seç</label>
<button type="button" class="ph-link" id="ph-compare-economy"></button>
</div>
</div>
</div>
<p class="t-small" id="ph-route-warning" hidden>Parkur devre dışı. Geri açmak için yük aktarımını, değişen tutunmaya uyumu, bağımsız ölçümü ve her adımda seçimi etkinleştir.</p>
<label class="ph-balance-check"><input id="ph-traction" type="checkbox">Yük aktarımını denetle</label>
<p class="t-small">Düşük sürtünmede ayak konumları değişir. İleri salınım için ayağın en az 0,2 mm yükselmesi, yükünün sıfırlanması ve iki sağlam ayağın ayrı ayrı en az 0,5 N taşıması gerekir.</p>
<button type="button" class="ph-link" id="ph-compare-traction">Yük denetimini karşılaştır</button>
<div id="ph-adaptive-settings">
<label class="ph-balance-check"><input id="ph-adaptive" type="checkbox">Değişen tutunmaya uyum</label>
<p class="t-small">Sürtünmeyi yeniden ölç, adımı ayarla ve yavaşlayan eklem hedefini daha erken frenle.</p>
<button type="button" class="ph-link" id="ph-compare-adaptive">v0.11 ile karşılaştır</button>
<div id="ph-local-settings" hidden>
<label class="ph-balance-check"><input id="ph-localControl" type="checkbox">Her ayağı ayrı ölç ve motorları uyarla</label>
<button type="button" class="ph-link" id="ph-compare-local">v0.12 ile karşılaştır</button>
<label class="ph-balance-check"><input id="ph-independent" type="checkbox">Ayaklara farklı sürtünme uygula</label>
<div id="ph-coefficients" hidden></div>
<label class="ph-labelling" for="ph-dropLeg">Aniden alçalan yüzey</label>
<select id="ph-dropLeg" class="t-select"></select>
<label class="t-slider" for="ph-dropMM"><span class="t-row">Düşüş <output id="ph-drop-value" for="ph-dropMM"></output></span>
<input type="range" min="0" max="25" step="1" id="ph-dropMM"></label>
<label class="t-slider" for="ph-dropPct"><span class="t-row">İlk çevrimde an <output id="ph-drop-time" for="ph-dropPct"></output></span>
<input type="range" min="1" max="99" step="1" id="ph-dropPct"></label>
<p class="t-small" id="ph-drop-note"></p>
<div id="ph-rescue-settings">
<label class="ph-balance-check"><input id="ph-autoRescue" type="checkbox">Otomatik kurtarma adımı</label>
<button type="button" class="ph-link" id="ph-compare-rescue">Kurtarma kapalıyken dene</button>
</div>
</div>
</div>
<label class="ph-labelling" for="ph-patch">Yürüyüş sırasında sürtünme</label>
<select class="t-select" id="ph-patch"><option value="">Sabit</option><option value="0.25">İkinci yüzey · μ 0,25</option><option value="0.65">İkinci yüzey · μ 0,65</option></select>
<div id="ph-patch-foot" hidden><label class="ph-labelling" for="ph-surfaceLeg">İkinci yüzeyi uygulayacağın ayak</label>
<select id="ph-surfaceLeg" class="t-select"></select></div>
<p id="ph-patch-note" class="t-small"></p>
<label class="ph-balance-check"><input id="ph-online" type="checkbox">Her adımda yeniden seç</label>
<p class="t-small" id="ph-online-note"></p>
<button type="button" class="ph-link" id="ph-compare-online">Sabit adımla karşılaştır</button>
<label class="ph-labelling" for="ph-axis">Darbe ekseni</label>
<select class="t-select" id="ph-axis"><option value="x">İleri (+) / Geri (−)</option><option value="z">Sağa (+) / Sola (−)</option></select>
<div id="ph-trial-controls"></div>
<p id="ph-impact-note" class="t-small"></p>
<label class="ph-balance-check"><input id="ph-reflex" type="checkbox">IMU uyarısında ek sönüm</label>
<button type="button" class="ph-link" id="ph-compare-reflex">Ek sönümü karşılaştır</button>
<button type="button" class="ph-link" id="ph-slippery">Kaygan zemini dene</button>
</div>
</div>
<div id="ph-motor-settings" hidden>
<label class="ph-balance-check"><input id="ph-drive" type="checkbox">Servo sınırları ve gecikme</label>
<div id="ph-motor-detail" hidden>
<p class="t-small">Hız ve ivme her eklem için ayrı sınırlanır. Arıza yükü hemen keser. Yeni plan, sinyal gelince başlar.</p>
<label class="ph-balance-check"><input id="ph-paced" type="checkbox">Adımları servoya uyarla</label>
<div id="ph-feedback-settings" hidden>
<label class="ph-balance-check"><input id="ph-imu" type="checkbox">Sanal IMU · 200 Hz</label>
<div id="ph-sensor-settings" hidden>
<div id="ph-feedback-switch"></div>
<div id="ph-noise-controls"></div>
<p class="t-small">Aynı tohumla aynı sensör gürültüsü üretilir. Çarpan sıfırken gürültü ve sabit sapma kapanır.</p>
</div>
<label class="ph-balance-check"><input id="ph-autoStride" type="checkbox">Adımı araziye göre seç</label>
<div id="ph-auto-controls" hidden></div>
<div id="ph-stride-controls"></div>
<p class="t-small" id="ph-selection" hidden></p>
<button class="ph-link" type="button" id="ph-compare-stride">Otomatik adımı karşılaştır</button>
</div>
<p class="t-small" id="ph-motor-profile"></p>
<button class="ph-link" type="button" id="ph-compare-paced">Adım planını karşılaştır</button>
<div id="ph-motor-controls"></div>
<p class="t-small">Tüketim, varsayımsal bir motorun tahminidir. Gerçek batarya ölçümü içermez.</p>
</div>
</div>
<div id="ph-fault-options" class="ph-extra" hidden>
<label for="ph-failed-leg" class="ph-labelling">Devre dışı kalacak bacak</label>
<select class="t-select" id="ph-failed-leg"></select>
<label class="t-slider" for="ph-fault-at"><span class="t-row"><span>İlk çevrimde arıza</span><output for="ph-fault-at" id="ph-fault-when"></output></span>
<input type="range" id="ph-fault-at" min="0" max="80" step="5" value="25"></label>
<label class="ph-balance-check"><input type="checkbox" id="ph-recover" checked>Adımları yeniden planla</label>
<p class="t-small" id="ph-recovery-note"></p>
<button type="button" class="ph-link" id="ph-compare-recovery">İki yürüyüşü karşılaştır</button>
<div id="ph-tripod" hidden>
<label class="ph-balance-check"><input type="checkbox" id="ph-shift" checked>Ağırlık merkezini kaydır</label>
<p class="t-small" id="ph-shift-note">Gövde, kalkacak ayağın yükünü diğer iki ayağa aktaracak şekilde hareket eder.</p>
<button type="button" class="ph-link" id="ph-compare-shift">Kaydırma etkisini karşılaştır</button>
<div id="ph-short-walk">
<label class="ph-labelling" for="ph-cycles">Geçişten sonraki yürüyüş</label>
<select class="t-select" id="ph-cycles"><option value="1">1 çevrim</option><option value="2">2 çevrim</option><option value="3">3 çevrim</option></select>
</div>
</div>
</div>
<div id="ph-grade" class="ph-extra" hidden><div id="ph-slope-controls"></div>
<div id="ph-terrain-options" hidden>
<label class="ph-labelling" for="ph-surface">Arazi tipi</label>
<select id="ph-surface" class="t-select"><option value="ripples">Dalgalı zemin</option><option value="ridge">Enine tümsek</option><option value="cross">Çapraz sırt</option><option value="flat">Düz zemin</option></select>
<div id="ph-roughness-controls"></div>
<label class="ph-balance-check"><input type="checkbox" id="ph-adapt" checked>Ayakları zemine uyarla</label>
</div>
<button type="button" id="ph-compare-adapt" class="ph-link" hidden>Ayak uyumunu karşılaştır</button>
<div id="ph-grade-switch"><div id="ph-balance-group">
<label class="ph-balance-check"><input type="checkbox" id="ph-stabilize" checked><span id="ph-stabilize-label">Gövdeyi dengele</span></label>
<p class="t-small" id="ph-goal"></p>
<button type="button" id="ph-compare" class="ph-link">Dengelemeyi karşılaştır</button>
</div></div>
<p class="t-small">Karşılaştırma mevcut sonucu saklar ve seçtiğin ayarı tersine çevirir.</p></div>
<div id="ph-nitro" class="ph-extra" hidden><div id="ph-energy-controls" class="ph-sliders"></div>
<div id="ph-compression-controls" hidden></div>
<button id="ph-import" class="ph-link">Nitro’dan kısa salımı al</button>
<p class="t-small" id="ph-source"></p></div>
<div id="ph-controls" class="ph-sliders"></div>
<p class="t-small">Yay ve sönüm değerleri ayak başına, tork sınırı eklem başına uygulanır.</p>
</aside>
</div>
<section id="ph-fault-view" class="t-card" hidden></section>
<section class="t-card ph-results"><div class="t-row"><h2 id="ph-summary-title">Deney özeti</h2><div class="t-actions"><button class="t-btn" id="ph-pin">Referans al</button><button class="t-btn" id="ph-clear" hidden>Kaldır</button></div></div>
<p class="t-small" id="ph-saved">Bu sonucu referans alıp tek bir ayarı değiştirerek etkisini görebilirsin.</p>
<dl class="ph-metrics" id="ph-metrics"></dl>
<p class="t-small" id="ph-shift-result" hidden></p>
<p class="t-note" id="ph-gain" hidden></p>
<div id="ph-energy-view" hidden>
<div class="t-row"><h2>İtiş enerjisi nereye gitti?</h2><strong id="ph-budget-total"></strong></div>
<div class="ph-budget" aria-hidden="true"><i id="ph-kinetic-bar"></i><i id="ph-lift-bar"></i></div>
<div class="ph-budget-key"><span><i class="ph-dot kinetic"></i>Kalkış <b id="ph-energy-out"></b></span><span><i class="ph-dot lift"></i>Yükselme <b id="ph-energy-lift"></b></span><span><i class="ph-dot"></i>Kullanılmayan <b id="ph-energy-left"></b></span></div>
<p class="t-small" id="ph-comparison"></p></div>
<p id="ph-times" class="t-small"></p></section>
<section class="t-card ph-chart"><div class="t-row"><h2>Zaman grafiği</h2>
<div class="choice" role="group" aria-label="Grafikte gösterilecek büyüklük"><button data-curve="fy" aria-pressed="true">Kuvvet</button><button data-curve="peak">Tork</button><button data-curve="y">Yükseklik</button><button data-curve="error" hidden>Sapma</button><button data-curve="energy" hidden>Enerji</button><button data-curve="tilt" hidden>Eğilme</button><button data-curve="pitch" hidden>Ön / arka</button><button data-curve="roll" hidden>Sağ / sol</button><button data-curve="z" hidden>Yanal konum</button><button data-curve="adjustment" hidden>Ayak ayarı</button></div></div>
<div class="ph-keys"><span><i class="ph-mark"></i><span id="ph-key"></span></span><span id="ph-key-old" hidden><i class="ph-mark saved"></i>Referans</span></div>
<div class="ph-graph"><canvas id="ph-plot" role="img" aria-label="Deney grafiği"></canvas></div>
<div id="ph-phases" class="t-row" hidden><span aria-label="Etkin deneyin evreleri"><i>İtiş</i><i>Uçuş</i><i>İniş</i></span>
<button type="button" class="ph-link" id="ph-window" aria-pressed="false">İtiş ve ilk temasa yakınlaş</button></div>
<div class="ph-timeline"><button class="t-btn" id="ph-start">Başa dön</button><button class="t-btn" id="ph-peak">En yüksek kuvvet</button><button class="t-btn" id="ph-torque-peak">En yüksek tork</button><button class="t-btn" id="ph-end">Son an</button></div>
<p class="t-small">Grafikte bir ana dokunarak 3B görünümü ve aşağıdaki ayak yüklerini o ana getir. Klavyeyle incelemek için zaman çubuğunu kullan.</p>
<div class="t-divider"></div>
<div class="t-row"><h2>Ayaklara düşen yük</h2><span class="t-small" id="ph-at"></span></div>
<div class="ph-legs" id="ph-legs"></div>
<p class="t-small">Her ayak için dikey kuvveti ve en yüksek mutlak eklem torkunu gösteriyoruz. Çubuk, bu torkun ayarlanan sınıra oranıdır. Okların ölçeği her deneyde yeniden ayarlanır.</p>
</section>
<details class="t-card ph-details"><summary>Model nasıl çalışıyor ve nerede sınırlı?</summary>
<p><b>Üç ayaklı yürüyüş.</b> ARC-4’te arızadan sonra gövde alçalır. Adım sırasına göre sağlam ayakların ileri ve yanal hedefleri değişir. Zeminin tepkisi gövdeyi ve onunla birlikte ağırlık merkezini hareket ettirir. Sarı işaret gövdenin merkezidir. Üç ayak yük taşırken yeşil üçgen desteği gösterir. İki ayakla destek bir çizgiye iner. Tek bir karedeki kenar payı yürüyüşün süreceğini garanti etmez. Karşılaştırmada adım ve alçalma korunur, yalnız yatay kaydırma değişir.</p>
<p>Gövde ileri ve yukarı hareket eder. Bacak konumlarını ters kinematik belirler. Eklemlerin kendi kütlesi hesaba katılmaz. Eğim deneyinde gövde öne ve arkaya dönebilir.</p>
<p><b>Engebe.</b> Her ayak planlanan adımın altındaki yüksekliği ayrı okur. Gövde yana da hareket eder ve sağa veya sola yatabilir. İleri yön sabittir. Dengeleyici, ayağın taşıdığı yükü değiştirerek gövdeyi yatay tutmaya çalışır. Gösterge merkezdeyken gövde yataydır. Nokta yukarı çıktığında burun yükselir, sağa gittiğinde sağ taraf alçalır. Yanal konum sağa doğru pozitiftir.</p>
<p><b>Arıza.</b> Kırmızı çarpı, yük taşımayı bırakan bacağın gövde bağlantısını gösterir. Ayak o andan itibaren kuvvet ve tork üretmez. Sürüklenme ve eklem kilitlenmesi modellenmez. Yeni plan kalan ayakları yarım çevrimde sıraya sokar. Ardından ARC-4 için seçtiğin 1–3 çevrim, diğer modellerde bir çevrim daha izlenir. Eski sırayı koruduğunda da süre aynıdır. En büyük eğilme, geçiş dahil arıza sonrasındaki tepedir. Kuvvet ve tork düğmeleri deneyin tümünü tarar.</p>
<p><b>Üç ayakla yürüyüş.</b> ARC-4 gövdesinin merkezi ağırlık merkezi kabul edilir. Ayak hedefleri öne ve yana kayar, gövde temas kuvvetleriyle hareket eder. Bir adım sayılması için yük taşıyan ayak zeminden en az 1 mm ayrılmalı ve sıradaki adım başlamadan yeniden yük almalıdır.</p>
<p><b>IMU ve denge.</b> İvmeölçer yerçekimi yönünü ölçer. Model öteleme ivmesini içermez. Jiroskopla birleştirilen ölçümler her 5 ms’de yenilenir. Geri besleme açı ve dönüş hızına göre yükü basan ayaklar arasında paylaştırır. IMU kapalıyken eski dengeleyici gerçek açıları kullanır.</p>
<p><b>Otomatik adım.</b> İlk hareketten önce dört ayağın olası izlerinde eğim ve yükseklik farkı taranır. Her adımda seçim açıksa geçişten sonra üç sağlam ayak izi her kalkışta yeniden taranır. Yeni hedef sadece kalkan ayağa uygulanır.</p>
<p><b>Darbe ve kayma.</b> Darbe gövde merkezinin 20 mm üstüne uygulanır. IMU uyarısı ek sönümü 200 ms etkinleştirir. Toparlanma için en az iki ayak yükteyken tahmini eğim en fazla 1°, açısal hız en fazla 0,25 rad/s olmalı ve bu durum 100 ms sürmeli. Bir ayak 0,5 N veya daha fazla yükte en az 50 ms boyunca 30 mm/s veya üzerinde kayarsa olay sayılır. Mesafe doğrulama anından itibaren toplanır.</p>
<p><b>Servo ve enerji.</b> Servo seçeneği açıkken ayaklar gerçekleşen eklem açılarından çizilir. Gecikme yalnızca arıza bildirimine uygulanır. Pozitif iş için %75 verim, motor başına 0,12 W boşta tüketim ve torkun karesiyle orantılı ısı kaybı kabul edilir. Frenleme enerjisi geri kazanılmaz. Kapalıyken hedefler anında izlenir ve tüketim hesaplanmaz.</p>
<p><b>Yürüyüş ve eğim.</b> Ayaklar programlanan yolu izler. Zemine gömülme ve ayak hızı tepki kuvvetini belirler. Eğimde sapma, gövde açısı ile zemin açısının farkıdır. Dengeleme ayakların taşıdığı yükü değiştirir. Yandan görünümde bu dönüşü izleyebilirsin.</p>
<p><b>Bacak itişi.</b> Deney sıkışmış bacaklarla başlar. Ayaklar yerde sabit kalırken gövde yükselir. Enerjinin bir kısmı bu yükselmeye gider. Tork, sürtünme ve erişim sınırları kalkış hızını ve açısını etkiler. Menzil havadaki yatay mesafedir.</p>
<p><b>İdeal kalkış.</b> Verilen enerjinin tamamı kalkış anındaki hareket enerjisidir. Her iki sıçramada da hava direnci yoktur. İnişte ayaklar birlikte basar ve bacaklar düşey yönde sıkışır.</p>
<p>Temas kuvvetleri sürtünme ve eklem momenti ile sınırlıdır. Motor hızı, akımı ve ısınması modellenmez. Gösterilen yükler simülasyona aittir. Deney fiziksel kullanım için uygunluk değerlendirmesi yapmaz.</p>
<p><a href="https://modernrobotics.northwestern.edu/nu-gm-book-resource/5-2-statics-of-open-chains/" target="_blank" rel="noopener">Eklem momentleri</a> · <a href="https://drake.mit.edu/doxygen_cxx/group__friction__model.html" target="_blank" rel="noopener">Sürtünme modeli</a></p>
</details>
