# python3 prueba_autopista.py archivo.mid — pruebas duras de la autopista en Chromium a tamaño de celular
# (el MIDI se pasa por la línea de comandos; no se sube al repositorio)
import asyncio, json, sys
from playwright.async_api import async_playwright
MID = sys.argv[1]
fallas = 0
def ok(c, m):
    global fallas
    print(('✔ ' if c else '✘ ') + m)
    if not c: fallas += 1
PREP = """(arg) => { const [m, nNotas] = arg; let P = AcordesJAT.leerMIDI(new Uint8Array(m)).notas, sp = 60 / 86;
  if(nNotas){ const Q = []; for(let r = 0; Q.length < nNotas; r++) for(const n of P){ Q.push([n[0] + r * 380, n[1], null, null, n[4]]); if(Q.length >= nNotas) break; } P = Q; sp = 60 / 200; }
  const notas = P.map(n => [2 + n[0] * sp, n[1], null, null, n[4] * sp]), dur = notas[notas.length - 1][0] + 5;
  const seg = []; const NOM = ['F#m', 'Bm', 'E', 'A', 'D', 'C#m']; for(let i = 0; i * 2.8 < dur; i++) seg.push([i * 2.8, NOM[i % 6]]);
  const golpes = []; for(let t = 2; t < dur; t += sp) golpes.push(t);
  const c = {id: 'x' + Math.random(), nombre: 'Prueba.mp3', acordes: {seg, golpes, dur, bpm: 86, tecnica: {v: 2, tramos: [], golpes: []}, pasajes: {lista: []}, partitura: {v: 1, nombre: 'p.mid', titulo: '', tab: false, midi: true, junto: 90, notas}}};
  lista.push(c); actual = lista.length - 1; acCanc = null; abrirAcordes(); }"""
# costo de un cuadro de la autopista, medido en la página (ms)
COSTO = """(n) => new Promise(fin => { const T = []; let i = 0; window.__ord = [];
  // un cuadro por vuelta de pantalla (requestAnimationFrame), como en el celular
  const paso = () => { acPr.t0 += 0.016; acAuto.forzar = true; const t0 = performance.now(); acAutoPintar(); const d = performance.now() - t0; T.push(d); window.__ord.push(Math.round(d));
    if(++i < n) requestAnimationFrame(paso); else { T.sort((x, y) => x - y); fin({med: T[n >> 1], p95: T[Math.floor(n * 0.95)], max: T[n - 1], orden: window.__ord}); } };
  requestAnimationFrame(paso); })"""
async def pagina(p, w=393, nNotas=0, freno=6):
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport={'width': w, 'height': 873}, device_scale_factor=2.75)
    await ctx.add_init_script("window.AndroidJAT = new Proxy({}, {get: () => () => ''}); localStorage.clear();")
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('file:///home/claude/acordes-jat/index.html'); await pg.wait_for_timeout(1200)
    await pg.evaluate(PREP, [list(open(MID, 'rb').read()), nNotas]); await pg.wait_for_timeout(400)
    await pg.click('#acAutoBtn'); await pg.wait_for_timeout(200)
    await pg.evaluate("() => { acAj.con = false; acPrEntrar(); acPrPausar(); acIr(10); }"); await pg.wait_for_timeout(200)
    cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': freno})
    return b, pg, errs
