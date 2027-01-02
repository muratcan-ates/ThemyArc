<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>ThemyArc • Robotik hareket laboratuvarı</title>
<style>
*{box-sizing:border-box}body{--ink:#102839;--teal:#00796e;--line:#d3dfdf;--muted:#506675;--mint:#37d4c3;margin:0;background:#f4f7f6;font:16px/1.47 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;color:var(--ink);font-variant-numeric:tabular-nums} [hidden]{display:none!important}a{color:var(--teal);text-underline-offset:3px}button,select{font:inherit;color:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible,canvas:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #2684db;outline-offset:3px}.shell{max-width:1210px;padding:0 25px;margin:0 auto}.top{background:white;border-bottom:1px solid var(--line)}.top .shell,.nav,.brand,.t-row,.choice,.t-actions,.under{display:flex;gap:12px;align-items:center}.top .shell,.t-row{justify-content:space-between}.brand{font-size:23px;font-weight:800;letter-spacing:-.8px;gap:7px}.brand span{font-weight:600;font-size:12px;letter-spacing:.2px;color:var(--muted);margin-left:4px;padding:3px 6px;background:#eef4f3;border-radius:4px}.nav{gap:4px;flex-wrap:wrap}.nav button{padding:21px 14px 18px;background:none;border:0;border-bottom:3px solid transparent;color:#526473;font-size:15px;font-weight:600}.nav button[aria-pressed=true]{color:var(--teal);border-color:var(--teal)}.nav button:hover{background:#f0f8f5;color:#006458}
.t-head{margin:25px 0 17px;flex-wrap:wrap}.t-head h1{margin:0;font-size:clamp(25px,3vw,34px);letter-spacing:-1.1px;line-height:1.17}.t-small,.t-head p{color:var(--muted);font-size:14px;margin:6px 0 0}.t-btn,.choice button,.cam button,.t-select,.barbtn{font-size:14px;background:white;border:1px solid #bed0d0;min-height:39px;border-radius:9px;padding:7px 14px;font-weight:600}.t-btn:hover,.choice button:hover,.barbtn:hover{border-color:var(--teal);color:var(--teal)}.t-primary,.choice button[aria-pressed=true]{background:var(--teal);color:white;border-color:var(--teal)}.t-primary:hover{background:#00584f;color:white}.t-actions{gap:8px;flex-wrap:wrap}.dashboard{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:18px;align-items:start}.t-card{border:1px solid var(--line);border-radius:16px;background:white;min-width:0}.t-side{padding:18px}.t-side h2,.t-card h2{font-size:18px;letter-spacing:-.4px;margin:0}.choice{gap:6px;margin:12px 0}.choice button{flex:1;padding:6px 3px;min-width:0;font-size:14px}.t-divider{height:1px;background:var(--line);margin:16px 0}.t-slider{display:block;margin:11px 0 0;font-size:14px}.t-slider .t-row{gap:4px}.t-slider output{font-weight:650;color:#006c62;font-family:ui-monospace,Consolas,monospace}.t-slider input,.under input,.jump-controls input{display:block;margin:0;width:100%;height:26px;accent-color:var(--teal);cursor:pointer}.t-side details{font-size:14px}.t-side summary{font-weight:650;cursor:pointer;padding:5px 0}.t-side input[type=checkbox]{width:17px;height:17px;accent-color:var(--teal);vertical-align:middle}
.studio{overflow:hidden}.stage{position:relative;color:white;background:radial-gradient(ellipse at 45% 38%,#173e50 0,#0e2739 52%,#06182b 100%);height:clamp(360px,38vw,475px);isolation:isolate}.stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}.stage canvas:active{cursor:grabbing}.stage canvas:focus-visible{outline-offset:-4px}.cam{display:flex;gap:4px;position:absolute;right:15px;top:14px;flex-wrap:wrap}.cam button{border-color:#507082;color:#e3f3f5;background:#102c3dcc;min-height:32px;padding:5px 9px;font-size:13px;border-radius:7px}.cam button:hover{background:#265468}.slabel{position:absolute;top:21px;left:20px;pointer-events:none;color:#bde6e5;font:600 13px/1.25 ui-monospace,Consolas,monospace;letter-spacing:1.3px}.overlay{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;gap:7px;padding:28px 17px 14px;font-size:13px;color:#c5dfe9;pointer-events:none;background:linear-gradient(transparent,#071c2bed)}.overlay strong{font-weight:600;color:#8df4de}.overlay strong.bad{color:#ffb9aa}.under{padding:14px 17px;gap:18px}.under>div{flex:1;min-width:0}.under .t-row{font-size:13px;line-height:1.3;color:#506675}.under input{width:100%;height:27px}.under button{min-width:104px}
.t-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:0;padding:15px 0;border-top:1px solid var(--line);background:#fbfdfc}.t-stats div{border-left:1px solid var(--line);padding:0 16px}.t-stats div:first-child{border:none}.t-stats span{display:block;font-size:13px;color:var(--muted)}.t-stats b{font-size:21px;letter-spacing:-.4px}.gait-bars{margin:18px 0 0;padding:17px 20px}.gait-bars .t-row{flex-wrap:wrap}.keys{font-size:13px;color:var(--muted);display:flex;gap:12px}.keys span:before{display:inline-block;content:'';width:10px;height:10px;border-radius:3px;background:#118479;margin-right:5px}.keys span+span:before{background:#f5b659}.barbtn{display:grid;width:100%;grid-template-columns:106px auto 94px;gap:9px;align-items:center;text-align:left;font-size:13px;border-color:transparent;color:#415c6d;padding:5px 9px;min-height:30px}.barbtn[aria-pressed=true]{background:#fdf3e5;color:#924d15}.barbtn span:last-child{text-align:right}.track{height:11px;position:relative;background:#f5b659;border-radius:4px}.track i{position:absolute;left:var(--at);width:2px;top:-3px;bottom:-3px;box-shadow:0 0 0 1px white;background:#081e2a;border-radius:2px}.gait-list{margin:10px 0}.t-note{padding:12px 15px;background:#e4f4ef;color:#09594f;margin-top:12px;font-size:14px;border-radius:10px}.t-note.warn{background:#fff0dc;color:#853817}.t-note:empty{display:none}.footnote{margin:20px auto 35px;color:#516671;font-size:13px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.legbox{width:100%;display:block;border:none;min-height:580px}.labtext{padding:22px;margin-top:16px}.labtext h3{font-size:18px;margin:0 0 7px}.labtext p{color:#435f6f;margin:5px 0 12px;font-size:15px}.labtext p:last-child{margin-bottom:0}.research{display:grid;grid-template-columns:1fr 1fr;gap:16px}.research .labtext{margin:0}.jumpgrid{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:center}.jumpgrid svg{display:block;width:100%;border-radius:12px;background:#0c2536}.jump-controls input{margin:10px 0}.jumpvals{font-weight:650;color:var(--teal);margin:8px 0}
@media(max-width:955px){.shell{padding:0 15px}.nav button{padding:18px 9px 15px;font-size:14px}.dashboard{grid-template-columns:minmax(0,1fr) 288px;gap:12px}.t-stats div{padding:0 11px}.t-stats b{font-size:18px}.t-stats span{font-size:12px}.t-side{padding:14px}.slabel{font-size:12px;left:12px}.cam{right:10px}.cam button{padding:4px 7px}.overlay{font-size:12px}.stage{height:385px}}
@media(max-width:790px){.top .shell{flex-direction:column;align-items:flex-start;gap:2px;padding-top:11px}.nav{width:100%;gap:2px;justify-content:space-between}.nav button{padding:10px 4px;font-size:14px}.dashboard,.jumpgrid,.research{grid-template-columns:1fr}.t-head{margin:18px 0 14px}.dashboard aside{display:grid;grid-template-columns:1fr 1fr;column-gap:20px}.modeselect{grid-column:1/-1}.controls{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;column-gap:20px}.t-side .t-divider{display:none}.t-side details,.t-side .t-check{margin-top:10px}.stage{height:clamp(320px,62vw,420px)}.t-head h1{font-size:26px}.t-head p{font-size:14px}.gait-bars{padding:15px}.t-actions button{font-size:13px}.t-stats b{font-size:19px}.slabel{top:18px}.t-head .t-row{gap:7px}.t-side .choice{margin:7px 0}.t-side h2{font-size:16px}.t-note{font-size:13px}.t-small{font-size:13px}}
@media(max-width:510px){.shell{padding:0 10px}.nav button{font-size:12.5px;padding:9px 2px}.nav{gap:1px}.brand{font-size:20px}.cam{top:11px;right:8px}.cam button{font-size:12px}.slabel{font-size:10px;letter-spacing:.5px;left:10px;top:21px}.overlay{padding:22px 10px 9px;font-size:11px}.overlay span{max-width:44%}.under{padding:10px;gap:10px}.under button{padding:7px 9px;min-width:89px}.under .t-row{font-size:12px}.t-stats div{padding:0 7px}.t-stats span{font-size:11px}.t-stats b{font-size:16px}.t-slider .t-row{font-size:12px}.controls{column-gap:12px}.gait-bars{padding:12px}.barbtn{grid-template-columns:63px 1fr 76px;padding:6px 4px;font-size:12px}.labtext{padding:15px}.stage{height:310px}.t-card{border-radius:12px}.t-side .t-check{font-size:13px}.t-side details{grid-column:1/-1}}
@media(max-width:365px){.slabel{display:none}.t-slider .t-row{flex-wrap:wrap;gap:1px}.t-stats{grid-template-columns:1fr 1fr;gap:6px}.nav button{font-size:12px}.t-actions button{padding:7px 11px}.t-side{padding:12px}.controls{grid-template-columns:1fr}.choice button{font-size:13px}.t-side .t-check{grid-column:1/-1}}
.dashboard>div{min-width:0}.t-check{display:block}.t-side .t-check{grid-column:1/-1;margin-top:6px}.t-side .t-check input{margin-left:0}.overlay span{color:#e1f5fa}.overlay .outside{color:#ffca83}#profileInfo{margin:0 0 12px}.patterns{padding:4px;background:#edf3f3;border-radius:11px;margin-bottom:8px}.patterns button{background:transparent;border:1px solid transparent;min-height:34px;color:#405764}.patterns button[aria-pressed=true]{color:var(--ink);background:white;border-color:#c1d7d4;box-shadow:0 1px 2px #1232}.patterns button:hover{color:var(--teal)}
.preset,.jump-to{color:#00675c;background:transparent;line-height:1.4;font-family:inherit;font-size:14px;font-weight:600;border:none;padding:6px 0;margin:5px 0 0;text-decoration:underline;text-underline-offset:4px;text-align:left}.preset:hover,.jump-to:hover{color:#004039}.ground{background:#fff0dc;color:#843518;padding:8px 16px;font-size:14px}
.compare{margin-top:18px;padding:18px 20px}.compare .t-row{flex-wrap:wrap}.comp-duty{font-size:14px;font-weight:600;color:#355b67}.comp-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:14px 0}.comp-row{border:1px solid var(--line);border-radius:11px;padding:14px 16px 10px}.comp-row.active{border-color:var(--teal);background:#f0f9f6}.comp-row h3{font-size:16px;margin:0}.comp-row strong{font-size:17px;letter-spacing:-.3px}.comp-row.active h3:after{content:" · seçili";color:#00675c;font-size:13px}.meter{background:#dae5e6;border-radius:5px;height:9px;margin:10px 0}.meter i{display:block;height:100%;background:#217689;border-radius:5px}.active .meter i{background:#00796e}
@media(max-width:790px){.comp-grid{grid-template-columns:1fr;gap:10px}.compare{padding:14px}.comp-row{padding:12px}.comp-row .t-row{gap:5px}.t-actions{gap:6px}.t-actions button{padding:7px 10px}.compare>.t-row{gap:5px}.compare .t-actions{display:flex;justify-content:space-between}.t-slider .t-row{flex-wrap:wrap}}
@media(max-width:420px){.t-head .t-actions{display:grid;width:100%;grid-template-columns:1fr 1fr}.t-actions button{min-height:40px}.cam{gap:3px}.controls{grid-template-columns:1fr}}
</style></head><body>
<header class="top"><div class="shell"><div class="brand"><svg viewBox="0 0 36 36" width="33" height="33" aria-hidden="true" stroke="#00796e" stroke-width="2.6" stroke-linejoin="round" fill="none"><path d="M3 28L18 7L33 28M18 5V32"/><path d="M4 28Q18 18 32 28" stroke="#b56224"/></svg>ThemyArc<span>0.23.0</span></div>
<nav class="nav" aria-label="Çalışma alanı"><button data-tab="sim" aria-pressed="true">3B model</button><button data-tab="physics">Fizik</button><button data-tab="one">Tek bacak</button><button data-tab="video">Video ölçümü</button><button data-tab="boost">Nitro</button><button data-tab="notes">Araştırma</button></nav></div></header>
<main class="shell"><noscript>Deneyler için JavaScript etkin olmalı.</noscript>
<section id="sim">
<div class="t-row t-head"><div><h1>Yürüyüş laboratuvarı</h1><p><button id="traversePlanNow" class="ph-link">ARC-4 30 mm tümsek · geçiş deneyi →</button> <button id="mobilityPlanNow" class="ph-link">ARC-4 30 mm tümsek · ilerleme deneyi →</button> <button id="stabilityPlanNow" class="ph-link">ARC-4 25 mm dalgalı zemin · iniş dengesi →</button> <button id="terrainPlanNow" class="ph-link">ARC-4 30 mm tümsek · dengeli yerleşim →</button> <button id="replanNow" class="ph-link">ARC-4 25 mm tümsek · yeniden planla →</button> <button id="clearanceNow" class="ph-link">ARC-4 yüksek tümsek · 90 adım →</button> <button id="predictiveNow" class="ph-link">ARC-4 öngörülü denge · 90 adım →</button> <button id="enduranceNow" class="ph-link">ARC-4 tork ve menzil deneyi →</button> <button id="powerNow" class="ph-link">ARC-4 akıllı sürüş ve batarya →</button> <button id="routeNow" class="ph-link">ARC-4 engel ve enerji deneyi →</button> <button id="contactNow" class="ph-link">ARC-4 ayak teması ve kurtarma →</button> <button id="adaptiveNow" class="ph-link">ARC-4 değişen zeminde yürüyüş →</button> <button id="tractionNow" class="ph-link">ARC-4 kaygan zeminde yürüyüş →</button> <button id="resilienceNow" class="ph-link">ARC-4 darbe ve kayma deneyi →</button> <button id="feedbackNow" class="ph-link">ARC-4 IMU ve otomatik adım →</button> <button id="driveNow" class="ph-link">ARC-4 servo ve enerji deneyi →</button> <button id="tripodNow" class="ph-link">ARC-4 ile üç ayaklı yürüyüş →</button> <button id="roughNow" class="ph-link">Engebeli zeminde dene →</button> <button id="faultNow" class="ph-link">Bacak arızasını dene →</button></p></div><div class="t-actions"><button id="resetAll" class="t-btn">Sıfırla</button><input id="profile" type="file" accept=".json,application/json" hidden><button class="t-btn" id="loadProfile">JSON aç</button><button class="t-btn" id="gaitFile">Unity için JSON</button><button class="t-btn" id="csvAll">CSV indir ↓</button></div></div>
<div id="profileInfo" role="status" class="t-note"></div>
<div class="dashboard"><div><div class="t-card studio"><div class="stage">
<canvas aria-hidden="true" id="floor"></canvas><canvas id="robot" tabindex="0" aria-label="3B robotu ok tuşlarıyla veya sürükleyerek döndür. Artı ve eksi tuşlarıyla yakınlaştır."></canvas>
<div class="slabel" id="slabel"></div><div class="cam"><button id="iso">3B</button><button id="side">Yan</button><button id="top">Üst</button><button id="out" aria-label="Uzaklaştır">−</button><button id="in" aria-label="Yakınlaştır">+</button></div>
<div class="overlay"><span id="stageHint">Sürükleyerek döndür</span><strong id="touch"></strong></div>
</div><div class="under"><button class="t-btn t-primary" id="run">▶︎ Oynat</button><div><div class="t-row"><label for="progress">Adım evresi</label><span id="time"></span></div><input id="progress" type="range" min="0" max="1000" step="1" value="180"></div></div>
<div id="ground" class="ground" hidden></div>
<div class="t-stats"><div><span id="chosen">Bacak</span><b id="gait"></b></div><div><span>Yatay dönüş</span><b id="yaw"></b></div><div><span>Kalça</span><b id="hip"></b></div><div><span>Diz</span><b id="knee"></b></div></div>
</div><div role="status" class="t-note" id="notice"></div></div>
<aside class="t-card t-side"><div class="modeselect"><h2>Bacak düzeni</h2><div class="choice"><button data-count="1">1</button><button data-count="2">2</button><button data-count="4">4</button><button data-count="8">8</button></div><div id="patterns">
<div class="choice patterns" role="group" aria-label="Yürüyüş deseni">
<button data-pattern="paired">İki grup</button><button data-pattern="wave">Dalga</button></div>
</div><p id="use" class="t-small"></p>
<button class="preset" id="soloSwing"></button><div class="t-divider"></div></div>
<div class="controls" id="controls"></div><div class="t-divider"></div><details><summary>Kol uzunlukları</summary><div id="lengths"></div></details>
<label class="t-check t-small"><input type="checkbox" id="tracks" checked> Tüm ayak izlerini göster</label>
<label id="supportOption" class="t-check t-small"><input type="checkbox" id="showSupport" checked> Destek alanını zeminde göster</label></aside></div>
<section id="compare" class="t-card compare" aria-labelledby="compareTitle">
<div class="t-row"><h2 id="compareTitle">Aynı ölçülerde iki yürüyüş</h2><div class="t-actions"><span class="comp-duty" id="compareDuty"></span><button class="t-btn" id="compareCsv">Destek CSV’si ↓</button></div></div>
<p class="t-small">Bir çevrimden 200 örnek alıyoruz. Çubuklar, kütle merkezi izdüşümünün kaç örnekte destek alanı içinde kaldığını gösteriyor.</p>
<div class="comp-grid">
<div class="comp-row" id="pairedStats"><div class="t-row"><h3>İki grup</h3><strong id="pairedInside"></strong></div>
<div class="meter"><i id="pairedMeter"></i></div><div id="pairedDetails" class="t-small"></div>
<button id="pairedJump" class="jump-to"></button></div>
<div class="comp-row" id="waveStats"><div class="t-row"><h3>Dalga</h3><strong id="waveInside"></strong></div>
<div class="meter"><i id="waveMeter"></i></div><div id="waveDetails" class="t-small"></div>
<button id="waveJump" class="jump-to"></button></div>
</div>
<p class="t-small">Kritik anı 3B modelde açmak için çubuğun altındaki bağlantıya bas. Önce erişim hatasını, ardından alan kaybını arıyoruz. İkisi de yoksa merkezin kenarlara göre en düşük marjını gösteriyoruz. Negatif değer, merkezin alan dışında kaldığı anlamına gelir.</p>
</section>
<div class="t-card gait-bars"><div class="t-row"><h2>Bacakların zamanlaması</h2><button id="walkNow" class="t-btn">Bu yürüyüşü fizikte dene →</button><div class="keys"><span>Basış</span><span>Salınım</span></div></div><div class="gait-list" id="bars"></div>
<p class="t-small">Bir sıra seçerek ilgili bacağı turuncu renkle izle. Ön sıra 1’dir. Gövde sabittir. Çizgiler planlanan evreleri gösterir, gerçek zemin temasını ölçmez.</p></div>
<article class="t-card labtext jumpgrid">
<div>
<h2>Ayakların oluşturduğu destek alanı</h2>
<p>Düz zeminde her basan ayağı bir nokta kabul ediyoruz. Dıştaki noktalar bir alan çevrelediğinde beyaz artının bu alanın içinde kalıp kalmadığını kontrol et.</p>
<div class="jumpvals" id="supportText"></div>
<p id="summary"></p>
<label class="t-slider"><span class="t-row">Merkezin ileri kayması<output id="massx"></output></span><input type="range" id="cx" min="-150" max="150" value="0" step="5"></label>
<label class="t-slider"><span class="t-row">Merkezin sağa kayması<output id="massz"></output></span><input type="range" id="cz" min="-140" max="140" value="0" step="5"></label>
<p class="t-small">Bu bir geometri kontrolü. Ayak tabanı genişliği, atalet ve gerçek kütle dağılımı hesaba katılmıyor. Özellikle iki bacaklı modelde noktasal temas alan oluşturmaz. <a href="https://groups.csail.mit.edu/robotics-center/public_papers/Dai16.pdf#page=29" target="_blank" rel="noopener">Destek çokgeni</a></p>
</div>
<div><svg id="supportView" role="img" aria-label="Üstten görünüş, artı işareti varsayılan kütle merkezi izdüşümüdür." viewBox="0 0 490 360"><defs><pattern id="fineGrid" width="40" height="40" x="5" y="20" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" stroke="#2a475a" fill="none"/></pattern></defs>
<rect width="490" height="360" fill="url(#fineGrid)"/>
<path d="M10 180H480M245 14V346" stroke="#597082" fill="none" stroke-dasharray="4 5"/>
<polygon id="poly" stroke="#62e0c9" fill="#37d4c32e" stroke-width="2"/>
<g id="points"></g><path id="com" d="M-9 0H9M0 -9V9" stroke="white" stroke-width="3.5"/>
<g font-size="14" fill="#deecee"><text x="20" y="26">ÜSTTEN</text><text text-anchor="end" x="471" y="26">İleri →</text><text x="20" y="343">+ Kütle merkezi</text></g></svg></div>
</article>
</section>
<section id="physics" hidden>@@PHYSICS@@</section>
<section id="one" hidden><iframe id="single" class="legbox" title="Tek bacak açı ve tork hesabı"></iframe></section>
<section id="video" hidden><div class="t-head"><h1>Görüntüden yürüyüşe</h1><p>Bir adımın zamanlamasını ölç, ardından 3B modelde dene.</p></div>@@VIDEO@@</section>
<section id="boost" hidden><div class="t-head"><h1>Nitro deneyi</h1><p>Enerjiyi biriktir, kısa sürede aktar ve ideal uçuş mesafesinin hangi koşullarda değiştiğini gör.</p></div>
<script>@@LAUNCH@@</script>
@@BOOST@@
<div class="t-row ph-launch"><p>Kısa salımın enerjisini ve açısını iki farklı kalkışta dene.</p><div class="t-actions"><button id="landNow" class="t-btn">İnişi simüle et →</button><button id="pushNow" class="t-btn t-primary">Bacak itişini dene →</button></div></div>
<article class="t-card labtext jumpgrid"><div><h3>Kalkış açısı mesafeyi nasıl değiştirir?</h3><p>Aynı kullanılabilir enerjinin bu kez tamamını kalkış anındaki harekete ayırıyoruz. Hava direnci yok, iniş ve kalkış aynı yükseklikte. Bu hesap motorlu bir robot için menzil garantisi vermez.</p>
<label class="jump-controls"><span class="t-row"><b>Kalkış açısı</b><output id="angVal"></output></span><input type="range" id="ang" min="5" max="85" value="45"></label>
<div class="jumpvals" id="dist"></div><p id="jumpinfo"></p><p><a target="_blank" rel="noopener" href="https://openstax.org/books/physics/pages/5-key-equations">Eğik atış bağıntıları</a></p></div>
<svg role="img" aria-label="İdeal sıçrama eğrisi" viewBox="0 0 500 276"><g fill="none" stroke="#2b5265" stroke-width="1.2"><path d="M35 22.5V239H468M35 183H468M35 126H468M35 70H468M143 20V239M252 20V239M360 20V239M468 20V239"/></g><path id="arc" fill="none" stroke-width="4" stroke="#74e0cf"/><circle id="landing" cy="239" r="6" fill="#ffb558"/><g font-size="15" fill="#d3e7e9"><text x="35" y="261">0</text><text x="466" y="261" text-anchor="end" id="xmax"></text><text x="46" y="38" id="ymax"></text></g></svg></article></section>
<section id="notes" hidden>
<div class="t-head"><h1>Araştırma notları</h1><p>Kaynakları açmak için internet gerekir. Sayısal deneyler ve yerel video ölçümü çevrimdışı çalışır.</p></div>
<div class="research">
@@NOTES@@
</div></section>
<footer class="footnote"><span>ThemyArc · ARC-01</span><span>Kinematik, kuvvet ve enerji · Motor komutu üretmez</span></footer></main>
<script id="ta-solvers">
@@MOTION@@
@@LOADS@@
@@WALK@@
@@LANDING@@
@@BALANCE@@
@@PUSH@@
@@GROUND@@
@@SUPPORT@@
@@SERVO@@
@@ENERGY@@
@@POWER@@
@@RANGE@@
@@ENDURANCE@@
@@PREDICTIVE@@
@@CLEARANCE@@
@@REPLAN@@
@@PRIORITY@@
@@DRIVE@@
@@IMU@@
@@FEEDBACKJS@@
@@STRIDE@@
@@ECONOMY@@
@@ROUTE@@
@@ONLINE@@
@@SLIP@@
@@RESILIENCEJS@@
@@FRICTION@@
@@FOOTGRIP@@
@@TRACTIONJS@@
@@CONTACTLAB@@
@@RESCUE@@
@@TRIPOD@@
@@RECOVERY@@
@@ROUGH@@
</script>
<script>
@@PROFILES@@
@@RENDER@@
@@ROUGHVIEW@@
@@FAULTVIEW@@
@@SHIFTVIEW@@
@@DRIVEVIEW@@
@@FEEDBACKVIEW@@
@@RESILIENCEVIEW@@
@@TRACTIONVIEW@@
@@CONTACTVIEW@@
@@ROUTEVIEW@@
@@POWERVIEW@@
@@ENDURANCEVIEW@@
@@PREDICTIVEVIEW@@
@@CLEARANCEVIEW@@
@@PHYSICSJS@@
const singleDocument=@@SINGLE@@;
@@APP@@
</script></body></html>
