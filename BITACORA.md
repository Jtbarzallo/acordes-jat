# Bitácora — Acordes JAT

> 📌 **Regla fija de Jorge (24 dic 2026), para todas las aplicaciones:** estar siempre a la vanguardia.
> En cada cambio: hacer lluvia de ideas, buscar mejoras en cualquier aspecto (no solo las que pide Jorge), avisarle y proponerle innovaciones. Lo propuesto se anota en la lista de mejoras y lo hecho, aquí.

## 6 dic 2026 — v1.0: Acordes JAT, app aparte
- Se crea la app a partir de la última versión del Reproductor JAT que tenía Acordes (commit b8f23c8 de reproductor-de-m-sica-claude), antes de que el Reproductor volviera a ser solo reproductor + Mixer DJ.
- Nombre "Acordes JAT", ícono de acordes, paquete ec.jat.acordes (se instala junto al Reproductor sin reemplazarlo).
- Abre directo en acordes; sin Android Auto ni segundo ícono.
- Separación de voz/guitarra activada aquí (SEPARAR_AQUI = true). Los modelos se siguen bajando de los Releases del repo del Reproductor.
- Carpetas y respaldos pasan a Descargas/AcordesJAT (respaldo_acordes_android.json, respaldo_acordes_auto.json).
- Actualizador apunta a los Releases de este repositorio (AcordesJAT.apk, etiqueta v1.0.N).
- Regla JAT: todo tiene respaldo en archivo que sobrevive si se desinstala la app.

## 6 dic 2026 — Rasgueo visible y automático
- Problema: el sistema de rasgueo (↓↑, franja Rasgueo/Arpegio/Punteo) venía en v1.0 pero no se veía: solo aparecía después de tocar «🔍 Reconocer rasgueo, punteo y arpegios», y la app nueva no trae lo reconocido en el Reproductor.
- Ahora: el cuadro sale siempre cuando la canción tiene acordes; si no tiene la técnica, la reconoce sola (una vez por canción) y muestra «⏳ Reconociendo… %». Si falla, tocar el cuadro reintenta.
- Respaldo: la técnica se guarda con la canción (guardarCancion) → entra en el respaldo de Descargas/AcordesJAT.

## 6 dic 2026 — Más formas de rasguear (v1.0.3)
- Jorge: la mayoría de canciones tienen ritmos distintos; había solo 10 rasgueos (casi todos pop/rock 4/4).
- Se agregan 21 ritmos agrupados (Ecuador, Latinos, Más rasgueos) y «⭐ Igual que la canción», que usa los golpes ↓↑ de la técnica en vivo.
- Los patrones son aproximaciones de enseñanza (la forma más común); cada guitarrista varía.
- Respaldo: la elección se guarda en los ajustes (acAj.pat), que ya van al respaldo de Descargas/AcordesJAT.

## 6 dic 2026 — 🧠 Rasgueo con IA (v1.0.4)
- Jorge pidió hacerlo con calma, con bitácora y pruebas duras. Detalle completo y tablas en pruebas_rasgueo/BITACORA_RASGUEO.md.
- Nuevo Rasgueo.kt + /rasgueo/ en MainActivity + AcordesJAT.golpesIA en acordes.js + uso en la pantalla.
- Resultado: 93 % de golpes acertados (método anterior 24 %). Mejor con la guitarra separada; con batería o canción completa baja a 46–67 %.
- Respaldo: los golpes se guardan en la canción (acordes.rasgueoIA) → respaldo de Descargas/AcordesJAT.

## 6 dic 2026 — 🎶 Arpegio y punteo sobre el dibujo del acorde (v1.0.5)
- Lluvia de ideas → mediciones → implementación → revisión en Chrome tamaño celular. Detalle en pruebas_notas/BITACORA_NOTAS.md.
- Arreglos de fondo encontrados en las pruebas: notas ~80 ms adelantadas; rasgueo confundido con arpegio/punteo (36 % → 5–7 %).
- Respaldo: sin datos nuevos fuera de la canción (respaldo de Descargas/AcordesJAT).

