# Mejoras de Acordes JAT

Revisar esta lista antes de cada cambio y agregar aquí cada mejora nueva.

## Hechas (v1.0 — 6 dic 2026)
- [x] App propia "Acordes JAT" (paquete ec.jat.acordes), separada del Reproductor JAT.
- [x] Abre directo en la pantalla de acordes con la lista para escoger canción; atrás = salir.
- [x] Todo lo que tenía Acordes en el Reproductor: acordes del audio, guitarra que suena, rasgueos (FreePats acero/nylon), letra con acordes, mástil, solo voz, guitarra original, arpegios/escalas, técnica en vivo.
- [x] La separación de voz y guitarra corre dentro de esta app (en el Reproductor queda apagada).
- [x] "Abrir con" una canción → abre sus acordes.
- [x] Botón ⬇ Buscar actualización (menú ⋮) desde los Releases de este repositorio.
- [x] Respaldo en Descargas/AcordesJAT (regla JAT: todo con respaldo).
- [x] Firma JanOceans dentro de la pantalla de acordes.

## Hechas (v1.0.2 — 6 dic 2026)
- [x] Cuadro 🎸 Rasgueo (↓↑ + franja Rasgueo/Arpegio/Punteo) visible siempre bajo el acorde; se reconoce solo al tener los acordes (antes quedaba escondido hasta tocar «Reconocer» abajo). Muestra el avance en %; si falla, tocar el cuadro reintenta.

## Hechas (v1.0.3 — 6 dic 2026)
- [x] 21 rasgueos nuevos por grupos: 🇪🇨 pasillo (2), sanjuanito, albazo, tonada/pasacalle; 🌎 bolero, cumbia, ranchera 2/4 y valseada, bachata, huayno, bossa nova, reggaetón; 🎸 pop sincopado, folk, reggae, ska, blues shuffle, balada 6/8, funk.
- [x] ⭐ «Igual que la canción»: toca los ↓↑ exactos reconocidos en la guitarra de cada canción.
- [x] Golpe nuevo «bajo alterno» (B2) y compases de 2, 3 y 6/8 (tresillos).
- [x] La sugerencia automática también considera ritmos de 2 tiempos.

## Hechas (v1.0.4 — 6 dic 2026)
- [x] 🧠 Rasgueo con IA (modelo Klangio, Apache-2.0): golpes ↓ ↑ ✕ cada 10 ms; 93 % de aciertos contra 24 % del método anterior. Ver pruebas_rasgueo/BITACORA_RASGUEO.md.
- [x] Se baja una sola vez (28 MB) desde la rama `modelos`; usa la guitarra separada si existe; iguala el volumen.
- [x] Flechas en vivo con 🧠 y «Igual que la canción» usan los golpes de la IA; ✕ = apagado.

## Hechas (v1.0.5 — 6 dic 2026)
- [x] 🎶 Arpegio y 🎵 punteo sobre el dibujo del acorde: cuerda encendida, nota que viene, «Cuerda N / traste o al aire», mano derecha y orden del arpegio. Ver pruebas_notas/BITACORA_NOTAS.md.
- [x] Notas sueltas en su momento real (antes ~80 ms antes): aciertos 80 → 89 % arpegios, 85 → 95 % melodías.
- [x] Rasgueo ya no se confunde con arpegio/punteo (con la seguridad de la IA): 22 % → 5 % en grabaciones no usadas para ajustar.

## Hechas (7 dic 2026 — no trabar el celular)
- [x] «📶 Voces con WiFi» ya no traba el celular («IU del sistema no responde»): trabaja solo mientras carga con la pantalla apagada, usa 2 núcleos en vez de 4 y se pausa si queda poca memoria libre.

## Hechas (7 dic 2026 — etapa 1 del fingerstyle)
- [x] 🔊 El punteo y el arpegio suenan nota por nota, en la cuerda que marca el dibujo (respeta transportar, cejilla y velocidad de práctica). En esas partes ya no se rasguea con ningún ritmo. Prueba: pruebas_fingerstyle/prueba_sonar.js.

