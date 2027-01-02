"""Öngörülü denge panelini, gerçek 90 adımlık koşu ve v0.16 karşılaştırmasıyla denetle."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import csv, math, os
URL=(Path(__file__).resolve().parents[1]/'ThemyArc.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--num-raster-threads=1','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1320,'height':880},offline=True)
    page.set_default_timeout(180000)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    ready=lambda:page.wait_for_selector('#ph-robot[aria-busy="false"]')
    page.click('#predictiveNow')
    ready()
    assert not errors,errors
    assert page.is_checked('#ph-predictive')
    assert page.input_value('#ph-horizon')=='30' and page.input_value('#ph-surface')=='ridge'
    assert page.inner_text('.pv-steps')=='90/90'
    assert page.inner_text('.pv-loss')=='0 ms'
    assert 'Destek kaybı yok' in page.inner_text('.pv-status')
    for width in [320,390,510,600,785,820,990,1320,1440]:
        page.set_viewport_size({'width':width,'height':880})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
        overflow=page.evaluate("""Array.from(document.querySelectorAll('#physics button')).filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.textContent)""")
        assert not overflow,(width,overflow)
    assert page.locator('.pv-cycles button').count()==30
    page.click('.pv-cycles button:last-child')
    assert page.locator('.pv-cycles button:last-child').get_attribute('aria-current')=='step'
    assert math.isclose(float(page.input_value('#ph-time')),119.02,abs_tol=.003)
    page.click('.pv-jump')
    assert 'N' in page.inner_text('.pv-forecast')
    with page.expect_download() as dl:page.click('#ph-csv')
    with dl.value.path().open(encoding='utf8',newline='') as f:rows=list(csv.DictReader(f))
    assert rows and all(None not in row and None not in row.values() for row in rows)
    assert all(r['predictive_enabled']=='1' for r in rows)
    assert any(abs(float(r['com_correction_x_mm']))>.1 or abs(float(r['com_correction_z_mm']))>.1 for r in rows)
    assert any(r['predicted_risk']=='1' for r in rows)
    assert all(int(r['contacts'])>=2 for r in rows if float(r['time_s'])>=3.02)
    assert any(r['predictive_lift_factor'] and float(r['predictive_lift_factor'])<1 for r in rows)
    page.click('#ph-compare-predictive')
    ready()
    assert not errors,errors
    assert not page.is_checked('#ph-predictive')
    assert page.inner_text('.pv-loss')=='64,218 ms'
    assert page.is_visible('.pv-result')
    print(page.inner_text('.pv-result'),flush=True)
    with page.expect_download() as dl:page.click('#ph-csv')
    with dl.value.path().open(encoding='utf8',newline='') as f:header=next(csv.reader(f))
    assert 'predictive_enabled' in header and 'predicted_min_load_n' not in header
    page.check('#ph-predictive')
    page.uncheck('#ph-shift')
    ready()
    assert not errors,errors
    assert page.is_disabled('#ph-predictive') and page.is_hidden('.pv-monitor')
    print('Yeni öngörü paneli, 30 çevrim, CSV, karşılaştırma ve bağımlılıklar geçti.',flush=True)
    page.close()
    page=b.new_page(viewport={'width':390,'height':880},offline=True)
    page.set_default_timeout(180000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""window.Worker=undefined;
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(kind,...args) {
            return kind==='webgl'?null:get.call(this,kind,...args);
        };""")
    page.goto(URL)
    # İlk uzun iş başlamadan kısa bir koşu seç.
    page.evaluate("""()=>{document.querySelector('#predictiveNow').click();
        const h=document.querySelector('#ph-horizon');h.value='6';
        h.dispatchEvent(new Event('change',{bubbles:true}));}""")
    page.wait_for_selector('#ph-robot[aria-busy="false"]')
    assert not errors,errors
    assert page.is_checked('#ph-predictive') and page.input_value('#ph-horizon')=='6'
    assert page.inner_text('.pv-steps')=='18/18' and page.inner_text('.pv-loss')=='0 ms'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    print('Worker ve WebGL kapalıyken yeni denge deneyi geçti.',flush=True)
    b.close()
