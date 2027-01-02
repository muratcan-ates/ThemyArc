"""30 mm tümsek: fiziksel ilerleme, duraklama, v0.21 kıyası ve CSV."""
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
    page.evaluate("""()=>{document.querySelector('#mobilityPlanNow').click();
      const h=document.querySelector('#ph-horizon');h.value='12';
      h.dispatchEvent(new Event('change',{bubbles:true}));}""")
    ready()
    assert not errors,errors
    for x in ['mobilityPlan','stabilityPlan','terrainPlan','replan','clearance','predictive']:
        assert page.is_checked('#ph-'+x),x
    assert page.input_value('#ph-roughness')=='30' and page.input_value('#ph-horizon')=='12'
    assert page.input_value('#ph-surface')=='ridge'
    assert page.inner_text('.cv-steps')=='36/36' and page.inner_text('.cv-loss')=='0 ms'
    assert page.inner_text('.cv-mp-cycles')=='12/12'
    assert page.is_disabled('#ph-compare-stability-plan') and page.is_visible('.cv-mp-jump')
    assert 'tepe' in page.inner_text('.cv-mp-crest')
    page.click('.cv-mp-jump')
    assert 'Duraklama' in page.inner_text('.cv-mp-live')
    page.locator('.cv-mp-details summary').click()
    assert page.locator('.cv-mp-history button').count()==12
    for width in [320,390,820,1320]:
        page.set_viewport_size({'width':width,'height':880})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
    print('Etkin plan, olay seçimi ve dar ekranlar geçti.',flush=True)
    def export():
        with page.expect_download(timeout=30000) as dl:page.click('#ph-csv')
        with dl.value.path().open(encoding='utf8',newline='') as f:return list(csv.DictReader(f))
    rows=export()
    assert all(None not in r and None not in r.values() for r in rows)
    assert all(r['mobility_plan_enabled']=='1' for r in rows)
    assert rows[-1]['progress_completed_cycles']=='12'
    assert float(rows[-1]['progress_net_final_mm'])>0
    assert any(r['progress_event']=='stall' for r in rows)
    assert any(r['mobility_adjusted']=='1' for r in rows)
    active=float(rows[-1]['progress_net_final_mm'])
    print('Etkin CSV geçti.',flush=True)
    page.click('#ph-compare-mobility-plan');ready()
    assert not errors,errors
    assert not page.is_checked('#ph-mobilityPlan') and page.is_checked('#ph-stabilityPlan')
    assert page.inner_text('.cv-steps')=='36/36' and page.inner_text('.cv-loss')=='0 ms'
    assert page.is_visible('.cv-mp-result') and page.is_visible('.cv-mp-jump')
    print('v0.21 karşılaştırması ve olay geçmişi geçti.',flush=True)
    rows=export()
    assert all(r['mobility_plan_enabled']=='0' for r in rows)
    assert active>float(rows[-1]['progress_net_final_mm'])
    print('36/36 on/off, exact stall jump, cycle history, measured progress/CSV, responsive layout passed.',flush=True)
    b.close()