## 7 dic 2026 — «IU del sistema no responde» (Voces con WiFi)
- Problema: Jorge veía muy seguido «IU del sistema no responde» en el Redmi Note 11, aun con Acordes JAT cerrada.
- Causa en el código: «📶 Voces con WiFi» separaba en segundo plano la voz de todas las canciones mientras hubiera WiFi, con 4 núcleos y mucha memoria (modelo de IA), aunque el celular se estuviera usando.
- Arreglo: solo trabaja mientras el celular carga (setRequiresCharging) y con la pantalla apagada; usa 2 núcleos (Separador con parámetro hilos); se pausa si la memoria libre baja del 20 %; si lo usas o desconectas, se pausa sin marcar la canción como fallida y sigue sola después. Se cambia la cola a REPLACE para que la versión nueva aplique sus condiciones.
- La separación a mano (botones 🎤/🎸) sigue con 4 núcleos (sin cambios).
- Respaldo: no hay datos nuevos; las voces siguen en Descargas/AcordesJAT/Voces.

## 7 dic 2026 — Lluvia de ideas: punteo que suene y fingerstyle
- Jorge notó que en el punteo no suena nada. Causa: la guitarra de la app solo rasguea; en «Igual que la canción» calla en arpegio/punteo y con otros ritmos rasguea encima.
- Pidió que la app enseñe fingerstyle. Lluvia de ideas en pruebas_fingerstyle/LLUVIA_IDEAS.md (orden: punteo que suene → detector de fingerstyle → pantalla de dos manos → práctica por partes). Falta su visto bueno antes de implementar.

## 7 dic 2026 — Etapa 1: el punteo y el arpegio suenan
- acordes.js: enTramoNotas y notasParaSonar (búsqueda binaria; cada nota sale una sola vez).
- index.html (acProgramar): en tramos de arpegio/punteo toca cada nota reconocida con g.nota, en la cuerda de lugarNota (la misma que se enciende en el dibujo), con transportar y cejilla; y ahí no rasguea con ningún ritmo.
- Pruebas duras (pruebas_fingerstyle/prueba_sonar.js): 82/82 notas sin repetir a 100 %, 50 % y 40 % de velocidad y con saltos de reloj; ningún rasgueo dentro del punteo; ninguna nota en partes de rasgueo; transportar +2 con cejilla 2 suena 2 semitonos arriba; 1500 llamadas en 3 ms.
- Falta escucharlo en el Redmi (volumen de las notas, fuerza 2,2).
- Respaldo: no hay datos nuevos (las notas ya se guardan con la canción).

## 7 dic 2026 — Idea nueva: piano a guitarra (etapa 5)
- Jorge pidió poder tocar en guitarra canciones tocadas en piano, para probar con Richard Clayderman. Anotado en MEJORAS.md y en LLUVIA_IDEAS.md §8. Va después del fingerstyle (usa la misma pantalla de pulgar y dedos).

## 7 dic 2026 — Prueba de piano separado (Ballade pour Adeline)
- Jorge mandó la canción. Piano separado con HT-Demucs 6 partes: piano 42 % de la energía; la orquesta se cuela en «guitarra» y «bajo». Se le mandó el piano separado para que lo escuche. Detalle en pruebas_fingerstyle/LLUVIA_IDEAS.md. El audio no se sube al repositorio (derechos de autor).


## 7 dic 2026 — Shape of My Heart sale rasgada
- Diagnóstico: con la canción completa las reglas marcan 38 % como rasgueo (bajo, batería y pinch del fingerstyle); con la guitarra separada solo 7 %. La IA no influye. Detalle y tabla en pruebas_fingerstyle/LLUVIA_IDEAS.md §9. Se usará como canción de prueba de la etapa 2 (el audio no se sube al repositorio).


## 7 dic 2026 — Idea: abrir partituras y tablaturas descargadas
- Jorge propuso usar partituras/tablaturas que ya existen (usa la app MuseScore). No se pueden sacar directo de esas apps; sí abrir los archivos que él descargue (MusicXML, MIDI, Guitar Pro, texto). Anotado en MEJORAS.md.
- Jorge también usa Flat (exporta MusicXML y MIDI, con tablatura); agregado a MEJORAS.md.

