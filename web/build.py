"""ThemyArc çevrimdışı laboratuvarını standart Python ile üret."""
from pathlib import Path
import json
here=Path(__file__).resolve().parent
def read(name):return (here/name).read_text(encoding='utf8')
page=read('index.tpl')
for field,filename in {'SUPPORT':'support.js','APP':'app.js','MOTION':'motion.js','RENDER':'render.js','NOTES':'notes.html','VIDEO':'video.frag','BOOST':'boost.frag'}.items():
    page=page.replace('@@'+field+'@@',read(filename))
single=read('ThemyArc-Lab.html').replace('</head>','<style>header{display:none}main{padding:0 1px 5px;max-width:none}.intro{margin-top:18px}body{background:#f4f7f6}</style></head>')
page=page.replace('@@SINGLE@@',json.dumps(single,ensure_ascii=False).replace('<',r'\u003c'))
assert '@@' not in page
(here.parent/'ThemyArc.html').write_text(page,encoding='utf8')
