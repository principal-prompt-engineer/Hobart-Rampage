import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8123/app.html')
        await pg.wait_for_function('window.__app && __app.sk && __app.sk.ready && __app.gr.ready && __app.wit.ready',timeout=180000)
        await pg.click('#bDemo')
        await pg.wait_for_function('__app.world() && __app.city.B.length>0',timeout=120000)
        r=await pg.evaluate('''()=>{const a=__app;let t={sk:{},gr:{}};for(let i=0;i<90;i++){a.sim(1,.033);const s=a.sk.atk?a.sk.atk.type:'-',g=a.gr.atk?a.gr.atk.type:'-';t.sk[s]=(t.sk[s]||0)+1;t.gr[g]=(t.gr[g]||0)+1}return {t,destroyed:a.city.destroyed,focus:a.S.focus}}''')
        print(json.dumps(r))
        foc=[]
        for i in range(5):
            await pg.keyboard.press('t'); foc.append(await pg.evaluate('__app.S.focus'))
        print(foc, errs)
        await b.close()
asyncio.run(main())