## 7 dic 2026 — Etapas 2 y 3: fingerstyle (v1.0.8)
- acordes.js: gruposDedos (ataques juntos ≤ 35 ms, sin ecos de octava/12.ª/doble octava) y esFingerstyle (ventana ±1,5 s: ≥ 60 % de grupos con ≤ 3 notas, ≥ 2 bajos ≤ Mi3, ≥ 3 agudos ≥ Sol3, bajos ≥ 15 %). Se revisa antes que el rasgueo.
- tramosConIA: un tramo de fingerstyle pasa a rasgueo solo si la IA está muy segura (mediana ≥ 0,8; arpegio/punteo siguen con 0,7). Con 0,7 la IA se comía el Travis sintético (74 % → 41 %).
- Pruebas duras (pruebas_fingerstyle/gen.js + eval.js): 15 canciones sintéticas para ajustar + 15 nuevas para validar (otros tempos, otro rasgueo, otras semillas) + Shape of My Heart con guitarra separada.
  Validación: total 50,5 % → 78,9 % · rasgueo 99 % → 99 % · Travis 0 → 74 % · fingerstyle con melodía 0 → 58 % · p-i-m-a 73 → 75 % · melodía 90 → 90 % · Sting 23 → 76 %.
- Débil: tempo lento (70 bpm) y pinch (bajo y melodía juntos). Ajuste hecho con sonido sintético: falta probar con canciones reales.
- Pantalla: franja verde «🖐 Fingerstyle»; pulgar naranja / dedos azul con el nombre del dedo. Técnica v2: canciones viejas se recalculan solas.
- Respaldo: la técnica se guarda con la canción (respaldo de Descargas/AcordesJAT).

## 7 dic 2026 — Proyecto final: video de TikTok
- Jorge pidió dejar como proyecto final, cuando la app esté lista, un video de TikTok mostrando solo la app, y que se le recuerde. Anotado arriba en MEJORAS.md.

## 7 dic 2026 — Etapa 4: practicar por partes (v1.0.9)
- acordes.js: parteDeNota / sonaParte (bajo = cuerdas 6-5-4 o nota ≤ Mi3 si no tiene lugar) y pedazoRepetir (n compases de 4 golpes según los golpes medidos, sin pasarse del final).
- index.html: botones 👍 Solo el bajo / 🎵 Solo la melodía / 🖐 Las dos (acAj.partes, se guarda con los ajustes y su respaldo); 🔁 Repetir 2 / 4 compases (acRep, se borra al cambiar de canción); el bucle se vigila en acBucle.
- Pruebas duras: 630 combinaciones nota/acorde/cejilla → cada nota en una sola parte; pedazo correcto a 90 golpes (10,7 s), cerca del final, sin golpes medidos y con golpes absurdos; simulación del bucle al 75 %. Pantalla revisada a 393 px de ancho (celular): sin errores.
- Jorge pidió hacer las cosas en orden: después de esta etapa siguen las partituras (MuseScore/Flat).

## 7 dic 2026 — Partituras y tablaturas MusicXML (v1.0.10)
- Jorge mandó la Romanza en PDF (Flat gratis no exporta MusicXML; luego un PDF convertido a Word que no sirve). Se copió a mano la tablatura (17 compases, 156 notas) → pruebas_partitura/romanza_tab.musicxml (romanza_crear.py).
- acordes.js: leerMusicXML (partes, divisiones, backup/forward, acordes, ligaduras, transposición de octava, afinación de la tablatura, cuerda/traste), ataquesNotas (todos los ataques sin ecos), alinearPartitura (DTW por grupos de notas + 2 pasadas de afinado + limpieza con recta robusta de ±5 vecinas + relleno de huecos) y negrasASeg.
- index.html: caja «📄 Partitura o tablatura»: abrir .musicxml/.xml/.mxl (zip con DecompressionStream), juntar con las notas oídas (/notas/<clave>), guardar c.acordes.partitura = {notas [seg, midi, cuerda, traste, dur], junto %} (va en el respaldo con los acordes). Con partitura toda la canción va nota por nota (tramo 📄 Partitura), con la cuerda exacta; pulgar naranja / dedos azul. Avisos: PDF/Word, archivo dañado, sin notas oídas («Reconocer arpegios y escalas» primero), poca coincidencia (< 30 %).
- Pruebas duras: prueba_leer.js (10 ✔), prueba_mxl.js (✔), prueba_alinear.js con 8 grabaciones sintéticas de la Romanza (tempo 45–80, rubato hasta ±25 %, intro de 0,5–6 s con otras notas, ruido, 5–15 % de notas sin tocar): 4 para ajustar + 4 nuevas para validar → todas ✔, error mediano 5–11 ms, 92–100 % de las notas a menos de 80 ms. Coincidencia: misma canción 74–89 %; otras canciones 0–5 % → umbral 30 %. Prueba en navegador a tamaño celular (prueba_pantalla.py): sin errores.

