"""30 mm sırt, 90 fiziksel adım: gerçek geçiş kanıtı, kıyas ve çevrimdışı CSV."""
import csv
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

URL = (Path(__file__).resolve().parents[1] / 'ThemyArc.html').as_uri()


def feet(value):
    return {int(leg): float(x) for leg, x in (pair.split(':') for pair in value.split('|'))}


def events(value):
    return [(kind, float(t)) for kind, t in (pair.split(':') for pair in value.split('|'))] if value else []


with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.getenv('CHROMIUM_PATH'),
        args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader',
              '--num-raster-threads=1', '--disable-dev-shm-usage'],
    )
    page = b.new_page(viewport={'width': 1320, 'height': 880}, offline=True)
    page.set_default_timeout(240000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    ready = lambda: page.wait_for_selector('#ph-robot[aria-busy="false"]')

    def export(enabled):
        with page.expect_download(timeout=30000) as dl:
            page.click('#ph-csv')
        with dl.value.path().open(encoding='utf8', newline='') as f:
            rows = list(csv.DictReader(f))
        assert rows and all(None not in r and None not in r.values() for r in rows)
        assert all(r['traverse_plan_enabled'] == str(enabled) for r in rows)
        assert all(r['mobility_plan_enabled'] == '1' for r in rows)
        assert all(r['failed_leg'] == '4' for r in rows)
        assert rows[-1]['progress_completed_cycles'] == '30'
        assert rows[-1]['early_stop'] == '0'
        assert all(not r['traverse_safe_full'] for r in rows[:-1])
        return rows

    page.evaluate("()=>document.querySelector('#traversePlanNow').click()")
    ready()
    assert not errors, errors
    for flag in ['traversePlan', 'mobilityPlan', 'stabilityPlan', 'terrainPlan',
                 'replan', 'clearance', 'predictive']:
        assert page.is_checked('#ph-' + flag), flag
    assert page.input_value('#ph-roughness') == '30'
    assert page.input_value('#ph-horizon') == '30'
    assert page.input_value('#ph-surface') == 'ridge'
    assert page.inner_text('.cv-steps') == '90/90'
    assert page.inner_text('.cv-loss') == '0 ms'
    assert page.inner_text('.cv-tr-result-status') == '90 adım / destek / geçiş doğrulandı'
    assert page.inner_text('.cv-tr-crest') == 'Yüklü temas doğrulandı'
    assert page.inner_text('.cv-tr-exit') == '3/3 ayak'
    assert '%5 iniş sınırı' in page.inner_text('.cv-tr-note')
    assert page.locator('.cv-tr-footrow').count() == 3
    assert page.is_disabled('#ph-compare-mobility-plan')
    assert not page.is_disabled('#ph-compare-traverse-plan')
    assert page.inner_text('.cv-tr-jump') == 'Çıkış kanıtına git'
    for width in [320, 390, 820, 1320]:
        page.set_viewport_size({'width': width, 'height': 880})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), width
    print('90/90, sıfır destek kaybı, üç ayak çıkışı ve dar ekranlar geçti.', flush=True)

    rows = export(1)
    last = rows[-1]
    assert last['traverse_status'] == 'traversed'
    assert last['traverse_safe_full'] == '1'
    assert last['traverse_all_rear_crest_reached'] == '1'
    assert float(last['traverse_crest_x_mm']) == 120
    threshold = float(last['traverse_exit_x_mm'])
    assert abs(threshold - 249.811379) < 1e-6
    history = events(last['traverse_events'])
    crest = float(last['traverse_all_crest_s'])
    confirm = float(last['traverse_confirmed_exit_s'])
    candidate = max(t for kind, t in history if kind == 'exitCandidate' and t <= confirm)
    assert ('crest', crest) in history and ('exitConfirmed', confirm) in history
    assert crest < candidate < confirm
    assert confirm - candidate >= 4 - 1e-8
    assert float(last['traverse_hold_s']) >= 4 - 1e-8
    assert float(last['traverse_body_x_mm']) >= threshold
    latest, maximum = feet(last['traverse_foot_last_x_mm']), feet(last['traverse_foot_max_x_mm'])
    assert set(latest) == set(maximum) == {1, 2, 3}
    assert all(maximum[i] >= latest[i] >= threshold for i in latest)
    assert any(r['traverse_adjusted'] == '1' for r in rows)
    active = float(last['progress_net_final_mm'])
    page.click('.cv-tr-jump')
    jump = float(page.input_value('#ph-time'))
    # The timeline chooses the nearest stored frame, while the audit keeps exact substep times.
    nearest = min((float(r['time_s']) for r in rows), key=lambda t: abs(t - confirm))
    assert abs(jump - nearest) < 1e-7, (jump, nearest, confirm)
    assert 'Seçili an' in page.inner_text('.cv-tr-live')
    print(f'Etkin CSV: {active:.3f} mm, tepe {crest:.6f}s, çıkış {confirm:.6f}s.', flush=True)

    page.click('#ph-compare-traverse-plan')
    ready()
    assert not errors, errors
    assert not page.is_checked('#ph-traversePlan') and page.is_checked('#ph-mobilityPlan')
    assert page.inner_text('.cv-steps') == '90/90'
    assert page.inner_text('.cv-loss') == '0 ms'
    assert page.inner_text('.cv-tr-status') == 'Yalnız ölçüm'
    assert page.inner_text('.cv-tr-result-status') == 'Tepeye yaklaşıyor'
    assert page.inner_text('.cv-tr-exit') == '2/3 ayak'
    assert page.inner_text('.cv-tr-jump') == 'Arka ayak ölçümüne git'
    assert page.is_visible('.cv-tr-result')
    comparison = page.inner_text('.cv-tr-result')
    assert 'v0.22' in comparison and 'v0.23' in comparison
    rows = export(0)
    last = rows[-1]
    assert last['traverse_status'] == 'approach' and last['traverse_safe_full'] == '0'
    assert not last['traverse_confirmed_exit_s'] and not last['traverse_events']
    assert last['traverse_all_rear_crest_reached'] == '0'
    assert feet(last['traverse_foot_max_x_mm'])[3] < float(last['traverse_crest_x_mm'])
    baseline = float(last['progress_net_final_mm'])
    assert active > baseline
    print(f'v0.22 kıyas CSV: {baseline:.3f} mm, arka ayağa {float(last["traverse_remaining_rear_mm"]):.3f} mm kaldı.', flush=True)
    b.close()
