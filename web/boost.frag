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
