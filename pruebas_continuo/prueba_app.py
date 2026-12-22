# python3 prueba_app.py — la app completa en Chromium tamaño Redmi Note 11 (393 px), con un «Android» simulado y audio de verdad
import asyncio, json, math, struct, io, wave, os, threading, http.server, functools, sys
from playwright.async_api import async_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = os.environ.get('SALIDA', '/tmp/w'); fallas = 0
def ok(c, m):
    global fallas
    print(('✔ ' if c else '✘ ') + str(m)); fallas += 0 if c else 1
def cancion_wav(dur=64, bpm=100):   # guitarra inventada: Do Sol Lam Fa, rasgueo de balada, 11 025 Hz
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
RESP = {'app': 'Acordes JAT', 'orden': [r.split('/')[-1] for r in RUTAS], 'actual': 'Canción de prueba 007.mp3', 'posicion': 0, 'volumen': 1, 'dj': 8, 'acordesAjustes': {'pat': 'rock', 'vol': 40, 'con': False, 'comp': False},
  'etiquetas': {'Lamento Boliviano (1).mp3': {'acordes': bueno, 'artista': 'Enanitos Verdes'}, 'Lamento Boliviano.mp3': {'acordes': None, 'artista': 'Enanitos Verdes'}, 'Hotel California.mp3': {'acordes': {'seg': [None, [2, 'Bm'], [None, 'F#']], 'golpes': None, 'tecnica': {}}, 'artista': 'Eagles'},
    'Guitarra Mía.mp3': {'artista': 'José Feliciano', 'acordes': {'seg': None}}, 'De Música Ligera.mp3': {'acordes': dict(bueno, dur=20, seg=seg[:7], golpes=bueno['golpes'][:30]), 'artista': 'Soda Stereo'}, 'Canción de prueba 005.mp3': None}}
