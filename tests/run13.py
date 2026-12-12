import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8123/app.html')
        await pg.wait_for_function('window.__app && __app.sk && __app.sk.ready && __app.gr.ready && __app.wit.ready',timeout=180000)
        await pg.click('#bDemo'); await pg.wait_for_function('__app.world() && __app.city.B.length>0',timeout=120000)
        r=await pg.evaluate('''()=>{const a=__app;let dup=0,minD=1e9,atk={};for(let i=0;i<120;i++){a.sim(1,.033);const T=[a.mon,a.wit,a.gr,a.sk].map(x=>x.target).filter(Boolean);if(new Set(T).size<T.length)dup++;
          const A=[a.mon,a.wit,a.gr,a.sk];for(let x=0;x<4;x++)for(let y=x+1;y<4;y++)minD=Math.min(minD,Math.hypot(A[x].x-A[y].x,A[x].z-A[y].z)/((A[x].H+A[y].H)*.2));for(const q of A){const t=q.atk?q.atk.type:'-';atk[t]=(atk[t]||0)+1}}
          return {dupSeconds:dup,minSepRatio:+minD.toFixed(2),atk,destroyed:a.city.destroyed,castShadow:[a.mon,a.wit,a.gr,a.sk].map(x=>x.mesh&&x.mesh.castShadow)}}''')
        print(json.dumps(r)); print(errs)
        print(await pg.evaluate("document.getElementById('hint').textContent.slice(-45)"))
        await b.close()
asyncio.run(main())
