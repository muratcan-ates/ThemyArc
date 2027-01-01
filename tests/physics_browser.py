"""Çevrimdışı fizik laboratuvarı için Playwright kabul testleri."""
import csv
import math
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "ThemyArc.html").as_uri()


def terrain_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#roughNow')
    ready()
    assert page.is_checked('#ph-adapt') and page.is_checked('#ph-stabilize')
    assert '112,77 mm' in text('#ph-metrics') and '11,77 mm' in text('#ph-metrics')
    assert len(set(page.locator('#ph-footsteps button span:last-child').all_inner_texts())) == 8
    click('#ph-most-tilt')
    assert '2,526' in text('#ph-now') and '0,04°' in text('#ph-tilt')
    assert '0,039°' in text('#ph-pitch') and '0,011°' in text('#ph-roll')
    click('#ph-footsteps button:nth-child(5)')
    assert 'Sol 3' in text('#ph-key') and 'Sol 3' in text('#ph-foot-detail')
    assert page.locator('#ph-footsteps button:nth-child(5)').get_attribute('aria-pressed') == 'true'
    if not fallback:
        rows = download()
        assert rows[0]['mode'] == 'rough' and rows[0]['terrain'] == 'ripples'
        assert rows[-1]['early_stop'] == '0' and float(rows[-1]['time_s']) == 4
        for r in rows:
            assert r['adapt'] == r['stabilize'] == '1'
            pitch, roll, tilt = [math.radians(float(r[k+'_deg'])) for k in ('pitch','roll','tilt')]
            assert math.isclose(math.cos(tilt), math.cos(pitch)*math.cos(roll),abs_tol=1e-12)
            for i in range(1,9):
                k = f'leg_{i}_'
                x, y, z = [float(r[k+'foot_'+axis+'_m']) for axis in 'xyz']
                a = 2*math.pi*(x/.34 + z/.60)
                b = 2*math.pi*(x/.55 - z/.38)
                ground = .012*(.56*math.sin(a)+.44*math.sin(b))
                assert math.isclose(ground,float(r[k+'ground_m']),abs_tol=1e-10)
                if float(r[k+'fy_n'])>0:
                    assert y <= ground+1e-10
                assert abs(float(r[k+'adjustment_m'])) <= .012
        assert math.isclose(float(rows[-1]['z_m']),-.00017613,abs_tol=1e-7)
        for name in ('front','side','top','iso'):
            click('#ph-'+name)
        for key, label in [('z','Yanal konum'), ('roll','Sağ / sol'), ('pitch','Ön / arka'), ('y','Dikey açıklık')]:
            click(f'[data-curve="{key}"]')
            assert label in text('#ph-key')
        click('#ph-compare-adapt')
        ready()
        assert not page.is_checked('#ph-adapt')
        assert '1,266°' in text('#ph-metrics') and '%96,8' in text('#ph-gain')
        assert all(float(row['leg_1_adjustment_m'])==0 for row in download())
        widths()
        click('#ph-compare')
        ready()
        assert not page.is_checked('#ph-stabilize') and 'Dengeleme' in text('#ph-gain')
        click('#ph-reset')
        ready()
        assert page.is_hidden('#ph-gain')
        for surface in ('cross','ridge','flat'):
            page.select_option('#ph-surface',surface)
            ready()
            assert page.is_hidden('#ph-roughness') == (surface=='flat')
        assert all(v=='0 mm' for v in page.locator('#ph-footsteps button span:last-child').all_inner_texts())
        assert all(r['roughness_mm']=='0' and r['terrain']=='flat' for r in download())
        page.select_option('#ph-surface','ripples')
        change('ph-roughness',25)
        ready()
        assert 'Erişim sınırı' in text('#ph-state')
        page.select_option('#ph-preset','weak')
        ready()
        assert page.input_value('#ph-roughness')=='25'
        assert 'Destek yetersiz' in text('#ph-state') and download()[-1]['early_stop']=='1'
        click('#ph-reset')
        ready()
    click('#ph-model')


def endurance_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#enduranceNow')
    ready()
    assert page.is_checked('#ph-endurance') and page.is_checked('#ph-thermal') and page.is_checked('#ph-sag')
    assert page.input_value('#ph-horizon') == '6' and page.is_hidden('#ph-short-walk')
    assert '6/6' in text('.ev-status') and '18 adım' in text('.ev-status')
    assert text('.ev-actual') == '—' and page.locator('.ev-path').get_attribute('d').startswith('M')
    click('.ev-at')
    assert math.isclose(float(page.input_value('#ph-time')), 15.02, abs_tol=.003)
    assert 'tahmini menzil' in text('.ev-now')
    click('[data-run-case="verify"]')
    ready()
    assert 'Pil bitti' in text('.ev-status') and text('.ev-drawn') == '36 J'
    assert '67,94 mm' == text('.ev-actual') and '67,63 mm' == text('.ev-phase')
    click('.ev-finish')
    assert '0 J' in text('.ev-now')
    if not fallback:
        widths()
        rows = download()
        assert all(math.isclose(float(r['electric_j'])+3600*float(r['loss_wh']),3600*float(r['draw_wh']),abs_tol=1e-7) for r in rows)
        assert math.isclose(float(rows[-1]['draw_wh'])*3600,36,abs_tol=1e-8)
        assert all(not r['forecast_m'] for r in rows if float(r['time_s'])<15.02-1e-9)
        assert math.isclose(float(rows[-1]['actual_m']),.067939292,abs_tol=1e-7)
        assert abs(float(rows[-1]['phase_error_pct'])) < 1
        assert any(float(r['terminal_v'])<float(r['open_v']) for r in rows)
        assert all(not r['leg_4_yaw_limit_nm'] for r in rows if r['leg_4_disabled']=='1')
        click('[data-run-case="hot"]')
        ready()
        assert '0,641 N·m' in text('.ev-limit')
        page.uncheck('#ph-thermal')
        ready()
        assert float(text('.ev-limit').split()[0].replace(',','.'))>1.15
        page.uncheck('#ph-sag')
        ready()
        assert '12 V' == text('.ev-voltage') and page.is_disabled('#ph-resistanceOhm')
        page.uncheck('#ph-endurance')
        ready()
        assert page.is_hidden('#ph-endurance-view') and page.is_visible('#ph-short-walk')
    click('#ph-model')
    print('Uzun yürüyüş, ısıl sınır, gerilim, menzil tahmini ve kayıt geçti.', flush=True)


