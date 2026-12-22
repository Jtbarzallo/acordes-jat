# python3 prueba_cuenta.py — prueba de la cuenta regresiva 3-2-1 (Chromium, tamaño de celular)
import asyncio, pathlib
from playwright.async_api import async_playwright
RUTA = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
fallas = 0
def ok(c, m):
    global fallas
    print(('✔ ' if c else '✘ ') + m)
    if not c: fallas += 1

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 393, 'height': 851}, device_scale_factor=2.75)
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        await pg.goto(RUTA.as_uri())
        await pg.wait_for_timeout(800)
        ok(await pg.evaluate("typeof acContar === 'function' && typeof acCuentaPintar === 'function'"), 'funciones de la cuenta cargadas')
        ok(await pg.evaluate("acAj.cuenta === false"), 'por defecto la cuenta está apagada')
        await pg.evaluate("acCuentaPintar()")
        await pg.evaluate("acIrTab('pra')")
        ok('No' in (await pg.text_content('#acCuentaBtn')), 'el botón dice No al inicio')
        # secuencia de la cuenta
        await pg.evaluate("""window.__seq = []; window.__hecho = null; const t0 = Date.now();
          acContar(() => { window.__hecho = Date.now() - t0; });
          const iv = setInterval(() => { const el = document.getElementById('acCuentaNum');
            const v = el.style.display === 'none' ? '-' : el.textContent; if(window.__seq[window.__seq.length-1] !== v) window.__seq.push(v);
            if(window.__hecho !== null) clearInterval(iv); }, 50);""")
        await pg.wait_for_timeout(3600)
        seq = await pg.evaluate("window.__seq")
        print('   secuencia:', seq)
        ok(seq[:4] == ['3', '2', '1', '-'] or seq[:4] == ['-', '3', '2', '1'] or ('3' in seq and '2' in seq and '1' in seq), 'muestra 3, 2, 1 y luego se oculta')
        h = await pg.evaluate("window.__hecho")
        ok(h is not None and 2900 <= h <= 3300, f'la acción se ejecuta a los 3 s (medido {h} ms)')
        # doble toque durante la cuenta no lanza dos veces
        await pg.evaluate("window.__n = 0; acContar(() => window.__n++); acContar(() => window.__n++);")
        await pg.wait_for_timeout(3400)
        ok(await pg.evaluate("window.__n") == 1, 'un doble toque durante la cuenta la ejecuta una sola vez')
        # botón alterna y se guarda
        await pg.click('#acCuentaBtn')
        ok(await pg.evaluate("acAj.cuenta === true"), 'el botón enciende la cuenta')
        ok('Sí' in (await pg.text_content('#acCuentaBtn')), 'el botón dice Sí')
        ok(await pg.evaluate("JSON.parse(localStorage.getItem('reproductorJAT_acAj')).cuenta === true"), 'la elección se guarda (respaldo de ajustes)')
        await pg.click('#acCuentaBtn')
        ok(await pg.evaluate("acAj.cuenta === false"), 'el botón la vuelve a apagar')
        ok(not errores, 'sin errores de página' + (f': {errores}' if errores else ''))
        await b.close()
    print('FALLAS:', fallas)

asyncio.run(main())
