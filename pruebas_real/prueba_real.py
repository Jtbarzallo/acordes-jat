# python3 prueba_app.py — la app completa en Chromium tamaño Redmi Note 11 (393 px), con un «Android» simulado y audio de verdad
import asyncio, json, math, struct, io, wave, os, threading, http.server, functools, sys
from playwright.async_api import async_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = '/tmp/w'; fallas = 0
def ok(c, m):
    global fallas
    print(('✔ ' if c else '✘ ') + str(m)); fallas += 0 if c else 1
def cancion_wav(dur=int(os.environ.get('DUR','64')), bpm=100):   # guitarra inventada: Do Sol Lam Fa, rasgueo de balada, 11 025 Hz
    import numpy as np
    sr = 11025; x = np.zeros(int(dur * sr)); sp = 60 / bpm; ac = [[48,52,55,60,64],[43,47,50,55,59,67],[45,52,57,60,64],[41,48,53,57,60]]; t = .5; i = 0
    while t < dur - 3:
        for b, f in [(0,1),(1,.8),(1.5,.6),(2.5,.6),(3,.8),(3.5,.6)]:
            for m in ac[i % 4]:
                n = int(sr * .9); a = int((t + b * sp) * sr); s = np.arange(n) / sr; h = 440 * 2 ** ((m - 69) / 12)
                y = sum(np.sin(2 * math.pi * h * k * s) / k for k in (1, 2, 3)) * np.exp(-3 * s) * f * .06; e = min(len(x), a + n); x[a:e] += y[:e - a]
        t += 4 * sp; i += 1
    b = io.BytesIO(); w = wave.open(b, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close(); return b.getvalue()
WAV = cancion_wav()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.startswith('/musica/'):
            n = len(WAV); r = self.headers.get('Range'); a = 0; self.send_response(200); self.send_header('Content-Type', 'audio/wav'); self.send_header('Content-Length', str(n)); self.end_headers(); self.wfile.write(WAV); return
        super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=RAIZ)); threading.Thread(target=srv.serve_forever, daemon=True).start()
RUTAS = ['Music/Lamento Boliviano.mp3', 'Music/Lamento Boliviano (1).mp3', 'Music/Lamento Boliviano (2).mp3', 'Music/Hotel California.mp3', 'Music/Guitarra Mía.mp3', 'Music/De Música Ligera.mp3',
  'Download/Guitarra 0a1b2c3d - Lamento Boliviano.m4a', 'Download/Voz 0a1b2c3d - Lamento Boliviano.m4a', 'Download/ejemplo_rasgueo_guitarra_limpia.wav', 'Download/ejemplo_rasgueo_guitarra_limpia (1).wav', 'Download/Shape of My Heart.mid'] + [f'Music/Canción de prueba {i:03d}.mp3' for i in range(300)]
seg = [[.5 + i * 2.4, ['C', 'G', 'Am', 'F'][i % 4]] for i in range(25)]
bueno = {'v': 2, 'dur': 64, 'tono': 'C', 'seg': seg, 'bpm': 100, 'golpes': [round(.5 + i * .6, 2) for i in range(100)], 'fase': 0, 'sug': 'balada'}
DAT = json.load(open(os.path.join(RAIZ, 'pruebas_real/dat.json')))
RESP = {'app': 'Acordes JAT', 'orden': [r.split('/')[-1] for r in RUTAS], 'actual': 'Canción de prueba 007.mp3', 'posicion': 0, 'volumen': 1, 'dj': 8, 'acordesAjustes': {'pat': 'auto', 'v': 3, 'vol': 40, 'con': False, 'comp': False},
  'etiquetas': {'Hotel California.mp3': {'acordes': DAT[os.environ.get('QUE','p')], 'artista': 'Prueba'}, 'Lamento Boliviano (1).mp3': {'acordes': bueno, 'artista': 'Enanitos Verdes'}, 'Lamento Boliviano.mp3': {'acordes': None, 'artista': 'Enanitos Verdes'}, 'xx': {'acordes': {'seg': [None, [2, 'Bm'], [None, 'F#']], 'golpes': None, 'tecnica': {}}, 'artista': 'Eagles'},
    'Guitarra Mía.mp3': {'artista': 'José Feliciano', 'acordes': {'seg': None}}, 'De Música Ligera.mp3': {'acordes': dict(bueno, dur=20, seg=seg[:7], golpes=bueno['golpes'][:30]), 'artista': 'Soda Stereo'}, 'Canción de prueba 005.mp3': None}}