def power_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#powerNow')
    ready()
    assert page.is_checked('#ph-power') and page.is_checked('#ph-tracking')
    assert page.input_value('#ph-priority') == 'auto' and page.is_hidden('#ph-legacy-economy')
    assert '9/9' in text('.fp-verdict') and 'mWh' in text('.pw-used')
    assert page.locator('.pw-choices button').count() == 9
    assert page.locator('.pw-line').get_attribute('d').count('L') == 600
    click('.pw-choices button:nth-child(2)')
    assert 'Denge' in text('.pw-explain') and '2. adım' in text('.fp-title')
    click('.pw-jump')
    assert 9.7 < float(page.input_value('#ph-time')) < 9.8
    if not fallback:
        widths()
        rows = download()
        assert all(r['priority_setting'] == 'auto' and r['knee_tracking'] == '1' for r in rows)
        assert all(math.isclose(float(r['electric_j']), 3600*float(r['used_wh']), abs_tol=1e-8) for r in rows)
        assert all(float(a['charge_pct']) >= float(b['charge_pct']) for a, b in zip(rows, rows[1:]))
        assert {'pace', 'balance'} <= {r['priority_mode'] for r in rows}
        assert any(r['priority_reason'] == 'tracking' and float(r['decision_error_deg']) >= 3 for r in rows)
        assert 3 < max(float(r['tracking_error_deg']) for r in rows) < 4
        del rows
        click('#ph-compare-tracking')
        ready()
        assert not page.is_checked('#ph-tracking') and 'Önceki hata' in text('.pw-result')
        assert 'servo hatası' in text('#ph-gain')
        click('[data-power-case="low"]')
        ready()
        assert page.input_value('#ph-charge') == '20.04'
        assert 'Enerji' in text('.pw-choices') and not page.is_visible('.pw-result')
        click('[data-power-case="warm"]')
        ready()
        assert 'Motor sıcak' in text('.pw-explain') and '55' in text('.pw-heat')
        page.select_option('#ph-priority', 'balance')
        ready()
        assert page.locator('.pw-choices b').all_inner_texts() == ['Denge']*9
        click('[data-power-case="empty"]')
        ready()
        assert 'Batarya tükendi' in text('.pw-heading') and text('.fp-cost') == '—'
        last = download()[-1]
        assert last['battery_empty'] == '1' and float(last['charge_pct']) == 0
        assert math.isclose(float(last['electric_j']), 18, abs_tol=1e-8)
        assert not last['walk_j_per_m']
        change('ph-charge', 0)
        ready()
        assert page.locator('.pw-choices button').count() == 0
        assert len(download()) == 1
    click('#ph-model')
    print('Öncelik, servo hatası, sıcaklık, şarj ve karar geçmişi geçti.', flush=True)


def route_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#routeNow')
    ready()
    assert page.is_hidden('#ph-power-view') and page.is_visible('#ph-legacy-economy')
    assert page.input_value('#ph-route') == 'pair'
    assert page.is_checked('#ph-avoid') and page.is_checked('#ph-economy')
    assert page.is_visible('#ph-route-view') and '9/9' in text('.fp-verdict')
    assert 'J/m' in text('.fp-cost') and 'mm' in text('.fp-margin')
    assert 'Enerji hedefi' in text('.fp-eco')
    assert page.locator('.fp-steps button').count() == 9
    assert page.locator('.fp-turn').count() >= 2
    assert page.locator('.fp-map polyline').count() == 2
    click('.fp-steps button:nth-child(4)')
    assert '4. adım' in text('.fp-title') and 'Planlanan açıklık' in text('.fp-scan')
    assert abs(float(page.input_value('#ph-time'))-7.02) < 1e-7
    click('.fp-jump')
    if not fallback:
        widths()
        rows = download()
        assert all(r['course'] == 'pair' and r['avoid'] == r['economy'] == '1' for r in rows)
        assert all(r['posts_mm'] == '170/-105/4|190/102/4' for r in rows)
        assert all(float(r['actual_gap_mm']) > 0 and r['obstacle_hit'] == '0' for r in rows)
        assert any(float(r['side_mm'] or 0) != 0 for r in rows)
        assert float(rows[-1]['walk_j']) > 0 and float(rows[-1]['walk_j_per_m']) > 0
        assert all(not r['walk_j_per_m'] for r in rows[:-1])
        click('#ph-compare-economy')
        ready()
        assert not page.is_checked('#ph-economy') and 'J/m' in text('#ph-gain')
        assert 'servo hatası' in text('#ph-gain')
        assert '9/9' in text('.fp-verdict') and 'kapalı' in text('.fp-eco')
        click('#ph-compare-avoid')
        ready()
        assert 'kesiş' in text('.fp-verdict') and 'kesiş' in text('#ph-gain')
        assert text('.fp-cost') == '—'
        rows = download()
        assert rows[-1]['obstacle_hit'] == '1' and rows[-1]['walk_j_per_m'] == ''
        page.select_option('#ph-route', 'wall')
        page.check('#ph-avoid')
        ready()
        assert 'Açık yol bulunamadı' in text('.fp-verdict') and text('.fp-cost') == '—'
        assert page.locator('.fp-stop').count() == 1
        page.select_option('#ph-route', 'custom')
        change('ph-postX', 190)
        ready()
        assert page.is_visible('#ph-route-custom') and '9/9' in text('.fp-verdict')
        assert all(r['course'] == 'custom' and r['posts_mm'] == '190/102/4' for r in download())
        # Başlangıçtaki ayağın üstüne engel yerleştirilirse karar listesi boş kalır.
        change('ph-postX', 110)
        change('ph-postZ', -118)
        change('ph-postR', 25)
        ready()
        assert 'kesiş' in text('.fp-verdict') and not page.is_visible('.fp-graphic')
        initial = download()
        assert len(initial) == 1 and initial[0]['obstacle_hit'] == '1' and not initial[0]['walk_j']
    click('#ph-model')
    print('Parkur, yanal basış, enerji karşılaştırması ve engel denetimi geçti.', flush=True)


