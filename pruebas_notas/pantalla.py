# Captura de la pantalla real de Acordes JAT (Chrome) con datos de las pruebas, en tamaño de celular
import json, subprocess, time
from playwright.sync_api import sync_playwright
D = json.load(open('/tmp/pantalla.json'))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8765', '--directory', '/home/claude/acordes-jat'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
STUB = """window.AndroidJAT = new Proxy({}, {get: (o, k) => (...a) => (k === 'vozEstado' ? '{}' : String(k).startsWith('hay') ? false : k === 'separarAqui' ? true : '')});"""
errores = []
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(viewport={'width': 393, 'height': 873}, device_scale_factor=2)
    pg.on('pageerror', lambda e: errores.append(str(e)[:160]))
    pg.on('console', lambda m: m.type == 'error' and errores.append('console: ' + m.text[:160]))
    pg.add_init_script(STUB)
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(2500)
    def preparar(d):
      pg.evaluate("""d => { const c = {id: 'p' + Math.random(), mid: 5, nombre: 'Prueba.mp3', titulo: 'Prueba', artista: 'JAT',
          acordes: {seg: d.seg, tecnica: {v: 1, tramos: d.tramos, golpes: []}, pasajes: {v: 1, fuente: 'guitarra', lista: d.pasajes}, rasgueoIA: {v: 2, fuente: 'guitarra', g: d.ia}, dur: 30}};
        lista.length = 0; lista.push(c); actual = 0; acCanc = c; acIdx = -2; window._T = 0; acTiempo = () => window._T;
        acPintarTodo(); }""", d)
    def foto(t, fn):
      pg.evaluate("t => { window._T = t; acIdx = -2; acNotaUlt = 'x'; acNotaT = 0; acTick(true); acNotaT = 0; acNotaVivo(); acTecPintar(); acTecVivo(true); }", t)
      pg.wait_for_timeout(250)
      bb = pg.query_selector('#acGrande').bounding_box(); tec = pg.query_selector('#acTec').bounding_box()
      pg.screenshot(path=fn, clip={'x': 0, 'y': bb['y'] - 6, 'width': 393, 'height': (tec['y'] + tec['height']) - bb['y'] + 12})
      return pg.evaluate("() => ({texto: (document.getElementById('acNotaTx')||{}).textContent || '', tec: document.getElementById('acTecAhora').textContent})")
    preparar(D['arpegio']); N = D['arpegio']['pasajes'][0]['notas']
    for i, k in enumerate([1, 2, 3]): print('arpegio', round(N[k][0], 2), N[k][1], foto(N[k][0] + 0.04, f'/home/claude/capturas/arpegio_{i}.png'))
    print('rasgueo', foto(6.0, '/home/claude/capturas/rasgueo.png'))
    preparar(D['melodia']); N = D['melodia']['pasajes'][0]['notas']
    for i, k in enumerate([3, 9]): print('melodía', round(N[k][0], 2), N[k][1], foto(N[k][0] + 0.04, f'/home/claude/capturas/melodia_{i}.png'))
    b.close()
finally:
  srv.terminate()
print('errores:', errores[:8] or 'ninguno')
