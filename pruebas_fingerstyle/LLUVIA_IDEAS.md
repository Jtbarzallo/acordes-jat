# 🖐 Fingerstyle en Acordes JAT — lluvia de ideas (7 dic 2026)

Pedido de Jorge: que suene el punteo (hoy calla) y que la app enseñe fingerstyle.
Regla JAT: lluvia de ideas → pruebas duras → recién implementar. Pensado para alguien que recién aprende.

## 0. Lo que ya existe (base)
- Notas sueltas reconocidas (Basic Pitch) con tiempo y nota → `a.pasajes`; lugar en el mástil con `AcordesJAT.lugarNota` (cuerda, traste, dedo).
- Tramos rasgueo / arpegio / punteo (`a.tecnica`, `acTramos`) + golpes ↓↑ con IA (Klangio).
- Motor de guitarra con `g.nota(midi, t, fuerza, cuerda)` (no se usa todavía) y `g.rasguear(...)`.
- Problema: en «⭐ Igual que la canción» se calla en arpegio/punteo; con otros ritmos rasguea encima.

## 1. Que suene el punteo y el arpegio (primero, base de todo)
- A. En tramos arpegio/punteo programar `g.nota` con cada nota reconocida, en la cuerda que marca el dibujo.
- B. En esos tramos no rasguear con ningún ritmo.
- C. Respetar la velocidad de práctica (40–100 %) y el volumen de la guitarra.
- D. Notas largas: dejarlas sonar hasta la siguiente en la misma cuerda (como guitarra real).
- Prueba dura: mismas canciones de pruebas_notas; medir desfase (meta < 30 ms) y notas de más/menos.

## 2. Reconocer fingerstyle (cuarta clase)
Idea: fingerstyle = bajo grave (cuerdas 4-5-6) en los tiempos fuertes + notas agudas (cuerdas 1-2-3) entre medio, todo junto.
- A. Regla simple: en ventanas de ~2 s, ¿hay notas graves en ≥50 % de los golpes Y notas agudas en otros momentos que no caen todas juntas (no es rasgueo)?
- B. Patrones conocidos: Travis (bajo alterno 6-4 / 5-4 + melodía), arpegio clásico p-i-m-a, «pinch» (bajo y melodía a la vez).
- C. Usar la seguridad de la IA de rasgueo: golpes seguros = rasgueo, no fingerstyle.
- D. Riesgo: dos guitarras (una rasguea y otra puntea) se juntan en la pista separada → puede parecer fingerstyle.
  Ideas: si hay muchas notas simultáneas en 4+ cuerdas además del bajo → probablemente dos guitarras; marcar «🎸🎸 parecen dos guitarras» en vez de enseñar mal (mejor nada que enseñar mal).
- Prueba dura: canciones de guitarra sola (fingerstyle real) vs. canciones con dos guitarras vs. rasgueo puro; medir aciertos y falsos fingerstyle (meta: falsos < 10 %).

## 3. Enseñar las dos manos (pantalla)
- Bajo del pulgar en un color (naranja, «p»), melodía en otro (azul, «i / m / a»), con el nombre del dedo en grande (Jorge ve poco: letra grande).
- Dedo de la mano derecha: regla clásica → cuerdas 6-5-4 pulgar, 3 índice, 2 medio, 1 anular.
- Mostrar la nota que viene con borde punteado (como el arpegio actual).
- Franja de técnica: nuevo color para 🖐 Fingerstyle.

## 4. Practicar
- Modo lento (ya existe velocidad 40–100 %) solo con la guitarra.
- «Solo el bajo» / «solo la melodía» / «las dos» → aprender por partes (idea pedagógica clave).
- Repetir un pedazo (bucle de 2–4 compases).
- Más adelante: modo paso a paso (espera a que toques la nota) — ya está en Pendientes.

## 5. Cosas que NO hacer (para no enseñar mal)
- No inventar dedos o cuerdas cuando la nota no calza con la forma: mejor no mostrar.
- No marcar fingerstyle si la seguridad es baja.

## 6. Orden propuesto
1) Punteo/arpegio que suene (1.A–D) → pruebas → versión.
2) Detector de fingerstyle (2) → pruebas duras con canciones de una guitarra y de dos → ajustar.
3) Pantalla de dos manos (3) → revisión en tamaño celular.
4) Práctica por partes (4).

## 7. Canciones recomendadas para probar (guitarra sola o casi sola = mejor reconocimiento)
- Romance anónimo (Romanza) — guitarra sola, bajo + melodía + arpegio.
- Blackbird — The Beatles — una guitarra y voz.
- Nothing Else Matters (la intro) — Metallica — arpegio con cuerdas al aire, fácil.
- Landslide — Fleetwood Mac — Travis picking, guitarra y voz.
- Dust in the Wind — Kansas — Travis picking (ojo: hay dos guitarras grabadas → sirve para probar el caso difícil).
- Tears in Heaven — Eric Clapton (versión Unplugged) — fingerstyle con otros instrumentos (caso intermedio).

