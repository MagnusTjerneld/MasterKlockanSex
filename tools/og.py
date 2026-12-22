"""Lankbild 1200x630 for Facebook, Teams, iMessage m.fl. -> game/assets/og.jpg"""
import pathlib,base64
from playwright.sync_api import sync_playwright
G=pathlib.Path('game/assets'); d=lambda p,m:f"data:{m};base64,"+base64.b64encode((G/p).read_bytes()).decode()
import json,re
M=json.loads(re.search(r'META = (.*);',pathlib.Path('game/js/meta.js').read_text(),re.S)[1])
def spr(k,x,h,flip=False):
    m=M[k]; s=h/m['figure']; return f"<i style=\"left:{x}px;bottom:-60px;width:{m['w']*s}px;height:{m['h']*s}px;background:url({d(k+'.png','image/png')}) 0 0/{m['w']*m['n']*s}px 100%;{'transform:scaleX(-1)' if flip else ''}\"></i>"
html=f"""<style>@font-face{{font-family:C;src:url({d('fonts/chango-latin-400-normal.woff2','font/woff2')})}}@font-face{{font-family:A;src:url({d('fonts/alegreya-sans-latin-700-normal.woff2','font/woff2')})}}
body{{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:url({d('bg.jpg','image/jpeg')}) 50% 20%/1420px}}
body:before{{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#140b1000 0 20%,#140b10b8 38% 66%,#140b1000 86%)}}
i{{position:absolute;filter:drop-shadow(0 0 18px #000a)}}div{{position:absolute;left:270px;width:660px;top:195px;text-align:center;color:#ffe9c4;font:700 32px A}}
h1{{margin:0 0 18px;font:400 76px/1.05 C;color:#f0a63c;text-shadow:0 5px 0 #4a1f1a,0 10px 26px #000}}</style>
<body>{spr('vera',-55,600)}{spr('tord',925,610)}<div><h1>Master<br>klockan&nbsp;sex</h1>En studio, en natt,<br>en bandspelare som vägrar.</div>"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport=dict(width=1200,height=630)); g.set_content(html); g.evaluate('document.fonts.ready.then(()=>1)'); g.wait_for_timeout(300); g.screenshot(path=str(G/'og.jpg'),type='jpeg',quality=88)