## Hechas (7 dic 2026 — etapas 2 y 3 del fingerstyle, v1.0.8)
- [x] 🖐 Cuarta técnica «Fingerstyle» (verde en la franja): bajos sueltos del pulgar + notas agudas sueltas. Aciertos en canciones de prueba nuevas: 50 % → 79 %; Shape of My Heart (guitarra separada): 23 % → 76 %; el rasgueo sigue en 99 %.
- [x] En fingerstyle el dibujo muestra el bajo del pulgar en naranja y la melodía en azul, con el dedo de la mano derecha; suena nota por nota.
- [x] Las canciones ya reconocidas se recalculan solas (técnica v2) desde el archivo de notas del celular.

## 📣 PROYECTO FINAL (recordarle a Jorge cuando todo esté listo)
- [ ] 🎬 Video para TikTok: solo la app (grabar la pantalla de Acordes JAT), con el sonido de la guitarra de la app (no la grabación original, por derechos de autor), mostrando el pulgar naranja y la melodía azul. Gancho: «Mi app te enseña dónde va cada dedo».

## Hechas (7 dic 2026 — etapa 4, v1.0.9)
- [x] 🖐 Practicar por partes: 👍 Solo el bajo / 🎵 Solo la melodía / 🖐 Las dos (se guarda). 🔁 Repetir 2 o 4 compases desde donde vas (con la canción o practicando, a cualquier velocidad). Pruebas: pruebas_fingerstyle/prueba_partes.js; pantalla: pantalla_partes.png.

## Hechas (7 dic 2026 — partituras, v1.0.10)
- [x] 📄 Abrir partitura o tablatura MusicXML (.musicxml / .xml / .mxl) y juntarla sola con la canción: cuerda y traste exactos si trae tablatura; si no, la nota escrita. Avisa si es un PDF/Word o si no se parece a la canción. Se guarda con la canción y va en el respaldo 💾.
- [x] Romanza (de la tablatura en PDF de Flat que mandó Jorge) pasada a MusicXML: pruebas_partitura/romanza_tab.musicxml.

## Hechas (7 dic 2026 — MIDI, v1.0.11)
- [x] 🎹 Abrir también archivos MIDI (.mid / .midi / .kar) en la caja «📄 Partitura, tablatura o MIDI»: usa la pista de guitarra (si no hay, la principal; nunca batería ni bajo), la junta sola con la canción y la toca nota por nota; la cuerda y el traste los elige la app. Pruebas: pruebas_partitura/prueba_midi.js y prueba_midi_alinear.js.

## Hechas (7 dic 2026 — autopista y app más liviana, v1.0.12)
- [x] 🛣 Autopista (idea de Jorge): botón «🛣 Ver como autopista» cambia el dibujo del acorde por la tablatura que corre: 6 cuerdas acostadas (6.ª abajo), fichas con el traste grande y un color por traste, borde naranja = pulgar y azul = dedos, cola = cuánto dura, línea donde se toca con brillo y ondas, bolita que salta de nota en nota con su camino de puntos, acordes arriba, pulso de fondo. Zoom automático y −/+. Tocarla = pausar/seguir. Funciona con partitura/MIDI y con las notas oídas, velocidad de práctica, solo bajo/melodía, repetir, transportar y cejilla. Se guarda.
- [x] ⚡ La pantalla de acordes gasta la mitad: ya no reescribe reloj, barra y cuenta 60 veces por segundo; búsquedas binarias en notas y letra.

## Hechas (7 dic 2026 — «No reconoce MIDI», v1.0.13)
- [x] 🎹 Los .mid ya no salen en la lista de canciones (no se pueden escuchar; antes parecía que la app no los reconocía).
- [x] 🎹 «Abrir con → Acordes JAT» desde Archivos, WhatsApp o Descargas: pregunta de qué canción es (⭐ sugiere la que más se parece por el nombre), la abre y junta el MIDI.
- [x] 🎹 Botón «🎹 Buscar MIDI en el celular» en la caja de partitura: lista los MIDI del celular (⭐ el que más se parece a la canción abierta).
- [x] 🎹 Si la app todavía no escuchó las notas de la canción, las escucha sola y junta el MIDI al terminar (antes pedía tocar «Reconocer» y volver a abrir el MIDI). Si estaba escuchando otra canción, espera y sigue.

## Hechas (8 dic 2026 — MIDI que no se abría, v1.0.15)
- [x] 📤 «Compartir → Acordes JAT» ahora llega a la app (antes solo «Abrir con»). Tipos: audio/midi, audio/x-midi, application/x-midi, application/midi.
- [x] 🎹 Tocar un MIDI sin tener la canción en audio: la app crea la canción con sonido de piano y la partitura exacta (acordes, autopista, rasgueo y práctica funcionan igual). Pruebas: pruebas_partitura/prueba_midi_solo.py.
- [x] 💾 El respaldo guarda el MIDI de las canciones de MIDI solo y las recrea al cargarlo.

