"""ThemyArc.html için Playwright kabul testleri. CHROMIUM_PATH isteğe bağlıdır."""
import csv, os, json
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parent.parent
screens=os.getenv('THEMYARC_SCREENSHOTS')
errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':1250,'height':944})
 page.set_default_timeout(12000)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((base/'ThemyArc.html').as_uri())
 page.wait_for_timeout(300)
 def tab(t):
  page.locator('[data-tab="'+t+'"]').click()
  page.wait_for_timeout(90)
 def save(t):
  if screens:page.screenshot(path=str(Path(screens)/(t+'.png')),full_page=True)
 def val(id,x):
  page.locator('#'+id).evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",x)
 def output(id):
  with page.expect_download() as ev:page.locator('#'+id).click()
  return ev.value.path().read_text(encoding='utf-8')
 def check():
  assert not errors,errors
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),page.url
 save('sim')
 assert page.locator('.barbtn').count()==8
 assert '4 / 8' in page.inner_text('#touch')
 for n in (1,2,4,8):
  page.locator('[data-count="'+str(n)+'"]').click()
  assert page.locator('.barbtn').count()==n
  page.locator('.barbtn').first.click()
  assert page.locator('.barbtn').first.get_attribute('aria-pressed')=='true'
  dat=list(csv.reader(output('csvAll').splitlines()))
  assert len(dat)==401*n+1 and all(len(a)==18 for a in dat)
  assert all(a[8]=='1' for a in dat[1:])
  assert json.loads(output('gaitFile'))['count']==n
 # Yürüyüş karşılaştırması, tek salınım ve kritik ana geçiş
 assert page.inner_text('#waveInside')=='76 / 200'
 assert page.inner_text('#pairedInside')=='200 / 200'
 stats=list(csv.DictReader(output('compareCsv').splitlines()))
 assert len(stats)==400
 for name,inside in [('paired',200),('wave',76)]:
  samples=[r for r in stats if r['gait']==name]
  assert len(samples)==200 and sum(int(a['inside']) for a in samples)==inside
  assert min(int(a['contacts']) for a in samples)==4
 page.click('#waveJump')
 assert page.input_value('#progress')=='475'
 assert 'dışarıda' in page.inner_text('#stageHint')
 assert page.locator('[data-pattern="wave"]').get_attribute('aria-pressed')=='true'
 save('critical')
 page.click('#showSupport')
 assert 'döndür' in page.inner_text('#stageHint')
 page.click('#showSupport')
 page.click('#soloSwing')
 assert page.input_value('#gduty')=='0.875' and page.inner_text('#waveInside')=='200 / 200'
 assert '7 / 8' in page.inner_text('#touch')
 wave=json.loads(output('gaitFile'))
 assert wave==json.loads((base/'examples/arc-8-wave.json').read_text())
 csv_wave=list(csv.reader(output('csvAll').splitlines()))[1:]
 assert len(csv_wave)==401*8
 assert all(sum(int(a[7]) for a in csv_wave[k:k+8])==7 for k in range(0,len(csv_wave),8))
 val('cx',150)
 assert page.inner_text('#waveInside')!='200 / 200'
 page.click('[data-count="2"]')
 assert page.is_hidden('#compare') and page.is_hidden('#patterns')
 assert json.loads(output('gaitFile'))['schema']=='ThemyArc/1'
 # Geometrik erişim, dizin zemin üstünde olduğunu garanti etmez.
 page.click('[data-count="1"]');page.click('#resetAll')
 val('gheight',110);val('gupper',145);val('glower',65);val('progress',800)
 assert page.is_visible('#ground') and '-35 mm' in page.inner_text('#ground')
 page.click('#resetAll')
 assert page.is_hidden('#ground')
 def load(data,error=False):
  page.evaluate("document.getElementById('profileInfo').textContent=''")
  page.set_input_files('#profile',dict(name='model.json',mimeType='application/json',buffer=data))
  page.wait_for_function("document.getElementById('profileInfo').textContent.length>0")
  assert ('korunuyor' if error else 'açıldı') in page.inner_text('#profileInfo')
 for name in ('arc-1','arc-2','arc-4','arc-8','arc-4-wave','arc-8-wave'):
  raw=(base/'examples'/(name+'.json')).read_bytes()
  load(raw)
  assert json.loads(output('gaitFile'))==json.loads(raw)
 precise=dict(wave,height=162.43,period=.25347)
 load(json.dumps(precise).encode())
 for bad in (b'invalid',b'x'*65537,json.dumps(dict(wave,count=1)).encode()):
  load(bad,True)
  assert json.loads(output('gaitFile'))==precise
 page.click('#resetAll')
 print('Kritik an, Dalga CSV, diz, altı JSON ve hatalı profilde ayar koruması geçti.')
 for n in ('top','side','iso','in','out'):page.locator('#'+n).click()
 page.locator('#robot').press('ArrowRight')
 page.locator('#run').click()
 page.wait_for_timeout(460)
 page.locator('#run').click()
 assert page.input_value('#progress')!='180'
 val('gheight',210)
 assert 'erişim dışında' in page.inner_text('#notice')
 page.click('#resetAll')
 tab('one')
 fr=page.frame_locator('#single')
 assert '71' in fr.locator('#q2').inner_text()
 fr.locator('#phase').evaluate("(e)=>{e.value=300;e.dispatchEvent(new Event('input',{bubbles:true}))}")
 assert '73,7' in fr.locator('#q2').inner_text()
 save('one')
 tab('video')
 # İsteğe bağlı sentetik WebM ile yerel işaretleri elle girilenlerden ayır.
 if os.getenv('THEMYARC_TEST_VIDEO'):
  page.set_input_files('#vi-file',os.environ['THEMYARC_TEST_VIDEO'])
  page.wait_for_selector('#vi-player')
  marks=page.locator('.vi-record')
  marks.nth(0).click();val('vi-lift',19);val('vi-seek',30)
  page.wait_for_function("document.getElementById('vi-frame').textContent==='Kare 30'")
  marks.nth(2).click()
  assert page.is_enabled('#vi-apply')
  val('vi-fps',60)
  assert [page.input_value('#vi-'+k) for k in ('start','lift','end')]==['','19','']
  assert page.is_disabled('#vi-apply') and 'temizlendi' in page.inner_text('#vi-feedback')
  print('Yerel videoda kare hızı değişince yalnız işaretlenen kareler temizlendi.')
 page.locator('#vi-example').click()
 save('video');page.locator('#vi-apply').click()
 assert page.is_visible('#sim')
 params=json.loads(output('gaitFile')); assert params==dict(schema='ThemyArc/1',count=8,height=160,travel=60,lift=30,upper=100,lower=100,duty=.6,period=1),params
 tab('boost');page.click('#bo-toggle');assert '4,5 W' in page.inner_text('#bo-long')
 assert '36,7' in page.inner_text('#dist')
 save('boost')
 assert '20,39' in page.inner_text('#bo-fastRange') and '36,7' in page.inner_text('#bo-slowRange')
 page.click('#bo-flightPlay')
 page.wait_for_function("Number(document.getElementById('bo-flightSeek').value)>0")
 page.click('#bo-flightPlay')
 val('bo-flightSeek',750)
 assert page.input_value('#bo-flightSeek')=='750'
 page.click('#bo-flightReset')
 assert page.input_value('#bo-flightSeek')=='0'
 val('bo-limit',18)
 assert page.inner_text('#bo-fastRange')==page.inner_text('#bo-slowRange')
 val('bo-angle',60)
 assert page.input_value('#ang')=='60'
 val('ang',30)
 assert page.input_value('#bo-angle')=='30'
 assert '31,78' in page.inner_text('#dist'),page.inner_text('#dist')
 val('bo-release',200);assert '9 W' in page.inner_text('#bo-powerOut')
 page.click('#bo-reset');assert page.input_value('#ang')=='45'
 assert page.input_value('#bo-limit')=='10' and page.input_value('#bo-angle')=='45'
 tab('notes');save('notes');check()
 for width in (320,390,785,820,990,1320):
  page.set_viewport_size({'width':width,'height':840})
  for t in ('sim','video','boost','one','notes'):
   tab(t);check()
   if width==390:save('m'+t)
 print('4 mod, kamera, açı, sınır, yürütme, CSV, JSON, video aktarımı, Nitro, 6 ekran genişliği geçti.')
 page.close()
 page=browser.new_page()
 page.add_init_script("let orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...opts){return type==='webgl'?null:orig.apply(this,[type,...opts])};")
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((base/'ThemyArc.html').as_uri());page.wait_for_timeout(450)
 check();assert page.inner_text('#knee')!='';save('fallback')
 page.click('#soloSwing')
 assert '7 / 8' in page.inner_text('#touch')
 check()
 print('Canvas yedek görünümü geçti.')
 browser.close()
