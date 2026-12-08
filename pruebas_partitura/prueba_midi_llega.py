# python3 prueba_midi_llega.py archivo.mid — pruebas duras: MIDI por «Abrir con», por la lista de MIDI del celular y sin notas escuchadas todavía
import asyncio, base64, json, sys
from playwright.async_api import async_playwright
MID = sys.argv[1]; B64 = base64.b64encode(open(MID, 'rb').read()).decode()
fallas = 0
def ok(c, m):
    global fallas
    print(('✔ ' if c else '✘ ') + m)
    if not c: fallas += 1
MOCK = """window.__llamadas = []; window.__midiPend = ''; window.__midis = '[]';
window.AndroidJAT = new Proxy({}, {get: (o, k) => (...a) => { window.__llamadas.push(k);
  if(k === 'midiPendiente'){ const r = window.__midiPend; window.__midiPend = ''; return r; }
  if(k === 'midisBuscar') return window.__midis;
  if(k === 'midiLeer') return JSON.stringify({n: 'Shape_of_my_heart__Sting_lyrics.mid', b: window.__b64});
  return ''; }});"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 393, 'height': 873}, device_scale_factor=2)
        await ctx.add_init_script(MOCK + "localStorage.clear();")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/acordes-jat/index.html'); await pg.wait_for_timeout(1200)
        await pg.evaluate("""(b64) => { window.__b64 = b64; window.__hayNotas = false;
          const f0 = window.fetch; window.fetch = (u, o) => String(u).includes('/notas/') ? Promise.resolve(window.__hayNotas ? new Response(new Uint8Array(4 + 88)) : new Response('', {status: 404})) : f0(u, o);
          const P = AcordesJAT.leerMIDI(Uint8Array.from(atob(b64), c => c.charCodeAt(0))).notas;
          window.__oidas = P.map(n => [3 + n[0] * 0.7, n[1]]); AcordesJAT.ataquesNotas = () => window.__oidas; AcordesJAT.pasajes = () => [];
          const seg = [[0, 'Am'], [300, 'N']];
          for(const [n, ar] of [['Bailando.mp3', 'Enrique Iglesias'], ['Shape of My Heart.mp3', 'Sting'], ['Heart of Glass.mp3', 'Blondie'], ['My Way.mp3', 'Frank Sinatra']])
            lista.push({id: n, mid: String(lista.length + 1), nombre: n, titulo: n.replace('.mp3', ''), artista: ar, acordes: {seg: seg.slice(), dur: 300}});
          actual = 0; acCanc = null; abrirAcordes(); }""", B64)
        await pg.wait_for_timeout(500)
        # 1) llega por «Abrir con»
        await pg.evaluate("() => { cerrarHoja && cerrarHoja(); window.__midiPend = JSON.stringify({n: 'Shape_of_my_heart__Sting_lyrics__Trascrizione_By_Gian_Luigi_Sabarino_1796691833263.mid', b: window.__b64}); revisarMidi(); }")
        await pg.wait_for_timeout(400)
        await pg.evaluate("() => [...document.querySelectorAll('#hojaOps button')].find(b => b.textContent.includes('Juntarlo')).click()")
        await pg.wait_for_timeout(300)
        hoja = await pg.evaluate("() => [...document.querySelectorAll('button.op')].map(b => b.textContent).slice(0, 4)")
        ok(bool(hoja) and hoja[0].startswith('⭐') and 'Shape of My Heart' in hoja[0], f'«Abrir con»: pregunta la canción y sugiere ⭐ la correcta → {hoja[:2]}')
        await pg.screenshot(path='/tmp/hoja_midi.png')
        await pg.evaluate("() => [...document.querySelectorAll('button.op')][0].click()")
        await pg.wait_for_timeout(1500)
        r = await pg.evaluate("() => ({titulo: acCanc && acCanc.titulo, pend: acPtPend && acPtPend.nombre, analiza: window.__llamadas.includes('notasAnalizar'), nota: document.getElementById('acPtNota').textContent})")
        ok(r['titulo'] == 'Shape of My Heart', f"abre la canción elegida ({r['titulo']})")
        ok(r['pend'] and r['analiza'], f"sin notas escuchadas: empieza solo a escuchar la canción y deja el MIDI esperando ({r['analiza']})")
        ok('Escuchando' in r['nota'], 'la caja avisa: ' + r['nota'][:70])
        # termina de escuchar → se junta solo
        otra = await pg.evaluate("async () => { const k0 = acPas.clave, otra = k0 !== acPtPend.clave; window.__hayNotas = false; if(otra) await notasAviso({clave: k0, error: 'prueba: la otra canción terminó'}); await new Promise(r => setTimeout(r, 700)); const sig = acPas.clave === acPtPend.clave && acPas.trabajando; window.__hayNotas = true; await notasAviso({clave: acPas.clave, ok: true, fuente: 'cancion'}); await new Promise(r => setTimeout(r, 800)); return [otra, sig]; }")
        ok(otra[1], f'si estaba escuchando otra canción ({otra[0]}), al terminar escucha la del MIDI')
        await pg.wait_for_timeout(1500)
        r = await pg.evaluate("() => { const P = acCanc.acordes.partitura; return P ? {n: P.notas.length, junto: P.junto, midi: P.midi, pista: P.pista, pend: !!acPtPend} : null; }")
        ok(r and r['n'] > 600 and r['junto'] >= 60 and not r['pend'], f'al terminar de escuchar, el MIDI se junta solo: {r}')
        # 2) botón 🎹 Buscar MIDI en el celular, en otra canción
        await pg.evaluate("""() => { delete acCanc.acordes.partitura; window.__midis = JSON.stringify([{id: 'a1', n: 'Bailando_karaoke.mid', c: 'Download'}, {id: 'a2', n: 'Shape_of_my_heart__Sting_lyrics.mid', c: 'Download'}, {id: 'a3', n: 'My_way.kar', c: 'Music'}]); document.getElementById('acPtMidi').click(); }""")
        await pg.wait_for_timeout(300)
        hoja = await pg.evaluate("() => [...document.querySelectorAll('button.op')].map(b => b.textContent).slice(0, 3)")
        ok(hoja and hoja[0].startswith('⭐') and 'Shape' in hoja[0], f'«🎹 Buscar MIDI»: lista los MIDI y sugiere ⭐ el de la canción abierta → {hoja}')
        await pg.evaluate("() => [...document.querySelectorAll('button.op')][0].click()")
        await pg.wait_for_timeout(1500)
        r = await pg.evaluate("() => { const P = acCanc.acordes.partitura; return P && P.notas.length; }")
        ok(r and r > 600, f'tocar el MIDI de la lista lo junta: {r} notas')
        # 3) MIDI dañado y sin MIDI en el celular
        msgs = await pg.evaluate("""async () => { const out = []; const t0 = window.toast; window.toast = m => out.push(m);
          window.__midiPend = JSON.stringify({n: 'roto.mid', b: btoa('MThd hola')}); revisarMidi();
          window.__midis = '[]'; document.getElementById('acPtMidi').click(); window.toast = t0; return out; }""")
        ok(any('roto.mid' in m for m in msgs) and any('No encontré archivos MIDI' in m for m in msgs), f'avisos claros: {msgs}')
        ok(not errs, f'sin errores en la página {errs[:2]}')
        await b.close()
    print(f'\n{fallas} FALLAS' if fallas else '\nTodo bien'); sys.exit(1 if fallas else 0)
asyncio.run(main())