## 7 dic 2026 — Abrir MIDI (v1.0.11)
- Jorge mandó un MIDI de Shape of My Heart (transcripción con 6 pistas: coro, armónica, chelo, guitarra nylon, bajo y batería) y pidió que Acordes JAT lo reproduzca.
- acordes.js: leerMIDI (formato 0/1, RIFF/RMID, running status, note-on con fuerza 0 = apagado, tempo, nombres de pista). Elige pistas de guitarra (programas 25–32); si no hay, la que se llame guitarra; si no, la de más notas sin batería ni bajo. Notas fuera del mástil se pasan de octava; notas repetidas entre pistas, una sola vez. Devuelve lo mismo que leerMusicXML, así reusa alinearPartitura y toda la pantalla de partitura.
- index.html: la caja se llama «📄 Partitura, tablatura o MIDI»; acepta .mid/.midi/.kar; guarda partitura.midi y la pista usada. Sin cuerda/traste en el MIDI → lugarNota elige la posición.
- Pruebas duras: prueba_midi.js (12 ✔: running status, fuerza 0, 96 y 480 ticks, RIFF, sin guitarra → piano, pistas repetidas, PDF, solo batería, archivo cortado); con el MIDI de Jorge: 884 notas de la guitarra nylon, tempo 86. prueba_midi_alinear.js con 4 grabaciones sintéticas (70–92 bpm, rubato hasta 25 %, intro 0,5–5 s, 5–15 % de notas sin tocar, ruido): coincidencia 75–88 %, error mediano 7–9 ms, 91–100 % a tiempo. Pantalla a 393 px: sin errores.
- El MIDI no se sube al repositorio (derechos de autor).
- Respaldo: la partitura del MIDI se guarda con los acordes de la canción (va en el respaldo 💾 de Descargas/AcordesJAT).

## 7 dic 2026 — Idea: tablatura que corre («autopista»)
- Jorge mandó una captura de una app de guitarra con las cuerdas acostadas, fichas de colores con el traste que se acercan a una línea y una bolita que salta marcando el tiempo; dijo que es la mejor manera de aprender. Anotado en MEJORAS.md; falta lluvia de ideas y su visto bueno antes de implementar.
- v1.0.11 (MIDI) compilada sin errores en GitHub Actions.

## 7 dic 2026 — Autopista + app más liviana (v1.0.12)
- Jorge pidió siempre: lluvia de ideas primero (sacar lo mejor y encontrar lo lento o innecesario), luego pruebas duras, siempre innovando. Lluvia de ideas, mediciones y resultados: pruebas_autopista/LLUVIA_IDEAS.md.
- Lentitud encontrada (Chromium a tamaño de celular, CPU 6×): acTick reescribía reloj, barra, «faltan X s» y la cuenta 60 veces por segundo → repintaba toda la pantalla. Ahora solo escribe lo que cambió y la cuenta usa transform: de 346–402 a 173–252 ms ocupados por segundo. acNotaVivo y acLetraMarcar: búsqueda binaria. Los temporizadores del Mixer que sobran casi no gastan (se quitarán con el resto del Mixer, en Pendientes).
- index.html: 🛣 Autopista (acAutoNotas, acAutoPintar, acAutoFondo, acAutoFicha; acAj.auto y acAj.autoZoom). Primera versión se trababa (36 cuadros/s); versión final 60 cuadros/s con fondo copiado, fichas como figuritas, sin sombras.
- Pruebas duras: pruebas_autopista/prueba_autopista.py (15 ✔) y medir.py; pruebas de partitura, MIDI, sonar y partes siguen bien.
- Respaldo: acAj.auto y acAj.autoZoom van con los ajustes (respaldo de Descargas/AcordesJAT). No hay datos nuevos de canciones.