async def main():
    async with async_playwright() as p:
        b, pg, errs = await pagina(p)
        r = await pg.evaluate("""() => { const a = acCanc.acordes, M = acAutoNotas(a), cej = acCej(a), tp = a.tr || 0, L = acNotasLista(a);
          let bien = 0; for(const n of M.N){ } const set = new Map(L.map(n => [n[0].toFixed(4) + '|' + ((n[1] + tp) % 12), 1]));
          for(const n of M.N) if(set.has(n[0].toFixed(4) + '|' + ((AcordesJAT.CUERDAS[n[2]] + n[3] + cej) % 12))) bien++;
          return {n: M.N.length, L: L.length, bien, cej, enMastil: M.N.every(n => n[2] >= 0 && n[2] <= 5 && n[3] >= 0 && n[3] <= 15), ver: acAuto.ver,
            visible: getComputedStyle(document.getElementById('acAuto')).display, dibujo: getComputedStyle(document.getElementById('acGrande')).display}; }""")
        ok(r['n'] >= r['L'] * 0.98, f"cuerda y traste para {r['n']} de {r['L']} notas")
        ok(r['bien'] == r['n'], f"cada ficha suena la nota correcta: {r['bien']}/{r['n']} (cejilla {r['cej']})")
        ok(r['enMastil'], 'todas las fichas en cuerdas 1-6 y trastes 0-15')
        ok(r['visible'] == 'block' and r['dibujo'] == 'none', 'el botón cambia el dibujo del acorde por la autopista')
        ok(2.5 <= r['ver'] <= 8, f"zoom automático: se ven {r['ver']:.1f} s")
        # transportar y cejilla: se recalcula
        r2 = await pg.evaluate("""() => { const a = acCanc.acordes; a.tr = 2; a.cej = 2; acAuto.forzar = true; acAutoPintar(); const M = acAutoNotas(a), L = acNotasLista(a);
          const set = new Set(L.map(n => n[0].toFixed(4) + '|' + ((n[1] + 2) % 12))); let bien = 0; for(const n of M.N) if(set.has(n[0].toFixed(4) + '|' + ((AcordesJAT.CUERDAS[n[2]] + n[3] + 2) % 12))) bien++;
          const r = {bien, n: M.N.length}; a.tr = 0; a.cej = null; return r; }""")
        ok(r2['bien'] == r2['n'], f"transportar +2 con cejilla 2: {r2['bien']}/{r2['n']} fichas suenan 2 semitonos arriba")
        # sin redibujar si está en pausa
        r3 = await pg.evaluate("""() => { acAuto.forzar = true; acAutoPintar(); const cv = document.getElementById('acAuto'), g = cv.getContext('2d', {alpha: false}); let n = 0; const o = g.drawImage; g.drawImage = function(...x){ n++; return o.apply(this, x); };
          for(let i = 0; i < 30; i++) acAutoPintar(); g.drawImage = o; return n; }""")
        ok(r3 == 0, f'en pausa no se vuelve a dibujar ({r3} dibujos en 30 cuadros)')
        # costo por cuadro con CPU frenado 6×
        c = await pg.evaluate(COSTO, 300)
        ok(c['p95'] < 8, f"cuadro de la autopista (CPU 6× más lento): mediana {c['med']:.2f} ms, 95 % bajo {c['p95']:.2f} ms, máx {c['max']:.1f} ms (límite 8 ms; 16 ms = 60 cuadros/s)")
        # saltos: atrás, adelante, fin, antes del inicio, solo bajo / solo melodía, zoom extremos, sin notas
        r4 = await pg.evaluate("""() => { const pr = []; const prob = (n, f) => { try{ f(); acAuto.forzar = true; acAutoPintar(); pr.push(n + ' ✔'); }catch(e){ pr.push(n + ' ✘ ' + e.message); } };
          prob('ir al inicio', () => acIr(0)); prob('antes de la primera nota', () => acIr(0.5)); prob('al final', () => acIr(acCanc.acordes.dur)); prob('pasado el final', () => acIr(9999));
          prob('atrás 5 s', () => { acIr(60); acIr(55); }); prob('solo bajo', () => { acAj.partes = 'bajo'; }); prob('solo melodía', () => { acAj.partes = 'melodia'; }); prob('las dos', () => { acAj.partes = 'dos'; });
          prob('zoom 2 s', () => { acAj.autoZoom = 2; }); prob('zoom 10 s', () => { acAj.autoZoom = 10; }); prob('zoom automático', () => { acAj.autoZoom = 0; });
          prob('sin golpes', () => { acCanc.acordes._g = acCanc.acordes.golpes; delete acCanc.acordes.golpes; }); prob('con golpes', () => { acCanc.acordes.golpes = acCanc.acordes._g; });
          prob('sin notas', () => { acCanc.acordes._p = acCanc.acordes.partitura; delete acCanc.acordes.partitura; }); prob('con notas otra vez', () => { acCanc.acordes.partitura = acCanc.acordes._p; });
          prob('sin canción', () => { acCanc._a = acCanc.acordes; acCanc.acordes = null; }); acCanc.acordes = acCanc._a; acAuto.forzar = true; acAutoPintar();
          return pr; }""")
        ok(all(x.endswith('✔') for x in r4), 'casos raros sin errores: ' + ', '.join(r4))
        # tocar la autopista = pausar / seguir
        r5 = await pg.evaluate("() => { const a = acPr.pausa; document.getElementById('acAuto').click(); const b = acPr.pausa; document.getElementById('acAuto').click(); return [a, b, acPr.pausa]; }")
        ok(r5 == [True, False, True], f'tocar la autopista: pausa → sigue → pausa ({r5})')
        # se guarda la elección
        r6 = await pg.evaluate("() => JSON.parse(localStorage.getItem('reproductorJAT_acAj') || '{}').auto")
        ok(r6 is True, 'la autopista queda prendida para la próxima vez (ajustes + respaldo)')
        ok(not errs, f'sin errores en la página {errs[:2]}')
        await b.close()
        # celular girado (ancho 800) y canción enorme (5000 notas rápidas a 200 bpm)
        b, pg, errs = await pagina(p, w=800, nNotas=5000)
        c = await pg.evaluate(COSTO, 300)
        r7 = await pg.evaluate("() => ({n: acAutoNotas(acCanc.acordes).N.length, w: acAuto.w})")
        ok(c['p95'] < 12, f"5000 notas a 200 bpm, pantalla de {r7['w']} px, CPU 6×: mediana {c['med']:.2f} ms, 95 % bajo {c['p95']:.2f} ms")
        t0 = await pg.evaluate("() => { acAuto.clave = null; const t = performance.now(); acAutoNotas(acCanc.acordes); return performance.now() - t; }")
        ok(t0 < 300, f'calcular cuerda y traste de {r7["n"]} notas una vez: {t0:.0f} ms (CPU 6×)')
        ok(not errs, f'sin errores {errs[:2]}')
        await b.close()
    print(f'\n{fallas} FALLAS' if fallas else '\nTodo bien'); sys.exit(1 if fallas else 0)
asyncio.run(main())
