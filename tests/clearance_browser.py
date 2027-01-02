"""Yüksek engebe deneyi, alt adım kanıtı ve aynı ayarlarla karşılaştırma."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import csv, os
URL=(Path(__file__).resolve().parents[1]/'ThemyArc.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--num-raster-threads=1','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1320,'height':880},offline=True)
    # Uzun Worker kabulünde bellek baskısını azaltmak için 2B yedek
    # çizim kullan; kısa üçüncü koşu WebGL'yi ayrıca sınar.
    page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(kind,...args) {
            return kind==='webgl'?null:get.call(this,kind,...args);
        };""")
    page.set_default_timeout(240000)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    ready=lambda:page.wait_for_selector('#ph-robot[aria-busy="false"]')
    page.click('#clearanceNow')
    ready()
    assert not errors,errors
    assert page.is_checked('#ph-predictive') and page.is_checked('#ph-clearance')
    assert page.input_value('#ph-roughness')=='18'
    assert page.input_value('#ph-horizon')=='30' and page.input_value('#ph-surface')=='ridge'
    assert page.inner_text('.cv-steps')=='90/90'
    assert page.inner_text('.cv-loss')=='0 ms'
    assert 'Hedef tamamlandı' in page.inner_text('.cv-status')
    assert int(page.inner_text('.cv-adapted'))>0
    assert page.is_disabled('#ph-compare-predictive')
    assert page.locator('.cv-events button').count()==90
    page.locator('.cv-events button').nth(4).click()
    assert page.locator('.cv-events button').nth(4).get_attribute('aria-current')=='step'
    assert 'Doğrulandı' in page.inner_text('.cv-plan')
    for width in [320,390,510,600,785,820,990,1320,1440]:
        page.set_viewport_size({'width':width,'height':880})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
        overflow=page.evaluate("""Array.from(document.querySelectorAll('#physics button')).filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.textContent)""")
        assert not overflow,(width,overflow)
    with page.expect_download() as dl:page.click('#ph-csv')
    with dl.value.path().open(encoding='utf8',newline='') as f:rows=list(csv.DictReader(f))
    assert rows and all(None not in row and None not in row.values() for row in rows)
    assert all(r['clearance_enabled']=='1' for r in rows)
    assert any(r['clearance_early_boost_mm'] and float(r['clearance_early_boost_mm'])>0 for r in rows)
    assert set(int(r['audit_step']) for r in rows if r['audit_confirmed']=='1')==set(range(1,91))
    assert all(int(r['contacts'])>=2 for r in rows if float(r['time_s'])>=3.02)
    page.click('#ph-compare-clearance')
    ready()
    assert not errors,errors
    assert not page.is_checked('#ph-clearance') and page.is_checked('#ph-predictive')
    assert page.inner_text('.cv-steps')=='90/90'
    assert 'Seyrek kayıt: 89 adım' in page.inner_text('.cv-distance')
    assert page.inner_text('.cv-loss')=='0 ms'
    assert page.is_visible('.cv-result')
    print(page.inner_text('.cv-result'),flush=True)
    with page.expect_download() as dl:page.click('#ph-csv')
    with dl.value.path().open(encoding='utf8',newline='') as f:rows=list(csv.DictReader(f))
    assert all(r['clearance_enabled']=='0' for r in rows)
    assert 'clearance_early_boost_mm' not in rows[0]
    assert set(int(r['audit_step']) for r in rows if r['audit_confirmed']=='1')==set(range(1,91))
    page.evaluate("""()=>{const h=document.querySelector('#ph-horizon');h.value='3';
        h.dispatchEvent(new Event('change',{bubbles:true}));
        document.querySelector('#ph-predictive').click();}""")
    ready()
    assert not errors,errors
    assert page.is_disabled('#ph-clearance') and page.is_hidden('#ph-clearance-view')
    print('90 adım, fizik kanıtı, CSV, karşılaştırma, bağımlılıklar ve dar ekranlar geçti.',flush=True)
    page.close()
    page=b.new_page(viewport={'width':390,'height':880},offline=True)
    page.set_default_timeout(240000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""window.Worker=undefined;
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(kind,...args) {
            return kind==='webgl'?null:get.call(this,kind,...args);
        };""")
    page.goto(URL)
    page.evaluate("""()=>{document.querySelector('#clearanceNow').click();
        const h=document.querySelector('#ph-horizon');h.value='6';
        h.dispatchEvent(new Event('change',{bubbles:true}));}""")
    page.wait_for_selector('#ph-robot[aria-busy="false"]')
    assert not errors,errors
    assert page.inner_text('.cv-steps')=='18/18' and page.inner_text('.cv-loss')=='0 ms'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    print('Worker ve WebGL kapalıyken uyarlanan adım deneyi geçti.',flush=True)
    page.close()
    page=b.new_page(viewport={'width':1320,'height':880},offline=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(240000)
    page.goto(URL)
    page.evaluate("""()=>{document.querySelector('#clearanceNow').click();
        const h=document.querySelector('#ph-horizon');h.value='3';
        h.dispatchEvent(new Event('change',{bubbles:true}));}""")
    page.wait_for_selector('#ph-robot[aria-busy="false"]')
    assert not errors,errors
    assert page.inner_text('.cv-steps')=='9/9'
    print('Normal WebGL/Worker kısa deney geçti.',flush=True)
    b.close()