## 7 dic 2026 — «No reconoce MIDI» (v1.0.13)
- Jorge: «No reconoce midi». Causas encontradas: (1) Android guarda los .mid como audio, así que salían en la lista de canciones y al tocarlos no sonaban; (2) «Abrir con» los trataba como canción; (3) si la canción no tenía las notas escuchadas, la app rechazaba el MIDI y pedía tocar «Reconocer» y volver a abrirlo.
- Biblioteca.kt (SIN_VOCES): fuera .mid/.midi/.kar/.rmi de todas las listas de canciones. MainActivity.kt: recibir() reconoce MIDI (tipo o nombre) y lo manda a la página (midiPendiente → revisarMidi); midisBuscar() y midiLeer(id) para la lista de MIDI del celular (Música y Descargas). Manifiesto: application/x-midi y application/midi en «Abrir con».
- index.html: acPtAplicar (junta partitura/MIDI con una canción); acPtPend espera las notas y se junta solo al terminar (acPtSeguir si estaba escuchando otra); acMidiLlega pregunta la canción con ⭐ sugerida (acPalabras/acParecido, sin palabras de relleno como lyrics, trascrizione, by); botón 🎹 Buscar MIDI en el celular.
- La sugerencia ⭐ tenía letra oscura sobre verde oscuro (no se leía): ahora fondo verde claro y letra oscura.
- Pruebas duras: pruebas_partitura/prueba_midi_llega.py (10 ✔), prueba_midi.js, prueba_autopista.py: todo bien.
- Respaldo: el MIDI juntado se guarda en la canción (partitura) → va en el respaldo de Descargas/AcordesJAT.

## 7 dic 2026 — Cuenta regresiva 3-2-1 al practicar (v1.0.14)
- Idea 13 de pruebas_autopista/LLUVIA_IDEAS.md. Al dar play practicando (o al empezar la práctica), aparece 3-2-1 en pantalla grande y luego suena. Apagada por defecto; botón «⏱ Cuenta 3-2-1 al practicar» en «Escuchar la guitarra».
- index.html: acContar(fn) (3 s, ignora toques repetidos durante la cuenta), acCuentaPintar, acAj.cuenta (se guarda con los ajustes y su respaldo), #acCuentaNum. Si se sale de la práctica durante la cuenta, no suena nada (acPrSeguir revisa que la práctica siga activa).
- Pruebas duras: pruebas_autopista/prueba_cuenta.py (11 ✔): secuencia 3-2-1 y se oculta, la acción a los 3,0 s, doble toque = una sola vez, el botón enciende/apaga y se guarda, sin errores de página a 393 px.
- Pendiente (lluvia de ideas, ⏭): modo espera con micrófono. Requiere detector de la nota esperada y permiso de micrófono en Android; se hará con su propia lluvia de ideas y pruebas.

## 8 dic 2026 — «No se abre» el MIDI de Clayderman (v1.0.15)
- Jorge: «Marriage d'Amour» (Clayderman, MIDIfind) no se abre en Acordes JAT. Causas: (1) «Compartir → Acordes JAT» no llegaba a la app: el manifiesto solo tenía «Abrir con» (VIEW), no SEND; (2) con un MIDI solo, la app pedía la canción en audio para juntarla; sin el MP3 en el celular no había cómo tocarlo.
- Lectura del archivo: formato 0, 180 bpm, 680 notas de piano; leerMIDI lo lee bien.
- AndroidManifest.xml: intent-filter SEND para audio/midi, audio/x-midi, application/x-midi, application/midi. MainActivity.recibir(): SEND toma el archivo de EXTRA_STREAM (API 33+ y anterior).
- acordes.js: leerMIDI devuelve todas las notas con su duración (todas) y los cambios de tempo (tempos); anclasMIDI (tiempo de la partitura → segundos exactos); sonarMIDI (sonido de piano sintetizado: 6 armónicos, caída y suelta); wavDe (WAV 16 bits, 22 050 Hz).
- index.html: hoja «¿Qué quieres hacer con este MIDI?» con 🎹 Tocarlo solo y 🎸 Juntarlo con una canción de mi celular. Tocarlo solo: crearMidiSolo crea la canción con el WAV generado y guarda la partitura exacta (partituraMidi, junto 100 %); detectarAcordes la pega a los acordes. Límite 1 MB de MIDI.
- Respaldo 💾: estado() guarda midisSolo (el MIDI en base64) y al cargar el respaldo recrea la canción y sus acordes. Así el respaldo no depende del audio generado.
- Pruebas duras: pruebas_partitura/prueba_midi_solo.py (hoja, WAV de 7 MB, 680 notas exactas, acordes del sonido, respaldo y recreación, sin errores a 393 px). prueba_midi_llega.py actualizada (flujo «Juntarlo») y umbral 600 notas (antes 800, pensado para el MIDI de Shape of My Heart). prueba_leer.js, prueba_midi.js y prueba_midi_alinear.js siguen bien.
- Duración: 474 negras a 180 bpm = 158 s; el WAV generado dura 159,7 s.
- El MIDI de Clayderman no se sube al repositorio (derechos de autor).


