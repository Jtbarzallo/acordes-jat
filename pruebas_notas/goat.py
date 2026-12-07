# Prueba REAL: guitarra eléctrica (GOAT, ISMIR 2025) con su MIDI; notas que saca la app vs las reales
import json, numpy as np, librosa, pretty_midi, glob, subprocess
import medir as Mx
for ej in ['example1', 'example2']:
  pm = pretty_midi.PrettyMIDI(f'/tmp/goat/audio-examples/{ej}/{ej}.mid')
  gt = sorted([(n.start, n.pitch, -1) for i in pm.instruments for n in i.notes])
  for ver in ['di', 'amp1']:
    fn = glob.glob(f'/tmp/goat/audio-examples/{ej}/{ej}_{ver}.wav')
    if not fn: continue
    x, _ = librosa.load(fn[0], sr=22050)
    # alineación: el MIDI puede empezar corrido; se busca el corrimiento que más acierta (±1 s)
    r = Mx.reglas(x, [])
    best = max(np.arange(-1, 1, 0.01), key=lambda s: sum(1 for t, m, _ in gt if any(abs(td - t - s) <= 0.05 and md == m for td, md in r['notas'])))
    caso = {'ev': [[t + best, m, c] for t, m, c in gt], 'seg': [], 'tipo': 'punteo'}
    e = Mx.evaluar(caso, r)
    oct = sum(1 for t, m, _ in caso['ev'] if any(abs(td - t) <= 0.07 and md % 12 == m % 12 for td, md in r['notas'])) / len(gt)
    tipos = {}
    for a, b, k in r['tramos']: tipos[k] = tipos.get(k, 0) + b - a
    print(f'{ej} {ver:5s} notas reales {len(gt):3d} · corrimiento {best:+.2f} s · F {e["F"]:.2f} (P {e["P"]:.2f} R {e["R"]:.2f}) · nota bien sin importar octava {oct:.2f} · tipo bien {e["tipo"]:.2f} · tramos {{{", ".join(f"{k}: {v:.0f} s" for k, v in tipos.items())}}}')
