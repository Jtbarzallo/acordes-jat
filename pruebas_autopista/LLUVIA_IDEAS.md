# 🛣 Lluvia de ideas — Tablatura que corre («autopista») y lo que vuelve lenta la app

7 dic 2026. Jorge mandó una captura de una app de guitarra (cuerdas acostadas, fichas de colores con el
número de traste que llegan a una línea, bolita que salta marcando el tiempo) y dijo que es la mejor manera
de aprender. Pidió: primero lluvia de ideas para sacarle lo mejor a la app y encontrar lo que la vuelve
lenta o sobra; luego pruebas duras; siempre innovar.

## 1. Por qué funciona para aprender (pensado para un principiante)
- Una sola mirada dice **qué cuerda, qué traste y cuándo**. No hay que leer partitura ni dibujos de acorde.
- La nota **viene hacia ti**: ves lo que sigue con tiempo para mover la mano (anticipación).
- La **bolita** da el ritmo con el ojo, aunque no se oiga bien la canción.
- El **largo de la ficha** dice cuánto dura la nota (dejarla sonar o soltarla).

## 2. Ideas (✅ = entra ahora, ⏭ = después)
| # | Idea | Para qué | |
|---|---|---|---|
| 1 | 6 cuerdas acostadas, la 6.ª (gruesa) abajo como en la tablatura; cuerdas gruesas dibujadas más gruesas | Igual que la guitarra vista desde arriba | ✅ |
| 2 | Fichas con el **número del traste grande** (mín. 22 px) y blanco con borde oscuro | Jorge no ve bien | ✅ |
| 3 | Un color por traste (0 gris, 1-2 rojo, 3-4 naranja, 5-6 amarillo, 7-8 verde, 9-10 celeste, 11+ morado) | Reconocer la posición sin leer | ✅ |
| 4 | Borde **naranja = pulgar (bajo)**, **azul = dedos (melodía)**, como el dibujo de fingerstyle | Mismo idioma que la app | ✅ |
| 5 | Línea fija a la izquierda (25 %); la nota brilla y hace ondas al cruzarla | Saber el instante exacto | ✅ |
| 6 | Bolita que salta de nota en nota (arco) | Ritmo con los ojos | ✅ |
| 7 | Cola de la ficha según la duración | Cuánto dejar sonar | ✅ |
| 8 | Nombre del acorde arriba, en su momento | Unir acordes y notas | ✅ |
| 9 | Botón «🛣 Autopista» que cambia el dibujo del acorde por la autopista (se guarda) | No quitar lo que ya funciona | ✅ |
| 10 | Zoom: −/+ (cuántos segundos se ven: 2,5 / 4 / 6) | Más lento = más espacio entre notas | ✅ |
| 11 | Funciona con todo lo que ya existe: velocidad de práctica, solo bajo/solo melodía (las fichas de la parte que no suena se ven apagadas), repetir 2/4 compases, transportar y cejilla | Nada nuevo que aprender | ✅ |
| 12 | Tocar la autopista para pausar/seguir | Manos ocupadas con la guitarra: un toque grande | ✅ |
| 13 | Cuenta regresiva 3-2-1 al dar play practicando | Prepararse | ✅ (v1.0.14, opcional, apagada por defecto) |
| 14 | **Modo espera**: la autopista se detiene en cada nota hasta que el micrófono la escucha | Aprender sin presión | ⏭ (ya en Pendientes) |
| 15 | **Puntaje con micrófono** (acierto / tarde / temprano por nota) y mapa de las partes difíciles | Innovación: saber qué practicar | ⏭ |
| 16 | Velocidad que sube sola 5 % cada vez que repites el pedazo sin fallar | Práctica progresiva (como los profesores) | ⏭ |
| 17 | Modo zurdo (espejo) | Accesibilidad | ⏭ |

## 3. Cómo se dibuja (para que sea rápido)
- Un solo `<canvas>` con su propio ciclo de dibujo; solo dibuja cuando la autopista se ve y la canción avanza.
- La cuerda y el traste de cada nota se calculan **una vez** por canción/transporte/cejilla y se guardan; en cada cuadro solo se buscan (búsqueda binaria) las notas de la ventana visible.
- Nada de crear elementos HTML por nota (eso es lo que vuelve lento un celular).

