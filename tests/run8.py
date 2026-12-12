import asyncio, json
from playwright.async_api import async_playwright
from run7 import SETUP
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8123/app.html')
        await pg.wait_for_function('window.__app && __app.sk && __app.sk.ready',timeout=180000)
        await pg.click('#bDemo')
        await pg.wait_for_function('__app.world() && __app.city.B.length>0',timeout=120000)
        await pg.evaluate("document.getElementById('panel').classList.add('hide')")
        await pg.evaluate(SETUP); await pg.evaluate("__app.S.tod='day';__app.applyTod(true)")
        base="(()=>{const k=__app.sk;k.cd.laser=99;k.atk=null;k.mode='walk';k.v=0;k.target=null;k.walkAmt=0;k.phase=0;__app.sim(.03);__app.stickPose(.03)})()"
        views={'f':(0,1),'s':(1,0),'b':(0,-1)}
        for nm,(sx,fz) in views.items():
            await pg.evaluate(base)
            await pg.evaluate(f"""(()=>{{const a=__app,g=a.sk,H=g.H,fx=Math.sin(g.hdg),fz=Math.cos(g.hdg),lx=fz,lz=-fx;const f={fz},sd={sx};a.setCam('free');a.controls.target.set(g.x,g.y+H*.5,g.z);a.camera.position.set(g.x+(fx*f+lx*sd)*H*2.6,g.y+H*.5,g.z+(fz*f+lz*sd)*H*2.6);a.controls.update()}})()""")
            await pg.wait_for_timeout(1000); await pg.screenshot(path=f'/home/claude/test/ka_{nm}.png',clip={'x':340,'y':0,'width':600,'height':720})
        print(errs); await b.close()
asyncio.run(main())
