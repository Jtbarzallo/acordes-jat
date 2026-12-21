# python3 prueba_letra.py — pruebas duras de ⏪⏩ y 🎯 Calzar la letra
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 393, 'height': 851}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/acordes-jat/index.html'); await pg.wait_for_timeout(800)
        r = await pg.evaluate("""() => {
          const ok = [];
          ok.push(['moverLRC +1,5', moverLRC('[00:59.00]hola\\n[01:02.50]chao', 1.5) === '[01:00.50]hola\\n[01:04.00]chao']);
          ok.push(['moverLRC no baja de 0', moverLRC('[00:01.00]x', -3) === '[00:00.00]x']);
          // canción sintética: 40 líneas; la voz real empieza 3,2 s después de lo que dice la letra
          const L = Array.from({length: 40}, (_, i) => ({t: 12 + i * 4.3 + (i % 3) * 0.4})), on = new Array(20 * 200).fill(0);
          const real = 3.2; for(const l of L){ const k0 = Math.round((l.t + real) * 20); for(let k = k0; k < k0 + 50; k++) on[k] = 1; }
          for(let k = 0; k < on.length; k += 37) on[k] = 1;                     // ruido
          const t0 = performance.now(), d = acCalzarDesfase(on, L), ms = performance.now() - t0;
          ok.push([`🎯 encuentra +3,2 s (dio ${d}) en ${ms.toFixed(1)} ms`, Math.abs(d - real) <= 0.1 && ms < 100]);
          const d2 = acCalzarDesfase(on.map((_, k) => on[k + 50] || 0), L);      // la voz llega 2,5 s antes
          ok.push([`🎯 encuentra +0,7 s (dio ${d2})`, Math.abs(d2 - 0.7) <= 0.1]);
          return ok; }""")
        for m, v in r: print(('✔ ' if v else '✘ ') + m)
        print('✔ sin errores' if not errs else '✘ ' + str(errs))
        await b.close()
asyncio.run(main())
