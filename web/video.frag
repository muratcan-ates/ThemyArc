<style>
.vi-panel{background:white;color:#102839;border:1px solid #d3ddd9;border-radius:16px;padding:20px 22px;margin:17px 0 0;font-size:15px;line-height:1.45}
.vi-panel *{box-sizing:border-box;min-width:0}
.vi-panel [hidden]{display:none!important}
.vi-panel h2{margin:0;font-size:19px;letter-spacing:-.35px}
.vi-panel p{margin:6px 0;color:#465c6b}
.vi-panel a{color:#00695f;text-underline-offset:3px}
.vi-panel .vi-small{font-size:14px}
.vi-cols{display:grid;grid-template-columns:1fr 1.05fr;gap:24px;align-items:start;margin-top:15px}
.vi-line{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.vi-panel button,.vi-panel input[type=number]{color:#102839;font:inherit;font-size:14px;line-height:1.3;border:1px solid #aec3be;border-radius:9px;background:#fff;min-height:42px;padding:8px 11px}
.vi-panel button{cursor:pointer;font-weight:650;justify-content:center}
.vi-panel button:hover:not(:disabled){background:#e3f3ed;border-color:#00796e}
.vi-panel button.vi-primary{background:#00796e;color:#fff;border-color:#00796e}
.vi-panel button.vi-primary:hover:not(:disabled){background:#005e56}
.vi-panel button:disabled{background:#eef1f0;color:#62737c;border-color:#e2e7e4;cursor:default}
.vi-panel :focus-visible{outline:3px solid #127fbc;outline-offset:3px}
.vi-panel input[type=number]{font-size:16px;width:100%;font-variant-numeric:tabular-nums}
.vi-panel input[aria-invalid=true]{border-color:#ab4d00;background:#fff8ef}
.vi-well{border:1px solid #d3ddd9;background:#f8faf7;border-radius:12px;padding:14px}
.vi-well video{display:block;width:100%;max-height:350px;background:#102839;border-radius:8px;margin:12px auto 8px}
.vi-panel input[type=range]{display:block;margin:0;width:100%;height:32px;cursor:pointer;accent-color:#00796e}
.vi-time{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;font-variant-numeric:tabular-nums;font-size:14px}
.vi-panel .vi-filename{overflow-wrap:anywhere;font-size:14px;margin:7px 0 0}
.vi-panel .vi-guide{margin:12px 0 0;padding:0 0 0 21px;font-size:14px;color:#465c6b}
.vi-panel .vi-guide li+li{margin-top:6px}
.vi-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:10px}
.vi-fields label,.vi-fps{font-weight:650;font-size:14px;display:flex;flex-direction:column;justify-content:space-between;gap:6px}
.vi-fps{align-items:center;flex-direction:row;justify-content:start;gap:8px}
.vi-fps input[type=number]{max-width:115px}
.vi-record{width:100%;margin-top:6px}
.vi-panel .vi-notice{border-left:3px solid #ce6e25;background:#fff4e8;color:#71380e;padding:7px 10px;font-size:14px;margin:12px 0}
.vi-panel .vi-note{font-size:14px;margin:9px 0;color:#455c6a}
.vi-panel .vi-alert{color:#943e11}
.vi-bar{height:9px;border-radius:6px;overflow:hidden;background:#ce6e25;margin:0 0 10px}
.vi-bar span{height:100%;background:#00796e;display:block}
.vi-metrics{display:flex;flex-wrap:wrap;gap:8px 15px;justify-content:space-between;margin:10px 0}
.vi-metrics div{font-size:14px;color:#455c6a}
.vi-metrics strong{display:block;font-size:20px;font-weight:700;letter-spacing:-.4px;color:#102839;overflow-wrap:anywhere}
.vi-panel .vi-footer{padding-top:12px;margin:15px 0 0;border-top:1px solid #d3ddd9;font-size:14px}
.vi-panel .vi-feedback{font-weight:600;color:#00685f;margin:6px 0 0;font-size:14px}
.vi-panel .vi-feedback:empty{display:none}
@media(max-width:865px){.vi-cols{grid-template-columns:1fr;gap:16px}.vi-panel{padding:16px}.vi-well{padding:12px}.vi-record{padding-inline:4px!important}}
@media(max-width:420px){.vi-panel{padding:14px 12px}.vi-fields{gap:6px}.vi-fields label{font-size:13px}.vi-panel button{padding-inline:8px}.vi-panel .vi-record{font-size:13px}.vi-metrics strong{font-size:17px}.vi-metrics{gap:8px}.vi-metrics div{font-size:13px}.vi-panel input[type=number]{padding-inline:6px}}
</style>
<section id="vi-panel" class="vi-panel" aria-labelledby="vi-title">
  <h2 id="vi-title">Videodan adım süresini ölç</h2>
  <p>Yandan çekilmiş bir yürüyüşte tek ayağı izle. Aynı ayağın art arda iki yere basışı bir çevrim oluşturur. Videon yoksa kareleri elle girebilirsin.</p>
  <div class="vi-cols">
    <div>
      <div class="vi-well">
        <div class="vi-line">
          <input id="vi-file" type="file" hidden accept="video/*">
          <button type="button" id="vi-choose">Video seç</button>
          <button type="button" id="vi-remove" hidden>Videoyu kaldır</button>
        </div>
        <p id="vi-name" class="vi-filename" role="status">Video cihazında kalır. Kareleri sen işaretlersin.</p>
        <div id="vi-player" hidden>
          <video id="vi-video" preload="metadata" muted playsinline aria-label="Yerel yürüyüş kaydı"></video>
          <div class="vi-time"><strong id="vi-frame">Kare 0</strong><span id="vi-clock"></span></div>
          <input id="vi-seek" type="range" step="1" min="0" max="1" value="0" aria-label="Video karesi">
          <div class="vi-line">
            <button type="button" id="vi-play">Oynat</button>
            <button type="button" id="vi-prev" aria-label="Bir önceki kare">−1 kare</button>
            <button type="button" id="vi-next" aria-label="Bir sonraki kare">+1 kare</button>
          </div>
        </div>
      </div>
      <ol class="vi-guide">
        <li>Kaydın gerçek kare hızını gir. Sabit hızlı ve kesintisiz bir bölüm seç.</li>
        <li>Ayağın zemine değdiği ilk kareyi, yerden ayrıldığı ilk kareyi ve tekrar değdiği ilk kareyi sırayla işaretle.</li>
        <li>Çevrim süresini ve basış oranını modele aktar. Eklem açıları ile kuvvetleri video ölçmez.</li>
      </ol>
      <p class="vi-small">Sayım 0’dan başlar. Tarayıcıda kare seçimi yaklaşık sonuç verir. Değişken kare hızlı veya yavaşlatılmış kayıtlarda süre hatalı çıkabilir.</p>
    </div>
    <div>
      <div class="vi-line" style="justify-content:space-between">
        <label class="vi-fps" for="vi-fps">Kare/sn <input type="number" inputmode="decimal" id="vi-fps" min="0" step="any" value="30" required></label>
        <div class="vi-line"><button id="vi-example" type="button">Örneği yükle</button><button id="vi-clear" type="button">Temizle</button></div>
      </div>
      <div class="vi-fields">
        <div><label for="vi-start">İlk temas<input id="vi-start" type="number" min="0" step="1" inputmode="numeric" required></label><button type="button" class="vi-record" aria-label="Bu kareyi ilk temas olarak işaretle" hidden>İşaretle</button></div>
        <div><label for="vi-lift">Ayrılma<input id="vi-lift" type="number" min="0" step="1" inputmode="numeric" required></label><button type="button" class="vi-record" aria-label="Bu kareyi ayrılma olarak işaretle" hidden>İşaretle</button></div>
        <div><label for="vi-end">Yeni temas<input id="vi-end" type="number" min="0" step="1" inputmode="numeric" required></label><button type="button" class="vi-record" aria-label="Bu kareyi yeni temas olarak işaretle" hidden>İşaretle</button></div>
      </div>
      <p class="vi-notice" id="vi-example-note" hidden>Bu sayılar hesaplama örneğidir. Herhangi bir oyundan veya deneyden ölçülmedi.</p>
      <p class="vi-note" id="vi-info" aria-live="polite">Üç kare numarası gir veya örneği yükle.</p>
      <div id="vi-result" hidden>
        <div class="vi-metrics">
          <div>Çevrim<strong id="vi-period"></strong></div>
          <div>Basma<strong id="vi-stance"></strong></div>
          <div>Salınım<strong id="vi-swing"></strong></div>
          <div>Basış oranı<strong id="vi-ratio"></strong></div>
        </div>
        <div class="vi-bar" aria-hidden="true"><span id="vi-fill"></span></div>
      </div>
      <div class="vi-line">
        <button class="vi-primary" id="vi-apply" type="button" disabled>Modele aktar</button>
        <button type="button" id="vi-export" disabled>Ölçüm CSV’si</button>
      </div>
      <p class="vi-feedback" id="vi-feedback" role="status"></p>
    </div>
  </div>
  <p class="vi-footer"><strong>Horizon Zero Dawn ve Unity</strong> · Guerrilla oyunu <a href="https://www.guerrilla-games.com/read/decima-engine-advances-in-lighting-and-aa" target="_blank" rel="noopener noreferrer">Decima</a> ile geliştirdi. Bu araç, gözlemlediğin yürüyüşün zamanlamasını özgün bir bacak modelinde denemeni sağlar. Oyun kodu veya oyun dosyası içermez. İnternet bağlantısıyla <a href="https://www.youtube.com/watch?v=50mIKB-NACU" target="_blank" rel="noopener noreferrer">GDC’de makine animasyonları</a> ve <a href="https://www.guerrilla-games.com/read/beyond-killzone-creating-new-ai-systems-for-horizon-zero-dawn" target="_blank" rel="noopener noreferrer">Guerrilla’nın hareket ve yön bulma sunumu</a> incelenebilir.</p>
</section>
<script>
(function(){
  'use strict';
  const el=id=>document.getElementById('vi-'+id);
  const file=el('file'), video=el('video'), seek=el('seek'), fps=el('fps');
  const inputs=['start','lift','end'].map(el), marks=Array.from(el('panel').querySelectorAll('.vi-record'));
  const markedRates=new Map();
  const fmt=(n,places=3)=>n.toLocaleString('tr-TR',{maximumFractionDigits:places,minimumFractionDigits:0,useGrouping:false});
  const seconds=n=>n<.001?'<0,001 sn':fmt(n)+' sn';
  const empty='Video cihazında kalır. Kareleri sen işaretlersin.';
  let local='', loaded=false, demo=false, values=null, raf=0, label='', rateChanged=false;
  function rate(){
    const f=fps.valueAsNumber;
    return Number.isFinite(f)&&f>0&&Number.isFinite(1/f)&&Number.isSafeInteger(Math.ceil(f*(loaded?video.duration:1)))?f:0;
  }
  function last(){return Math.max(0,Math.ceil(video.duration*rate()-1e-6)-1)}
  function current(){return Math.max(0,Math.min(last(),Math.floor(video.currentTime*rate()+1e-6)))}
  function updateTime(){
    if(!loaded)return;
    const n=current(), ok=!!rate();
    el('clock').textContent=fmt(video.currentTime)+' / '+fmt(video.duration)+' sn';
    el('frame').textContent=ok?'Kare '+n:'Kare —';
    seek.max=last();seek.value=n;seek.disabled=!ok;
    seek.setAttribute('aria-valuetext',el('frame').textContent);
    el('prev').disabled=!ok||n===0;
    el('next').disabled=!ok||n>=last();
    marks.forEach(b=>b.disabled=!ok);
  }
  function refresh(){
    values=null;
    el('feedback').textContent=rateChanged?'Kare hızı değişti. Videoda işaretlediğin kareler temizlendi. Boş alanları tekrar işaretle.':'';
    el('example-note').hidden=!demo;
    el('apply').disabled=el('export').disabled=el('result').hidden=true;
    marks.forEach(b=>b.hidden=!loaded);
    const f=rate(), info=el('info');
    updateTime();
    [fps,...inputs].forEach(i=>i.removeAttribute('aria-invalid'));
    info.classList.remove('vi-alert');
    const warn=(text,field)=>{
      info.textContent=text;
      info.classList.add('vi-alert');
      field.setAttribute('aria-invalid','true');
    };
    if(!f)return warn('Kare hızı için 0’dan büyük, geçerli bir sayı gir.',fps);
    for(const i of inputs){
      const n=i.valueAsNumber;
      if(i.validity.badInput||(i.value!==''&&(!Number.isSafeInteger(n)||n<0)))return warn('Kare numaraları 0 veya pozitif tam sayı olmalı.',i);
      if(loaded&&n>last())return warn('Bu kayıtta 0 ile '+last()+' arasında bir kare seç.',i);
    }
    if(inputs.some(i=>i.value==='')){
      info.textContent='Üç kare numarası gir'+(loaded?' veya videoda işaretle.':' veya örneği yükle.');
      return;
    }
    const [a,b,c]=inputs.map(i=>i.valueAsNumber);
    if(!(a<b&&b<c))return warn('İlk temas, ayrılma ve yeni temas için artan sırada üç farklı kare gir.',inputs[a>=b?1:2]);
    const period=(c-a)/f, duty=(b-a)/(c-a), stance=(b-a)/f, swing=(c-b)/f;
    if(!(Number.isFinite(period)&&period>0&&duty>0&&duty<1))return warn('Kare numaralarını ve kare hızını kontrol et.',fps);
    values={a,b,c,f,period,duty,stance,swing};
    el('period').textContent=seconds(period);
    el('stance').textContent=seconds(stance);
    el('swing').textContent=seconds(swing);
    el('ratio').textContent='%'+(duty<.0005?'<0,1':duty>.9995?'>99,9':fmt(100*duty,1));
    el('fill').style.width=(100*duty)+'%';
    info.textContent='Ayak '+(c-a)+' karenin '+(b-a)+' tanesinde yerde, '+(c-b)+' tanesinde havada.';
    el('apply').disabled=el('export').disabled=el('result').hidden=false;
  }
  function clear(){
    markedRates.clear();rateChanged=false;
    demo=false;inputs.forEach(i=>{i.value='';});refresh();
  }
  function remove(){
    for(const input of markedRates.keys())input.value='';
    markedRates.clear();rateChanged=false;
    loaded=false;cancelAnimationFrame(raf);video.pause();video.removeAttribute('src');video.load();
    if(local) URL.revokeObjectURL(local);
    local='';file.value='';label='';
    el('remove').hidden=el('player').hidden=true;
    el('name').textContent=empty;
    refresh();
  }
  function fail(){
    remove();
    el('name').textContent='Video okunamadı. Tarayıcının desteklediği bir video seç veya kareleri elle gir.';
  }
  function go(n){
    if(!loaded||!rate())return;
    video.pause();
    const index=Math.max(0,Math.min(last(),n));
    const time=index/rate();
    video.currentTime=time+Math.max(0,Math.min(1/rate(),video.duration-time))*.5;
    updateTime();
  }
  function redraw(){
    updateTime();
    if(!video.paused&&loaded)raf=requestAnimationFrame(redraw);
  }
  el('choose').onclick=()=>file.click();
  file.onchange=()=>{
    const item=file.files[0];if(!item)return;
    remove();clear();
    local=URL.createObjectURL(item);label=item.name;
    el('remove').hidden=false;el('name').textContent='Açılıyor… '+label;
    video.src=local;video.load();
  };
  video.onloadedmetadata=()=>{
    if(!local||video.currentSrc!==local)return;
    if(!Number.isFinite(video.duration)||video.duration<=0||!video.videoWidth){fail();return}
    loaded=true;
    el('player').hidden=false;
    el('name').textContent=label+' · Cihazında açık';
    refresh();
  };
  video.onerror=()=>{if(local&&video.error)fail();};
  el('remove').onclick=()=>{remove();clear();};
  el('play').onclick=()=>{
    if(video.paused)video.play().catch(e=>{if(e.name!=='AbortError'&&loaded)el('name').textContent='Video oynatılamadı. Farklı bir dosya deneyebilirsin.';});
    else video.pause();
  };
  video.onplay=()=>{el('play').textContent='Duraklat';cancelAnimationFrame(raf);redraw();};
  video.onpause=()=>{el('play').textContent='Oynat';cancelAnimationFrame(raf);updateTime();};
  video.onseeked=video.ontimeupdate=updateTime;
  seek.oninput=()=>go(+seek.value);
  el('prev').onclick=()=>go(current()-1);
  el('next').onclick=()=>go(current()+1);
  marks.forEach((b,j)=>b.onclick=()=>{
    if(!loaded||!rate())return;
    video.pause();inputs[j].value=current();markedRates.set(inputs[j],rate());
    demo=false;rateChanged=false;refresh();
  });
  inputs.forEach(i=>i.oninput=()=>{
    markedRates.delete(i);demo=false;rateChanged=false;refresh();
  });
  fps.oninput=()=>{
    const f=rate();
    for(const [input,oldRate] of markedRates){
      if(oldRate===f)continue;
      input.value='';markedRates.delete(input);rateChanged=true;
    }
    demo=false;refresh();
  };
  el('clear').onclick=()=>{video.pause();clear();inputs[0].focus();};
  el('example').onclick=()=>{
    remove();demo=true;fps.value=30;inputs.forEach((i,j)=>i.value=[10,28,40][j]);refresh();
  };
  el('apply').onclick=()=>{
    if(!values)return;
    video.pause();
    const {duty,period}=values;
    document.dispatchEvent(new CustomEvent('applyGait',{detail:{duty,period}}));
    el('feedback').textContent=(demo?'Örnek':'Ölçüm')+' zamanlaması modele gönderildi.';
  };
  el('export').onclick=()=>{
    if(!values)return;
    const {a,b,c,f,period,duty,stance,swing}=values;
    const csv='kaynak,fps,ilk_temas,ayrilma,yeni_temas,cevrim_sn,basma_sn,salinim_sn,basma_orani_0_1\r\n'+
      [demo?'ornek':loaded?'video':'elle',f,a,b,c,period,stance,swing,duty].join(',')+'\r\n';
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    link.download='ThemyArc-zamanlama.csv';link.href=url;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();});
  refresh();
})();
</script>
