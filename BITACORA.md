# Bitácora — Acordes JAT

## 6 dic 2026 — v1.0: Acordes JAT, app aparte
- Se crea la app a partir de la última versión del Reproductor JAT que tenía Acordes (commit b8f23c8 de reproductor-de-m-sica-claude), antes de que el Reproductor volviera a ser solo reproductor + Mixer DJ.
- Nombre "Acordes JAT", ícono de acordes, paquete ec.jat.acordes (se instala junto al Reproductor sin reemplazarlo).
- Abre directo en acordes; sin Android Auto ni segundo ícono.
- Separación de voz/guitarra activada aquí (SEPARAR_AQUI = true). Los modelos se siguen bajando de los Releases del repo del Reproductor.
- Carpetas y respaldos pasan a Descargas/AcordesJAT (respaldo_acordes_android.json, respaldo_acordes_auto.json).
- Actualizador apunta a los Releases de este repositorio (AcordesJAT.apk, etiqueta v1.0.N).
- Regla JAT: todo tiene respaldo en archivo que sobrevive si se desinstala la app.