INI = "window.__R=%s;localStorage.getItem('x')||(localStorage.setItem('x','1'),localStorage.setItem('reproductorJAT_estado',%s));const o={canciones:()=>JSON.stringify(window.__R.map((r,i)=>({ruta:r,id:String(i+1)}))),midisBuscar:()=>JSON.stringify([{id:'a9',n:'Marriage_dAmour.mid',c:'Download'}]),pcmEstado:()=>'error',versionApp:()=>'1.0.21',vozEstado:()=>'{}',vozWifiEstado:()=>'{}',hayGuitarra:()=>false,separarAqui:()=>true,sincronizar:j=>{window.__sync=j}};window.AndroidJAT=new Proxy({},{get:(_,k)=>o[k]||(()=>'')});" % (json.dumps(RUTAS), json.dumps(json.dumps(RESP)))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 393, 'height': 800}, device_scale_factor=2)
        await ctx.add_init_script(INI); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)+' @ '+(e.stack or '')[:900]))
        async def corta(route): await route.abort()
        await ctx.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), corta)
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); await pg.wait_for_timeout(1500)
        E = pg.evaluate
        Q = os.environ.get('QUE', 'p')
        await E("window.__g=[]; acGuit(); { const g=acG,c=acCtx,a=g.rasguear,n=g.nota; g.rasguear=(...x)=>{window.__g.push(['R',x[2]-c.currentTime+acTiempo(),x[1]]);return a(...x);}; g.nota=(...x)=>{window.__g.push(['N',x[1]-c.currentTime+acTiempo(),x[0],x[3],x[2]]);return n(...x);}; } 0")
        await E("acAbrirCon(lista.findIndex(c => c.nombre === 'Hotel California.mp3'))"); await pg.wait_for_timeout(900)
        print(Q, await E("({pat: acAj.pat, real: acPlan().real, dedos: acPlan().dedos, n: acPlan().E.length, notas: acNotasLista(acCanc.acordes).length, S: acPlan().S.length})"))
        await E("cerrarHoja()"); T0 = float(os.environ.get('T0', '24')); await E(f"window.__g=[]; acIr({T0}, true); if(audio.paused) play()"); await pg.wait_for_timeout(6000)
        r = await E(f"(() => {{ const p=acPlan(), a={T0}+.6, b=a+4.2, G=window.__g.filter(x=>x[1]>a&&x[1]<b), D=p.E.filter(e=>e[0]>a&&e[0]<b), N=AcordesJAT.notasParaSonar(acNotasLista(acCanc.acordes),acTramos(acCanc.acordes),a,b); const R=G.filter(x=>x[0]==='R'), M=G.filter(x=>x[0]==='N'); const md=L=>L.sort((a,b)=>a-b)[L.length>>1]||0, err=(L,Q)=>{{const x=L.map(z=>z[1]).sort((a,b)=>a-b),q=Q.map(z=>z[0]).sort((a,b)=>a-b);let m=9;for(let o=-2;o<=2;o++){{const d=[];x.forEach((v,i)=>{{if(q[i+o]!=null)d.push(q[i+o]-v)}});const c=md(d.slice());m=Math.min(m,Math.max(...d.map(v=>Math.abs(v-c)).sort((a,b)=>a-b).slice(0,-1)))}}return m;}};const ch={{}};let choq=0;for(const m of M){{const k=Math.round(m[1]*50)+'.'+m[3];if(ch[k])choq++;ch[k]=1;}} return {{R:R.length,planR:D.length,N:M.length,planN:N.length,errR:D.length?err(R,D):0,errN:(()=>{{if(!N.length)return 0;const z=N.filter(n=>M.some(m=>m[2]===n[1]&&Math.abs(m[1]-n[0])<.2)).length/N.length;return z>.9?0:1}})(),choq}}; }})()")
        ok(abs(r['R'] - r['planR']) <= 2 and abs(r['N'] - r['planN']) <= max(4, .08 * r['planN']) and r['errR'] < .05 and r['errN'] < .05 and r['choq'] <= 1, f'suena lo planeado y a tiempo: {r}')
        for t in ['letra', 'mas', 'bu', 'mos', 'mej', 'ras']:
            await E(f"acIrTab('{t}')")
            if t == 'bu': await pg.click('#acMarA'); await E("acABPoner(1, acRep[0] + 9)")
            await pg.wait_for_timeout(350); await pg.screenshot(path=f'{SAL}/n_{Q}_{t}.png')
        ok(await E("acRep && Math.abs(acRep[1]-acRep[0]-9) < .01"), 'bucle A-B puesto'); await E("acIr(acRep[1] - .4, true)"); await pg.wait_for_timeout(1200); ok(await E("acTiempo() < acRep[1] - 3"), 'el bucle vuelve a A')
        await E("acIrTab('bu')"); await pg.click('.acAB [data-m="1,1"]'); ok(await E("acRep[1]-acRep[0] > 10"), 'mover B un compás'); await pg.click('#acABX'); ok(await E("acRep === null"), 'quitar bucle')
        await E("acIrTab('mej')"); n = await pg.locator('#acMejL button').count(); ok(n >= 25, f'{n} mejoras en la pestaña')
        for i in range(n):      # cada mejora hace algo y no falla
            await E("acIrTab('mej'); document.body.click()"); u = len(errs); nom = await E(f"document.querySelectorAll('#acMejL button')[{i}].querySelector('.tx').firstChild.textContent")
            await E(f"document.querySelectorAll('#acMejL button')[{i}].click()"); await pg.wait_for_timeout(60)
            if len(errs) > u: ok(False, nom + ': ' + errs[-1])
            await E(f"cerrarHoja(); acLadoAbrir(false); if(acMast.abierto) $('mCerrar').click(); acIrTab('mej'); {{ const b=document.querySelectorAll('#acMejL button')[{i}]; if(b.hasAttribute('aria-pressed')) b.click(); }}")
        await pg.fill('#acMejB', 'mástil'); await pg.fill('#acMejB', 'punteo'); ok(await pg.locator('#acMejL button').count() >= 3, 'buscar «punteo»'); await pg.fill('#acMejB', '')
        if await E("acPlan().E.length") > 5:
            await E(f"acAj.pat='auto'; acIr({T0}+1, true)"); await pg.wait_for_timeout(500); n0 = await E("acPlan().E.length"); await pg.locator('#acFlFila i:has(b:not(:text-is("·")))').first.click(); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{SAL}/n_{Q}_fix.png')
            await pg.click('text=Silencio >> nth=-1'); await pg.wait_for_timeout(300); n1 = await E("acPlan().E.length"); ok(n1 == n0 - 1 and await E("audio.paused"), f'corregir a silencio: {n0} → {n1}'); ok(await E("JSON.stringify(estado()).includes('fixR')"), 'la corrección va en el respaldo')
        await E("cerrarHoja(); acAj.pat='auto'; acIrTab('mej')"); await pg.click('#acMejL button:has-text("¿Rasgueo, punteo")'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{SAL}/n_{Q}_modo.png')
        await E("[...document.querySelectorAll('button,li,div')].filter(x=>x.textContent.trim().startsWith('💃') && !x.closest('#acPanel')).pop().click()"); await pg.wait_for_timeout(400)
        r = await E("({m: acCanc.acordes.modoRas, k: acPlan().S.map(s=>s.k).join(), n: acPlan().E.length, resp: JSON.stringify(estado()).includes('modoRas')})"); ok(r['m'] == 'flam' and r['k'] == 'chacatan' and r['n'] > 40 and r['resp'], f'modo flamenco por canción y en el respaldo: {r}')
        await E(f"acIrTab('ras'); acIr({T0}, true); if(audio.paused) play()"); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'{SAL}/n_{Q}_flam.png')
        for m in ['ras', 'dedos', 'dos']: await E(f"acCanc.acordes.modoRas='{m}'; acPintarRasgueo()"); await pg.wait_for_timeout(500)
        await E("delete acCanc.acordes.modoRas; acPintarRasgueo()")
        ok(not errs, f'sin errores {errs[:3]}'); await b.close(); print('FALLAS', fallas)
asyncio.run(main())
