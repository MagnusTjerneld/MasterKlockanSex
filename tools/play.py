"""Spelar igenom hela spelet i en riktig webblasare och tar bilder."""
import subprocess, time, sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8123','-d','game'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required','--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for name,vw,vh in(('land',1180,760),('port',390,844)):
      pg=b.new_page(viewport=dict(width=vw,height=vh)); errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
      pg.on('response',lambda r:errs.append(r.url) if r.status==404 else None); pg.goto('http://localhost:8123/',wait_until='domcontentloaded'); pg.wait_for_selector('#play:not([hidden])',timeout=60000); shot=lambda n:pg.screenshot(path=f'raw/_{name}_{n}.png')
      shot('0title'); pg.click('#play'); pg.wait_for_timeout(1500); shot('1intro')
      free=lambda:pg.wait_for_function('!state.busy',timeout=60000)
      def tap(id,item=None,skip=True):
        free()
        if item: pg.click(f'#inv [data-i={item}]')
        # vid smal skarm: ga mot ytan tills den syns i bild
        for _ in range(6):
          x,y,vis=pg.evaluate("""id=>{const s=ROOM.spots.find(s=>s.id===id),[a,b,w,h]=scene.rectOf(s),v=scene.cameras.main.worldView,r=document.querySelector('canvas').getBoundingClientRect(),k=r.height/720;
            const X=a+w/2,Y=b+h*.35;return [r.x+(X-v.x)*k,r.y+Y*k,X>v.x+8&&X<v.right-8]}""",id)
          if vis: break
          pg.evaluate("id=>{const s=ROOM.spots.find(s=>s.id===id);return scene.walk({x:s.stand[0],y:s.stand[1]})}",id); pg.wait_for_timeout(700)
        pg.mouse.click(x,y); pg.wait_for_timeout(250)
        if id=='mug': shot('2walk')
        try: pg.wait_for_function('!!scene.skip',timeout=9000)
        except Exception: print('no speech at',id)
        pg.wait_for_timeout(350); shot('3_'+id+('_'+item if item else ''))
        for _ in range(8):
          if not pg.evaluate('state.busy'): break
          pg.evaluate('scene.skip&&scene.skip()'); pg.wait_for_timeout(450)
      pg.evaluate('scene.skip&&scene.skip()')
      for a in(('tape',),('tord',),('mug',),('tord','cold'),('rack','cold'),('tord','hot')): tap(*a); print(name,a,pg.evaluate('[state.inv,Object.keys(state.flags)]'))
      pg.click('#show'); pg.wait_for_timeout(200); shot('4show'); tap('tape','fuse'); pg.wait_for_selector('#end:not([hidden])',timeout=30000); shot('5end')
      pg.wait_for_timeout(2500); print(name,'reel speed',pg.evaluate('scene.speed'),'audio',pg.evaluate('scene.sound.context.state')); print(name,'END reached; errors:',errs,'overflow',pg.evaluate('document.documentElement.scrollWidth>innerWidth')); pg.close()
finally: srv.kill()
