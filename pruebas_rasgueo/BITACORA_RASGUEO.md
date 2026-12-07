# Bitácora — Rasgueo con IA (modelo de Klangio) en Acordes JAT

Pedido de Jorge (6 dic 2026): hacerlo con calma y bien, llevar bitácora, probarlo internamente y con pruebas duras antes de entregar.

## Qué es
- Klangio/guitar-strumming-transcription (ISMIR 2025, Apache-2.0). Red CRNN que recibe audio mono a 16 kHz y da, cada 10 ms,
  la probabilidad de golpe ↓, ↑, ✕ (apagado) y el acorde (12 mayores + 12 menores).
- Checkpoint `step=19000-f1=0.8225` (14,1 M parámetros). Exportado a ONNX opset 17 con el espectrograma incluido.
- Archivo para el celular: `rasgueo_w16.onnx` (28 MB, pesos fp16 que se pasan a fp32 al cargar). Está en la rama `modelos`
  de este repo (no se pudieron crear Releases desde la sesión). SHA-256 561a6f0c…2572, verificado al bajarlo.

## Cómo funciona en la app
1. Al terminar el reconocimiento de notas de una canción (o si falla), la app pide `rasgueoAnalizar` (Rasgueo.kt).
2. Rasgueo.kt baja el modelo una sola vez, lee la guitarra separada si existe (si no, la canción completa), pasa a mono 16 kHz,
   iguala el volumen, corre ventanas de 10 s cada 5 s y guarda `filesDir/rasgueo/<clave>.bin` (27 bytes por cuadro).
3. La página lo lee (`/rasgueo/<clave>`), saca los golpes con `AcordesJAT.golpesIA` y los guarda en la canción
   (`acordes.rasgueoIA`) → entran en el respaldo de Descargas/AcordesJAT (regla JAT).
4. Se usan en las flechas en vivo (con 🧠) y en «⭐ Igual que la canción». Si se separa la guitarra después, se repite una vez con ella.

## Resultados (F1 con tolerancia de 50 ms; todo / ↓ / ↑)
| Prueba | Todo | ↓ | ↑ |
|---|---|---|---|
| Original PyTorch, 27 grabaciones de prueba, micrófono de celular | 0,917 | 0,927 | 0,844 |
| Original PyTorch, mismas, cable (pastilla) | 0,943 | 0,941 | 0,924 |
| ONNX 28 MB (lo del celular), micrófono | 0,917 | 0,927 | 0,844 |
| Grabaciones independientes 2022 (10), micrófono | 0,916 | 0,806 | 0,818 |
| Grabaciones independientes 2022, cable | 0,913 | 0,825 | 0,851 |
| **Método anterior de la app** (Basic Pitch + reglas), 12 grabaciones | **0,236** | 0,196 | 0,059 |
| IA, mismas 12 grabaciones | **0,934** | 0,955 | 0,847 |

Paridad: posproceso en JS = original (5/5 grabaciones con los mismos golpes); bytes 0–255 no pierden precisión;
simulación línea por línea de Rasgueo.kt = original (67 s, 7 s y 10 s exactos).
Remuestreo: librosa 0,930 · promedio simple (el de la app) 0,939 · filtro+lineal 0,927.

### Pruebas duras (12 grabaciones de micrófono)
| Condición | Todo | ↓ | ↑ |
|---|---|---|---|
| Base | 0,934 | 0,955 | 0,847 |
| Ruido fuerte (10 dB) | 0,740 | 0,727 | 0,330 |
| Ruido muy fuerte (0 dB) | 0,102 | 0,105 | 0,003 |
| Volumen muy bajo (-30 dB) sin igualar | 0,693 | 0,716 | 0,131 |
| Volumen muy bajo (-30 dB) **igualando volumen** (lo que hace la app) | 0,934 | 0,955 | 0,852 |
| Saturado | 0,839 | 0,739 | 0,552 |
| Sin agudos (pasa-bajos 4 kHz) | 0,944 | 0,927 | 0,860 |
| MP3 64 kbps | 0,934 | 0,952 | 0,854 |
| Tono +3 semitonos | 0,924 | 0,926 | 0,765 |
| Tono −3 semitonos | 0,904 | 0,901 | 0,721 |
| 15 % más rápido | 0,944 | 0,932 | 0,745 |
| Con batería encima | 0,671 | 0,642 | 0,212 |
| Canción completa (voz+bajo+batería a la mitad) | 0,663 | 0,768 | 0,333 |
| Canción completa (al mismo nivel que la guitarra) | 0,463 | 0,562 | 0,125 |

Golpes falsos en 60 s: silencio 0 · ruido de fondo 0 · voz sintética 13.
Guitarra sintética (cuerdas pulsadas por computadora): ↓ 0,96–1,00 pero ↑ 0,00 → la IA reconoce el ↑ por el sonido real de la púa/dedos;
no sirve como prueba de guitarras sintéticas, sí de guitarras reales.
Prueba de pantalla (página real en navegador simulado, prueba_pantalla.js): pide el análisis, muestra avance, guarda 60 golpes,
flechas con 🧠, botones agrupados, no repite el análisis. Sin errores propios de la página.

## Conclusiones
- La IA es mucho mejor que el método anterior (93 % contra 24 % de golpes acertados en las mismas grabaciones).
- Rinde mejor con la **guitarra separada**: con batería o la canción completa encima baja a 46–67 % (aun así mejor que el método anterior).
- El ↑ es lo más delicado: sufre con ruido, saturación, batería y cambios de tono.
- Igualar el volumen de toda la canción arregla por completo las grabaciones bajas.
- Velocidad aquí: 10 s de audio en 1,3 s (2 núcleos). En el celular se espera de 2 a 4 minutos por canción (no medido aún en el Redmi).

## Pendiente (no se pudo hacer desde aquí)
- Medir en el Redmi Note 11: tiempo real, memoria y resultados con canciones de Jorge.
- Probar con guitarra separada de canciones comerciales (aquí no hay acceso a esas canciones).