## Hechas (20 dic 2026 — compases estilo Ultimate Guitar)
- [x] 📜 Compases con rasgueo ↓↑, letra debajo de cada golpe y tablatura del punteo; línea de tiempo (raya que corre + mapa de toda la canción, tocar = ir ahí).
- [x] 💾 Guardar las notas reconocidas como MIDI (Descargas/AcordesJAT).
- [x] 🔴 Ícono sello de cera.

- [x] ⏪⏩ mover la letra y 🎯 calzarla con la voz separada; búsqueda de letra hasta 8 s de diferencia.
- [x] Ícono: uñeta cromada sobre cera roja.

- [x] 🖐 Toca toda la canción: dedos donde es fingerstyle (patrón si faltan notas), rasgueo donde es rasgueo, huecos de ⭐ rellenos; p i m a y tablatura en la hoja; botón 🔊 Guitarra.

## Hechas (21 dic 2026 — pantalla sin bajar y rasgueo continuo)
- [x] 📱 Acorde, flechas, silencio y reproducción siempre arriba; 5 pestañas abajo; barra lateral ☰ con la música.
- [x] 🎸 El rasgueo suena de principio a fin, sin huecos, y no se detiene en punteos ni solos.
- [x] 🔁 Forma «Automático»: sigue los cambios de rasgueo de la canción; en «Rasgueo» se ve la lista de partes.
- [x] 🔇 Silencio y volumen del rasgueo siempre a la vista; punteo con su propio volumen; «🎧 Escuchar mejor el punteo».
- [x] ↓↑ Flechas de la mano sincronizadas con el sonido.
- [x] 🗂 MIDI, pistas, muestras y repetidas en su pestaña; 🛡 análisis dañados se arreglan solos.
- [x] ⚡ Fuera Mixer/Mesa DJ y trabajos de fondo que Acordes no usa.

## Hechas (21 dic 2026 — rasgueo y punteo reales, diseño nuevo)
- [x] 🎯 «Rasgueo real»: suenan los golpes ↓ ↑ ✕ que toca la guitarra, en su momento, con sus silencios. Lo que suena coincide con la guitarra: sola 77 → 96 %; dentro de una canción 44 → 88 %.
- [x] 🎵 Punteo: todas las notas, juntas las que van juntas, cada una en su cuerda y con su fuerza. Ritmo en canción 85 → 94 %; nota correcta a tiempo 72 → 81 %.
- [x] 🖐 En canciones con dedos ya no se rasguea encima; la fila de flechas muestra la cuerda que se toca.
- [x] ✏️ Tocar una flecha para corregirla (↓ ↑ ✕ silencio); se guarda con la canción y en el respaldo.
- [x] 📱 Barra de abajo: Letra, Mástil, Bucles A-B, Mosaico y ✨ Mejoras (todo reunido, con buscador). Colores verde menta y naranja.
- Regla: cada mejora nueva se agrega también a la lista MEJORAS de index.html.

## Hechas (22 dic 2026 — rasgueo con ritmo parejo)
- [x] 🥁 El rasgueo sigue el patrón que se repite en la canción, sobre el pulso; ya no copia golpes sueltos con errores.
- [x] 🎸 Ante la duda, rasguea: donde no se oye claro toca una base sencilla con la melodía encima (antes quedaban canciones sin rasgueo).
- [x] 🎵 Las notas del punteo caen en el pulso; sobre el rasgueo suena solo la melodía.
- [x] 👂 «¿Rasgueo, punteo o los dos?»: Jorge elige por canción (automático, rasgueo, con dedos, los dos, flamenco).
- [x] 💃 Ritmo flamenco «tan tan, cha-ca-tán ×3», cantado por Jorge.

