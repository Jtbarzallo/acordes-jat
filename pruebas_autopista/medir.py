# Mide cuánto trabaja Acordes JAT por segundo en la pantalla de acordes, con el CPU frenado (como un celular de gama media)
# uso: python3 medir.py index.html 6 "() => {...}" archivo.mid
import asyncio, json, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/acordes-jat/index.html'
FRENO = float(sys.argv[2]) if len(sys.argv) > 2 else 6
EXTRA = sys.argv[3] if len(sys.argv) > 3 else ''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 393, 'height': 873}, device_scale_factor=2.75)
        await ctx.add_init_script("window.AndroidJAT = new Proxy({}, {get: () => () => ''});")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + HTML); await pg.wait_for_timeout(1500)
        midi = list(open(sys.argv[4] if len(sys.argv) > 4 else 'cancion.mid', 'rb').read())
        await pg.evaluate("""(m) => { const P = AcordesJAT.leerMIDI(new Uint8Array(m)).notas, sp = 60 / 86;
          const notas = P.map(n => [2 + n[0] * sp, n[1], null, null, n[4] * sp]);
          const seg = []; const NOM = ['F#m', 'Bm', 'E', 'A', 'D', 'C#m']; for(let t = 0; t < 280; t += 2.8) seg.push([t, NOM[(t / 2.8 | 0) % 6]]);
          const c = {id: 'x1', nombre: 'Prueba.mp3', acordes: {seg, dur: 280, bpm: 86, tecnica: {v: 2, tramos: [], golpes: []}, pasajes: {lista: []}, partitura: {v: 1, nombre: 'p.mid', titulo: '', tab: false, midi: true, junto: 90, notas}}};
          lista.push(c); actual = lista.length - 1; acCanc = null; abrirAcordes(); }""", midi)
        await pg.wait_for_timeout(800)
        await pg.evaluate("() => { acAj.con = true; acPrEntrar(); }")
        if EXTRA: await pg.evaluate(EXTRA)
        await pg.wait_for_timeout(500)
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': FRENO})
        await cdp.send('Performance.enable')
        await pg.evaluate("""() => { window.__lt = []; new PerformanceObserver(l => { for(const e of l.getEntries()) window.__lt.push(e.duration); }).observe({entryTypes: ['longtask']});
          window.__fr = 0; const f = () => { window.__fr++; requestAnimationFrame(f); }; requestAnimationFrame(f); }""")
        m0 = {x['name']: x['value'] for x in (await cdp.send('Performance.getMetrics'))['metrics']}
        await pg.wait_for_timeout(10000)
        m1 = {x['name']: x['value'] for x in (await cdp.send('Performance.getMetrics'))['metrics']}
        r = await pg.evaluate("() => ({fr: window.__fr, lt: window.__lt.length, ltmax: Math.max(0, ...window.__lt), t: acTiempo()})")
        d = lambda k: (m1[k] - m0[k]) * 100   # ms por segundo (10 s → /10 *1000)
        print(json.dumps({'cuadros_por_seg': r['fr'] / 10, 'tareas_largas': r['lt'], 'tarea_mas_larga_ms': round(r['ltmax']),
          'script_ms_por_seg': round(d('ScriptDuration')), 'estilos_ms_por_seg': round(d('RecalcStyleDuration')), 'layout_ms_por_seg': round(d('LayoutDuration')),
          'total_ms_por_seg': round(d('TaskDuration')), 'errores': errs[:3]}, ensure_ascii=False))
        await b.close()
asyncio.run(main())