## 4. Lo que vuelve lenta la app hoy (medido)
Medición: Chromium a tamaño de celular (393 px, densidad 2,75), CPU frenado 6× (como un celular de gama media),
pantalla de acordes practicando con 884 notas (pruebas_autopista/medir.py). Tiempo ocupado del hilo principal por segundo:

| Prueba | ms ocupados por segundo |
|---|---|
| Pantalla quieta (sin el ciclo de dibujo) | 77 |
| Pantalla de acordes como está | **346–402** |
| Solo `acTick` (reloj, barra, cuenta) | **438** |
| Quitando todos los temporizadores del reproductor que sobran | ~400 (casi igual) |

Hallazgos:
1. **`acTick` reescribe en cada cuadro (60 veces por segundo)** el reloj, la barra de avance, «faltan X s» y el ancho de la cuenta,
   aunque no cambien. Cada cambio obliga al navegador a volver a acomodar y pintar toda la pantalla (página muy larga).
   → Arreglo: escribir solo si el valor visible cambió (el reloj cambia 1 vez por segundo), la barra cada 0,25 s
   y la cuenta con `transform` (no mueve el resto de la pantalla). Es el mayor gasto de batería de la app.
2. `acNotaVivo` y `acLetraMarcar` buscan la nota/la línea **desde el principio de la canción** cada vez → búsqueda binaria.
3. Quedan temporizadores del Reproductor que Acordes no usa (medidor estéreo cada 0,2-0,3 s, loop del Mixer cada 25 ms,
   sync del Mixer, carga automática de platos). Medidos: gastan poco (casi nada), pero se apagan cuando no hay Mixer abierto.
   Quitar todo el código del Mixer sigue en Pendientes (es grande y riesgoso; se hace aparte).
4. El diagnóstico que envuelve cada `setInterval` cuesta casi nada: se deja (ayuda a encontrar trabas).

## 5. Resultados (pruebas duras, 7 dic 2026)
Arreglo de `acTick` (solo escribe lo que cambió) + búsquedas binarias:
| Pantalla de acordes practicando (CPU 6×) | antes | después |
|---|---|---|
| ms ocupados por segundo | 346–402 | **173–252** (≈ la mitad) |

Autopista (prueba_autopista.py, con el MIDI de Shape of My Heart pasado por la línea de comandos; no se sube):
- 883 de 884 notas con cuerda y traste (1 fuera del mástil); 883/883 suenan la nota correcta; transportar +2 con cejilla 2: 884/884.
- Primera versión (sombras, texto por ficha, fondo redibujado): **36 cuadros/s y el hilo ocupado 996 ms de cada segundo** (se trababa).
  Versión final (fondo copiado, fichas como figuritas, sin sombras, puntos y pulso en un solo trazo, densidad 2): **60 cuadros/s, 531–555 ms/s**
  en Chromium sin tarjeta de video y con CPU 6× (en el celular el dibujo lo hace la tarjeta de video).
- Cuadro de la autopista: mediana 0,1 ms, 95 % bajo 1,5 ms, máximo 2,5 ms. 5000 notas a 200 bpm: 95 % bajo 3 ms. Calcular cuerdas de 5000 notas: 30 ms, una sola vez.
- En pausa no se vuelve a dibujar (0 dibujos en 30 cuadros).
- 16 casos raros sin errores (inicio, fin, pasado el final, saltos, solo bajo/melodía, zoom 2 y 10 s, sin golpes, sin notas, sin canción).
- Tocar la autopista pausa y sigue; la elección se guarda (ajustes + respaldo).
- Hallazgo de la prueba: dibujar 230+ cuadros seguidos sin soltar la pantalla traba el canvas de Chromium ~5 s (solo pasa en la prueba; en la app cada cuadro va con requestAnimationFrame). La prueba ahora mide cuadro por cuadro como en el celular.
- Lo que se ve se atrasa lo mismo que el sonido (latencia del parlante/Bluetooth), para que la ficha cruce la línea cuando se oye.
- Zoom automático: lo deciden las notas rápidas (percentil 20) para que las fichas no se monten; −/+ para cambiarlo.
