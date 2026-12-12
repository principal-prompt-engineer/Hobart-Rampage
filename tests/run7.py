import asyncio, json
from playwright.async_api import async_playwright
SETUP='''()=>{const a=__app,k=a.sk;a.paused=true;a.S.witch=false;a.wit.g.visible=false;a.S.gruff=false;a.gr.g.visible=false;a.S.auto=false;a.S.focus='stickman';a.mon.target=null;
 const B=a.city.B; let best=null;
 const free=(x,z,r)=>{for(const b of B){if(Math.hypot(b.cx-x,b.cz-z)<r+b.rad)return false}return true};
 for(let x=-500;x<=500&&!best;x+=20)for(let z=-500;z<=500&&!best;z+=20){ if(!free(x,z,45))continue;
   for(const b of B){ if(b.st!==0||b.h<16)continue; const d=Math.hypot(b.cx-x,b.cz-z); if(d>110&&d<170){ best={x,z,b}; break } } }
 if(!best) return 'NOSPOT';
 const {x,z,b}=best; k.x=x;k.z=z;k.hdg=Math.atan2(b.cx-x,b.cz-z);k.target=b;k.cd.laser=0;k.atk=null;k.mode='walk';k.v=0;
 a.mon.x=x+900;a.mon.z=z+900; window._tb=b; return JSON.stringify({x,z,h:b.h,d:Math.hypot(b.cx-x,b.cz-z)})}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
        await pg.goto('http://localhost:8123/app.html')
        await pg.wait_for_function('window.__app && __app.mon.mesh && __app.sk && __app.sk.ready',timeout=180000)
        print('stick ready; jawOn default =', await pg.evaluate('__app.RIG? __app.RIG.a.jawOn : "n/a"'))
        await pg.click('#bDemo')
        await pg.wait_for_function('__app.world() && __app.city.B.length>0',timeout=120000)
        await pg.evaluate("document.getElementById('panel').classList.add('hide')")
        print(await pg.evaluate(SETUP))
        await pg.evaluate("__app.S.tod='day';__app.applyTod(true)")
        async def snap(name,steps=0,dt=.033,cam=None,wait=1100):
            if steps: await pg.evaluate(f'__app.sim({steps*dt},{dt})')
            if cam: await pg.evaluate(cam)
            await pg.wait_for_timeout(wait)
            await pg.screenshot(path=f'/home/claude/test/{name}.png')
        front="(()=>{const a=__app,g=a.sk,H=g.H,fx=Math.sin(g.hdg),fz=Math.cos(g.hdg);a.setCam('free');a.controls.target.set(g.x+fx*H*.1,g.y+H*.5,g.z+fz*H*.1);a.camera.position.set(g.x+fx*H*1.4+fz*H*.9,g.y+H*.6,g.z+fz*H*1.4-fx*H*.9);a.controls.update()})()"
        await snap('k_idle',steps=2,cam=front)
        await pg.evaluate("(()=>{const k=__app.sk;k.cd.laser=99;k.walkAmt=1;k.phase=1.2;k.atk=null;__app.stickPose(.03)})()"); await snap('k_walk1',cam=front)
        await pg.evaluate("(()=>{const k=__app.sk;k.phase=4.3;__app.stickPose(.03)})()"); await snap('k_walk2',cam=front)
        await pg.evaluate("(()=>{const k=__app.sk;k.cd.laser=0;k.walkAmt=0;k.v=0})()")
        # laser by the natural logic
        log=[]
        wide="(()=>{const a=__app,g=a.sk,H=g.H,b=window._tb,fx=Math.sin(g.hdg),fz=Math.cos(g.hdg);a.setCam('free');a.controls.target.set((g.x+b.cx)/2,25,(g.z+b.cz)/2);a.camera.position.set((g.x+b.cx)/2+fz*H*3.6,H*1.2,(g.z+b.cz)/2-fx*H*3.6);a.controls.update()})()"
        for i in range(30):
            r=await pg.evaluate('''()=>{__app.sim(.2);const k=__app.sk;return [k.atk&&+k.atk.u.toFixed(2),k.atk&&k.atk.mode,+k.v.toFixed(1),Math.round(Math.hypot(window._tb.cx-k.x,window._tb.cz-k.z)),window._tb.st,__app.LZ.on]}''')
            log.append(r)
            if r[5] and not any(l=='s1' for l in log): log.append('s1'); await snap('k_laser1',cam=front)
            if r[5] and r[0] and r[0]>.55 and not any(l=='s2' for l in log): log.append('s2'); await snap('k_laser2',cam=wide)
        print(json.dumps(log))
        print('ERRS',errs[:5])
        await b.close()
if __name__=='__main__': asyncio.run(main())