## 8. Etapa 5 (pedida por Jorge): canciones de piano tocadas en guitarra
- Idea: mano izquierda del piano = pulgar (bajos); mano derecha = índice/medio/anular (melodía) → sale como fingerstyle.
- Ya existe: acordes del audio (sirven para piano), HT-Demucs de 6 partes (trae la parte de piano), Basic Pitch (notas).
- A. Separar el piano y reconocer sus notas.
- B. Reducir: quedarse con el bajo (nota más grave) y la melodía (nota más aguda); quitar relleno; máximo 2–3 notas a la vez.
- C. Acomodar al mástil: subir/bajar octavas lo que no alcanza (guitarra Mi2–Si5 aprox.); evitar saltos imposibles para la mano izquierda.
- D. Tono cómodo: probar los 12 tonos y cejillas y elegir el que deja más cuerdas al aire y formas fáciles.
- E. Mostrar y hacer sonar igual que el fingerstyle (pulgar naranja, dedos azul).
- Límite: el piano es la parte que peor separa el modelo, sobre todo con orquesta. Mejor piano solo o piano y voz.
- Canciones de prueba que eligió Jorge: Richard Clayderman (p. ej. Ballade pour Adeline, Mariage d'amour, Lettre à ma mère). Ojo: varias grabaciones traen orquesta → caso difícil, bueno para medir.


### Primera prueba de separación (7 dic 2026) — Ballade pour Adeline (piano y orquesta)
- HT-Demucs 6 partes en la PC de pruebas (2 núcleos): 158 s de canción en ~2 min.
- Reparto de energía: piano 42 %, «guitarra» 24 %, bajo 23 %, batería 8 %. La canción no tiene guitarra → ese 24 % es orquesta (y algo de piano) mal clasificada.
- Por tramos el piano va de 23 % a 67 %: sale mejor donde la orquesta baja.
- Pendiente: que Jorge escuche el piano separado y diga si se entiende la melodía; luego medir notas (Basic Pitch) y cuántas caben en el mástil.

## 9. Caso de prueba clave: Shape of My Heart (Sting) — 7 dic 2026
Jorge: toda la canción es punteada con arpegios y la app la hace sonar rasgada.
Diagnóstico (pruebas_fingerstyle/diag.py + diag.js, mismas reglas e IA de la app):
| Audio | rasgueo | punteo | arpegio |
|---|---|---|---|
| Canción completa | 102 s (38 %) | 145 s | 19 s |
| Guitarra separada | 18 s (7 %) | 185 s | 62 s |
- La IA de rasgueo no cambió nada (seguridad mediana 0,55 < 0,70): el error viene de las reglas de notas.
- Con la canción completa, bajo + batería + «pinch» (bajo y nota aguda juntos) parecen golpes de rasgueo.
- Con la guitarra separada casi todo sale bien como notas sueltas, pero lo llama «punteo» cuando en realidad es fingerstyle (bajo del pulgar + melodía arriba) → justo lo que debe reconocer la etapa 2.
- Antes de v1.0.7 además se rasgueaba encima del punteo con los ritmos normales: eso ya se arregló.
- Ideas para la etapa 2: (a) si no hay guitarra separada, sugerir separarla antes de reconocer; (b) no contar como golpe un grupo de 2 notas «bajo + aguda» (pinch); (c) clase fingerstyle cuando hay bajo grave en los tiempos fuertes + notas agudas entre medio.

## 20 dic 2026 — «Que toque toda la canción, es fingerstyle»
Problema (captura de Jorge, compás 105): sin flechas y sin sonido. Causas: (1) en partes de dedos solo sonaban las notas reconocidas → donde no había, silencio; (2) sin notas reconocidas se rasgueaba aunque fuera fingerstyle; (3) con ⭐ los huecos sin golpes reconocidos quedaban vacíos; (4) la guitarra no suena si «con la canción» está apagado.
- ✅ Partes de dedos (arpegio/punteo/fingerstyle/partitura): suenan las notas reconocidas; donde no hay, se puntea el patrón de dedos (fingerstyle_balada o el de dedos elegido) en la forma del acorde.
- ✅ Hoja de compases: en partes de dedos, en vez de ↓↑ sale qué dedo toca (p pulgar, i índice, m medio, a anular) y la tablatura se llena con el patrón cuando no hay notas reconocidas.
- ✅ ⭐ Igual que la canción: los huecos sin golpes reconocidos se rellenan con el rasgueo base (sonido y flechas).
- ✅ Botón «🔊 Guitarra» en la hoja de compases (enciende/apaga la guitarra junto a la canción).
- ⚡ Liviano: tiempos de notas/golpes guardados una vez (WeakMap) + búsqueda binaria; nada nuevo por cuadro.
- ⏭ Después: elegir el patrón de dedos por canción (travis, p-i-m-a, bachata) con sugerencia automática según el compás; modo lento con el dedo resaltado; practicar solo el pulgar o solo i-m-a.