def contact_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#contactNow')
    ready()
    assert page.is_checked('#ph-localControl') and page.is_checked('#ph-autoRescue')
    assert page.is_disabled('#ph-mu') and page.is_hidden('.tv-surface')
    assert page.input_value('#ph-dropMM') == '9' and page.is_disabled('#ph-dropLeg option[value="3"]')
    assert '9/9 adım' in text('.rv-outcome') and '0 ms' in text('.tv-support')
    jumps = page.locator('.cv-jumps button')
    assert jumps.count() == 4 and page.locator('.cv-card').count() == 4
    for i, stage in enumerate(('idle', 'searching', 'searching', 'landed')):
        jumps.nth(i).click()
        assert page.get_attribute('.cv-state', 'data-phase') == stage, text('.cv-state')
        assert jumps.nth(i).get_attribute('aria-current') == 'true'
    assert page.locator('.cv-grip').all_inner_texts() == [
        'Tahmin 0,65', 'Tahmin 0,25', 'Tahmin 0,45', 'Yük yok']
    assert 'Aşağı 9 mm' in text('.cv-command')
    assert 'Adım 2' in text('.cv-motor') and 'Yatay hedef' in text('.cv-motor')
    assert 'Yük doğrulandı' in text('#ph-status')
    if not fallback:
        widths()
        rows = download()
        assert all(r['friction'] == r['initial_friction'] == '' and r['local_control'] == '1' for r in rows)
        assert [rows[-1][f'leg_{i}_friction'] for i in range(1, 5)] == ['0.65', '0.25', '0.45', '0.55']
        assert [rows[-1][f'leg_{i}_mu_estimate'] for i in range(1, 5)] == ['0.65', '0.25', '0.45', '']
        assert {r['rescue_stage'] for r in rows} == {'idle', 'searching', 'landed'}
        assert all(0 < float(r['lift_peak_ms']) < float(r['horizontal_end_ms']) <= 90
                   for r in rows if r['lift_peak_ms'])
        assert all(r['rescue_leg'] == '1' and r['drop_active'] == '1' for r in rows if r['rescue_stage'] != 'idle')
        click('#ph-compare-rescue')
        ready()
        assert not page.is_checked('#ph-autoRescue') and jumps.count() == 3
        assert 'Yükün doğrulanması' in text('#ph-gain') and '49,52' in text('#ph-gain')
        click('#ph-compare-local')
        ready()
        assert not page.is_checked('#ph-localControl') and page.is_hidden('#ph-rescue-settings')
        assert 'takip hatası' in text('#ph-gain') and 'Ortak tahmin' in text('.cv-feet')
        assert page.input_value('#ph-mu-leg-1') == '0.25'
        click('#ph-compare-local')
        ready()
        change('ph-dropMM', 0)
        ready()
        assert 'Düşüş kapalı' in text('.cv-result') and jumps.count() == 0
        assert page.is_disabled('#ph-dropLeg') and page.is_hidden('#ph-compare-rescue')
        page.select_option('#ph-patch', '0.25')
        page.select_option('#ph-surfaceLeg', '0')
        change('ph-mu-leg-2', .47)
        ready()
        assert jumps.count() == 2
        for i, expected in enumerate(['0,25', '0,65']):
            jumps.nth(i).click()
            assert page.locator('.cv-real').all_inner_texts() == [
                'Yüzey μ '+expected, 'Yüzey μ 0,25', 'Yüzey μ 0,47', 'Yüzey μ 0,55']
        page.select_option('#ph-preset', 'ice')
        ready()
        assert page.is_enabled('#ph-mu') and not page.is_checked('#ph-independent')
    click('#ph-model')
    print('Bağımsız tutunma, yük kaybı, kurtarma ve karşılaştırma geçti.', flush=True)


