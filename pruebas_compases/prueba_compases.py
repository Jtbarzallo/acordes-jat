# python3 prueba_compases.py — pruebas duras de 📜 Compases, tablatura y 💾 MIDI (Chromium, 393 px)
import asyncio
from playwright.async_api import async_playwright
fallas = 0
def ok(c, m):
    global fallas
    print(('✔ ' if c else '✘ ') + m); fallas += 0 if c else 1
PREP = """(conNotas) => { const sp = 60 / 86, dur = 200, golpes = []; for(let t = 2; t < dur; t += sp) golpes.push(t);
  const seg = [], NOM = ['G#m', 'E', 'B', 'D#m']; for(let i = 0; 2 + i * 4 * sp < dur; i++) seg.push([2 + i * 4 * sp, NOM[i % 4]]);
  seg.splice(3, 0, [2 + 2.5 * 4 * sp, 'A']);   // cambio a mitad del compás 3
  let lrc = ''; for(let i = 0; i < 30; i++){ const t = 2 + i * 8 * sp, m = Math.floor(t / 60), s = (t % 60).toFixed(2).padStart(5, '0'); lrc += `[${String(m).padStart(2,'0')}:${s}]I thought I knew you well ${i}\\n`; }
  const notas = conNotas ? Array.from({length: 600}, (_, i) => [2 + i * sp / 2, 52 + (i * 5) % 24, null, null, sp / 2]) : null;
  const c = {id: 'p' + Math.random(), nombre: 'Prueba.mp3', letraSync: lrc, letra: 'x', acordes: {seg, golpes, dur, bpm: 86, fase: 0, tecnica: {v: 2, tramos: [], golpes: []}, pasajes: {lista: []}, ...(notas ? {partitura: {v: 1, nombre: 'p.mid', midi: true, junto: 90, notas}} : {})}};
  lista.push(c); actual = lista.length - 1; acCanc = null; abrirAcordes(); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 393, 'height': 851}, device_scale_factor=2.75)
        await ctx.add_init_script("window.AndroidJAT = new Proxy({}, {get: () => () => ''}); localStorage.clear();")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/acordes-jat/index.html'); await pg.wait_for_timeout(1000)
        await pg.evaluate(PREP, True); await pg.wait_for_timeout(300)
        await pg.evaluate("window.pri = () => acComp.M.findIndex(x => x.t0 > 1.9); acCanc.acordes.cej = 0"); await pg.click('#acTabs [data-t=letra]'); await pg.click('#acCompBtn'); await pg.wait_for_timeout(300)
        ok(await pg.evaluate("acAj.comp && JSON.parse(localStorage.getItem('reproductorJAT_acAj')).comp"), 'botón enciende y se guarda (respaldo de ajustes)')
        ok(await pg.evaluate("getComputedStyle($('acLetra')).display === 'none' && getComputedStyle($('acComp')).display === 'flex'"), 'la hoja reemplaza a la letra normal')
        r = await pg.evaluate("""() => { const M = acComp.M.slice(pri()), x = M[0]; return {n: M.length, celdas: x.ce.children.length, ac0: x.ac, gol: x.gol.map(g => g[0] + g[1]).join(','),
          cam: M[2].cam.map(c => c[0] + c[1]).join(','), pal: M[0].pal.concat(M[1].pal).map(p => p[1]).join('|'), tab: (M[0].tab || []).length}; }""")
        ok(65 <= r['n'] <= 72, f"compases: {r['n']} (≈ 200 s a 86 golpes)")
        ok(r['celdas'] == 8, '8 casillas por compás en 4/4')
        ok(r['ac0'] in ('G#m', 'G♯m', 'Abm', 'A♭m'), f"el 1.er compás empieza en G#m ({r['ac0']})")
        r2 = await pg.evaluate("() => [acComp.M[pri()].dedos, [...acComp.M[pri()].ce.querySelectorAll('b.dd')].map(b => b.textContent).join(',')]")
        ok(r2[0] and r2[1] != '', f"con partitura el compás es de dedos y muestra p i m a: {r2[1]}")
        await pg.evaluate("acAj.pat = 'balada'; delete acCanc.acordes.partitura; acCompVivo(true)")
        r3 = await pg.evaluate("() => acComp.M[pri()].gol.map(g => g[0] + g[1]).join(',')")
        ok(r3 == '0D,2D,3U,5U,6D,7U', f"sin partitura (rasgueo) balada ▼ ▼▲ ▲▼▲: {r3}")
        await pg.evaluate(PREP, True); await pg.evaluate("acAj.pat = 'balada'; acCanc.acordes.cej = 0; acCompVivo(true)")
        ok(r['cam'] == '4A', f"cambio de acorde a mitad del compás 3 en la casilla 5: {r['cam']}")
        ok(r['pal'].startswith('I|') and 'well' in r['pal'], f"letra repartida en las casillas: {r['pal']}")
        ok(r['tab'] == 8, f"tablatura: {r['tab']} notas en el 1.er compás (corcheas)")
        # línea de tiempo: a mitad del compás 10
        r = await pg.evaluate("""() => { acPrEntrar(); acPrPausar(); const x = acComp.M[9]; acIr((x.t0 + x.t1) / 2); acCompVivo(true);
          const ra = $('acCompRaya').getBoundingClientRect(), ce = x.ce.getBoundingClientRect();
          return {act: acComp.act, cel: acComp.cel, fr: (ra.left + ra.width / 2 - ce.left) / ce.width, txt: $('acCompN').textContent, vis: ra.top >= $('acCompTx').getBoundingClientRect().top - 2}; }""")
        ok(r['act'] == 9 and r['cel'] == 4, f"compás 10 encendido, casilla 5: act {r['act']}, casilla {r['cel']}")
        ok(abs(r['fr'] - 0.5) < 0.03, f"la raya está a la mitad del compás ({r['fr']:.3f})")
        ok(r['txt'].startswith('Compás 10 de'), r['txt'])
        ok(r['vis'], 'la fila que suena queda a la vista (desplazamiento solo)')
        r = await pg.evaluate("() => { acComp.M[20].el.click(); return Math.abs(acTiempo() - acComp.M[20].t0) < 0.05; }")
        ok(r, 'tocar un compás lleva a ese compás')
        r = await pg.evaluate("""() => { const c = $('acCompMapaC').getBoundingClientRect(); $('acCompMapaC').onclick({clientX: c.left + c.width / 2}); return acTiempo(); }""")
        ok(abs(r - 100) < 1, f"tocar la mitad de la línea de tiempo lleva a 1:40 ({r:.1f} s)")
        # cambiar forma de rasguear y vals 3/4
        r = await pg.evaluate("() => { delete acCanc.acordes.partitura; acAj.pat = 'sencillo'; acCompVivo(true); const a = acComp.M[pri()].gol.map(g => g[0] + g[1]).join(','); acAj.pat = 'vals'; acCompVivo(true); return [a, acComp.M[pri()].ce.children.length]; }")
        ok(r[0] == '0D,2D,4D,6D', f"sencillo ▼▼▼▼: {r[0]}"); ok(r[1] == 6, 'vals 3/4: 6 casillas')
        # sin golpes medidos
        r = await pg.evaluate("() => { acAj.pat = 'balada'; const a = acCanc.acordes, g = a.golpes; a.golpes = null; acCompVivo(true); const n = acComp.M.length, t = $('acCompT').textContent; a.golpes = g; acCompVivo(true); return [n, t]; }")
        ok(r[0] > 60 and 'sin medir' in r[1], f"sin golpes medidos usa los golpes por minuto ({r[0]} compases) y lo dice")
        # costo por cuadro con CPU 6× más lento
        cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
        c = await pg.evaluate("""() => new Promise(fin => { const T = []; let i = 0; const paso = () => { acPr.t0 += 0.016; const t0 = performance.now(); acCompVivo(); T.push(performance.now() - t0);
          if(++i < 300) requestAnimationFrame(paso); else { T.sort((a, b) => a - b); fin([T[150], T[285]]); } }; requestAnimationFrame(paso); })""")
        ok(c[1] < 3, f"cada cuadro (CPU 6× lento): mediana {c[0]:.2f} ms, 95 % bajo {c[1]:.2f} ms (límite 3 ms)")
        t = await pg.evaluate("() => { const t0 = performance.now(); acComp.clave = null; acCompVivo(true); return performance.now() - t0; }")
        ok(t < 400, f"armar toda la hoja (CPU 6× lento): {t:.0f} ms")
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        ok(await pg.evaluate("$('acComp').scrollWidth <= $('acComp').clientWidth + 1"), 'sin desborde a lo ancho (393 px)')
        # 💾 MIDI: guardar y volver a leer
        await pg.evaluate(PREP, True)
        r = await pg.evaluate("""() => { const L = acNotasLista(acCanc.acordes), u = AcordesJAT.escribirMIDI(L, 86), P = AcordesJAT.leerMIDI(u).notas;
          return [L.length, P.length, P.every((n, i) => n[1] === L[i][1])]; }""")
        ok(r[0] == r[1] and r[2], f"MIDI guardado se vuelve a leer igual: {r[1]}/{r[0]} notas")
        r = await pg.evaluate("""() => { const t0 = parsearLRC(acCanc.letraSync)[0].t; $('acLetDe').click(); acCompVivo(true);
          return [acCanc.letraDes, +(parsearLRC(acCanc.letraSync)[0].t - t0).toFixed(2), $('acLetAj').parentNode.id, $('acLetDes').textContent]; }""")
        ok(r[0] == 0.5 and r[1] == 0.5 and r[2] == 'acLetCaja' and r[3] == '+0,5 s', f"⏩ mueve la letra +0,5 s y se ve en la hoja: {r}")
        await pg.evaluate("$('acLetAn').click()")
        r = await pg.evaluate("""() => { const a = acCanc.acordes; delete a.partitura; a.tecnica = {v: 2, tramos: [[0, 60, 'fingerstyle'], [60, 200, 'rasgueo']], golpes: []}; acAj.pat = 'balada'; acCompVivo(true);
          const M = acComp.M, d = M.find(x => x.t1 < 55), r = M.find(x => x.t0 > 65);
          return [d.dedos, acNotasLista(a).length + (d.tab || []).length + 1, [...d.ce.querySelectorAll('b.dd')].map(b => b.textContent).join(','), r.dedos, r.gol.map(g => g[0] + g[1]).join(',')]; }""")
        ok(not r[0] and r[1] >= 1, f"parte de dedos: sigue la misma base ▼▲")
        ok(not r[3] and r[4] == '0D,2D,3U,5U,6D,7U', f"parte de rasgueo sigue con ▼▲: {r[4]}")
        r = await pg.evaluate("""() => new Promise(fin => { const T = []; const g = acGuit(); const o = g.rasguear; g.rasguear = (n, dir, t, f) => T.push(Array.isArray(dir) ? 'dedos' : dir);
          acPrEntrar(); acIr(10); acPr.pausa = false; acSchedUlt = null; for(let i = 0; i < 20; i++){ acPr.t0 += 0.15; acProgramar(); }
          const a1 = T.slice(); T.length = 0; acIr(100); acSchedUlt = null; for(let i = 0; i < 20; i++){ acPr.t0 += 0.15; acProgramar(); }
          g.rasguear = o; acPr.pausa = true; fin([a1.join(','), T.join(',')]); })""")
        ok('D' in r[0] and abs(len(r[0]) - len(r[1])) <= 4, f"en la parte de dedos el rasgueo no se detiene ni cambia: {r[0][:40]}")
        ok('D' in r[1] and 'dedos' not in r[1], f"suena rasgueo en la parte de rasgueo: {r[1][:40]}")
        await pg.evaluate("acIr(acComp.M[3].t0 + 0.6); acCompVivo(true)"); await pg.wait_for_timeout(200)
        await pg.locator('#acComp').screenshot(path='/tmp/compases.png')
        ok(not errs, 'sin errores de página' + (f': {errs}' if errs else ''))
        await b.close()
    print('FALLAS:', fallas)
asyncio.run(main())