INI = "window.__R=%s;localStorage.getItem('x')||(localStorage.setItem('x','1'),localStorage.setItem('reproductorJAT_estado',%s));const o={canciones:()=>JSON.stringify(window.__R.map((r,i)=>({ruta:r,id:String(i+1)}))),midisBuscar:()=>JSON.stringify([{id:'a9',n:'Marriage_dAmour.mid',c:'Download'}]),pcmEstado:()=>'error',versionApp:()=>'1.0.21',vozEstado:()=>'{}',vozWifiEstado:()=>'{}',hayGuitarra:()=>false,separarAqui:()=>true,sincronizar:j=>{window.__sync=j}};window.AndroidJAT=new Proxy({},{get:(_,k)=>o[k]||(()=>'')});" % (json.dumps(RUTAS), json.dumps(json.dumps(RESP)))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 393, 'height': 800}, device_scale_factor=2)
        await ctx.add_init_script(INI); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        async def corta(route): await route.abort()
        await ctx.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), corta)
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); await pg.wait_for_timeout(1500)
        E = pg.evaluate
        # --- lista
        g = await E("(() => { const G = acGrupos(); return {n: G.es.size, si: [...G.es].slice(0, 400).map(c => c.nombre), otros: G.otros.map(x => x[1] + ':' + x[0].nombre)}; })()")
        malos = [n for n in g['si'] if n.endswith('.mid') or n.startswith(('Guitarra 0', 'Voz 0', 'ejemplo'))]
        ok(not malos and 'Guitarra Mía.mp3' in g['si'], f"lista principal: {g['n']} canciones, sin MIDI, pistas ni muestras")
        ok('Lamento Boliviano (1).mp3' in g['si'] and 'Lamento Boliviano.mp3' not in g['si'], 'de las repetidas queda la que tiene el análisis')
        ok(len(g['otros']) == 7, f"aparte: {g['otros']}")
        await pg.click('#acCambiar'); await pg.wait_for_timeout(300); await pg.screenshot(path=SAL + '/p_lado.png')
        await pg.click('#acLadoTabs [data-l=otros]'); await pg.wait_for_timeout(100); await pg.screenshot(path=SAL + '/p_otros.png')
        ok('Marriage dAmour' in await pg.inner_text('#acLadoLista'), 'los MIDI del celular salen en su pestaña')
        await pg.click('#acLadoTabs [data-l=canciones]'); await pg.fill('#acBusca', 'lamento'); t = await pg.inner_text('#acLadoLista'); ok(t.count('Lamento') == 1, 'buscar «lamento» da una sola')
        # --- canción sin problemas, sonido real
        await E("window.__g = []; acGuit(); { const g = acG, c = acCtx, a = g.rasguear, n = g.nota; g.rasguear = (...x) => { window.__g.push([x[2] - c.currentTime + acTiempo(), x[1], x[0]]); return a(...x); }; g.nota = (...x) => { window.__g.push([x[1] - c.currentTime + acTiempo(), 'nota', x[0]]); return n(...x); }; } 0")
        await pg.click('#acLadoLista .it button'); await pg.wait_for_timeout(700)
        ok(await E("!$('acordesP').classList.contains('lado') && acCanc.nombre") == 'Lamento Boliviano (1).mp3', 'abre la canción y se cierra la barra')
        ok(await E("acAj.pat === 'auto' && !acAj.mudoRas && !audio.paused"), 'el rasgueo viene encendido y en Automático')
        cj = await E("(() => { const H = innerHeight, r = id => { const x = $(id).getBoundingClientRect(); return x.height > 0 && x.top >= 0 && x.bottom <= H; }; return ['acPlay','acBarra','acAhora','acSig','acFlFila','acConCancion','acVoR','acTabs'].filter(i => !r(i)); })()")
        ok(not cj, f'siempre a la vista: reproducción, acordes, flechas y silencio {cj}')
        al = await E("(() => { const o = {}; for(const b of $('acTabs').children){ b.click(); o[b.dataset.t] = [document.documentElement.scrollHeight <= innerHeight, $('acPanel').scrollWidth <= $('acPanel').clientWidth + 1, $('acPanel').scrollHeight, $('acPanel').clientHeight]; } return o; })()")
        ok(all(v[0] and v[1] for v in al.values()), f'la página no se desliza ni se sale a los lados: {al}')
        for t in ['letra', 'mas', 'bu', 'mos', 'mej', 'ras', 'pra', 'son']:
            await pg.evaluate(f"acIrTab('{t}')"); await pg.wait_for_timeout(250); await pg.screenshot(path=f'{SAL}/p_{t}.png')
        await pg.click('#acTabs [data-t=letra]'); await pg.click('#acCompBtn'); await pg.wait_for_timeout(400); await pg.screenshot(path=SAL + '/p_comp.png')
        ok(await E("acComp.M.length > 20 && acComp.M[2].el.clientHeight > 0"), 'hoja de compases armada')
        # flechas = sonido
        s = await E("""async () => { const mal = [], t1 = performance.now(); let n = 0, vis = new Set();
          while(performance.now() - t1 < 5000){ await new Promise(requestAnimationFrame); const p = acPlan(), t = acOido(), i = acBuscar(p.T, t) - 1, e = p.E[i]; if(e && t - e[0] < 0.1 && t - e[0] > 0.03){ n++; vis.add(i); if($('acMano').textContent !== acSigno(e[1]) || !$('acMano').classList.contains('da')) mal.push([t, e]); } } return {n, k: vis.size, mal: mal.length}; }""")
        ok(s['n'] > 20 and s['mal'] <= 1, f"la mano ↓↑ coincide con cada golpe ({s['k']} golpes vistos, {s['mal']} mal)")
        h = await E("(() => { const G = window.__g.filter(x => x[1] !== 'nota').map(x => x[0]).sort((a, b) => a - b); let m = 0; for(let i = 1; i < G.length; i++) m = Math.max(m, G[i] - G[i - 1]); return [G.length, m]; })()")
        ok(h[0] > 10 and h[1] < 1.3, f'con la canción sonando: {h[0]} rasgueos, hueco máximo {h[1]:.2f} s')
        # fin y principio
        await E("window.__g = []; acIr(0, true)"); await pg.wait_for_timeout(1500); a0 = await E("Math.min(...window.__g.map(x => x[0]))")
        await E("window.__g = []; acIr(audio.duration - 6, true)"); await pg.wait_for_timeout(5400); z = await E("[Math.max(...window.__g.map(x => x[0])), audio.duration || 64]")
        ok(a0 < 1 and z[0] > 62.5, f'suena desde {a0:.2f} s hasta {z[0]:.1f} s (canción de 64 s)')
        # silencio
        await E("cargar(lista.findIndex(c => c.nombre === 'Lamento Boliviano (1).mp3'), true, 5)"); await pg.wait_for_timeout(800)
        await pg.click('#acConCancion'); await E("window.__g = []"); await pg.wait_for_timeout(1500)
        ok(await E("window.__g.length === 0 && $('acConCancion').textContent.includes('🔇') && $('acFlFila').children.length === 8 && !audio.paused"), 'silencio: calla el rasgueo, la canción y las flechas siguen')
        await pg.screenshot(path=SAL + '/p_mudo.png')
        await E("$('acVoR').value = 20; $('acVoR').oninput()"); await pg.wait_for_timeout(900)
        ok(await E("window.__g.length > 0 && acAj.vol === 20 && !acAj.mudoRas"), 'mover el volumen lo vuelve a encender al 20 %')
        # punteo encima del rasgueo
        r = await E("""async () => { const a = acCanc.acordes; a.tecnica = {v: 2, tramos: [[0, 20, 'rasgueo'], [20, 40, 'punteo'], [40, 64, 'rasgueo']], golpes: []}; const P = AcordesJAT.PATRONES.rock; for(let b = 0; b < 25; b++) if(.5 + b * 2.4 < 20 || .5 + b * 2.4 >= 40) for(const e of (b < 16 ? P : AcordesJAT.PATRONES.sencillo).g) a.tecnica.golpes.push([.5 + b * 2.4 + e[0] * .6, e[1]]);
          a.pasajes = {lista: [{notas: Array.from({length: 60}, (_, i) => [20.2 + i * .33, 60 + i % 12])}]}; const cuenta = async (t, f) => { acIr(t, true); await new Promise(r => setTimeout(r, 600)); window.__g = []; f && f(); await new Promise(r => setTimeout(r, 4000)); const n = window.__g.filter(x => x[1] === 'nota').length; return [window.__g.length - n, n]; };
          acPintarTodo(); return {S: acPlan().S.map(s => s.k + '@' + s.t0.toFixed(1)), fuera: await cuenta(8), dentro: await cuenta(26), solo: await cuenta(26, () => acMudo('rasgueo', true, true))}; }""")
        ok(r['S'][0].startswith('rock') and len(r['S']) == 2 and r['S'][1].startswith('sencillo'), f"cambios de forma: {r['S']}")
        ok(abs(r['fuera'][0] - r['dentro'][0]) <= 2 and r['dentro'][1] >= 8, f"en el punteo sigue el mismo rasgueo ({r['fuera'][0]} fuera, {r['dentro'][0]} dentro) y suenan {r['dentro'][1]} notas encima")
        ok(r['solo'][0] == 0 and r['solo'][1] >= 8, f"con el rasgueo en silencio queda solo el punteo ({r['solo'][1]} notas)")
        await E("acMudo('rasgueo', false, true); acIr(37.5, true)"); await pg.evaluate("acIrTab('ras')"); await pg.wait_for_timeout(900); await pg.screenshot(path=SAL + '/p_cambio.png')
        # --- canciones con datos malos
        for n in ['Hotel California.mp3', 'Guitarra Mía.mp3', 'De Música Ligera.mp3', 'Lamento Boliviano.mp3']:
            await E(f"acAbrirCon(lista.findIndex(c => c.nombre === {json.dumps(n)}))")
            for _ in range(60):
                await pg.wait_for_timeout(250)
                q = await E("acCanc && acCanc.acordes && [acCanc.nombre, acCanc.acordes.seg.length, acCanc.acordes.dur || 0, (acPlan() || {E: []}).E.length, $('acEstado').style.display]")
                if q and q[0] == n and q[3] > 5 and q[2] > 60: break
            ok(q and q[0] == n and q[3] > 5 and q[2] > 60, f'análisis dañado, null o a medias, se arregla solo: {q}')
        ok(await E("!$('hoja').classList.contains('ver')"), 'sin preguntar nada')
        # --- autopista, mástil, práctica, acostado
        await pg.click('#acAutoBtn'); await pg.wait_for_timeout(300); await pg.screenshot(path=SAL + '/p_auto.png'); await pg.click('#acAutoBtn')
        await pg.evaluate("acIrTab('bu')"); await pg.click('#acPractica'); await pg.wait_for_timeout(800); ok(await E("!!acPr && window.__g.length > 0"), 'practicar suena'); await pg.click('#acPractica')
        await pg.evaluate("acIrTab('mas')"); await pg.click('#acMastilBtn'); await pg.wait_for_timeout(300); await pg.screenshot(path=SAL + '/p_mastil.png'); ok(await E("atras() && !acMast.abierto"), 'atrás cierra el mástil')
        await pg.set_viewport_size({'width': 800, 'height': 393}); await pg.wait_for_timeout(300); await pg.screenshot(path=SAL + '/p_acostado.png'); await pg.set_viewport_size({'width': 360, 'height': 640}); await pg.wait_for_timeout(300); await pg.screenshot(path=SAL + '/p_chico.png')
        # --- respaldo y rendimiento
        await E("guardarEstadoYa()"); rs = json.loads(await E("localStorage.getItem('reproductorJAT_estado')")); ok(rs['acordesAjustes']['v'] == 3 and rs['acordesAjustes']['vol'] == 20 and 'mudoRas' in rs['acordesAjustes'] and rs['etiquetas']['Hotel California.mp3']['acordes'], 'el respaldo lleva los ajustes nuevos y los análisis arreglados')
        await pg.set_viewport_size({'width': 393, 'height': 800}); cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6}); await cdp.send('Performance.enable')
        async def ocup():
            m = {x['name']: x['value'] for x in (await cdp.send('Performance.getMetrics'))['metrics']}; return m['TaskDuration']
        await E("acIr(5, true)"); await pg.wait_for_timeout(1000); m0 = await ocup(); await pg.wait_for_timeout(4000); m1 = await ocup(); print(f'  procesador 6 veces más lento: {(m1 - m0) / 4 * 1000:.0f} ms ocupados por segundo')
        ok(not errs, f'sin errores en la página {errs[:3]}'); await b.close()
    print(f'\n{fallas} FALLAS' if fallas else '\nTodo bien'); sys.exit(1 if fallas else 0)
asyncio.run(main())