## 20 dic 2026 — 📜 Compases con rasgueo, letra, tablatura y línea de tiempo + 💾 Guardar como MIDI + sello de cera
- Jorge mandó una captura de Ultimate Guitar («That Was Yesterday»): compases en cuadritos con ↓↑ y la letra debajo; le falta la línea de tiempo. Después pidió el punteo dentro de los compases y preguntó si la app convierte la canción a MIDI. Regla nueva de Jorge: ahorrar tokens y código súper liviano en todos sus programas.
- Lluvia de ideas: pruebas_compases/LLUVIA_IDEAS.md.
- index.html: botón «📜 Compases con rasgueo y letra» (acAj.comp). acCompReloj (golpes de la canción o golpes por minuto → posición en golpes), acCompArmar (una fila por compás: 1.ª casilla con el acorde, ↓↑ de la forma elegida o del rasgueo reconocido, cambios a mitad de compás, letra en la casilla donde se canta, tablatura del punteo a la semicorchea), acCompMapa (línea de tiempo de toda la canción por colores; tocar = ir ahí), acCompVivo (cada cuadro solo mueve la raya y enciende la casilla; la hoja se rearma solo si cambia su clave). Tocar un compás = ir ahí.
- Tablatura: 1.ª cuerda arriba, número = traste, naranja = bajo. Usa acAutoNotas (lo mismo que la autopista: partitura/MIDI o notas oídas).
- 💾 «Guardar las notas como MIDI» (caja de arpegios y escalas): AcordesJAT.escribirMIDI (formato 0, 480 pulsos, guitarra de acero) → Descargas/AcordesJAT (AndroidJAT.guardarMidi; Respaldo.guardarEnDescargas acepta bytes y tipo).
- Choque encontrado en las pruebas: la clase .on del panel pinta verde; la casilla viva usa .vivo.
- Ícono: sello de cera roja con la uñeta y el diagrama de acorde en relieve (vector por código), fondo pergamino.
- Pruebas duras: pruebas_compases/prueba_compases.py (23 ✔): compases, ↓↑, cambio a mitad, letra, tablatura, raya a la mitad del compás, tocar compás y línea de tiempo, sencillo y vals 3/4, sin golpes medidos, 1,4 ms por cuadro con CPU 6× lento, hoja armada en 105 ms, sin desborde a 393 px, MIDI de ida y vuelta 600/600 notas.
- Respaldo: acAj.comp va con los ajustes (respaldo de Descargas/AcordesJAT). El MIDI se guarda como archivo en Descargas/AcordesJAT.

