"""90 adımlık çevrimdışı deneyin dört karar listesini Chromium ile doğrula."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
lists=['.rv-steps','.tv-steps','.fp-steps','.pw-choices']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--num-raster-threads=1','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1440,'height':900},offline=True)
    page.set_default_timeout(120000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((Path(__file__).resolve().parents[1]/'ThemyArc.html').as_uri())
    page.click('#enduranceNow')
    page.wait_for_selector('#ph-robot[aria-busy="false"]')
    page.click('[data-run-case="long"]')
    page.wait_for_selector('#ph-robot[aria-busy="false"]')
    assert not errors,errors
    assert page.is_enabled('#ph-csv'),page.inner_text('#ph-state')
    print(page.inner_text('.ev-status'), flush=True)
    for width in [320,390,510,600,785,820,990,1320,1440]:
        page.set_viewport_size({'width':width,'height':900})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), width
        assert page.evaluate("""sel=>sel.every(q=>Array.from(document.querySelectorAll(q+' button')).every(el=>el.scrollWidth<=el.clientWidth+1))""",lists), width
        page.evaluate("""() => document.querySelector('.pw-choices button:first-child').click()""")
        page.evaluate("""() => {window.scrollTo(0,400);window.__beforeScroll=window.scrollY;document.querySelector('.pw-choices button:last-child').click()}""")
        result=page.evaluate("""sel=>sel.map(q=>{
          const list=document.querySelector(q),active=list.querySelector('[aria-current=step]'),box=list.getBoundingClientRect(),item=active?.getBoundingClientRect();
          return {count:list.children.length,selected:[...list.children].indexOf(active),columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,height:list.clientHeight,overflow:list.scrollWidth-list.clientWidth,visible:!!item&&item.top>=box.top-1&&item.bottom<=box.bottom+1,before:window.__beforeScroll,after:window.scrollY};
        })""",lists)
        assert all(x['count']==90 and x['selected']==89 and x['height']<=208 and x['overflow']<=1 and x['visible'] and x['before']==x['after'] for x in result),(width,result)
        assert all(x['columns']<=9 and x['columns']>=3 for x in result)
        print(width,result[0]['columns'],[x['height'] for x in result],flush=True)
    for width in (320,1440):
        page.set_viewport_size({'width':width,'height':900})
        for sel in lists:
            page.evaluate("""sel=>document.querySelector(sel+' button:nth-last-child(2)').focus()""",sel)
            page.keyboard.press('Tab')
            assert page.evaluate("""sel=>document.activeElement===document.querySelector(sel+' button:last-child')""",sel)
            page.keyboard.press('Enter')
            assert page.locator(sel+' button:last-child').get_attribute('aria-current')=='step'
    assert not errors,errors
    print('90 adımda tüm dört liste, 9 genişlik, Tab + Enter, sayfa taşması ve otomatik kaydırma geçti.',flush=True)
    b.close()
