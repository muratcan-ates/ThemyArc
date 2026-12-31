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
</style>
<div class="t-row t-head"><div><h1>Hareket ve zemin kuvvetleri</h1><p>Yokuşta gövde dengesini, sıçramada ise itiş ve iniş yüklerini incele.</p></div>
<div class="t-actions"><button class="t-btn" id="ph-reset">Sıfırla</button><button class="t-btn" id="ph-csv">Fizik CSV’si ↓</button></div></div>
<div class="ph-form">
<div class="ph-stage">
<div class="t-card studio">
<div class="ph-mode"><div class="choice" role="group" aria-label="Fizik deneyi"><button id="ph-walk" aria-pressed="true">Yürüyüş</button><button id="ph-balance" aria-pressed="false">Eğim</button><button id="ph-push" aria-pressed="false">Bacak itişi</button><button id="ph-land" aria-pressed="false">İdeal kalkış</button></div>
<button class="ph-link" id="ph-model">3B modeli değiştir</button></div>
<div class="stage">
<canvas aria-hidden="true" id="ph-floor"></canvas><canvas id="ph-robot" aria-label="Fizik deneyi. Sürükleyerek veya ok tuşlarıyla bakış açısını değiştir." tabindex="0"></canvas>
<div class="slabel" id="ph-label"></div><div class="cam"><button id="ph-iso">3B</button><button id="ph-side">Yan</button><button id="ph-top">Üst</button></div>
<div class="overlay"><span id="ph-status"></span><strong id="ph-contact"></strong></div>
</div>
<div class="under"><button class="t-btn t-primary" id="ph-play">Oynat</button>
<div><div class="t-row"><label for="ph-time">Deney süresi</label><span id="ph-now"></span></div>
<input id="ph-time" type="range" min="0" max="1000" step="any" value="0" aria-label="Deney süresi"></div>
<select id="ph-speed" aria-label="Oynatma hızı" class="t-select"><option value=".1">0,1×</option><option value=".25">0,25×</option><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></div>
<div class="t-stats">
<div><span>Yatay konum</span><b id="ph-x">—</b></div><div><span id="ph-height-title">Kalça yüksekliği</span><b id="ph-y">—</b></div><div><span>Dikey kuvvet</span><b id="ph-f">—</b></div><div><span>En yüksek tork</span><b id="ph-tau">—</b></div></div>
<div id="ph-angles" class="ph-reading" hidden><span>Zemin <b id="ph-terrain"></b></span><span>Gövde <b id="ph-body"></b></span><span>Sapma <b id="ph-error"></b></span></div>
<div id="ph-velocity" class="ph-reading" hidden><span>Yatay hız <b id="ph-vx"></b></span><span>Dikey hız <b id="ph-vy"></b></span><span>Hareket enerjisi <b id="ph-kinetic"></b></span></div>
</div>
<div id="ph-feature" hidden><span id="ph-hint"></span><div id="ph-events">
<button class="t-btn" id="ph-deviation" hidden>En büyük sapma</button>
<button class="t-btn" id="ph-thrust" hidden>İtiş başlangıcı</button>
<button class="t-btn" id="ph-takeoff" hidden>Kalkış</button>
<button class="t-btn" id="ph-impact" hidden>İlk temas</button></div></div>
<div class="ph-legends"><span><b>↑</b> Zemin tepkisi · kırmızı ayak tork sınırında</span><span>Yatay ızgara 40 mm</span></div>
<p class="t-note" role="status" id="ph-state"></p>
</div>
<aside class="t-card ph-settings">
<h2>Deney ayarları</h2>
<div class="ph-profile"><strong id="ph-profile"></strong><p id="ph-params"></p></div>
<label for="ph-preset" class="ph-labelling">Deney koşulu</label>
<select class="t-select" id="ph-preset"><option value="default">Başlangıç</option><option value="free">Sürtünmesiz</option><option value="ice">Düşük sürtünme</option><option value="weak">Düşük tork sınırı</option><option value="soft">Yumuşak temas</option><option value="moon">Düşük yer çekimi</option><option value="custom" disabled>Özel ayarlar</option></select>
<div id="ph-grade" class="ph-extra" hidden><div id="ph-slope-controls"></div>
<label class="ph-balance-check"><input type="checkbox" id="ph-stabilize" checked>Gövdeyi dengele</label>
<p class="t-small">Hedef gövdeyi zemine paralel tutmak. Negatif eğim iniş, pozitif eğim çıkış demek.</p>
<button type="button" id="ph-compare" class="ph-link">Dengelemeyi karşılaştır</button>
<p class="t-small">Mevcut sonucu referans alır ve dengeleme ayarını tersine çevirir.</p></div>
<div id="ph-nitro" class="ph-extra" hidden><div id="ph-energy-controls" class="ph-sliders"></div>
<div id="ph-compression-controls" hidden></div>
<button id="ph-import" class="ph-link">Nitro’dan kısa salımı al</button>
<p class="t-small" id="ph-source"></p></div>
<div id="ph-controls" class="ph-sliders"></div>
<p class="t-small">Yay ve sönüm değerleri ayak başına, tork sınırı eklem başına uygulanır.</p>
</aside>
</div>
<section class="t-card ph-results"><div class="t-row"><h2>Deney özeti</h2><div class="t-actions"><button class="t-btn" id="ph-pin">Referans al</button><button class="t-btn" id="ph-clear" hidden>Kaldır</button></div></div>
<p class="t-small" id="ph-saved">Bu sonucu referans alıp tek bir ayarı değiştirerek etkisini görebilirsin.</p>
<dl class="ph-metrics" id="ph-metrics"></dl>
<p class="t-note" id="ph-gain" hidden></p>
<div id="ph-energy-view" hidden>
<div class="t-row"><h2>İtiş enerjisi nereye gitti?</h2><strong id="ph-budget-total"></strong></div>
<div class="ph-budget" aria-hidden="true"><i id="ph-kinetic-bar"></i><i id="ph-lift-bar"></i></div>
<div class="ph-budget-key"><span><i class="ph-dot kinetic"></i>Kalkış <b id="ph-energy-out"></b></span><span><i class="ph-dot lift"></i>Yükselme <b id="ph-energy-lift"></b></span><span><i class="ph-dot"></i>Kullanılmayan <b id="ph-energy-left"></b></span></div>
<p class="t-small" id="ph-comparison"></p></div>
<p id="ph-times" class="t-small"></p></section>
<section class="t-card ph-chart"><div class="t-row"><h2>Zaman grafiği</h2>
<div class="choice" role="group" aria-label="Grafikte gösterilecek büyüklük"><button data-curve="fy" aria-pressed="true">Kuvvet</button><button data-curve="peak">Tork</button><button data-curve="y">Yükseklik</button><button data-curve="error" hidden>Sapma</button><button data-curve="energy" hidden>Enerji</button></div></div>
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
<p>Gövde ileri ve yukarı hareket eder. Bacak konumlarını ters kinematik belirler. Eklemlerin kendi kütlesi ve yana hareket hesaba katılmaz. Yalnızca Eğim deneyinde gövde öne ve arkaya dönebilir.</p>
<p><b>Yürüyüş ve eğim.</b> Ayaklar programlanan yolu izler. Zemine gömülme ve ayak hızı tepki kuvvetini belirler. Eğimde sapma, gövde açısı ile zemin açısının farkıdır. Dengeleme ayakların taşıdığı yükü değiştirir. Yandan görünümde bu dönüşü izleyebilirsin.</p>
<p><b>Bacak itişi.</b> Deney sıkışmış bacaklarla başlar. Ayaklar yerde sabit kalırken gövde yükselir. Enerjinin bir kısmı bu yükselmeye gider. Tork, sürtünme ve erişim sınırları kalkış hızını ve açısını etkiler. Menzil havadaki yatay mesafedir.</p>
<p><b>İdeal kalkış.</b> Verilen enerjinin tamamı kalkış anındaki hareket enerjisidir. Her iki sıçramada da hava direnci yoktur. İnişte ayaklar birlikte basar ve bacaklar düşey yönde sıkışır.</p>
<p>Temas kuvvetleri sürtünme ve eklem momenti ile sınırlıdır. Motor hızı, akımı ve ısınması modellenmez. Gösterilen yükler simülasyona aittir. Deney fiziksel kullanım için uygunluk değerlendirmesi yapmaz.</p>
<p><a href="https://modernrobotics.northwestern.edu/nu-gm-book-resource/5-2-statics-of-open-chains/" target="_blank" rel="noopener">Eklem momentleri</a> · <a href="https://drake.mit.edu/doxygen_cxx/group__friction__model.html" target="_blank" rel="noopener">Sürtünme modeli</a></p>
</details>
