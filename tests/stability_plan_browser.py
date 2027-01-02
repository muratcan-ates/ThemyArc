"""25 mm dalgalı zemin: opt-in, fizik olayları, karşılaştırma ve CSV."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import csv, os
URL=(Path(__file__).resolve().parents[1]/'ThemyArc.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--num-raster-threads=1','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1320,'height':880},offline=True)
    page.set_default_timeout(240000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    ready=lambda:page.wait_for_selector('#ph-robot[aria-busy="false"]')
    page.evaluate("""()=>{document.querySelector('#stabilityPlanNow').click();
      const h=document.querySelector('#ph-horizon');h.value='6';
      h.dispatchEvent(new Event('change',{bubbles:true}));}""")
    ready()
    assert not errors,errors
    for x in ['stabilityPlan','terrainPlan','replan','clearance','predictive']:
        assert page.is_checked('#ph-'+x),x
    assert page.input_value('#ph-roughness')=='25' and page.input_value('#ph-horizon')=='6'
    assert page.input_value('#ph-surface')=='ripples'
    assert page.inner_text('.cv-steps')=='18/18' and page.inner_text('.cv-loss')=='0 ms'
    assert page.inner_text('.cv-sp-events')=='0'
    assert int(page.inner_text('.cv-sp-cushioned'))>0
    assert page.is_hidden('.cv-sp-jump') and page.is_disabled('#ph-compare-terrain-plan')
    for width in [320,390,820,1320]:
        page.set_viewport_size({'width':width,'height':880})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
    def export():
        with page.expect_download() as dl:page.click('#ph-csv')
        with dl.value.path().open(encoding='utf8',newline='') as f:return list(csv.DictReader(f))
    rows=export()
    assert all(None not in r and None not in r.values() for r in rows)
    assert all(r['stability_plan_enabled']=='1' and r['support_loss_event']=='' for r in rows)
    assert any(float(r['stability_cushion'] or 0)>0 for r in rows)
    assert all(float(r['stability_cushion'] or 0)<=.30+1e-9 for r in rows)
    assert set(int(r['audit_step']) for r in rows if r['audit_confirmed']=='1')==set(range(1,19))
    page.click('#ph-compare-stability-plan');ready()
    assert not errors,errors
    assert not page.is_checked('#ph-stabilityPlan') and page.is_checked('#ph-terrainPlan')
    assert page.inner_text('.cv-steps')=='18/18'
    assert int(page.inner_text('.cv-sp-events'))>0 and page.is_visible('.cv-sp-result')
    assert page.is_visible('.cv-sp-jump')
    page.click('.cv-sp-jump')
    assert 'temas' in page.inner_text('.cv-sp-note')
    rows=export()
    assert all(r['stability_plan_enabled']=='0' for r in rows)
    events=[r for r in rows if r['support_loss_event']]
    assert events and float(events[0]['support_loss_duration_ms'])>0
    print('18/18 on/off, support-loss event jump, CSV, responsive layout and real Worker/WebGL path passed.',flush=True)
    b.close()
