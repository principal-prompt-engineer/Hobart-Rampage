import asyncio, json, time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720})
        t0=time.time()
        await pg.goto('http://localhost:8123/app.html')
        await pg.wait_for_function('window.__app && __app.mon.mesh',timeout=180000); t1=time.time()
        await pg.wait_for_function('__app.sk && __app.sk.ready',timeout=180000); t2=time.time()
        print('dragon ready %.1fs, all actors ready %.1fs'%(t1-t0,t2-t0))
        await pg.click('#bDemo'); await pg.wait_for_function('__app.world() && __app.city.B.length>0',timeout=120000)
        r=await pg.evaluate('''()=>{const a=__app;const S=a.S;const run=(n)=>{const t=performance.now();for(let i=0;i<n;i++)a.sim(.033,.033);return +((performance.now()-t)/n).toFixed(2)};
          const res={};run(30);res.all=run(120);
          S.witch=false;res.noWitch=run(60);S.gruff=false;res.noWitchGruff=run(60);S.stick=false;res.dragonOnly=run(60);return res}''')
        print('sim ms/step',json.dumps(r))
        await b.close()
asyncio.run(main())