## 20 dic 2026 (noche) — ⏪⏩ 🎯 letra que se desfasa + ícono cromado
- Jorge preguntó por qué la letra no se sincroniza bien. Causas: la letra de lrclib.net está medida sobre otra versión (se aceptaba hasta 20 s de diferencia), no había cómo corregirla, letras mal subidas, palabras repartidas dentro de la línea, y 0,3 s de adelanto a propósito.
- ⏪ Antes / Después ⏩ (0,5 s): moverLRC corre todos los tiempos del .lrc; queda en c.letraSync (respaldo de etiquetas) y c.letraDes. La barra se ve en la letra y en la hoja de compases; también corrige la letra flotante y la del auto.
- 🎯 Calzar: con la voz separada, saca la energía cada 0,05 s y busca el corrimiento (±15 s, de a 0,1 s) que pone más líneas donde el artista canta (acCalzarDesfase, 6 ms). Sin voz separada, lo dice.
- Búsqueda: ahora solo acepta letras de una versión que dure hasta 8 s más o menos (antes 20 s). No se bajó a 3 s para no dejar canciones sin letra; lo que queda se corrige con ⏪⏩ / 🎯.
- Ícono: uñeta cromada (degradados plateados) con el diagrama grabado, sobre fondo de cera roja (ic_acordes_bg).
- Pruebas: prueba_letra.py (5 ✔: moverLRC, 🎯 encuentra +3,2 s y +0,7 s con ruido), prueba_compases.py (24 ✔, incluye ⏩ en la hoja).

## 20 dic 2026 — 🔴 Ícono nuevo: sello de cera
- Ícono cambiado al sello de cera de JAT (dibujado por código, liviano): cera gruesa con relieve, brillo y burbujas; símbolo de la app en metal cromado. Colores por tipo: rojo = música, verde oscuro = estudio, azul = trabajo, negro = herramientas.
- Archivos: res/drawable/jat_sello_bg.xml, jat_sello_fg.xml, mipmap-anydpi-v26/jat_sello.xml y PNG por densidad (si es Android); .ico / favicon / sello.png según el programa. Los íconos viejos quedan sin usar.

## 20 dic 2026 (noche) — 🖐 Fingerstyle en toda la canción
- Jorge: «es un fingerstyle; tiene que tocar toda la canción para que el estudiante escuche cómo tocar». Ver pruebas_fingerstyle/LLUVIA_IDEAS.md.
- acProgramar: en partes de dedos sin notas reconocidas cerca (±0,45 s) puntea el patrón de dedos (acDedosPat); con ⭐ los huecos sin golpes (±1,2 s) se rellenan con el rasgueo base (soloHuecos). acCerca/acTiempos: búsqueda binaria con tiempos guardados.
- Hoja de compases: x.dedos por compás; p i m a en las casillas (acDedosLetras); tablatura del patrón en la forma del acorde si no hay notas; ⭐ con huecos → forma base. Botón 🔊 Guitarra en la cabecera.
- Pruebas: prueba_compases.py 29 ✔ (dedos con partitura, parte fingerstyle → p i m a + tablatura + suena punteo, parte rasgueo → ▼▲ y suena rasgueo; 1,1 ms por cuadro; hoja en 66 ms).

## 21 dic 2026 — 📱 Pantalla sin bajar, rasgueo de principio a fin y flechas de la mano
- Pedido de Jorge (8 puntos). Lluvia de ideas: pruebas_continuo/LLUVIA_IDEAS.md.
- Pantalla: arriba siempre fijo (acorde, el que sigue, flechas, volumen/silencio del rasgueo, avance y botones); abajo 5 pestañas (Letra, Rasgueo, Practicar, Acordes, Sonido) con secciones desplegables; barra lateral ☰ con la música. En horizontal, tableta y PC van lado a lado.
- acordes.js → planRasgueo: una sola lista de golpes de toda la canción (rejilla completada al inicio, al final y en los huecos; «sin acorde» mantiene el anterior; un acorde nuevo siempre se marca). La usan acProgramar, acFlechasPintar y acCompArmar.
- Forma «Automático» (nueva, por defecto): formasPorCompas elige compás por compás entre las formas de la lista o arma la propia de la canción; en punteo/arpegio/solo sigue la misma base. Compás de 3 si los acordes cambian cada 3.
- Guitarra(): rasgueo y punteo con cuerdas y volumen separados; callar() también corta lo ya programado. Con la pantalla apagada se programa 1,6 s adelante para que no se corte.
- acAj v3 (una sola vez): rasgueo encendido con la canción y forma Automático; se quita «con», entran mudoRas, mudoPun, volPun. El respaldo ahora lleva TODOS los ajustes (antes faltaban autopista, compases, partes y cuenta).
- 🛡 sanearAcordes: análisis null, dañado o a medias se arregla o se vuelve a sacar solo (lo corregido a mano no se toca). 🗂 tipoArchivo/acGrupos: MIDI, pistas, muestras y repetidas (1)/(2) van a la pestaña «MIDI y pistas»; no se borra ningún archivo; «↩ Es canción» la devuelve (c.tipoMan, va en el respaldo).
- Limpieza: fuera Mixer DJ, Mesa DJ y mezcla automática (unas 1 260 líneas), la medición de velocidad y tono de toda la música, la búsqueda sola de carátulas y años, y el dibujo de listas ocultas. guardarEstado junta los cambios (0,5 s). index.html: 409 KB → 347 KB. Trabajo por segundo con procesador 6× lento: 761 → 544 ms.
- Pruebas: pruebas_continuo/prueba_plan.js y prueba_app.py (Android simulado con audio de verdad, 393 px); prueba_compases.py y prueba_cuenta.py actualizadas; las demás siguen bien.
- OJO: la detección de cambios se probó con golpes inventados (con errores a propósito), no con canciones reales en el Redmi. Falta esa prueba.
- Respaldo: ajustes y clasificación van en el respaldo de Descargas/AcordesJAT.

