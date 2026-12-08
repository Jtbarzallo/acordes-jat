# python3 prueba_midi_solo.py archivo.mid — MIDI «Tocarlo solo»: crea la canción con sonido, la abre, guarda la partitura exacta y la respalda
import asyncio, base64, sys, json
from playwright.async_api import async_playwright
MID = sys.argv[1]; B64 = base64.b64encode(open(MID, 'rb').read()).decode()
fallas = 0
def ok(c, m):
    global fallas
    print(('✔ ' if c else '✘ ') + m)
    if not c: fallas += 1
MOCK = "window.AndroidJAT = undefined;"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 393, 'height': 873}, device_scale_factor=2)
        await ctx.add_init_script(MOCK + "localStorage.clear();")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/acordes-jat/index.html'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""async (b64) => {
          const buf = acB64(b64);
          lista.push({id: 'x1', nombre: 'Marriage_D_Amour.mp3', titulo: 'x', artista: 'y', acordes: null});
          await espera(1500);   // deja que la pantalla inicial termine de abrirse
          acMidiLlega('Marriage_D_Amour__Clayderman.mid', buf);
          await espera(300);
          const botones = [...document.querySelectorAll('#hojaOps button')].map(b => b.textContent);
          const solo = [...document.querySelectorAll('#hojaOps button')].find(b => b.textContent.startsWith('🎹'));
          solo.click();
          let n = 0; while(!lista.some(c => c.midiSolo) && n++ < 200) await espera(100);
          const c = lista.find(c => c.midiSolo);
          return {botones, creada: !!c, nombre: c && c.nombre, titulo: c && c.titulo, bytes: c && c.blob.size, tipo: c && c.blob.type, midi64: c && c.midi64.length, pm: c && c.partituraMidi && c.partituraMidi.notas.length};
        }""", B64)
        print(json.dumps(r, ensure_ascii=False)[:400])
        ok(r['botones'][0].startswith('🎹') and 'Juntarlo' in r['botones'][1], 'la hoja ofrece «Tocarlo solo» y «Juntarlo con una canción»')
        ok(r['creada'] and r['tipo'] == 'audio/wav' and r['bytes'] > 5_000_000, f"crea la canción con audio WAV ({r['bytes']} bytes)")
        ok(r['pm'] and r['pm'] > 600, f"guarda la partitura con las notas exactas ({r['pm']})")
        # se abre y saca sus acordes; la partitura se conserva
        await pg.wait_for_timeout(600)
        res = await pg.evaluate("""async () => { const c = lista.find(c => c.midiSolo); let n = 0;
          while((!c.acordes || !c.acordes.seg) && n++ < 400) await espera(250);
          return {acordes: !!(c.acordes && c.acordes.seg), partitura: !!(c.acordes && c.acordes.partitura), n: c.acordes && c.acordes.partitura && c.acordes.partitura.notas.length, tocando: !!acCanc && acCanc.midiSolo === true}; }""")
        print(res)
        ok(res['acordes'], 'al abrirla, la app saca sus acordes del sonido')
        ok(res['partitura'] and res['n'] > 600, 'la partitura exacta queda pegada a los acordes')
        # respaldo: incluye el MIDI y se vuelve a crear
        rb = await pg.evaluate("""async () => { const e = estado(); const m = e.midisSolo && e.midisSolo[0];
          const nombre = m.nombre; lista = lista.filter(c => !c.midiSolo); pintarLista();
          const c2 = await crearMidiSolo(m.nombre, acB64(m.midi64), m.titulo); return {hayMidi: !!m && m.midi64.length > 1000, recreada: !!c2 && !!c2.blob && c2.midiSolo, n: c2.partituraMidi.notas.length}; }""")
        print(rb)
        ok(rb['hayMidi'] and rb['recreada'] and rb['n'] > 600, 'el respaldo guarda el MIDI y la canción se recrea igual')
        # pantalla a tamaño celular
        ok(not errs, f'sin errores en la página {errs[:3]}')
        await b.close()
    print(f'\n{fallas} FALLAS' if fallas else '\nTodo bien'); sys.exit(1 if fallas else 0)
asyncio.run(main())
