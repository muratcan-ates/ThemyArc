"""Çevrimdışı fizik laboratuvarı için Playwright kabul testleri."""
import csv
import math
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "ThemyArc.html").as_uri()


def test_page(browser, fallback=False):
    page = browser.new_page(viewport={"width": 1280, "height": 900}, offline=True)
    page.set_default_timeout(15000)
    errors, workers = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("worker", lambda worker: workers.append(worker))
    if fallback:
        page.add_init_script("""
            window.Worker=undefined;
            const get=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(kind,...args){
                return kind==='webgl'?null:get.call(this,kind,...args);
            };
        """)
    page.goto(URL)
    click, text = page.click, page.inner_text

    def ready():
        page.wait_for_selector('#ph-robot[aria-busy="false"]')
        assert not errors, errors
        assert 'NaN' not in text('#physics') and 'Infinity' not in text('#physics')
        assert page.is_enabled('#ph-csv'), text('#ph-state')

    def change(key, value):
        page.locator('#' + key).evaluate(
            "(el,x)=>{el.value=x;el.dispatchEvent(new Event('input',{bubbles:true}))}", value
        )

    def download():
        with page.expect_download() as dl:
            click('#ph-csv')
        with dl.value.path().open(encoding='utf-8', newline='') as f:
            rows = list(csv.DictReader(f))
        assert rows and all(float(b['time_s']) > float(a['time_s']) for a, b in zip(rows, rows[1:]))
        for r in rows:
            legs = range(1, int(r['leg_count']) + 1)
            assert None not in r and None not in r.values()
            for key in ('fx_n', 'fy_n'):
                total = sum(float(r[f'leg_{i}_{key}']) for i in legs)
                assert math.isclose(total, float(r[key]), abs_tol=1e-8)
            assert max(float(r[f'leg_{i}_peak_nm']) for i in legs) == float(r['peak_nm'])
            assert float(r['peak_nm']) <= float(r['torque_limit_nm']) + 1e-8
        return rows

    click('#walkNow')
    ready()
    assert bool(workers) != fallback
    assert '108,15 mm' in text('#ph-metrics')
    click('#ph-peak')
    assert text('#ph-f') == '13,49 N'
    click('#ph-torque-peak')
    assert text('#ph-tau') == '0,252 N·m'
    click('#ph-land')
    ready()
    click('#ph-peak')
    assert text('#ph-f') == '94,39 N'
    assert '0,2094' in text('#ph-now')
    if fallback:
        assert not errors
        page.close()
        print('Worker ve WebGL kapalıyken iki deney de geçti.')
        return

    click('#ph-impact')
    assert text('#ph-x') == '203,9 mm' and '0,2039' in text('#ph-now')
    page.press('#ph-time', 'ArrowRight')
    assert float(page.input_value('#ph-time')) > .2039
    change('ph-time', .248)
    assert text('#ph-status') == 'Sekme'
    click('#ph-pin')
    landing = download()
    assert len(landing) >= 501 and landing[0]['energy_j'] == '1'
    assert math.isclose(max(float(r['fy_n']) for r in landing), 94.385, abs_tol=.001)
    click('#ph-walk')
    ready()
    assert page.is_hidden('#ph-clear')
    click('#ph-pin')
    page.evaluate("""()=>{
        document.getElementById('ph-land').click();
        document.getElementById('ph-clear').click();
    }""")
    ready()
    assert page.is_visible('#ph-clear') and 'Referans ·' in text('#ph-saved')
    click('#ph-walk')
    ready()
    assert 'adım 60 mm' in text('#ph-saved')
    change('ph-mu', 0)
    ready()
    assert 'Fark -108,15 mm' in text('#ph-metrics')
    walked = download()
    assert all(float(r['x_m']) == 0 and float(r['fx_n']) == 0 for r in walked)
    assert len(walked) >= 401
    page.select_option('#ph-preset','weak')
    ready()
    assert 'Destek yetersiz' in text('#ph-state')
    assert download()[-1]['early_stop'] == '1'
    click('#ph-reset')
    ready()
    assert page.is_hidden('#ph-clear')
    click('#ph-play')
    page.wait_for_function("Number(document.getElementById('ph-time').value)>0")
    click('[data-tab="boost"]')
    paused = page.input_value('#ph-time')
    page.wait_for_timeout(100)
    assert page.input_value('#ph-time') == paused

    # Nitro kısa salımının güç sınırından sonraki enerjisi 0,735 J.
    change('bo-mass', 1.5)
    change('bo-fastMs', 150)
    change('bo-charge', 1.4)
    change('bo-in', 1.5)
    change('bo-eff', 35)
    change('bo-angle', 30)
    click('#landNow')
    ready()
    assert '0,735 J' in text('#ph-value-energy') and '1,5 kg' in text('#ph-value-mass')
    assert '30' in text('#ph-value-angle')
    assert text('#bo-fastRange') in text('#ph-metrics')
    click('#ph-start')
    click('#ph-end')
    click('[data-curve="y"]')
    assert 'Kalça yüksekliği' in text('#ph-key')
    page.locator('#ph-plot').click(position={'x':180, 'y':50})
    assert 0 < float(page.input_value('#ph-time')) < 1
    for camera in ('side', 'top', 'iso'):
        click('#ph-' + camera)
    page.press('#ph-robot','ArrowUp')
    for width in (320, 390, 510, 600, 785, 820, 990, 1320):
        page.set_viewport_size({'width':width, 'height':810})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), width
        assert page.evaluate("""Array.from(document.querySelectorAll('#physics button:not([hidden])'))
            .every(el=>el.scrollWidth<=el.clientWidth+1)"""), width
    page.set_viewport_size({'width':1120, 'height':855})
    click('#ph-model')
    click('[data-count="4"]')
    click('#soloSwing')
    click('#walkNow')
    ready()
    assert '4 bacak · Dalga' in text('#ph-profile')
    click('#ph-model')
    change('gheight',215)
    click('#walkNow')
    ready()
    assert page.is_disabled('#ph-play') and 'erişim dışında' in text('#ph-state')
    click('#ph-land')
    ready()
    assert page.is_disabled('#ph-impact') and page.is_disabled('#ph-play')
    assert len(download()) == 1
    click('#ph-model')
    click('#resetAll')
    click('[data-count="8"]')
    click('#walkNow')
    ready()
    assert page.is_enabled('#ph-play')
    assert not errors, errors
    print('Çevrimdışı fizik, aktif Worker, iki CSV, referans, Nitro, erken durma ve sekiz genişlik geçti.')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch(
            executable_path=os.getenv("CHROMIUM_PATH"),
            args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
        )
        test_page(chromium)
        test_page(chromium, fallback=True)
        chromium.close()
