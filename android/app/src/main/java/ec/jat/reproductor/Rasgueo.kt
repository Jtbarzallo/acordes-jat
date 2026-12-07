package ec.jat.reproductor

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.ContentUris
import android.content.Context
import android.provider.MediaStore
import org.json.JSONObject
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.nio.channels.FileChannel
import kotlin.concurrent.thread

/**
 * 🧠 Rasgueo con IA: golpes ↓ ↑ ✕ y acordes cada 10 ms con el modelo de Klangio
 * ("Joint Transcription of Acoustic Guitar Strumming Directions and Chords", ISMIR 2025, Apache-2.0).
 * Igual que el código original: audio mono a 16 kHz, ventanas de 10 s que se enciman la mitad,
 * de cada ventana se usa el centro (la primera desde el inicio y la última hasta el final).
 * Deja /rasgueo/<clave>: int32 cuadros + 27 bytes por cuadro (↓, ↑, ✕, 24 acordes). La página saca los golpes.
 * Probado contra el original en Python: mismos golpes (ver BITACORA_RASGUEO.md).
 * JanOceans · JAT – Jorge Andrés Toledo · Cuenca, Ecuador · Dic 2026
 */
object Rasgueo {
    private const val SR = 16000
    private const val SEG = 160000              // 10 s
    private const val MEDIO = SEG / 2
    private const val CUADROS = SEG / 160 + 1   // 1001 cuadros por ventana (center=True)
    private val URLS = listOf("https://raw.githubusercontent.com/Jtbarzallo/acordes-jat/modelos/rasgueo_w16.onnx",
        "https://github.com/Jtbarzallo/acordes-jat/raw/modelos/rasgueo_w16.onnx")
    private const val TAM = 28333491L
    private const val SHA = "561a6f0c18c67dc6096018084f5b8f129a72957684385bc3742815e2a9142572"
    @Volatile private var ocupado = false

    fun archivo(ctx: Context, clave: String) = File(File(ctx.filesDir, "rasgueo").apply { mkdirs() }, "$clave.bin")

    fun analizar(ctx: Context, mid: Long, clave: String, avisar: (String) -> Unit) {
        if (ocupado) { avisar(JSONObject().put("clave", clave).put("error", "ya hay un análisis de rasgueo en curso").toString()); return }
        ocupado = true
        thread(name = "rasgueo") {
            val r = JSONObject().put("clave", clave)
            val crudo = File(ctx.cacheDir, "rasgueo_crudo_$clave.f32")
            try {
                // 1) el modelo (se baja una sola vez, 28 MB)
                val sep = Separador(ctx)
                val modelo = sep.bajarModelo({ p -> avisar(JSONObject().put("clave", clave).put("etapa", "bajando").put("p", p).toString()) },
                    "rasgueo_w16.onnx", URLS, TAM, SHA)
                // 2) el audio: la guitarra separada si existe (más exacto); si no, la canción completa
                val g = VozService.buscar(ctx, "g$clave")
                val uri = g ?: ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, mid)
                r.put("fuente", if (g != null) "guitarra" else "cancion")
                avisar(JSONObject().put("clave", clave).put("etapa", "leyendo").put("p", 0).toString())
                val (frames, sr) = sep.decodificar(uri, crudo)
                if (frames < 1000) throw Exception("La canción está vacía o no se pudo leer.")
                // a mono y 16 kHz (promedio cerca de cada punto; probado: igual de exacto que librosa)
                val raf = RandomAccessFile(crudo, "r")
                val m = raf.channel.map(FileChannel.MapMode.READ_ONLY, 0, crudo.length()).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer()
                val n0 = (frames * SR / sr).toInt()
                val paso = sr.toDouble() / SR
                val r2 = maxOf(0, (paso / 2).toInt())
                // relleno hasta múltiplo de 10 s, como el original
                val nPad = ((n0 + SEG - 1) / SEG) * SEG
                val audio = FloatArray(nPad)
                for (i in 0 until n0) {
                    val c = (i * paso).toLong()
                    var s = 0f; var k = 0
                    for (j in c - r2..c + r2) if (j in 0 until frames) { s += (m.get((2 * j).toInt()) + m.get((2 * j + 1).toInt())) * 0.5f; k++ }
                    audio[i] = if (k > 0) s / k else 0f
                }
                raf.close(); crudo.delete()
                // volumen parejo (probado: una grabación a -30 dB pasa de 69 % a 93 % de aciertos):
                // una sola ganancia para toda la canción, el 95 % más fuerte de los trozos de 0,1 s queda en 0,22
                val nV = n0 / 1600
                if (nV > 0) {
                    val e = FloatArray(nV)
                    for (w in 0 until nV) { var q = 0.0; for (i in w * 1600 until (w + 1) * 1600) q += audio[i] * audio[i]; e[w] = Math.sqrt(q / 1600).toFloat() }
                    e.sort()
                    val nivel = e[minOf(nV - 1, (0.95 * (nV - 1)).toInt())]
                    val gan = minOf(0.22f / maxOf(nivel, 1e-6f), 100f)
                    for (i in 0 until n0) audio[i] *= gan
                    r.put("ganancia", Math.round(gan * 100) / 100.0)
                }
                // 3) ventanas de 10 s cada 5 s
                val nVen = (nPad - SEG) / MEDIO + 1
                val nF = n0 / 160 + 1                         // cuadros útiles (10 ms)
                val out = ByteArray(4 + nF * 27)
                ByteBuffer.wrap(out).order(ByteOrder.LITTLE_ENDIAN).putInt(nF)
                val env = OrtEnvironment.getEnvironment()
                val ses = env.createSession(modelo.absolutePath, OrtSession.SessionOptions().apply { setIntraOpNumThreads(2) })
                val gol = FloatArray(CUADROS * 3); val aco = FloatArray(CUADROS * 24)
                val ven = FloatArray(SEG)
                var escrito = 0
                try {
                    for (v in 0 until nVen) {
                        System.arraycopy(audio, v * MEDIO, ven, 0, SEG)
                        OnnxTensor.createTensor(env, FloatBuffer.wrap(ven), longArrayOf(1, SEG.toLong())).use { t ->
                            ses.run(mapOf("audio" to t)).use { res ->
                                (res[0] as OnnxTensor).floatBuffer.get(gol)
                                (res[1] as OnnxTensor).floatBuffer.get(aco)
                            }
                        }
                        // qué cuadros de esta ventana se usan (deframe del original: se quita el último cuadro)
                        val util = CUADROS - 1
                        val desde = if (nVen == 1 || v == 0) 0 else util / 4
                        val hasta = if (nVen == 1) CUADROS else if (v == nVen - 1) util else util * 3 / 4
                        for (f in desde until hasta) {
                            if (escrito >= nF) break
                            val o = 4 + escrito * 27
                            for (q in 0 until 3) out[o + q] = (gol[f * 3 + q] * 255f).toInt().coerceIn(0, 255).toByte()
                            for (q in 0 until 24) out[o + 3 + q] = (aco[f * 24 + q] * 255f).toInt().coerceIn(0, 255).toByte()
                            escrito++
                        }
                        avisar(JSONObject().put("clave", clave).put("etapa", "escuchando").put("p", (v + 1).toDouble() / nVen).toString())
                    }
                } finally { ses.close() }
                archivo(ctx, clave).writeBytes(out)
                r.put("ok", true)
            } catch (e: Throwable) {
                r.put("error", e.message ?: e.javaClass.simpleName)
            } finally {
                crudo.delete(); ocupado = false
            }
            avisar(r.toString())
        }
    }
}
