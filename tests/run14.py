import asyncio, json
from playwright.async_api import async_playwright
from run7 import SETUP
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto('http://localhost:8123/app.html')
        await pg.wait_for_function('window.__app && __app.sk && __app.sk.ready',timeout=180000)
        await pg.click('#bDemo'); await pg.wait_for_function('__app.world() && __app.city.B.length>0',timeout=120000)
        await pg.evaluate("document.getElementById('panel').classList.add('hide')")
        await pg.evaluate(SETUP); await pg.evaluate("__app.S.tod='day';__app.applyTod(true)")
        r=await pg.evaluate('''()=>{const a=__app,k=a.sk;let on=0,blocked=0,maxCut=0;for(let i=0;i<140;i++){a.sim(.05,.05);if(a.LZ.on){on++;const e=a.LZ.end,p=k.aim;const d=Math.hypot(e.x-p[0],e.y-p[1],e.z-p[2]);if(d>3){blocked++;maxCut=Math.max(maxCut,d)}}}return {on,blocked,maxCut:+maxCut.toFixed(1),st:window._tb.st}}''')
        print(json.dumps(r)); await b.close()
asyncio.run(main())