## Pendientes
- [ ] 🎻 Separar por instrumentos en la app: guardar y oír voz, guitarra, piano, bajo, batería y otros (el modelo ya calcula las 6; hoy se guardan 2).
- [ ] 🎻→🎸 A futuro: tocar en guitarra lo que hace otro instrumento (violín, piano, tambor…).
- [ ] 🎹 En Perales el piano se queda dentro de la pista de guitarra: probar un separador mejor.
- [ ] ✕ Mutes: el detector los tiene, pero no hay grabaciones anotadas para medirlo; en las dos canciones de prueba no encontró ninguno.
- [ ] 🎯 Escuchar en el Redmi «No te vayas nunca» y «El Mareo» y ajustar si algo no convence.
- [ ] 🔁 Probar «Automático» en el Redmi con canciones reales y ajustar (CAMBIO en formasPorCompas).
- [ ] Quitar también las demás pantallas del reproductor que no se ven (Explorar, Artistas, Décadas, carátulas).
- [ ] Probar arpegio/punteo en el Redmi con canciones reales de Jorge.
- [ ] Modo paso a paso: la canción espera a que toques cada nota.
- [ ] Medir en el Redmi Note 11 el tiempo del rasgueo con IA y probar con canciones de Jorge.
- [ ] Usar también los acordes que da la IA (24 mayores/menores) para revisar los acordes detectados.
- [ ] Probar cada ritmo nuevo con canciones reales y ajustar acentos (sobre todo pasillo, albazo y sanjuanito).
- [x] Sugerir solos los ritmos de 3/4 y 6/8 (forma «Automático», 21 dic 2026).
- [ ] Probar en el Redmi Note 11 y anotar aquí lo que falle.
- [ ] Ver en el Redmi que «IU del sistema no responde» ya no salga con Voces con WiFi prendido.
- [ ] Pensar si la separación a mano (🎤/🎸) también debe usar menos núcleos cuando la app queda cerrada.
- [ ] 🖐 Fingerstyle: mejorar a tempo lento (70 bpm) y cuando bajo y melodía suenan juntos (pinch); probar con canciones reales de Jorge.
- [ ] Escuchar en el Redmi si el volumen de las notas sueltas va parejo con el rasgueo (hoy fuerza 2,2).
- [ ] 🎹 Etapa 5: tocar en guitarra canciones de piano (separar el piano con HT-Demucs de 6 partes, quedarse con bajo + melodía, acomodar octavas al mástil, sugerir tono/cejilla cómodos, mostrarlo como fingerstyle). Canciones de prueba de Jorge: Richard Clayderman. Ver pruebas_fingerstyle/LLUVIA_IDEAS.md §8.
- [ ] 📄 Partituras: Flat cobra (Flat Power) por exportar MusicXML; MuseScore gratis solo dominio público y «Original». Probar con la grabación real de Jorge.
- [ ] 🎹 MIDI: dejar escoger a mano la pista si el MIDI trae varias guitarras (hoy junta todas las de guitarra).
- [x] ⏱ Cuenta regresiva 3-2-1 al practicar (botón en «Escuchar la guitarra», apagada por defecto). Prueba: pruebas_autopista/prueba_cuenta.py (11 ✔).
- [ ] 🛣 Autopista, siguientes: modo espera con micrófono; puntaje por nota con micrófono y mapa de partes difíciles; velocidad que sube sola al repetir sin fallar; rasgueos (↓↑) en la autopista; modo zurdo. Ver pruebas_autopista/LLUVIA_IDEAS.md.
- [ ] 🛣 Probar la autopista en el Redmi Note 11 (fluidez y que la ficha cruce la línea cuando se oye la nota).
- [ ] 📄 Partituras con repeticiones (barras de repetición, D.C., al Coda): hoy se leen de corrido, sin repetir.
- [ ] 🎹 Octavas y partes del MIDI solo: hoy suena todo lo de la pista de guitarra con piano; revisar con canciones reales de Jorge.
- [ ] 🎹 «Compartir» con application/octet-stream (algunos administradores de archivos) todavía no llega a la app.
- [ ] 📜 Compases: partes (Intro, Estrofa, Coro) como pestañas; repetir un compás; sonar el golpe al tocar una flecha. Probar en el Redmi con canciones reales.
- [ ] 🎼 Compases: pentagrama opcional (hoy tablatura).
- [ ] 🖐 Elegir patrón de dedos por canción (travis, p-i-m-a) con sugerencia automática; modo lento con dedo resaltado; practicar solo pulgar o solo i-m-a.
- [ ] (24 dic) 🤖 Usar las 6 pistas que separa JAT 8D (Descargas/JAT8D/Grabaciones separadas): pulso desde la batería, acordes con guitarra + teclado + bajo sin voz, letra con la voz sola. Primero probar con una canción, antes y después
