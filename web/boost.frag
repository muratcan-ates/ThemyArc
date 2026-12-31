<section id="bo-lab" lang="tr" aria-labelledby="bo-title">
<style>
#bo-lab{--bo-ink:#102839;--bo-teal:#00796e;--bo-dim:#4c6371;--bo-amber:#a04e15;--bo-rule:#d4e0dd;min-width:0;color:var(--bo-ink);background:white;border:1px solid var(--bo-rule);border-radius:16px;padding:clamp(15px,2.4vw,26px);font:16px/1.48 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;container:bo-box / inline-size}
#bo-lab *{box-sizing:border-box}
#bo-lab :where(h2,h3,p,figure,dl,dt,dd,fieldset,legend){margin:0;padding:0;border:none}
#bo-lab h2{color:var(--bo-ink);font-size:clamp(22px,2.5vw,27px);line-height:1.25;letter-spacing:-.65px}
#bo-lab p{font-size:15px;color:var(--bo-dim);line-height:1.52}
#bo-lab .bo-row,#bo-lab .bo-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
#bo-lab .bo-tag{color:var(--bo-teal);background:#e3f3ed;font-weight:700;font-size:13px;border-radius:16px;padding:5px 12px}
#bo-lab .bo-info{margin:9px 0 20px}
#bo-lab .bo-body{display:grid;grid-template-columns:minmax(250px,0.84fr) minmax(0,1.6fr);gap:clamp(20px,3vw,36px);align-items:start}
#bo-lab .bo-body>*{min-width:0}
#bo-lab fieldset{display:grid;grid-template-columns:1fr;gap:9px;min-inline-size:0}
#bo-lab .bo-ctrl{display:block;font-size:14px;min-width:0}
#bo-lab output{color:#00675d;font-weight:700}
#bo-lab input[type=range]{display:block;width:100%;height:27px;min-width:0;margin:1px 0 0;cursor:pointer;accent-color:var(--bo-teal)}
#bo-lab button{display:inline-flex;justify-content:center;align-items:center;gap:8px;padding:9px 13px;color:var(--bo-ink);background:white;border:none;box-shadow:inset 0 0 0 1px #b7cbc6;cursor:pointer;min-height:42px;border-radius:9px;font-size:14px;line-height:1.3;font-weight:650;font-family:inherit}
#bo-lab button:hover{background:#f1f7f5}
#bo-lab :focus-visible{outline:3px solid #267fbd;outline-offset:3px}
#bo-lab .bo-actions{margin-top:13px;justify-content:flex-start}
#bo-lab #bo-toggle{color:white;background:var(--bo-teal);box-shadow:none;flex:1}
#bo-lab #bo-toggle:hover{background:#005f56}
#bo-lab .bo-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#bo-lab .bo-kpis>div{padding:12px 10px;background:#f0f6f4;border-radius:10px;display:flex;flex-direction:column;justify-content:space-between;gap:5px}
#bo-lab .bo-kpis>div:nth-child(2){background:#ffefe0}
#bo-lab .bo-kpis dt{font-size:13px;color:#415965}
#bo-lab .bo-kpis dd{font-size:clamp(17px,2vw,22px);line-height:1.2;font-weight:750;letter-spacing:-.5px;color:var(--bo-ink)}
#bo-lab #bo-powerOut{color:var(--bo-amber)}
#bo-lab .bo-graph{margin:17px 0 8px}
#bo-lab .bo-graph h3{font-size:15px;color:var(--bo-ink);font-weight:700}
#bo-lab .bo-series{display:flex;align-items:center;flex-wrap:wrap;column-gap:16px;row-gap:4px;margin:5px 0 11px;font-size:13px;font-weight:600}
#bo-lab .bo-series>span:before{content:'';display:inline-block;vertical-align:middle;width:20px;margin-right:6px;border-top:3px solid #ce6e25}
#bo-lab #bo-long:before{border-top:3px dashed var(--bo-teal)}
#bo-lab #bo-short{color:var(--bo-amber)}
#bo-lab #bo-long{color:#00685f}
#bo-lab .bo-chart{position:relative;height:133px;margin:13px 17px 28px 49px;font-size:12px;color:var(--bo-dim);border-left:1.4px solid #74918d;border-bottom:1.4px solid #74918d;background-image:linear-gradient(to bottom,#dce5e3 1px,transparent 1px),linear-gradient(to left,#dce5e3 1px,transparent 1px);background-size:25% 25%}
#bo-lab .bo-chart span{position:absolute;white-space:nowrap}
#bo-lab .bo-chart .bo-y{right:calc(100% + 7px);transform:translateY(50%)}
#bo-lab .bo-chart .bo-x{top:calc(100% + 5px);transform:translateX(-50%)}
#bo-lab .bo-pulse{position:absolute;inset:0 auto 0 0;width:25%;background:#ce6e2526;border-top:3px solid #ce6e25;border-right:3px solid #ce6e25}
#bo-lab .bo-slow{position:absolute;inset:auto 0 0;height:25%;background:#00796e12;border-top:3px dashed var(--bo-teal);border-right:3px dashed var(--bo-teal)}
#bo-lab .bo-time{font-size:12px;color:var(--bo-dim);text-align:right}
#bo-lab .bo-note{font-size:14px;padding:12px 14px;background:#f1f7f5;color:#234d48;border-radius:10px}
#bo-lab .bo-store{margin-top:15px;font-size:14px}
#bo-lab .bo-track{position:relative;height:9px;border-radius:9px;background:#dae8e4;overflow:hidden;margin:8px 0}
#bo-lab .bo-track>span{position:absolute;inset:0 auto 0 0;border-radius:inherit;background:var(--bo-teal)}
#bo-lab .bo-store p{font-size:13px}
#bo-lab .bo-foot{margin-top:17px;padding-top:13px;border-top:1px solid var(--bo-rule);font-size:14px}
#bo-lab details{margin-top:12px;font-size:14px}
#bo-lab details p{margin-top:10px;font-size:14px}
#bo-lab summary{font-weight:700;cursor:pointer}
#bo-lab a{color:#00675d;text-underline-offset:3px}
#bo-lab [hidden]{display:none!important}
@container bo-box (max-width:710px){#bo-lab .bo-body{grid-template-columns:1fr;gap:18px}#bo-lab fieldset{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 18px}#bo-lab .bo-chart{height:115px}#bo-lab .bo-store{margin-top:10px}}
@container bo-box (max-width:430px){#bo-lab fieldset{gap:8px 14px}#bo-lab .bo-ctrl .bo-row{display:grid;gap:1px;font-size:13px}#bo-lab .bo-kpis{gap:5px}#bo-lab .bo-kpis>div{padding:10px 7px}#bo-lab .bo-kpis dt{font-size:12px}#bo-lab .bo-kpis dd{font-size:16px}#bo-lab .bo-chart{margin-left:40px}#bo-lab .bo-chart span{font-size:11px}#bo-lab .bo-info{margin-bottom:14px}#bo-lab .bo-graph .bo-row{font-size:13px}}
@container bo-box (max-width:304px){#bo-lab .bo-kpis{grid-template-columns:1fr}#bo-lab .bo-kpis>div{flex-direction:row;align-items:center}#bo-lab .bo-kpis dd{white-space:nowrap}}
</style>
<div class="bo-row"><h2 id="bo-title">Kısa süreli güç artışı</h2><span class="bo-tag">Sanal deney</span></div>
<p class="bo-info">Önce enerjiyi biriktir, sonra aynı enerjiyi farklı sürelerde serbest bırak. Süre kısaldığında ortalama gücün nasıl değiştiğini gözle.</p>
<div class="bo-body">
<div>
<fieldset aria-label="Enerji deneyi ayarları" id="bo-fields"></fieldset>
<div class="bo-store">
<div class="bo-row"><strong>Depodaki enerji</strong><output id="bo-stored"></output></div>
<div class="bo-track" aria-hidden="true"><span id="bo-fill"></span></div>
<p id="bo-capNote"></p>
</div>
<div class="bo-actions"><button type="button" id="bo-toggle" aria-controls="bo-compare" aria-expanded="false">İki süreyi karşılaştır</button><button type="button" id="bo-reset">Sıfırla</button></div>
</div>
<div id="bo-compare">
<dl class="bo-kpis">
<div><dt>Kullanılabilir enerji</dt><dd id="bo-useful"></dd></div>
<div><dt>Kısa süreli ortalama güç</dt><dd id="bo-powerOut"></dd></div>
<div><dt>İdeal yükselme sınırı</dt><dd id="bo-height"></dd></div>
</dl>
<figure class="bo-graph">
<h3>Çıkış gücü (W)</h3>
<div class="bo-series"><span id="bo-short"></span><span id="bo-long" hidden></span></div>
<div class="bo-chart" role="img" id="bo-plot" aria-label="Sabit güçte enerji salımı">
<div class="bo-pulse"></div><div id="bo-slow" class="bo-slow" hidden></div>
</div>
<div class="bo-time">Salım başlangıcından itibaren süre (ms)</div>
</figure>
<p class="bo-note" id="bo-insight" role="status"></p>
</div>
</div>
<p class="bo-foot"><strong>Modelin sınırı</strong> · Tüm kullanılabilir enerjinin kütle merkezini yukarı taşıdığı varsayılır. Bu hesap gerçek bir sıçramanın gerçekleşeceğini veya ne kadar yükseğe çıkılacağını göstermez. Donanım komutu üretmez.</p>
<details><summary>Enerji hesabı ve kaynaklar</summary>
<p>Depo boş başlar. Sabit giriş gücüyle dolarken biriken enerji <b>E = min(P × t, kapasite)</b> olur. Bir saniye boyunca 1 watt, 1 joule enerji aktarır. Depo dolunca giriş durur. Salım sırasında kaynak ek güç sağlamaz.</p>
<p>Salım verimi η için kullanılabilir enerji <b>Eₖ = η × E</b> olur. Örneğin %60 verimde η = 0,60 alınır. <b>P<sub>ort</sub> = Eₖ / Δt</b> hesabında milisaniyeler 1000’e bölünerek saniyeye çevrilir. İki senaryoda da giriş gücü ve verim aynıdır. Grafikte her salım boyunca güç sabit varsayılır. Gerçek tepe gücünü belirlemek için zamana bağlı ölçüm gerekir.</p>
<p>Kütle merkezinin başlangıç konumuna göre ideal yükselme sınırı <b>Δh = Eₖ / (m × g)</b> bağıntısından gelir. Burada g = 9,81 m/s² alınır. Model hareket mesafesi, itme kuvveti, temas süresi, denge ve mekanik dayanımı sınamaz.</p>
<p><a href="https://openstax.org/books/university-physics-volume-1/pages/7-4-power" target="_blank" rel="noopener noreferrer">OpenStax · Ortalama güç</a> &nbsp;·&nbsp; <a href="https://openstax.org/books/college-physics-2e/pages/7-7-power" target="_blank" rel="noopener noreferrer">OpenStax · Güç ve kütle çekim potansiyel enerjisi</a></p>
</details>
<script>
(()=>{
'use strict';
const root=document.getElementById('bo-lab'), el=k=>root.querySelector('#bo-'+k);
const fields=[
 ['mass','Toplam kütle',0.5,5,0.1,1,'kg'],
 ['in','Giriş gücü',1,8,0.5,2,'W'],
 ['charge','Dolum süresi',0.5,4,0.1,1.5,'s'],
 ['cap','Kapasite',1,8,0.5,4,'J'],
 ['release','Kısa salım',50,500,10,100,'ms'],
 ['eff','Salım verimi',20,100,5,60,'%']
];
const fmt=(x,d=2)=>x.toLocaleString('tr-TR',{maximumFractionDigits:d,useGrouping:false});
const val=k=>Number(el(k).value),text=(k,v)=>{el(k).textContent=v};
let compare=false;
for(const [k,label,min,max,step,init] of fields){
 const wrap=document.createElement('div');wrap.className='bo-ctrl';
 wrap.innerHTML=`<div class="bo-row"><label for="bo-${k}">${label}</label><output id="bo-${k}Val" for="bo-${k}"></output></div><input type="range" id="bo-${k}" min="${min}" max="${max}" step="${step}" value="${init}">`;
 el('fields').appendChild(wrap);
}
for(let i=0;i<=4;i++){
 el('plot').insertAdjacentHTML('beforeend',`<span class="bo-x" id="bo-x${i}" style="left:${25*i}%"></span><span class="bo-y" id="bo-y${i}" style="bottom:${25*i}%"></span>`);
}
function render(){
 for(const [k,,,,,,unit] of fields){
  const v=unit==='%'?'%'+fmt(val(k)):fmt(val(k))+' '+unit;
  text(k+'Val',v);el(k).setAttribute('aria-valuetext',v);
 }
 const m=val('mass'),p=val('in'),t=val('charge'),cap=val('cap'),ms=val('release'),eff=val('eff')/100;
 const stored=Math.min(p*t,cap),energy=eff*stored,pFast=1000*energy/ms,pSlow=pFast/4,cm=100*energy/(m*9.81),full=cap/p;
 text('stored',fmt(stored)+' / '+fmt(cap)+' J');
 el('fill').style.width=100*stored/cap+'%';
 text('capNote',stored>=cap?'Depo '+fmt(full,3)+' saniyede doluyor. Daha uzun beklemek ek enerji sağlamıyor.':'Aynı giriş gücüyle deponun dolması için '+fmt(full-t,3)+' saniye daha gerekir.');
 text('useful',fmt(energy,3)+' J');text('powerOut',fmt(pFast)+' W');text('height',fmt(cm)+' cm');
 text('short',fmt(ms)+' ms · '+fmt(pFast)+' W');text('long',fmt(ms*4)+' ms · '+fmt(pSlow,3)+' W');
 for(let i=0;i<=4;i++){text('x'+i,fmt(ms*i));text('y'+i,fmt(i*pFast/4,3))}
 el('long').hidden=el('slow').hidden=!compare;
 el('toggle').setAttribute('aria-expanded',String(compare));
 text('toggle',compare?'Tek süreyi göster':'İki süreyi karşılaştır');
 el('plot').setAttribute('aria-label',fmt(ms)+' milisaniye boyunca '+fmt(pFast)+' watt.'+(compare?' Diğer senaryoda '+fmt(ms*4)+' milisaniye boyunca '+fmt(pSlow,3)+' watt.':'')+' Her salımın enerjisi '+fmt(energy,3)+' joule.');
 text('insight',compare?`İki eğrinin altında da aynı alan var. Her salımda ${fmt(energy,3)} J aktarılıyor. Süre dörtte bire inince ortalama güç 4 katına çıkıyor. İdeal yükselme sınırı iki durumda da ${fmt(cm)} cm.`:`${fmt(energy,3)} J enerjiyi ${fmt(ms)} ms içinde aktarmak ortalama ${fmt(pFast)} W gerektirir. Salım süresini değiştir ve enerji ile ideal yükselme sınırını izle.`);
}
el('fields').addEventListener('input',render);
el('toggle').addEventListener('click',()=>{compare=!compare;render()});
el('reset').addEventListener('click',()=>{for(const [k,,,,,v] of fields)el(k).value=v;compare=false;render()});
render();
})();
</script>
</section>

<section id="bo-flight" class="t-card labtext" aria-labelledby="bo-flightTitle">
<style>
#bo-flight{container:flight-box / inline-size}
#bo-flight h2{font-size:clamp(20px,2.2vw,25px);letter-spacing:-.5px}
#bo-flight .fly-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(310px,1fr);gap:clamp(18px,3vw,38px);align-items:start;margin:18px 0 0}
#bo-flight .fly-grid>div{min-width:0}
#bo-flight .fly-canvas{position:relative;background:radial-gradient(ellipse at 40% 20%,#153c4d,#0b2031);border-radius:13px;overflow:hidden;color:#d7eaf0}
#bo-flight .fly-canvas svg{display:block;width:100%}
#bo-flight .fly-top,#bo-flight .fly-bottom{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:13px 15px 0;font-size:13px;font-weight:600}
#bo-flight .fly-bottom{padding:0 15px 13px;font-size:12px;font-weight:400;color:#bed5df}
#bo-flight .fly-top span:before{content:'';display:inline-block;width:22px;vertical-align:middle;margin-right:7px;border-top:3px solid #ffb558}
#bo-flight .fly-top span+span:before{border-top:3px dashed #69e3ce}
#bo-flight .fly-controls{display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin:12px 0 6px}
#bo-flightTime{margin-left:auto;font:600 13px ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums}
#bo-flight .fly-input{cursor:pointer;margin:0;width:100%;height:24px;accent-color:var(--teal)}
#bo-flight .t-slider{margin:0 0 7px}
#bo-flight .fly-hint{font-size:13px;color:var(--muted)}
#bo-flight .fly-table{border-spacing:0;border-collapse:collapse;font-size:14px;width:100%;margin-top:12px}
#bo-flight .fly-table th,#bo-flight .fly-table td{padding:7px 6px;border-bottom:1px solid #e0eae8;text-align:right}
#bo-flight .fly-table th:first-child{text-align:left;font-weight:500;padding-left:0}
#bo-flight .fly-table th:nth-child(2),#bo-flight .fly-table td:nth-child(2){color:#8f4514}
#bo-flight .fly-table th:nth-child(3),#bo-flight .fly-table td:nth-child(3){color:#00675d;padding-right:0}
#bo-flight .fly-table td{font-weight:650;white-space:nowrap}
#bo-flight .t-note{font-size:14px;margin:14px 0 0;color:#09594f}
#bo-flight details{font-size:14px;margin-top:15px}
#bo-flight summary{font-weight:650;cursor:pointer}
#bo-flight details p{margin:8px 0 0;font-size:14px}
@container flight-box (max-width:750px){
 #bo-flight .fly-grid{grid-template-columns:minmax(0,1fr);gap:8px}
 #bo-flight .fly-tuning{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}
 #bo-flight .fly-tuning label:first-child{grid-column:1/-1}
}
@container flight-box (max-width:440px){
 #bo-flight .fly-tuning{display:block}
 #bo-flight .fly-controls button{font-size:13px;padding:7px 10px}
 #bo-flight .fly-top,#bo-flight .fly-bottom{padding:10px 10px 0;font-size:12px}
 #bo-flight .fly-bottom{padding:0 10px 9px}
 #bo-flight .fly-table{font-size:13px}
 #bo-flight .fly-table th,#bo-flight .fly-table td{padding:7px 3px}
 #bo-flightTime{font-size:12px}
}
</style>
<h2 id="bo-flightTitle">Güç sınırlıyken hangi salım daha uzağa ulaşır?</h2>
<p>İki denemeye de aynı miktarda enerjiyle başla. Kısa salımı, dört kat uzun süren salımla karşılaştır. Güç sınırını artırıp iki yörüngenin hangi değerde birleştiğini bul.</p>
<div class="fly-grid">
<div>
<div class="fly-canvas">
<div class="fly-top"><span id="bo-fastLabel"></span><span id="bo-slowLabel"></span></div>
<svg id="bo-scene" role="img" aria-label="İki ideal uçuş eğrisi" viewBox="0 0 620 274">
<defs>
 <pattern id="bo-grid" patternUnits="userSpaceOnUse" x="40" y="10" width="45" height="45">
  <path d="M45 0H0V45" stroke="#345366" fill="none"/>
 </pattern>
 <g id="bo-hopper" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-10 1L-22 6L-14 17H-21M9 0L21 6L14 17H21" fill="none" stroke="#061829" stroke-width="7"/>
  <path d="M-10 1L-22 6L-14 17H-21M9 0L21 6L14 17H21" fill="none" stroke="currentColor" stroke-width="3.5"/>
  <path d="M-17 -6L-8 -13H7L17 -6L14 5L7 9H-6L-15 4Z" fill="currentColor" stroke="#061829" stroke-width="2.5"/>
  <path d="M-1 -7H13L11 1H-4Z" fill="#0b2435"/>
  <circle cx="7" cy="-3" r="2.4" fill="white"/>
  <circle cx="-9" cy="0" r="3" fill="#174359"/>
 </g>
</defs>
<rect x="40" y="10" width="540" height="225" fill="url(#bo-grid)"/>
<path d="M40 10V235H580M40 253H580" fill="none" stroke="#547283" stroke-width="1.6"/>
<path id="bo-fastCurve" fill="none" stroke="#ffb558" stroke-width="4"/>
<path id="bo-slowCurve" fill="none" stroke="#69e3ce" stroke-dasharray="10 7" stroke-width="4"/>
<g stroke="#0b2031" stroke-width="2">
 <circle id="bo-fastEnd" cy="235" r="7" fill="#ffb558"/>
 <circle id="bo-slowEnd" cy="235" r="6" fill="#69e3ce"/>
</g>
<use id="bo-slowBot" href="#bo-hopper" color="#69e3ce"/>
<use id="bo-fastBot" href="#bo-hopper" color="#ffb558"/>
</svg>
<div class="fly-bottom"><span>0 · Kalkış</span><span id="bo-flightScale"></span></div>
</div>
<div class="fly-controls">
<button type="button" id="bo-flightPlay" class="t-btn t-primary">Oynat</button>
<button type="button" id="bo-flightReset" class="t-btn">Başa al</button>
<span id="bo-flightTime"></span>
</div>
<input type="range" class="fly-input" aria-label="Kalkıştan sonraki süre" id="bo-flightSeek" min="0" max="1000" value="0">
<p class="fly-hint">Kalkışlar eş zamanlı. Yavaş gösterim 3 saniye sürer. Çizim iki deneme için aynı ölçekte, her ayar değişiminde yeniden ölçeklenir.</p>
</div>
<div>
<div class="fly-tuning">
<label class="t-slider" for="bo-limit"><span class="t-row">Mekanik güç sınırı<output id="bo-limitVal" for="bo-limit"></output></span>
<input id="bo-limit" type="range" min="1" max="160" step="1" value="10"></label>
<label class="t-slider" for="bo-fastMs"><span class="t-row">Kısa salım<output id="bo-fastMsVal" for="bo-fastMs"></output></span>
<input id="bo-fastMs" type="range" min="50" max="500" step="10" value="100"></label>
<label class="t-slider" for="bo-angle"><span class="t-row">Kalkış açısı<output id="bo-angleVal" for="bo-angle"></output></span>
<input id="bo-angle" type="range" min="5" max="85" value="45"></label>
</div>
<p class="fly-hint" id="bo-flightParams"></p>
<table class="fly-table" aria-label="Güç sınırı altında iki ideal uçuş">
<thead><tr><th scope="col">Hesap</th><th scope="col">Kısa</th><th scope="col">Uzun</th></tr></thead>
<tbody>
<tr><th scope="row">Aktarılan enerji</th><td id="bo-fastEnergy"></td><td id="bo-slowEnergy"></td></tr>
<tr><th scope="row">Uçuş süresi</th><td id="bo-fastDuration"></td><td id="bo-slowDuration"></td></tr>
<tr><th scope="row">Tepe yüksekliği</th><td id="bo-fastHeight"></td><td id="bo-slowHeight"></td></tr>
<tr><th scope="row">Menzil</th><td id="bo-fastRange"></td><td id="bo-slowRange"></td></tr>
</tbody>
</table>
</div>
</div>
<p class="t-note" id="bo-flightNote" role="status"></p>
<details><summary>Sınır ve uçuş nasıl hesaplanıyor?</summary>
<p>Her salımda aktarılabilecek enerji <b>min(kullanılabilir enerji, güç sınırı × salım süresi)</b> ile sınırlı. Süre saniye cinsinden. Bu süre dolduğunda aktarılamayan enerji uçuşa katkı sağlamaz. Güç sınırı yalnızca bu karşılaştırmaya uygulanır. Salım süresi ve açı diğer deneylerle ortaktır.</p>
<p>Aktarılan enerjinin tamamı kalkışta kinetik enerjiye dönüşür. Hız v = √(2E/m), uçuş süresi T = 2v sin(θ)/g, menzil v cos(θ) × T ve tepe yüksekliği (v sin(θ))²/(2g) olur. Yerçekimi ivmesi 9,81 m/s². İniş ve kalkış aynı yükseklikte. Süre, salım bittiğinde başlar.</p>
<p>İzler kütle merkezini gösterir. Robot simgeleri ölçekli değildir. Hava direnci, itiş sırasında yükselme, eklem hareketi ve iniş kuvveti hesaba katılmaz. Bu bir donanım performans tahmini değildir.</p>
</details>
</section>
<script>
document.addEventListener('DOMContentLoaded', () => {
  'use strict';
  const el = id => document.getElementById('bo-' + id);
  const val = id => Number(el(id).value);
  const text = (id, t) => { el(id).textContent = t; };
  const fmt = (x, d = 2) => x.toLocaleString('tr-TR', { maximumFractionDigits: d, useGrouping: false });
  const cm = x => x > 0 && x * 100 < .01 ? '<0,01 cm' : fmt(x * 100) + ' cm';
  const angle = document.getElementById('ang');
  const play = el('flightPlay'), seek = el('flightSeek');
  let pair, scale, frame = null, start, fraction = 0;
  const screenX = x => 40 + scale * x;
  const screenY = y => 235 - scale * y;
  const playbackMs = 3000;

  function paint(value) {
    fraction = Math.max(0, Math.min(1, value));
    const seconds = fraction * pair.slow.duration;
    for (const [name, shot] of Object.entries(pair)) {
      const { x, y } = TAlaunch.sample(shot, seconds);
      el(name + 'Bot').setAttribute('transform', 'translate(' + screenX(x) + ' ' + screenY(y) + ')');
    }
    seek.value = Math.round(fraction * 1000);
    const elapsed = fmt(seconds * 1000, 1) + ' / ' + fmt(pair.slow.duration * 1000, 1) + ' ms';
    text('flightTime', elapsed);
    seek.setAttribute('aria-valuetext', elapsed);
    if (frame === null) play.textContent = fraction >= 1 ? 'Tekrar oynat' : fraction > 0 ? 'Sürdür' : 'Oynat';
  }
  function stop(value = fraction) {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    paint(value);
  }
  function tick(now) {
    if (document.hidden || document.getElementById('boost').hidden) return stop();
    const next = (now - start) / playbackMs;
    if (next >= 1) return stop(1);
    paint(next);
    frame = requestAnimationFrame(tick);
  }
  function draw(name, shot) {
    text(name + 'Label', (name === 'fast' ? 'Kısa' : 'Uzun') + ' · ' + fmt(shot.ms) + ' ms');
    text(name + 'Energy', fmt(shot.joules, 3) + ' J');
    text(name + 'Duration', fmt(shot.duration * 1000, 1) + ' ms');
    text(name + 'Range', cm(shot.range));
    text(name + 'Height', cm(shot.height));
    const end = screenX(shot.range);
    el(name + 'End').setAttribute('cx', end);
    el(name + 'Curve').setAttribute('d',
      'M40 235 Q' + screenX(shot.range / 2) + ' ' + screenY(2 * shot.height) + ' ' + end + ' 235');
  }
  function refresh() {
    el('fastMs').value = el('release').value;
    el('angle').value = angle.value;
    for (const [id, unit] of [['limit',' W'], ['fastMs',' ms'], ['angle','°']]) {
      const label = fmt(val(id)) + unit;
      text(id + 'Val', label);
      el(id).setAttribute('aria-valuetext', label);
    }
    const energy = Math.min(val('in') * val('charge'), val('cap')) * val('eff') / 100;
    const mass = val('mass'), milliseconds = val('release');
    pair = TAlaunch.compare({ energy, mass, milliseconds, angle: +angle.value, power: val('limit') });
    const { fast, slow } = pair;
    scale = Math.min(540 / slow.range, 202 / slow.height);
    for (const [name, shot] of Object.entries(pair)) draw(name, shot);
    text('flightScale', 'Bir kare ' + cm(45 / scale));
    text('flightParams', 'Her denemede ' + fmt(energy, 3) + ' J kullanılabilir enerji ve ' + fmt(mass) + ' kg kütle.');
    el('scene').setAttribute('aria-label',
      'Kısa salımda menzil ' + cm(fast.range) + ', uzun salımda ' + cm(slow.range) + '.');
    const difference = slow.range - fast.range;
    const result = difference < 1e-10
      ? 'İki salım da enerjinin tamamını aktarabiliyor. Yörüngeler çakışıyor.'
      : 'Uzun salımda menzil ' + cm(difference) + ' daha fazla. ' +
        (slow.joules + 1e-10 < energy ? 'Güç sınırı her iki salımı da kısıtlıyor.' : 'Güç sınırı yalnız kısa salımı kısıtlıyor.');
    text('flightNote', result + ' Kısa salımda tam aktarım için gereken ortalama güç ' +
      fmt(1000 * energy / milliseconds, 3) + ' W.');
    stop(0);
  }

  play.addEventListener('click', () => {
    if (frame !== null) return stop();
    if (fraction === 1) paint(0);
    start = performance.now() - fraction * playbackMs;
    play.textContent = 'Duraklat';
    frame = requestAnimationFrame(tick);
  });
  seek.addEventListener('input', () => stop(+seek.value / 1000));
  el('flightReset').addEventListener('click', () => stop(0));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  el('limit').addEventListener('input', refresh);
  el('fields').addEventListener('input', refresh);
  angle.addEventListener('input', refresh);
  for (const [id, target] of [['fastMs', el('release')], ['angle', angle]]) {
    el(id).addEventListener('input', () => {
      target.value = el(id).value;
      target.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  el('reset').addEventListener('click', () => {
    el('limit').value = el('limit').defaultValue;
    refresh();
  });
  refresh();
});
</script>
