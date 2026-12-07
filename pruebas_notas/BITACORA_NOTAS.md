# Bitácora — Arpegio y punteo sobre el dibujo del acorde

Pedido de Jorge (6 dic 2026): mostrar el arpegio y el punteo en la figura del acorde. Con calma: lluvia de ideas →
pruebas duras → implementar. Pensar en usuarios inexpertos que quieren la mejor experiencia de aprendizaje.

## 1. Lluvia de ideas

### Lo que necesita alguien que recién aprende
- Saber **qué cuerda** tocar y **cuándo**, sin leer partituras ni tablaturas.
- Tiempo para **prepararse**: ver la nota que viene antes de que suene.
- Entender el **patrón** (un arpegio se repite: 5-4-3-2-3-4…), no solo la nota suelta.
- Que **no parpadee** ni cambie tan rápido que no se alcance a ver.
- Letra y marcas **grandes**, con contraste, y que no dependan solo del color.
- Que la app **no muestre cosas equivocadas**: es mejor no mostrar nada que enseñar mal.

### Ideas
1. Arpegio: la cuerda que suena se **enciende** en el dibujo (línea gruesa amarilla + punto grande); si va al aire, se enciende el circulito de arriba.
2. La **siguiente** cuerda con borde amarillo (anticipación).
3. Debajo del dibujo, el **orden** del arpegio en grande: «5 · 4 · 3 · 2 · 1», con la actual resaltada.
4. Mano derecha: letra del dedo junto a la cuerda (p pulgar en 6-5-4, i índice 3, m medio 2, a anular 1), la convención clásica.
5. Texto grande de apoyo: «Cuerda 3 · al aire» o «Cuerda 1 · traste 3».
6. Punteo: la nota en **azul** sobre el dibujo si cae dentro de los trastes que se ven; si cae lejos, una mini-tablatura grande.
7. Cada nota encendida al menos 0,25 s para que no parpadee.
8. Si el pasaje tiene pocas notas o las notas no calzan con el acorde, **no mostrar** (no enseñar mal).
9. Respetar **transportar**, **cejilla** y **simplificar**: la nota debe caer en la forma que se ve dibujada.
10. Más adelante: modo paso a paso (la canción espera a que toques cada nota) y velocidad lenta.

### Problemas que hay que medir antes
- ¿Qué tan exactas salen las notas (Basic Pitch + reglas de la app)? ¿Se pierden notas rápidas?
- ¿Las partes de rasgueo se confunden con arpegio/punteo?
- ¿La cuerda que elige la app es la que se ve en el dibujo del acorde?
- ¿Qué pasa con ruido, batería, voz, mp3, volumen bajo?

### Decisión inicial
Medir primero (sección 2). Implementar 1, 2, 3, 5, 6, 7, 8 y 9 solo si las mediciones lo justifican; 4 si no satura la pantalla; 10 queda para después.

## 2. Mediciones (antes de implementar)

### Datos de prueba
- 32 casos de 30 s armados con **grabaciones reales de guitarra** (muestras FreePats acero y nylon, las mismas que usa la app):
  24 arpegios (patrones pima, sube-baja y bajo alterno; 70–130 bpm, corcheas y semicorcheas; acordes C G Am Em D F)
  y 8 melodías en primera posición. Se sabe nota, cuerda y momento de cada nota (gen.py).
- Guitarra eléctrica real con su tablatura: GOAT (ISMIR 2025), ejemplo 1 (melodía), sonido directo y con amplificador.
- Rasgueo real: grabaciones de Klangio (2025 y 2022), celular y cable.
- Solo se puede bajar desde GitHub en esta sesión: GuitarSet y otras bases (zenodo, huggingface) no se pudieron usar.

### Resultados (F = aciertos de notas, 70 ms y altura exacta)
| Medición | Arpegios | Melodías |
|---|---|---|
| Reglas de la app antes del cambio | 0,80 | 0,85 |
| **Corrección: momento de la nota más fuerte** (antes salía ~80 ms antes) | **0,89** | **0,95** |
| «Corregir armónicos» (probado y descartado) | 0,54 | 0,52 |
| Cuerda elegida en el dibujo (si la nota está bien) | 1,00 | 1,00 |
| Cuerda con transportar +2 y cejilla 2 | 1,00 | — |
Guitarra eléctrica real (GOAT ej. 1): F 0,84 directo, 0,74 con amplificador.

