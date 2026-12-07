// Prueba de la pantalla: página real de Acordes JAT en un navegador simulado, con un "celular" falso
const {JSDOM, VirtualConsole} = require('jsdom'); const fs = require('fs'), path = require('path');
const dir = '/home/claude/acordes-jat';
const vc = new VirtualConsole(); const errores = [];
vc.on('jsdomError', e => errores.push(String(e.message || e).slice(0, 200)));
vc.on('error', e => errores.push('console.error ' + String(e).slice(0, 200)));
const llamadas = [];
const dom = new JSDOM(fs.readFileSync(dir + '/index.html', 'utf8'), {
  url: 'https://appassets.androidplatform.net/web/index.html', runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w){
    w.AndroidJAT = new Proxy({}, {get: (o, k) => (...a) => { llamadas.push(k + '(' + a.join(',') + ')');
      if(k === 'vozEstado') return '{}'; if(k === 'hayGuitarra') return true; if(String(k).startsWith('hay')) return false; return ''; }});
    w.indexedDB = undefined;
    const bin = fs.readFileSync('/tmp/ia.bin');
    w.fetch = async u => { u = String(u); if(u.includes('/rasgueo/')) return {ok: true, arrayBuffer: async () => bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)};
      if(u.endsWith('.js')) return {ok: true, text: async () => fs.readFileSync(path.join(dir, u.split('/').pop()), 'utf8')};
      return {ok: false, arrayBuffer: async () => new ArrayBuffer(0), json: async () => ({}), text: async () => ''}; };
    w.HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); }; w.HTMLMediaElement.prototype.pause = function(){};
    w.AudioContext = w.webkitAudioContext = undefined;
  }
});
// la página carga acordes.js con <script src>; con resources:'usable' necesita archivo: se lo inyectamos a mano
const w = dom.window;
setTimeout(async () => {
  try{
    if(!w.AcordesJAT){ const s = w.document.createElement('script'); s.textContent = fs.readFileSync(dir + '/acordes.js', 'utf8'); w.document.head.append(s); }
    const r = w.eval(`(async () => {
      const c = {id: 'x1', mid: 123, nombre: 'Prueba.mp3', titulo: 'Prueba', acordes: {seg: [[0,'C'],[20,'G'],[40,'Am'],[60,'F']], tecnica: {v:1, tramos: [[0,70,'rasgueo']], golpes: [[1,'D'],[2,'D']]}, pasajes: {v:1, lista: []}}};
      lista.push(c); actual = 0; acCanc = c;
      const k = acVozClave(c);
      acIAAsegurar(c);
      const arranco = acIA.trabajando;
      rasgueoAviso({clave: k, etapa: 'escuchando', p: 0.4});
      const prog = acIA.p;
      await rasgueoAviso({clave: k, ok: true, fuente: 'guitarra'});
      const R = c.acordes.rasgueoIA;
      const G = acGolpesTec(c.acordes);
      // flechas en vivo a los 20 s
      acTiempo = () => 20.0; acTecPintar(); acTecVivo(true);
      const html = document.getElementById('acTecAhora').innerHTML;
      // botón «Igual que la canción»
      acAj.pat = 'cancion'; acPintarRasgueo();
      const boton = [...document.querySelectorAll('#acPats button')].find(b => b.textContent.includes('Igual que la canción')).textContent;
      const grupos = [...document.querySelectorAll('#acPats .grupo')].map(x => x.textContent);
      // segunda vez: no debe volver a correr (ya está con guitarra separada)
      acIA.trabajando = false; const antes = acIAHecho.size; acIAAsegurar(c);
      return JSON.stringify({arranco, prog, golpes: R && R.g.length, fuente: R && R.fuente, primeros: G.slice(0,4), usaIA: G === R.g,
        html: html.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim(), boton, grupos, noRepite: !acIA.trabajando});
    })()`);
    console.log(await r);
  }catch(e){ console.log('FALLÓ', e.message); }
  console.log('llamadas al celular:', [...new Set(llamadas.filter(x => /rasgueo|notas/i.test(x)))].join(' | '));
  console.log('errores de la página:', errores.length ? errores.slice(0, 8) : 'ninguno');
  process.exit(0);
}, 4000);
