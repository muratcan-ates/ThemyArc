"""30 mm dengeli yerleşim: fizik kanıtı, UI, CSV ve kıyas."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import csv, os
URL=(Path(__file__).resolve().parents[1]/'ThemyArc.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--num-raster-threads=1','--disable-dev-shm-usage'])
    canvas_fallback="""const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(kind,...args){
          return kind==='webgl'?null:get.call(this,kind,...args);
        };"""
    page=b.new_page(viewport={'width':1320,'height':880},offline=True)
    page.add_init_script(canvas_fallback)
    page.set_default_timeout(240000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    ready=lambda:page.wait_for_selector('#ph-robot[aria-busy="false"]')
    page.click('#terrainPlanNow')
    ready()
    assert not errors,errors
    assert page.is_checked('#ph-terrainPlan') and page.is_checked('#ph-replan') and page.is_checked('#ph-clearance') and page.is_checked('#ph-predictive')
    assert page.input_value('#ph-roughness')=='30' and page.input_value('#ph-horizon')=='30'
    assert page.input_value('#ph-surface')=='ridge'
    assert page.inner_text('.cv-steps')=='90/90' and page.inner_text('.cv-loss')=='0 ms'
    assert page.is_visible('.cv-replan') and page.is_disabled('#ph-compare-clearance') and page.is_disabled('#ph-compare-replan')
    assert 'Etkin' in page.inner_text('.cv-rp-status')
    assert page.locator('.cv-events button').count()==90
    page.locator('.cv-events button').nth(4).click()
    assert page.locator('.cv-events button').nth(4).get_attribute('aria-current')=='step'
    assert 'Doğrulandı' in page.inner_text('.cv-plan')
    assert page.inner_text('.cv-rp-peak')!='—'
    assert page.is_visible('.cv-terrain-plan') and page.inner_text('.cv-tp-tilt')!='—'
    assert page.inner_text('.cv-tp-foothold')!='—'
    print('30 mm tümsekte gerçek 90/90 adım, 0 ms destek kaybı ve seçili plan kontrolü geçti.',flush=True)
    for width in [320,390,510,600,785,820,990,1320,1440]:
        page.set_viewport_size({'width':width,'height':880})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
        overflow=page.evaluate("""Array.from(document.querySelectorAll('#physics button')).filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.textContent)""")
        assert not overflow,(width,overflow)
    with page.expect_download() as dl:page.click('#ph-csv')
    with dl.value.path().open(encoding='utf8',newline='') as f:rows=list(csv.DictReader(f))
    assert rows and all(None not in x and None not in x.values() for x in rows)
    assert all(r['terrain_plan_enabled']=='1' and r['replan_enabled']=='1' for r in rows)
    assert any(float(r['terrain_transfer_reduction_mm'] or 0)>0 for r in rows)
    assert any(float(r['terrain_x_offset_mm'] or 0)!=0 or float(r['terrain_z_offset_mm'] or 0)!=0 for r in rows)
    assert all(abs(float(r['terrain_x_offset_mm'] or 0))<=18 and abs(float(r['terrain_z_offset_mm'] or 0))<=12 for r in rows)
    assert any(r['replan_support_active']=='1' for r in rows)
    assert all(r['replan_landing_extra_cushion']=='' or 0<=float(r['replan_landing_extra_cushion'])<=.25 for r in rows)
    assert any(r['replan_base_peak_phase'] and float(r['replan_peak_phase'])!=float(r['replan_base_peak_phase']) for r in rows)
    assert set(int(r['audit_step']) for r in rows if r['audit_confirmed']=='1')==set(range(1,91))
    assert all(int(r['contacts'])>=2 for r in rows if float(r['time_s'])>=3.02)
    page.click('#ph-compare-terrain-plan')
    ready()
    assert not errors,errors
    assert not page.is_checked('#ph-terrainPlan') and page.is_checked('#ph-replan') and page.is_checked('#ph-clearance') and page.is_checked('#ph-predictive')
    assert page.inner_text('.cv-steps')=='90/90'
    assert '4,043 ms' in page.inner_text('.cv-loss')
    assert page.is_visible('.cv-tp-result')
    print(page.inner_text('.cv-tp-result'),flush=True)
    with page.expect_download() as dl:page.click('#ph-csv')
    with dl.value.path().open(encoding='utf8',newline='') as f:rows=list(csv.DictReader(f))
    assert all(r['terrain_plan_enabled']=='0' and r['replan_enabled']=='1' for r in rows)
    assert 'terrain_transfer_reduction_mm' not in rows[0]
    page.evaluate("""()=>{const h=document.querySelector('#ph-horizon');h.value='3';
      h.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#ph-clearance').click();}""")
    ready()
    assert not errors,errors
    assert page.is_disabled('#ph-replan') and page.is_disabled('#ph-terrainPlan') and page.is_hidden('.cv-replan')
    print('CSV, v0.19 hareket kıyası, bağımlılıklar ve dar ekranlar geçti.',flush=True)
    page.close()
    page=b.new_page(viewport={'width':390,'height':880},offline=True)
    page.add_init_script('window.Worker=undefined;'+canvas_fallback)
    page.set_default_timeout(240000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    page.evaluate("""()=>{document.querySelector('#terrainPlanNow').click();
      const h=document.querySelector('#ph-horizon');h.value='6';
      h.dispatchEvent(new Event('change',{bubbles:true}));}""")
    page.wait_for_selector('#ph-robot[aria-busy="false"]')
    assert not errors,errors
    assert page.inner_text('.cv-steps')=='18/18' and page.inner_text('.cv-loss')=='0 ms'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    print('Worker ve WebGL kapalı kısa deney geçti.',flush=True)
    page.close()
    page=b.new_page(viewport={'width':1320,'height':880},offline=True)
    page.set_default_timeout(240000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    page.evaluate("""()=>{document.querySelector('#terrainPlanNow').click();
      const h=document.querySelector('#ph-horizon');h.value='3';
      h.dispatchEvent(new Event('change',{bubbles:true}));}""")
    page.wait_for_selector('#ph-robot[aria-busy="false"]')
    assert not errors,errors
    assert page.inner_text('.cv-steps')=='9/9' and page.inner_text('.cv-loss')=='0 ms'
    print('Normal Worker ve WebGL kısa deney geçti.',flush=True)
    b.close()