### Pruebas duras (lo que vería el usuario: proporción de notas mostradas que están bien)
| Condición | Arpegio | Melodía |
|---|---|---|
| Limpio | 0,85 | 0,98 |
| Ruido 20 dB | 0,86 | 0,98 |
| Ruido 10 dB | 0,95 | 0,99 |
| Eco de sala | 0,76 | 0,78 |
| MP3 64 kbps | 0,93 | 0,97 |
| Volumen muy bajo (-30 dB) | 0,93 | 0,96 |
| Canción completa encima (voz, bajo, batería) | 0,73 | 0,63 |
| Acorde mal detectado | 0,92 (se muestran como punteo) | 0,98 |

### Problema serio encontrado: rasgueo confundido con arpegio/punteo
- En grabaciones reales de solo rasgueo, la app (ya antes de este cambio) marcaba **36 %** del tiempo como arpegio o punteo
  y mostraría ~100 notas sueltas falsas por minuto.
- La IA de rasgueo marca un golpe en cada nota suelta (no sirve contarlos). Contar cuerdas a la vez con Basic Pitch tampoco separa.
- Lo que sí separa: la **seguridad** de la IA en cada golpe. Notas sueltas: mediana 0,49–0,63 (casi nunca > 0,73);
  rasgueos reales: mediana 0,75–0,83.
- Regla: un tramo de arpegio/punteo con mediana de seguridad ≥ 0,70 (y al menos 3 golpes) pasa a rasgueo.
  - Grabaciones usadas para elegir el umbral: rasgueo mal marcado 36 % → 7 %; arpegios bien 80 % → 76 %; melodías y GOAT sin cambio.
  - **Grabaciones NO usadas para elegirlo (16):** 22 % → 5 %.
  - Costo conocido: algunos arpegios rápidos con guitarra de acero se marcan como rasgueo (ej. pima 130 bpm).

## 3. Decisiones e implementación (v1.0.5)
- acordes.js: `lineaNotas` usa el momento de la nota más fuerte; `golpesIA` guarda la seguridad de cada golpe;
  nuevas `tramosConIA` (regla anterior) y `lugarNota` (cuerda y traste en la forma dibujada, con cejilla y transportar).
  Probado: JS = Python en 38/38 grabaciones y en las notas.
- index.html: capa sobre el dibujo del acorde:
  - Arpegio: cuerda encendida en amarillo (detrás de los dedos, para no taparlos), punto del dedo en amarillo con su número,
    círculo punteado en la nota que viene, texto «Cuerda 3 / al aire / mano derecha: índice» y fila «Cuerdas: 5 · 3 · 2 · 1».
    Solo notas que están en la forma dibujada (si no calza, no se muestra).
  - Punteo: cuerda y punto en azul, sin número dentro (para no confundir traste con dedo), texto «Cuerda 2 / traste 3».
  - Barra de técnica y «Igual que la canción» usan los tramos corregidos con la IA.
  - Canciones con rasgueo IA v1 (sin seguridad) se vuelven a leer del archivo y pasan a v2.
- Revisado en Chrome con tamaño de celular (capturas en pruebas_notas/capturas). Se corrigió: la línea tapaba el dedo «1»,
  el número de traste azul se confundía con el dedo, «dedo 1 · medio» mezclaba manos, la fila de cuerdas se partía.
- Descartado por ahora: retener cada nota 0,25 s (iría atrasado respecto a la música); la fila de cuerdas y el aviso de la siguiente nota ayudan en pasajes rápidos.
- Respaldo: no hay datos nuevos fuera de la canción; `rasgueoIA` (con seguridad) se guarda en la canción → respaldo de Descargas/AcordesJAT.

## Pendiente
- Probar en el Redmi con canciones de Jorge, en especial arpegios reales (aquí solo hubo arpegios hechos con muestras reales).
- Con la canción completa encima los resultados bajan (63–73 %): conviene separar la guitarra.
- Más adelante: modo paso a paso (la canción espera a que toques cada nota).
