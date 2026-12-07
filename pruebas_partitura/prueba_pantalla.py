import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 393, 'height': 873}, device_scale_factor=2)
        await ctx.add_init_script("window.AndroidJAT = new Proxy({}, {get: () => () => ''});")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        notas = open('/tmp/notas_rom_b.bin', 'rb').read()
        async def ruta(route):
            if '/notas/' in route.request.url: await route.fulfill(status=200, body=notas, content_type='application/octet-stream')
            else: await route.continue_()
        await pg.route('**/*', ruta)
        await pg.goto('http://localhost/'.replace('http://localhost/', 'file:///home/claude/acordes-jat/index.html'))
        await pg.wait_for_timeout(1500)
        # fetch('/notas/…') desde file:// no pasa por route: se reemplaza fetch
        await pg.evaluate("""(b64) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const f0 = window.fetch;
          window.fetch = (u, o) => String(u).includes('/notas/') ? Promise.resolve(new Response(bin)) : f0(u, o); }""", __import__('base64').b64encode(notas).decode())
        r = await pg.evaluate("""() => { const c = {id: 'x1', nombre: 'Romanza.mp3', acordes: {seg: [[0, 'Em'], [60, 'N']]}}; lista.push(c); acCanc = c;
          let q = document.getElementById('acPtCaja'); while(q){ if(getComputedStyle(q).display === 'none') q.style.display = 'block'; q = q.parentElement; }
          acPtPintar(); return 'ok'; }""")
        await pg.set_input_files('#acPtArch', '/home/claude/acordes-jat/pruebas_partitura/romanza_tab.musicxml')
        await pg.wait_for_timeout(2000)
        res = await pg.evaluate("""() => { const a = acCanc.acordes, P = a.partitura; if(!P) return 'SIN PARTITURA';
          const T = acTramos(a), L = acNotasLista(a);
          return JSON.stringify({junto: P.junto, n: P.notas.length, tab: P.tab, primera: P.notas[0], tramos: T, lista: L.length, nota: document.getElementById('acPtNota').textContent.slice(0, 90)}); }""")
        print(res)
        el = await pg.query_selector('#acPtCaja'); await el.screenshot(path='/home/claude/ui_partitura.png')
        # equivocación: un PDF convertido a Word
        await pg.set_input_files('#acPtArch', '/mnt/user-data/uploads/dff22c2c-Copia_de_Romanza20261207142531.pdf.xml'); await pg.wait_for_timeout(800)
        print('aviso Word:', await pg.evaluate("() => (document.querySelector('.toast, #toast') || {}).textContent || ''"))
        print('errores JS:', errs[:5]); await b.close()
asyncio.run(main())
