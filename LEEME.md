# Modelos de Acordes JAT

## rasgueo_w16.onnx
Detector de golpes de guitarra (↓ abajo, ↑ arriba, ✕ apagado) y acordes, cada 10 ms.

- Origen: Klangio GmbH — https://github.com/Klangio/guitar-strumming-transcription
  ("Joint Transcription of Acoustic Guitar Strumming Directions and Chords", S. Murgul, J. Schimper, M. Heizmann, ISMIR 2025).
- Licencia: Apache-2.0 (ver LICENSE-Klangio-Apache-2.0.txt).
- Cambios hechos para Acordes JAT: se exportó el checkpoint `step=19000-f1=0.8225` a ONNX (opset 17), con los pesos guardados en
  float16 y convertidos a float32 al cargar. Entrada: audio mono 16 kHz; salidas: golpes (t×3) y acordes (t×24).
- SHA-256: 561a6f0c18c67dc6096018084f5b8f129a72957684385bc3742815e2a9142572 · 28 333 491 bytes

JanOceans · JAT – Jorge Andrés Toledo · Cuenca, Ecuador · Dic 2026
