// node prueba_mxl.js <archivo.mxl> — abre un MusicXML comprimido con la misma función de la app (sacada de index.html)
const fs = require('fs'); const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const fn = html.match(/async function acMxlAbrir\(buf\)\{[\s\S]*?\n\}\n/)[0];
eval(fn.replace('async function acMxlAbrir', 'global.acMxlAbrir = async function'));
(async () => {
  const b = fs.readFileSync(process.argv[2]); const t = await acMxlAbrir(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const orig = fs.readFileSync(__dirname + '/romanza_tab.musicxml', 'utf8');
  console.log(t === orig ? '✔ .mxl abierto: es idéntico a la partitura original (' + t.length + ' letras)' : '✘ el .mxl no coincide');
  process.exit(t === orig ? 0 : 1);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
