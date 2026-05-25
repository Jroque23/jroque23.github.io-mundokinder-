/**
 * Sintetizador de Audio - Mundo Kínder 3D
 * Usa Web Audio API para generar sonidos sin archivos externos
 * Fase 1: tonos sintéticos básicos
 * Fase 4: posibilidad de cargar archivos de audio reales
 */
class SintetizadorAudio {
    constructor() {
        this.contexto = null;
        this.activo = true;
        this._inicializar();
    }

    _inicializar() {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) {
                this.contexto = new Ctx();
            }
        } catch (e) {
            console.warn('[Audio] Web Audio API no disponible');
        }
    }

    _reanudar() {
        if (this.contexto && this.contexto.state === 'suspended') {
            this.contexto.resume();
        }
    }

    _tonoSimple(frecuencia, duracion, tipo = 'sine', ganancia = 0.3) {
        if (!this.contexto || !this.activo) return;
        this._reanudar();

        const osc = this.contexto.createOscillator();
        const env = this.contexto.createGain();
        osc.connect(env);
        env.connect(this.contexto.destination);

        osc.type = tipo;
        osc.frequency.setValueAtTime(frecuencia, this.contexto.currentTime);
        env.gain.setValueAtTime(ganancia, this.contexto.currentTime);
        env.gain.exponentialRampToValueAtTime(0.0001, this.contexto.currentTime + duracion);

        osc.start(this.contexto.currentTime);
        osc.stop(this.contexto.currentTime + duracion);
    }

    _secuencia(notas) {
        if (!this.contexto || !this.activo) return;
        let t = this.contexto.currentTime;
        notas.forEach(([freq, dur, tipo]) => {
            const osc = this.contexto.createOscillator();
            const env = this.contexto.createGain();
            osc.connect(env);
            env.connect(this.contexto.destination);
            osc.type = tipo || 'sine';
            osc.frequency.setValueAtTime(freq, t);
            env.gain.setValueAtTime(0.25, t);
            env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            osc.start(t);
            osc.stop(t + dur);
            t += dur;
        });
    }

    clicIsla() {
        this._secuencia([[440, 0.1], [554, 0.1], [659, 0.15]]);
    }

    recompensa() {
        this._secuencia([[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]]);
    }

    error() {
        this._secuencia([[330, 0.12, 'triangle'], [294, 0.18, 'triangle']]);
    }

    menuAbrir() {
        this._tonoSimple(392, 0.08, 'sine', 0.15);
    }

    bienvenida() {
        this._secuencia([[261, 0.1], [329, 0.1], [392, 0.1], [523, 0.1], [659, 0.2]]);
    }

    hoverIsla() {
        this._tonoSimple(660, 0.06, 'sine', 0.1);
    }
}

// Instancia global accesible desde otros módulos
const audio = new SintetizadorAudio();