## 21 dic 2026 — Rasgueo y punteo reales + diseño nuevo
- Jorge: en canciones de ritmo medio el rasgueo va demasiado rápido; quiere el rasgueo exacto (↓ ↑, silencios, mutes); el punteo suena a notas al azar y sin ritmo. Mandó «No te vayas nunca» (Perales) y «El Mareo» (Bajofondo). El audio no se sube (derechos de autor); en pruebas_real/dat.json solo van números.
- Causa del rasgueo: la IA oía bien los golpes, pero la app los cambiaba por la forma de la lista más parecida y rellenaba los silencios. El Mareo: 2,5 golpes/s reales contra 4,3 de la app. Perales va con dedos y salía con sanjuanito. (Se sospechó del pulso doble: no era eso.)
- Causa del punteo: se guardaba una nota por ataque y solo en algunas frases (733 de 5877 ataques oídos en Perales), todas con la misma fuerza.
- Arreglo (acordes.js): rasgueoReal, tramosReales (rasgueo si la seguridad de la IA alrededor ≥ 0,66), notasTocadas (Basic Pitch + momentos de la IA), lugaresGrupo, corregirGolpes; el pulso se corre si los ↓ caen siempre fuera de él.
- Examen: 27 grabaciones reales anotadas de Klangio (solas) y 10 mezcladas con voz y batería y vueltas a separar; 6 piezas de dedos con las muestras de nylon. Batería y voz de la mezcla son de prueba, así que una canción real puede salir algo peor.
- En solos sigue la base (decisión anterior de Jorge); si la guitarra calla, silencio.
- Respaldo: notas (en poco espacio) y flechas corregidas (fixR) van con la canción a Descargas/AcordesJAT.
- Las canciones ya analizadas se actualizan solas al abrirlas (técnica v3).

## 22 dic 2026 — Rasgueo con ritmo parejo y flamenco
- Jorge: todavía suena mezclado y sin ritmo; algunas canciones quedan sin rasgueo; en Perales el rasgueo es flamenco («tan tan chacatán chacatán chacatán») y se mezcla con piano.
- Corrección a lo de ayer: Perales no va «solo con dedos». La seguridad de la IA (umbral 0,66) no distingue rasgueo flamenco suave de punteo rápido; se probó también con notas por golpe y tampoco. Ahora, ante la duda, tramo «mixto» (rasgueo + melodía) y Jorge puede elegir por canción (acordes.modoRas, va en el respaldo).
- Medido en los lados del estéreo: 3 semicorcheas seguidas por pulso, entrando un cuarto de pulso después (95 compases). El inicio del «tan tan» no se pudo ubicar.
- patronParejo: cada compás toma lo que hacen los compases parecidos (se usa si el parecido es ≥ 0,7); si no hay patrón y el tramo es dudoso, base sencilla. Examen igual que ayer: sola 96 %, en canción 88 %.
- Las flechas corregidas a mano (fixR) mandan sobre todo.
- El separador dejó piano dentro de la guitarra entre 0:25 y 1:48: el reporte de sangrado de ayer se quedó corto.