def adaptive_case(page, ready, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#adaptiveNow')
    ready()
    assert page.is_checked('#ph-adaptive') and page.input_value('#ph-axis') == 'z'
    assert page.input_value('#ph-patch') == '0.65' and page.is_hidden('#ph-compare-traction')
    assert '9/9 adım' in text('.rv-outcome') and '0 ms' in text('.tv-support')
    assert text('.tv-estimate') == '—' and '0,25' in text('.tv-ground')
    buttons = page.locator('.tv-events button')
    assert buttons.count() == 4
    assert page.get_attribute('.tv-sensed', 'd').startswith('M')
    for i, (actual, estimate) in enumerate([('0,65', '0,25'), ('0,65', '0,65'),
                                            ('0,25', '0,65'), ('0,25', '0,25')]):
        buttons.nth(i).click()
        assert actual in text('.tv-ground') and estimate == text('.tv-estimate')
    click('.tv-steps button:nth-child(7)')
    assert '6 mm' in text('.tv-response')
    if not fallback:
        widths()
        rows = download()
        assert set(r['friction'] for r in rows) == {'0.25', '0.65'}
        assert all(r['adaptive'] == '1' and r['initial_friction'] == '0.25' for r in rows)
        assert rows[-1]['mu_changes'] == '2' and float(rows[-1]['under_two_ms']) == 0
        decisions = {r['swing_number']:r['grip_cut_mm'] for r in rows}
        assert decisions['4'] == '3' and decisions['7'] == '6'
        assert all(float(r['under_two_ms']) == 0 for r in rows)
        click('#ph-compare-adaptive')
        ready()
        assert not page.is_checked('#ph-adaptive') and page.input_value('#ph-patch') == '0.65'
        assert 'takip hatası' in text('#ph-gain') and 'ikiden az temas' in text('#ph-gain')
        assert 'v0.12' in text('#ph-compare-adaptive') and buttons.count() == 2
        assert '1,448 ms' in text('.tv-support')
    click('#ph-model')
    print('Değişen sürtünme, yüzey geçişleri ve iki sürümün karşılaştırması geçti.', flush=True)


def traction_case(page, ready, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#tractionNow')
    ready()
    assert page.is_checked('#ph-traction') and page.input_value('#ph-mu') == '0.25'
    assert text('.tv-estimate') == '—'
    assert '9/9 adım' in text('.rv-outcome') and not page.is_visible('.rv-outcome.rv-warn')
    assert page.locator('.tv-steps button').count() == 9
    click('.tv-first')
    assert text('.tv-estimate') == '0,25' and float(page.input_value('#ph-time')) < 3.02
    click('.tv-steps button:nth-child(3)')
    assert page.get_attribute('.tv-stage','data-stage') == 'released'
    assert page.get_attribute('.tv-steps button:nth-child(3)','aria-current') == 'step'
    assert 'Sağ 1' in text('.tv-stage') and text('.tv-share') == '%100'
    assert text('.tv-normal') == '0 N' and 'Yük aktarıldı' in text('#ph-status')
    if not fallback:
        widths()
        rows = download()
        assert rows[0]['mu_estimate'] == '' and rows[-1]['mu_estimate'] == '0.25'
        assert all(r['traction_enabled'] == '1' for r in rows)
        released = {}
        for row in rows:
            if row['transfer_stage'] == 'released':
                released.setdefault(row['swing_number'],row)
        assert len(released) == 9
        for row in released.values():
            assert float(row['transfer_load_n']) == 0 and float(row['transfer_clearance_m']) >= .0002
            assert float(row['other_load_share']) == 1 and row['transfer_leg'] == row['swing_leg']
            assert sum(float(row[f'leg_{i}_normal_n']) >= .5 for i in range(1,5)) == 2
        click('#ph-compare-traction')
        ready()
        assert not page.is_checked('#ph-traction') and 'Yalnızca ölçüm' in text('.tv-info')
        assert '6 → 9' in text('#ph-gain') and '6/9' in text('.rv-outcome')
        assert page.is_hidden('.tv-steps')
    click('#ph-model')
    print('Sürtünme tahmini ve adım izinleri geçti.', flush=True)


def resilience_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#resilienceNow')
    ready()
    assert all(page.is_checked('#ph-'+k) for k in ('imu','resilience','online','reflex'))
    assert text('.rv-plan') == 'Adım adım' and '34,08 mm' in text('#ph-shift-result')
    assert page.locator('.rv-steps button').count() == 9
    assert '240 ms' in text('.rv-recovery') and '2,545°' in text('.rv-peak')
    click('.rv-impact')
    assert abs(float(page.input_value('#ph-time'))-4.10) < 1e-9
    assert 'Darbe' in text('#ph-status') and page.is_visible('#ph-trial-key')
    assert text('.rv-response') == 'Denge müdahalesi'
    click('.rv-recovery')
    assert text('.rv-response') == 'Gövde dengelendi'
    assert '9/9 adım' in text('.rv-outcome') and not page.is_visible('.rv-outcome.rv-warn')
    click('.rv-steps button:nth-child(2)')
    assert '24 mm' in text('.rv-stride') and 'IMU uyarısı' in text('.rv-choice')
    assert page.get_attribute('.rv-steps button:nth-child(2)', 'aria-current') == 'step'
    if not fallback:
        widths()
        rows = download()
        assert sum(int(r['impact_now']) for r in rows) == 1
        assert rows[-1]['recovered'] == rows[-1]['impact_detected'] == '1'
        assert rows[-1]['swing_number'] == '9' and rows[-1]['target_stride_mm'] == '33'
        assert all(r['leg_4_normal_n'] == r['leg_4_confirmed_slip'] == '0'
                   for r in rows if float(r['time_s']) >= 1)
        click('#ph-compare-reflex')
        ready()
        assert '470 ms' in text('#ph-gain') and '240 ms' in text('#ph-gain')
        click('#ph-compare-online')
        ready()
        assert text('.rv-plan') == 'Sabit' and 'doğrulanan kayma' in text('#ph-gain')
        page.select_option('#ph-cycles','1')
        click('#ph-slippery')
        ready()
        assert page.input_value('#ph-mu') == '0.25' and page.is_visible('.rv-first')
        assert page.is_visible('.rv-outcome.rv-warn') and 'doğrulanamadı' in text('.rv-outcome')
        click('.rv-first')
        assert 'kayıyor' in text('.rv-active')
        assert 'Kayma' in text('#ph-status')
        change('ph-motor-impulse', 0)
        ready()
        assert page.is_hidden('.rv-impact') and text('.rv-response') == 'Kapalı'
    click('#ph-model')


def feedback_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#feedbackNow')
    ready()
    assert page.is_hidden('#ph-traction-view')
    assert page.is_hidden('#ph-resilience-view')
    assert all(page.is_checked('#ph-'+key) for key in ('imu', 'stabilize', 'autoStride'))
    assert '30 mm' in text('.fb-stride') and '9 adım doğrulandı' in text('#ph-shift-result')
    assert '38,43 mm' in text('#ph-shift-result') and '9 adaydan' in text('#ph-selection')
    assert text('.fb-rmse') == '0,017°' and text('.fb-raw-rmse') == '0,087°'
    click('#ph-detect')
    assert text('.fb-now') == '1,02 s'
    click('.fb-axis button:nth-child(2)')
    assert 'Sağ / sol' in page.get_attribute('.fb-graph', 'aria-label')
    click('#ph-feedback-error')
    assert page.is_hidden('.fb-reference') and text('.fb-raw-label') == 'Ölçüm hatası'
    assert page.get_attribute('.fb-estimate', 'd').startswith('M')
    if not fallback:
        widths()
        rows = download()
        samples = [r for r in rows if r['time_s'] == r['imu_time_s']]
        assert len(samples) == 3005
        for i, row in enumerate(samples):
            assert abs(float(row['time_s']) - i / 200) < 1e-10
            assert row['imu_seed'] == '42' and row['imu_noise'] == '1'
            assert row['auto_stride'] == row['feedback'] == '1' and row['stride_mm'] == '30'
            assert 0 <= float(row['control_abs']) <= .45
            assert 0 <= float(row['load_transfer_share']) <= .225 + 1e-12
        for source, target in [('imu', .016797), ('acc', .086671)]:
            error = sum((float(r[source+'_'+k+'_deg'])-float(r[k+'_deg']))**2
                        for r in samples for k in ('pitch', 'roll'))
            assert abs(math.sqrt(error/(2*len(samples)))-target) < 1e-6
        click('#ph-compare-stride')
        ready()
        assert '24 mm' in text('.fb-stride') and '38,43 mm' in text('#ph-gain')
        assert '2,9 mm' in text('#ph-gain')
        page.select_option('#ph-cycles', '1')
        change('ph-motor-noise', 2)
        change('ph-motor-seed', 0)
        ready()
        assert text('.fb-noise') == '2×'
        click('#ph-compare')
        ready()
        assert text('.fb-state') == 'Geri besleme kapalı' and 'Geri besleme' in text('#ph-gain')
        assert 'Geçiş sonrası en büyük eğilme' in text('#ph-gain')
        assert all(r['feedback'] == r['control_abs'] == r['imu_seed'] == r['load_transfer_share'] == '0'
                   for r in download())
    click('#ph-model')


def drive_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#driveNow')
    ready()
    assert page.is_hidden('#ph-feedback-view') and not page.is_checked('#ph-imu')
    assert page.is_checked('#ph-drive') and page.is_checked('#ph-paced')
    assert '3 adım doğrulandı' in text('#ph-shift-result')
    assert '1,02 s' in text('.dv-sense') and '%84' in text('#ph-motor-profile')
    assert '12,375 J' in text('.dv-energy'), text('.dv-energy')
    click('#ph-break')
    assert text('#ph-status') == text('.dv-status') == 'Algılama bekleniyor'
    assert page.locator('.sv-contact.lost').count() == 1
    click('#ph-detect')
    assert float(page.input_value('#ph-time')) == 1.02
    assert text('.dv-status') == 'Arıza algılandı'
    click('#ph-power-peak')
    for i in range(4):
        button = page.locator('.dv-options button').nth(i)
        button.click()
        assert button.get_attribute('aria-pressed') == 'true'
        assert page.get_attribute('.dv-line','d').startswith('M')
    if not fallback:
        widths()
        rows = download()
        end = rows[-1]
        assert math.isclose(float(end['electric_j']),12.375,abs_tol=.001)
        assert float(end['time_s']) == 7.02 and end['early_stop'] == '0'
        assert end['servo_paced'] == '1' and float(end['initial_duty']) == .84
        for r in rows:
            t = float(r['time_s'])
            assert float(r['detection_s']) == 1.02 and r['delay_ms'] == '20'
            assert (r['fault_stage']=='waiting') == (1<=t<1.02)
            assert float(r['speed_deg_s']) <= float(r['speed_limit_deg_s'])+1e-6
            assert abs(sum(float(r[f'leg_{i}_power_w']) for i in range(1,5))-float(r['power_w']))<1e-8
            if t>=1:
                assert not r['leg_1_knee_actual_deg'] and float(r['leg_1_power_w'])==0
        click('#ph-compare-paced')
        ready()
        assert not page.is_checked('#ph-paced')
        assert 'Servoya uyarlama' in text('#ph-gain') and 'erken durdu' in text('#ph-gain')
        assert '45°' in text('#ph-state') and page.is_disabled('#ph-swing')
        assert page.is_hidden('#ph-stride-controls')
        change('ph-motor-delay',0)
        change('ph-motor-speed',300)
        change('ph-motor-accel',9000)
        ready()
        assert page.is_hidden('.dv-sense')
        assert all(float(row['speed_deg_s'])<=300.00001 for row in download())
        click('#ph-paced')
        change('ph-motor-maxStride',30)
        ready()
        assert '30 mm' in text('#ph-motor-profile')
        assert download()[0]['initial_travel_mm']=='30'
    click('#ph-model')


def tripod_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#tripodNow')
    ready()
    assert page.is_hidden('#ph-drive-view') and not page.is_checked('#ph-drive')
    assert page.is_checked('#ph-shift') and page.is_visible('#ph-compare-shift')
    assert '3 adım doğrulandı' in text('#ph-shift-result')
    assert '38,48 mm' in text('#ph-shift-result')
    assert page.locator('.sv-contact.lost').count() == 0
    origin = page.get_attribute('.sv-center', 'transform')
    click('#ph-steady')
    assert float(page.input_value('#ph-time')) == 3
    assert page.get_attribute('.sv-center', 'transform') != origin
    assert page.locator('.sv-contact.lost').count() == 1
    assert page.locator('.sv-contact.loaded').count() == 3
    assert text('.sv-margin').startswith('+') and 'içinde' in text('.sv-status')
    assert page.get_attribute('.sv-support','d').endswith('Z')
    click('#ph-swing')
    assert page.locator('.sv-contact.loaded').count() == 2
    assert text('.sv-margin') == '—' and 'İki temas' in text('.sv-info')
    assert not page.get_attribute('.sv-support','d').endswith('Z')
    if not fallback:
        widths()
        rows = download()
        assert float(rows[-1]['time_s']) == 7
        assert any(float(r['leg_2_trim_m']) != 0 or float(r['leg_4_trim_m']) != 0 for r in rows)
        for r in rows:
            t = float(r['time_s'])
            assert r['shift_enabled'] == r['cycles'] == '1'
            assert float(r['swing_duration_s']) == .065 and float(r['stride_mm']) == 40
            assert bool(r['support_margin_m']) == (t >= 1 and int(r['contacts']) == 3)
            if t >= 1:
                assert r['leg_1_disabled'] == '1' and not r['leg_1_trim_m']
            if t >= 3:
                assert float(r['shift_target_x_m']) < 0 < float(r['shift_target_z_m'])
        click('#ph-compare-shift')
        ready()
        assert not page.is_checked('#ph-shift') and page.is_disabled('#ph-swing')
        assert 'Geçiş tamamlanamadı' in text('#ph-shift-result')
        assert 'Ağırlık kaydırma' in text('#ph-gain') and 'erken durdu' in text('#ph-gain')
        assert all(float(r['shift_target_x_m']) == float(r['shift_target_z_m']) == 0 for r in download())
        page.select_option('#ph-cycles','3')
        click('#ph-shift')
        ready()
        assert '9 adım doğrulandı' in text('#ph-shift-result')
        assert float(download()[-1]['time_s']) == 15
        page.select_option('#ph-failed-leg','1')
        change('ph-fault-at',45)
        ready()
        assert '9 adım doğrulandı' in text('#ph-shift-result')
        late = download()
        last = late[-1]
        assert last['failed_leg'] == '2' and float(last['time_s']) == 15.8
        assert last['leg_2_disabled'] == '1' and last['early_stop'] == '0'
        for r in late:
            if float(r['time_s']) >= 1.8:
                assert all(float(r['leg_2_'+key]) == 0 for key in ('fx_n','fy_n','fz_n','peak_nm'))
        click('#ph-reset')
        ready()
    click('#ph-model')
    click('[data-count="8"]')


def fault_case(page, ready, change, download, widths, fallback):
    click, text = page.click, page.inner_text
    click('#faultNow')
    ready()
    assert page.is_checked('#ph-recover') and text('#ph-status') == 'Arıza öncesi'
    assert '93,16 mm' in text('#ph-metrics') and '2,542°' in text('#ph-metrics')
    assert page.locator('#ph-fault-view .fv-row').count() == 8
    slider = page.locator('#ph-fault-view [role=slider]')
    click('#ph-break')
    assert text('#ph-status') == 'Yeni sıraya geçiş' and '/ 7 yükte' in text('#ph-contact')
    assert float(page.input_value('#ph-time')) == 1
    click('#ph-footsteps button:first-child')
    assert 'Devre dışı' in text('#ph-key') and 'Arızalı' in text('#ph-legs')
    slider.press('ArrowLeft')
    assert 'Arızalı' not in text('#ph-legs') and 'Devre dışı' not in text('#ph-key')
    slider.press('ArrowRight')
    assert 'Kayıp' in slider.get_attribute('aria-valuetext')
    click('#ph-steady')
    assert text('#ph-status') == 'Yeni adım sırası' and float(page.input_value('#ph-time')) == 3
    click('#ph-most-tilt')
    assert text('#ph-tilt') == '2,542°'
    if not fallback:
        rows = download()
        assert rows[0]['mode'] == 'fault' and float(rows[-1]['time_s']) == 7
        for r in rows:
            t = float(r['time_s'])
            assert r['failed_leg'] == '1' and r['transition_end_s'] == '3' and r['fault_time_s'] == '1'
            assert sorted(map(int,r['planned_order'].split('>'))) == list(range(2,9))
            assert r['fault_stage'] == ('before' if t < 1 else 'transition' if t < 3 else 'replanned')
            assert int(r['leg_1_disabled']) == int(t >= 1)
            assert all(r[f'leg_{i}_disabled'] == '0' for i in range(2,9))
            if t >= 1:
                for k in ('fx_n','fy_n','fz_n','peak_nm'):
                    assert float(r['leg_1_'+k]) == 0
                for k in ('ground_m','adjustment_m','foot_x_m','foot_y_m','foot_z_m'):
                    assert r['leg_1_'+k] == ''
        click('#ph-compare-recovery')
        ready()
        assert not page.is_checked('#ph-recover') and page.is_hidden('#ph-steady')
        assert '14,821°' in text('#ph-gain') and '93,16 mm' in text('#ph-gain')
        assert '138,98 mm' in text('#ph-gain') and '2,542°' in text('#ph-gain')
        click('#ph-fault-view [data-jump=fault]')
        assert text('#ph-status') == 'Eski adım sırası'
        widths()
        page.select_option('#ph-failed-leg','7')
        change('ph-fault-at', 0)
        ready()
        assert page.is_hidden('#ph-gain') and 'Sağ 4' in text('#ph-hint')
        assert page.locator('#ph-footsteps button:last-child.offline').count() == 1
        click('#ph-rough')
        ready()
        assert page.is_hidden('#ph-fault-view') and page.is_hidden('#ph-fault-options')
        assert '112,77 mm' in text('#ph-metrics') and page.is_hidden('#ph-clear')
        click('#ph-model')
        click('[data-count="1"]')
        click('#faultNow')
        ready()
        assert page.is_disabled('#ph-recover') and page.is_disabled('#ph-play')
        assert 'Tek bacak' in text('#ph-state') and text('#ph-contact') == 'Destek yok'
        assert len(download()) == 1
        robot = page.locator('#ph-robot')
        front_view = robot.screenshot()
        click('#ph-top')
        assert robot.screenshot() != front_view
        page.set_viewport_size({'width':390, 'height':810})
        page.wait_for_function("""() => {
            const canvas=document.getElementById('ph-robot');
            return canvas.width===canvas.clientWidth
        }""")
        page.set_viewport_size({'width':1120, 'height':855})
        click('#ph-model')
        click('[data-count="8"]')
        change('gheight', 215)
        click('#faultNow')
        click('#ph-reset')
        ready()
        assert page.is_disabled('#ph-break') and 'ölçüm yok' in text('#ph-times')
        assert page.is_disabled('#ph-steady') and page.is_disabled('#ph-most-tilt')
        assert '—' in text('#ph-metrics') and 'Arızalı' not in text('#ph-legs')
        click('#ph-model')
        click('#resetAll')
    else:
        click('#ph-model')


def test_page(browser, fallback=False):
    page = browser.new_page(viewport={"width": 1280, "height": 900}, offline=True)
    page.set_default_timeout(90000)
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
            for key in (('fx_n', 'fy_n', 'fz_n') if r['mode'] in ('rough','fault') else ('fx_n', 'fy_n')):
                total = sum(float(r[f'leg_{i}_{key}']) for i in legs)
                assert math.isclose(total, float(r[key]), abs_tol=1e-8)
            assert max(float(r[f'leg_{i}_peak_nm']) for i in legs) == float(r['peak_nm'])
            assert float(r['peak_nm']) <= float(r['torque_limit_nm']) + 1e-8
        return rows

    def widths():
        for width in (320, 390, 510, 600, 785, 820, 990, 1320):
            page.set_viewport_size({'width':width, 'height':810})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), width
            overflow = page.evaluate("""Array.from(document.querySelectorAll('#physics button'))
                .filter(el=>el.clientWidth && el.scrollWidth>el.clientWidth+1).map(el=>el.textContent)""")
            assert not overflow, (width, overflow)
        page.set_viewport_size({'width':1120, 'height':855})

    endurance_case(page, ready, change, download, widths, fallback)
    power_case(page, ready, change, download, widths, fallback)
    route_case(page, ready, change, download, widths, fallback)
    contact_case(page, ready, change, download, widths, fallback)
    adaptive_case(page, ready, download, widths, fallback)
    traction_case(page, ready, download, widths, fallback)
    resilience_case(page, ready, change, download, widths, fallback)
    feedback_case(page, ready, change, download, widths, fallback)
    drive_case(page, ready, change, download, widths, fallback)
    tripod_case(page, ready, change, download, widths, fallback)
    fault_case(page, ready, change, download, widths, fallback)
    terrain_case(page, ready, change, download, widths, fallback)
    click('#walkNow')
    ready()
    assert page.is_hidden('#ph-level') and page.is_hidden('#ph-rough-view')
    assert bool(workers) != fallback
    assert '108,15 mm' in text('#ph-metrics')
    click('#ph-peak')
    assert text('#ph-f') == '13,49 N'
    click('#ph-torque-peak')
    assert text('#ph-tau') == '0,252 N·m'
    click('#ph-balance')
    ready()
    assert page.is_checked('#ph-stabilize')
    click('#ph-deviation')
    assert '0,079°' in text('#ph-error')
    assert 'Zemine göre' in text('#ph-key')
    if not fallback:
        click('[data-curve="y"]')
        assert 'Zemine dik uzaklık' in text('#ph-key')
        slope = download()
        assert all(row['mode'] == 'balance' and row['stabilize'] == '1' for row in slope)
        for row in slope:
            alpha = math.radians(float(row['slope_deg']))
            clearance = float(row['y_m'])*math.cos(alpha)-float(row['x_m'])*math.sin(alpha)
            assert math.isclose(clearance, float(row['clearance_m']))
            assert math.isclose(float(row['pitch_deg'])-6, float(row['error_deg']), abs_tol=1e-10)
        assert math.isclose(max(abs(float(r['error_deg'])) for r in slope), .079185, abs_tol=1e-6)
        click('#ph-compare')
        ready()
        assert page.is_visible('#ph-gain') and '%67,9' in text('#ph-gain')
        assert not page.is_checked('#ph-stabilize')
        assert '0,246°' in text('#ph-metrics') and 'Fark +0,167°' in text('#ph-metrics')
        widths()
        change('ph-slope', -8)
        ready()
        assert page.is_hidden('#ph-gain') and '-8°' in text('#ph-terrain')
        change('ph-slope', 6)
        change('ph-mu', 0)
        ready()
        click('#ph-end')
        assert text('#ph-x').startswith('-') and not text('#ph-y').startswith('-')
        click('#ph-reset')
        ready()
    click('#ph-push')
    ready()
    assert '0,7057 J' in text('#ph-energy-out') and '0,2943 J' in text('#ph-energy-lift')
    assert '20,39 cm' in text('#ph-comparison') and '14,39 cm' in text('#ph-metrics')
    assert page.is_hidden('[data-curve="error"]') and page.is_hidden('#ph-clear')
    click('#ph-takeoff')
    assert text('#ph-status') == 'Kalkış' and text('#ph-x') == '30 mm'
    assert 'Hareket enerjisi' in text('#ph-key') and '0,7057' in text('#ph-kinetic')
    click('#ph-impact')
    assert text('#ph-status') == 'İlk temas' and '0,2427' in text('#ph-now')
    assert text('#ph-x') == '173,9 mm'
    if not fallback:
        rows = download()
        start = rows[0]
        assert start['stage'] == 'push' and start['compression_mm'] == '30'
        lift = next(r for r in rows if r['stage'] == 'flight')
        hit = next(r for r in rows if r['stage'] == 'landing')
        assert lift['time_s'] == start['takeoff_s'] and hit['time_s'] == start['impact_s']
        assert math.isclose(float(lift['kinetic_j']), float(start['takeoff_energy_j']))
        assert math.isclose(float(hit['x_m'])-float(lift['x_m']),float(start['flight_range_m']))
        assert float(start['work_j']) == 0 and math.isclose(float(lift['work_j']), 1)
        for r in rows:
            if r['stage'] == 'push':
                expected = float(r['kinetic_j']) + 9.81*(float(r['y_m'])-float(start['y_m']))
                assert math.isclose(float(r['work_j']), expected, abs_tol=1e-10)
            else:
                assert math.isclose(float(r['work_j']), 1)
        click('#ph-window')
        assert page.get_attribute('#ph-window','aria-pressed') == 'true'
        page.locator('#ph-plot').click(position={'x':260, 'y':50})
        assert 0 < float(page.input_value('#ph-time')) < .1
        click('#ph-end')
        assert page.get_attribute('#ph-window','aria-pressed') == 'false'
        click('#ph-thrust')
        assert text('#ph-status') == 'Bacak itişi' and '21,57 N' in text('#ph-f')
        widths()
        click('#ph-pin')
        change('ph-mu',.1)
        ready()
        assert 'Sürtünme sınırı' in text('#ph-comparison')
        assert '4,02 cm' in text('#ph-metrics') and 'sıkışma 30 mm' in text('#ph-saved')
        change('ph-compression', 50)
        change('ph-energy', .2)
        ready()
        for name in ('impact','takeoff','play','thrust'):
            assert page.is_disabled('#ph-' + name)
        rejected = download()
        assert len(rejected) == 1 and rejected[0]['early_stop'] == '1' and not rejected[0]['impact_s']
        click('#ph-reset')
        ready()
    click('#ph-land')
    ready()
    click('#ph-peak')
    assert text('#ph-f') == '94,39 N'
    assert '0,2094' in text('#ph-now')
    if fallback:
        assert not errors
        page.close()
        print('Worker ve WebGL kapalıyken altı deney de geçti.')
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
    widths()
    click('[data-tab="boost"]')
    click('#pushNow')
    ready()
    assert '0,735 J' in text('#ph-value-energy') and '1,5 kg' in text('#ph-value-mass')
    assert page.is_visible('#ph-velocity') and 'Nitro' in text('#ph-source')
    # Hızlı kip değişiminde eski Worker'ın yanıtı yeni deneyin üzerine yazmamalı.
    page.evaluate("""()=>['balance','land','push','balance'].forEach(k=>document.getElementById('ph-'+k).click())""")
    ready()
    assert page.is_visible('#ph-angles') and page.is_hidden('#ph-velocity')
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
    print('Çevrimdışı fizik, aktif Worker, altı CSV, referans, Nitro, erken durma ve sekiz genişlik geçti.')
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
