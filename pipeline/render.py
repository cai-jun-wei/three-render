import asyncio, sys, os, time, mimetypes, json
from playwright.async_api import async_playwright
import os
ROOT=os.environ.get('PROJ', os.getcwd())
SRC=os.environ.get('SRC', ROOT+'/src')
QA=os.environ.get('QA', ROOT+'/qa')

async def route(r):
    path=r.request.url.split('http://dk.local/',1)[1].split('?')[0]
    fp = os.environ.get('NODE_ROOT', ROOT)+'/'+path if path.startswith('node_modules/') else SRC+'/'+path
    if not os.path.exists(fp): await r.fulfill(status=404, body='nf'); return
    ct = 'text/javascript' if fp.endswith('.js') else (mimetypes.guess_type(fp)[0] or 'application/octet-stream')
    await r.fulfill(status=200, body=open(fp,'rb').read(), headers={'Content-Type':ct,'Access-Control-Allow-Origin':'*'})
async def main():
    mode=sys.argv[1]
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'])
        pg=await b.new_page(viewport={'width':1080,'height':1920}, device_scale_factor=1)
        logs=[]
        pg.on('console', lambda m: logs.append(m.text))
        pg.on('pageerror', lambda e: logs.append('ERR '+str(e)))
        await pg.route('http://dk.local/**', route)
        TS=time.time(); print('launch', flush=True)
        await pg.goto('http://dk.local/index.html'+(os.environ.get('Q','')))
        try:
            await pg.wait_for_function('window.__ready===true', timeout=60000)
        except Exception as e:
            print('\n'.join(logs)); raise
        print('ready', round(time.time()-TS,1), flush=True)
        pg.set_default_timeout(100000)
        if mode=='events':
            ev=await pg.evaluate('window.__events'); json.dump(ev,open(os.environ.get('EVENTS', ROOT+'/audio/events.json'),'w')); print(len(ev))
        elif mode=='still':
            for t in sys.argv[2].split(','):
                t0=time.time(); await pg.evaluate(f'window.seekTo({t})')
                await pg.screenshot(path=f'{QA}/s_{t}.jpg', type='jpeg', quality=90)
                print(t, round(time.time()-t0,2))
        else:
            fps=float(sys.argv[2]); f0=int(sys.argv[3]); f1=int(sys.argv[4]); budget=float(sys.argv[5]) if len(sys.argv)>5 else 100
            await pg.evaluate(f'window.seekTo({f0/fps})'); await pg.screenshot(type='jpeg',quality=50)
            print('warm', round(time.time()-TS,1), flush=True)
            T0=time.time(); f=f0
            while f<f1 and time.time()-T0<budget:
                await pg.evaluate(f'window.seekTo({f/fps})')
                await pg.screenshot(path=os.path.join(os.environ.get('FRAMES','/tmp/frames'), f'{f:05d}.jpg'), type='jpeg', quality=94)
                f+=1
                if f%20==0: print('f',f,round(time.time()-TS,1), flush=True)
            print('DONE', f)
        for l in logs[-15:]: print('LOG', l)
        await b.close()
asyncio.run(main())
