"""Telefonlage, fullskarm och offline mot en stamplad kopia av spelet."""
import subprocess,time,sys,shutil
from playwright.sync_api import sync_playwright
shutil.rmtree('/tmp/site',ignore_errors=True); shutil.copytree('game','/tmp/site'); subprocess.run([sys.executable,'tools/stamp.py','/tmp/site','test1'],check=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8124','-d','/tmp/site'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for n,w,h in(('L',873,393),('P',393,873)):
      c=b.new_context(viewport=dict(width=w,height=h),has_touch=True,is_mobile=True,device_scale_factor=2); g=c.new_page(); er=[]
      g.on('pageerror',lambda e:er.append(str(e))); g.on('response',lambda r:er.append(r.url) if r.status>=400 else None)
      g.goto('http://localhost:8124/'); g.wait_for_selector('#play:not([hidden])',timeout=60000); g.screenshot(path=f'raw/_{n}0.png')
      g.tap('#play'); g.wait_for_timeout(1800); fs=g.evaluate('!!document.fullscreenElement')
      g.evaluate('scene.skip&&scene.skip()'); g.wait_for_function('!state.busy'); g.evaluate("state.inv=['cold','fuse'];drawTest=1")
      g.tap('#hint'); g.wait_for_timeout(200)
      g.evaluate("scene.run('give:hot')"); g.wait_for_timeout(700); g.tap('#mute'); g.wait_for_timeout(250); g.screenshot(path=f'raw/_{n}1.png')
      print(n,'fullscreen',fs,'canvas',g.evaluate("(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)})()"),'errors',er)
      # traffar trycket ratt i detta lage?
      k=g.evaluate("(()=>{const r=document.querySelector('canvas').getBoundingClientRect(),k=r.height/720,v=scene.cameras.main.worldView,s=ROOM.spots.find(s=>s.id==='desk').rect;return [r.x+(s[0]+200-v.x)*k,r.y+(s[1]+70)*k]})()")
      g.touchscreen.tap(*k); g.wait_for_timeout(200); print('  tryck ->',g.inner_text('#label')); c.close()
    c=b.new_context(); g=c.new_page(); g.goto('http://localhost:8124/'); g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.wait_for_timeout(1500)
    print('cache',g.evaluate("caches.keys()"))
    srv.kill(); time.sleep(.5); g.reload(); g.wait_for_selector('#play:not([hidden])',timeout=30000); print('OFFLINE laddar, font:',g.evaluate("document.fonts.check('20px Chango')"))
    cdp=c.new_cdp_session(g); print('manifestfel',cdp.send('Page.getAppManifest')['errors'], 'installerbar', cdp.send('Page.getInstallabilityErrors')['installabilityErrors'])
finally: srv.kill()
