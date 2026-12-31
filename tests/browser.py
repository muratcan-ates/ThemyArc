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
 page.set_default_timeout(5000)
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
 tab('video');page.locator('#vi-example').click()
 save('video');page.locator('#vi-apply').click()
 assert page.is_visible('#sim')
 params=json.loads(output('gaitFile')); assert params==dict(schema='ThemyArc/1',count=8,height=160,travel=60,lift=30,upper=100,lower=100,duty=.6,period=1),params
 tab('boost');page.click('#bo-toggle');assert '4,5 W' in page.inner_text('#bo-long')
 assert '36,7' in page.inner_text('#dist')
 save('boost');val('ang',30)
 assert '31,78' in page.inner_text('#dist'),page.inner_text('#dist')
 val('bo-release',200);assert '9 W' in page.inner_text('#bo-powerOut')
 page.click('#bo-reset');assert page.input_value('#ang')=='45'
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
 print('Canvas yedek görünümü geçti.')
 browser.close()
