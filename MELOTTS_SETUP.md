# Configuración de MeloTTS — Voz de Luna

## ¿Qué es MeloTTS?
[MeloTTS](https://github.com/myshell-ai/MeloTTS) es un sintetizador de voz de alta calidad
de MyShell AI. Se usa aquí para dar a Luna una voz femenina natural en español.

---

## Instalación (una sola vez)

### Requisitos previos
- Python 3.9 o superior
- pip actualizado: `pip install --upgrade pip`

### Pasos

```bash
# 1. Instalar MeloTTS
pip install melotts

# 2. Descargar modelos de español (se descarga automáticamente al primer uso)
python -c "from melo.api import TTS; TTS(language='ES', device='auto')"

# 3. Iniciar el servidor REST (debe estar corriendo mientras uses la app)
python -m melotts.server --language ES --host 0.0.0.0 --port 8888
```

El servidor queda escuchando en: `http://localhost:8888/synthesize`

---

## Configuración en el proyecto

En `publico/js/login.js` puedes ajustar:

```javascript
const MELOTTS_URL     = 'http://localhost:8888/synthesize'; // URL del servidor
const MELOTTS_SPEAKER = 'ES';    // Hablante español
const MELOTTS_SPEED   = 0.85;    // Velocidad (0.85 = pausado para niños)
```

### Velocidades recomendadas
| Valor | Efecto         |
|-------|----------------|
| 0.75  | Muy pausado    |
| 0.85  | Pausado (recomendado para niños 4-6 años) |
| 1.00  | Normal         |
| 1.20  | Rápido         |

---

## Comportamiento cuando MeloTTS no está disponible

Si el servidor no está corriendo, la app **sigue funcionando normalmente**:
- La burbuja de texto de Luna muestra el mensaje
- Se espera el tiempo estimado de lectura
- No hay voz, pero la experiencia no se rompe

---

## CORS (si el servidor y la app están en dominios distintos)

Si ves errores de CORS en consola, inicia el servidor con:

```bash
python -m melotts.server --language ES --host 0.0.0.0 --port 8888 --cors "*"
```

---

## Volumen de la música MP3

El volumen del MP3 de fondo (`inicio.mp3`) fue ajustado en `pantalla-carga.js`:

| Parámetro       | Antes | Ahora | Descripción                        |
|-----------------|-------|-------|------------------------------------|
| `volumenNormal` | 0.70  | 0.40  | Volumen durante la pantalla de carga |
| `volumenDuck`   | 0.18  | 0.08  | Volumen mientras Luna está hablando  |

Para ajustarlo, edita las constantes en `publico/js/pantalla-carga.js`:

```javascript
volumenNormal: 0.40,   // 0.0 = silencio, 1.0 = máximo
volumenDuck:   0.08,   // volumen cuando Luna habla (duck)
```
