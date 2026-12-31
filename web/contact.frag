<style>
#ph-contact-view{margin-top:12px;padding:14px 16px;color:#375568;font-size:13px;container-type:inline-size}
#ph-contact-view h2,#ph-contact-view strong{color:var(--ink)}
#ph-contact-view .t-row{gap:5px 14px}
.cv-state{color:#00665c;font-size:14px;font-weight:650}
.cv-state[data-phase=failed]{color:#9d421b}
.cv-feet{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:10px 0}
.cv-card{display:grid;gap:4px;padding:10px;background:#f1f6f6;border-radius:9px;border:1px solid transparent}
.cv-card[data-active=searching]{background:#fff3df;border-color:#cc8443}
.cv-card[data-active=landed]{background:#e5f6f2;border-color:var(--teal)}
.cv-card[data-active=disabled]{background:#f2f3f4;color:#59636e}
.cv-card .cv-load{font-size:16px;font-weight:650}
.cv-bar{height:5px;border-radius:4px;overflow:hidden;background:#cedce0}
.cv-bar i{display:block;height:100%;background:var(--teal)}
.cv-card[data-active=searching] i{background:#ad5c20}
.cv-grip,.cv-load{font-variant-numeric:tabular-nums}
.cv-jumps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:6px;margin-top:9px}
.cv-jumps button{font-size:13px;line-height:1.4;min-height:48px;padding:6px 8px;background:#fff;border:1px solid #bfd5d9;border-radius:8px;text-align:left;color:#00675d;overflow-wrap:anywhere}
.cv-jumps button:hover,.cv-jumps button[aria-current=true]{border-color:var(--teal);background:#e5f6f2}
.cv-jumps strong{display:block;font-size:14px}
.cv-info,.cv-plan{margin:7px 0 0;line-height:1.5}
.cv-plan{padding-top:8px;border-top:1px solid #dce7ee;font-variant-numeric:tabular-nums}
.cv-plan b{color:var(--ink)}
#ph-local-settings{border-block:1px solid #c2dfd5;margin:8px 0;padding:4px 0}
#ph-local-settings .t-slider{display:block}
#ph-local-settings input[type=range]{width:100%;accent-color:var(--teal)}
#ph-coefficients{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
#ph-coefficients[hidden],.cv-jumps:empty{display:none}
#ph-coefficients label{min-width:0}
@container(min-width:650px){.cv-feet{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:525px){#ph-contact-view{padding:12px}.cv-card{padding:8px}}
</style>
<section class="t-card" id="ph-contact-view" hidden aria-labelledby="ph-contact-title">
  <div class="t-row"><h2 id="ph-contact-title">Ayak teması ve kurtarma</h2><span class="cv-state"></span></div>
  <div class="cv-feet"></div>
  <div class="t-row"><span class="cv-command"></span><span class="cv-result"></span></div>
  <div class="cv-jumps" role="group" aria-label="Kayıttaki olaya git"></div>
  <p class="cv-info"></p>
  <p class="cv-plan"><b>Motor komutu</b> · <span class="cv-motor"></span></p>
</section>
