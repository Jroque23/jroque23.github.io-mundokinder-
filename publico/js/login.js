/**
 * login.js — Bienvenida de Luna + selección de personaje — v4
 *
 * FLUJO DE AUDIO (sin cruces):
 *   1. luna_bienvenida.mp3          → automático al abrir el modal
 *   2. luna_elige_personaje.mp3     → automático tras bienvenida
 *   3. (niño elige personaje)
 *   4. luna_avatar_ok.mp3           → al hacer clic en un avatar
 *   5. luna_escribe_nombre.mp3      → tras confirmar avatar (auto)
 *   6. luna_nombre_correcto.mp3     → al escribir la primera letra
 *      ó luna_sin_nombre.mp3        → si pasan 7 s sin escribir
 *   7. luna_toca_jugar.mp3          → tras nombre_correcto / sin_nombre
 *   8. luna_despedida.mp3           → al pulsar "¡A jugar!"
 *
 * REGLA CENTRAL: solo puede sonar UN audio a la vez.
 * Cualquier solicitud nueva cancela y espera a que AudioMgr esté libre.
 */

(function () {
    'use strict';

    // ══════════════════════════════════════════════════════════════════
    // AUDIO MANAGER — garantiza reproducción secuencial sin cruces
    // ══════════════════════════════════════════════════════════════════

    const AudioMgr = (() => {
        const BASE = 'publico/audio/luna/';
        let _el    = null;   // único elemento <audio> reutilizable
        let _busy  = false;  // true mientras suena algo
        let _stopFn = null;  // función para abortar el audio actual

        /** Detiene lo que esté sonando ahora mismo (sin llamar callbacks). */
        function _stop() {
            if (_el) {
                _el.onended = null;
                _el.onerror = null;
                _el.pause();
                try { _el.currentTime = 0; } catch(_) {}
            }
            if (_stopFn) { _stopFn(); _stopFn = null; }
            _busy = false;
        }

        /**
         * Reproduce un audio y devuelve una Promise que resuelve
         * cuando termina (o falla). Si llamas a play() mientras otro
         * suena, el anterior se corta primero.
         */
        function play(archivo) {
            return new Promise(resolve => {
                _stop();                     // cancelar cualquier audio previo
                _busy = true;

                if (window.mkAudio) window.mkAudio.duck();

                if (!_el) { _el = new Audio(); _el.volume = 1.0; }
                _el.src = BASE + archivo;

                let resuelto = false;
                const done = () => {
                    if (resuelto) return;
                    resuelto = true;
                    _busy   = false;
                    _stopFn = null;
                    if (window.mkAudio) window.mkAudio.unduck();
                    resolve();
                };

                _el.onended = done;
                _el.onerror = done;

                // Guardar función de cancelación
                _stopFn = done;

                _el.play().catch(done);
            });
        }

        /** ¿Hay algo sonando ahora? */
        function busy() { return _busy; }

        return { play, stop: _stop, busy };
    })();

    // ══════════════════════════════════════════════════════════════════
    // ESTADO
    // ══════════════════════════════════════════════════════════════════

    const S = {
        avatar:         'conejo',
        nombre:         '',
        vozActiva:      true,
        faseAudio:      'bienvenida',  // bienvenida | elige | avatar | escribe | toca | listo
        avatarElegido:  false,         // el niño hizo clic en un avatar
        nombreEscrito:  false,         // el niño escribió al menos 1 letra
        sinNombreTimer: null,          // timer para luna_sin_nombre
        toca_jugar_pendiente: false,   // si toca_jugar debe sonar cuando esté libre
    };
    const MAX_NOMBRE = 12;

    // ══════════════════════════════════════════════════════════════════
    // HELPERS
    // ══════════════════════════════════════════════════════════════════

    function esperar(ms) { return new Promise(r => setTimeout(r, ms)); }

    function burbuja(texto) {
        const el = document.getElementById('mk-burbuja');
        if (!el) return;
        el.classList.add('visible');
        el.style.opacity = '0';
        setTimeout(() => { el.textContent = texto; el.style.opacity = '1'; }, 150);
    }

    const TEXTOS = {
        'luna_bienvenida.mp3':       '¡Hola! Soy Luna, tu guía en Mundo Kínder.',
        'luna_elige_personaje.mp3':  '¡Elige tu personaje favorito!',
        'luna_avatar_ok.mp3':        '¡Genial! ¡Ese personaje te queda perfecto!',
        'luna_escribe_nombre.mp3':   'Si sabes tu nombre, escríbelo con las letras de abajo.',
        'luna_nombre_correcto.mp3':  '¡Qué bonito nombre! 😊',
        'luna_sin_nombre.mp3':       '¡No te preocupes! Puedes jugar como Explorador.',
        'luna_toca_jugar.mp3':       'Cuando estés listo, toca ¡A jugar!',
        'luna_despedida.mp3':        '¡Vamos a jugar! ¡Que lo disfrutes!',
    };

    async function decir(archivo) {
        if (!S.vozActiva) { await esperar(800); return; }
        burbuja(TEXTOS[archivo] || '');
        await AudioMgr.play(archivo);
        await esperar(300);   // pequeña pausa entre frases
    }

    // ══════════════════════════════════════════════════════════════════
    // FLUJO DE AUDIO PRINCIPAL
    // ══════════════════════════════════════════════════════════════════

    /**
     * PASO 1 & 2: Bienvenida → Elige personaje (automático al abrir modal)
     */
    async function flujo_bienvenida() {
        S.faseAudio = 'bienvenida';
        // Avatares bloqueados hasta que terminen los dos primeros audios
        _bloquearAvatares(true);
        await esperar(600);
        await decir('luna_bienvenida.mp3');
        await decir('luna_elige_personaje.mp3');
        S.faseAudio = 'esperando_avatar';
        // Ahora sí: habilitar avatares para que el niño pueda elegir
        _bloquearAvatares(false);
    }

    /**
     * PASO 3 & 4: Avatar elegido → avatar_ok → escribe_nombre
     * Se llama al hacer clic en un avatar.
     */
    async function flujo_avatar_elegido() {
        // faseAudio es siempre 'esperando_avatar' aquí porque los
        // botones estaban bloqueados hasta que terminaron bienvenida + elige_personaje
        S.faseAudio = 'avatar';
        await decir('luna_avatar_ok.mp3');
        await decir('luna_escribe_nombre.mp3');
        S.faseAudio = 'esperando_nombre';

        // Iniciar temporizador: si el niño no escribe en 7 s → luna_sin_nombre
        _cancelarTimerNombre();
        S.sinNombreTimer = setTimeout(flujo_sin_nombre, 7000);
    }

    /**
     * PASO 5a: El niño escribió su nombre
     * Se llama al pulsar la primera letra del teclado.
     */
    async function flujo_nombre_correcto() {
        if (S.faseAudio !== 'esperando_nombre') return;
        _cancelarTimerNombre();
        S.faseAudio = 'nombre';
        S.nombreEscrito = true;
        await decir('luna_nombre_correcto.mp3');
        await flujo_toca_jugar();
    }

    /**
     * PASO 5b: El niño no escribió nada en 7 s
     */
    async function flujo_sin_nombre() {
        if (S.faseAudio !== 'esperando_nombre') return;
        S.faseAudio = 'sin_nombre';
        await decir('luna_sin_nombre.mp3');
        await flujo_toca_jugar();
    }

    /**
     * PASO 6: Toca jugar
     */
    async function flujo_toca_jugar() {
        S.faseAudio = 'toca_jugar';
        await decir('luna_toca_jugar.mp3');
        S.faseAudio = 'listo';
    }

    /**
     * PASO 7: Despedida (al pulsar ¡A jugar!)
     * Devuelve Promise para poder hacer await antes de cambiar de pantalla.
     */
    async function flujo_despedida() {
        AudioMgr.stop();         // cortar cualquier audio previo inmediatamente
        await decir('luna_despedida.mp3');
    }

    /** Espera a que AudioMgr esté libre (polling cada 100 ms) */
    function _esperarLibre() {
        return new Promise(resolve => {
            const check = () => AudioMgr.busy() ? setTimeout(check, 100) : resolve();
            check();
        });
    }

    function _cancelarTimerNombre() {
        if (S.sinNombreTimer) { clearTimeout(S.sinNombreTimer); S.sinNombreTimer = null; }
    }

    // ══════════════════════════════════════════════════════════════════
    // AVATARES
    // ══════════════════════════════════════════════════════════════════

    const SVG_AVATARES = {
        conejo:     `<ellipse cx="20" cy="24" rx="10" ry="10" fill="#7C3AED"/><ellipse cx="15" cy="13" rx="3.5" ry="7" fill="#7C3AED"/><ellipse cx="25" cy="13" rx="3.5" ry="7" fill="#7C3AED"/><ellipse cx="15" cy="13" rx="2" ry="5" fill="#EC4899"/><ellipse cx="25" cy="13" rx="2" ry="5" fill="#EC4899"/><circle cx="17" cy="25" r="2" fill="#1E1B3A"/><circle cx="23" cy="25" r="2" fill="#1E1B3A"/><circle cx="20" cy="29" r="1.5" fill="#EC4899"/>`,
        oso:        `<circle cx="20" cy="22" r="12" fill="#F97316"/><circle cx="10" cy="13" r="5" fill="#F97316"/><circle cx="30" cy="13" r="5" fill="#F97316"/><circle cx="10" cy="13" r="3" fill="#E11D48"/><circle cx="30" cy="13" r="3" fill="#E11D48"/><circle cx="16" cy="22" r="2" fill="#1E1B3A"/><circle cx="24" cy="22" r="2" fill="#1E1B3A"/>`,
        gato:       `<ellipse cx="20" cy="24" rx="11" ry="10" fill="#0EA5E9"/><polygon points="10,16 14,8 16,18" fill="#0EA5E9"/><polygon points="30,16 26,8 24,18" fill="#0EA5E9"/><circle cx="16" cy="23" r="2" fill="#1E1B3A"/><circle cx="24" cy="23" r="2" fill="#1E1B3A"/>`,
        dinosaurio: `<ellipse cx="20" cy="24" rx="11" ry="10" fill="#059669"/><polygon points="14,14 17,7 20,14" fill="#059669"/><circle cx="16" cy="23" r="2" fill="#1E1B3A"/><circle cx="24" cy="23" r="2" fill="#1E1B3A"/>`,
        leon:       `<circle cx="20" cy="22" r="10" fill="#F59E0B"/><circle cx="20" cy="22" r="13" fill="none" stroke="#D97706" stroke-width="3" stroke-dasharray="2 2"/><circle cx="16" cy="21" r="2" fill="#1E1B3A"/><circle cx="24" cy="21" r="2" fill="#1E1B3A"/>`,
        unicornio:  `<ellipse cx="20" cy="26" rx="12" ry="10" fill="#D946EF"/><polygon points="20,6 22,18 18,18" fill="#F59E0B"/><ellipse cx="20" cy="18" rx="9" ry="8" fill="#D946EF"/><circle cx="16" cy="17" r="2" fill="#1E1B3A"/><circle cx="24" cy="17" r="2" fill="#1E1B3A"/>`,
        elefante:   `<circle cx="20" cy="22" r="12" fill="#64748B"/><ellipse cx="10" cy="16" rx="5" ry="7" fill="#64748B"/><ellipse cx="30" cy="16" rx="5" ry="7" fill="#64748B"/><circle cx="16" cy="21" r="2" fill="#1E1B3A"/><circle cx="24" cy="21" r="2" fill="#1E1B3A"/>`,
        zorro:      `<ellipse cx="20" cy="26" rx="12" ry="10" fill="#F97316"/><polygon points="10,18 14,8 18,20" fill="#F97316"/><polygon points="30,18 26,8 22,20" fill="#F97316"/><polygon points="11,17 14,9 17,19" fill="white"/><polygon points="29,17 26,9 23,19" fill="white"/><circle cx="16" cy="24" r="2" fill="#1E1B3A"/><circle cx="24" cy="24" r="2" fill="#1E1B3A"/>`,
    };

    function actualizarAvatarHUD(avatar) {
        const el = document.getElementById('avatar-jugador');
        const inner = SVG_AVATARES[avatar];
        if (el && inner) el.innerHTML = `<svg viewBox="0 0 40 40" width="32" height="32" fill="none">${inner}</svg>`;
    }

    function inicializarAvatares() {
        document.querySelectorAll('.opcion-avatar').forEach(btn => {
            btn.addEventListener('click', () => {
                // Solo responder cuando Luna ya terminó de hablar
                // ('esperando_avatar' lo setea flujo_bienvenida al terminar)
                if (S.faseAudio !== 'esperando_avatar') return;

                document.querySelectorAll('.opcion-avatar').forEach(b => {
                    b.classList.remove('seleccionado');
                    b.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('seleccionado');
                btn.setAttribute('aria-pressed', 'true');

                S.avatar = btn.dataset.avatar;
                S.avatarElegido = true;
                actualizarAvatarHUD(btn.dataset.avatar);

                flujo_avatar_elegido();
            });
        });
    }

    /**
     * Bloquea / desbloquea visualmente los botones de avatar.
     * Cuando están bloqueados tienen pointer-events:none + opacidad reducida
     * para que el niño entienda que aún no puede tocarlos.
     */
    function _bloquearAvatares(bloquear) {
        document.querySelectorAll('.opcion-avatar').forEach(btn => {
            btn.style.pointerEvents = bloquear ? 'none' : '';
            btn.style.opacity       = bloquear ? '0.45' : '';
            btn.style.transition    = 'opacity 0.4s';
        });
    }

    // ══════════════════════════════════════════════════════════════════
    // TECLADO VISUAL
    // ══════════════════════════════════════════════════════════════════

    function inicializarTeclado() {
        document.querySelectorAll('#mk-teclado .mk-tecla').forEach(tecla => {
            tecla.addEventListener('click', () => {
                const letra  = tecla.dataset.letra;
                const accion = tecla.dataset.accion;

                if (letra && S.nombre.length < MAX_NOMBRE) {
                    S.nombre += letra;
                } else if (accion === 'borrar') {
                    S.nombre = S.nombre.slice(0, -1);
                } else if (accion === 'espacio' && S.nombre.length < MAX_NOMBRE) {
                    S.nombre += ' ';
                }

                actualizarDisplayNombre();
                _clic();

                // Primera letra escrita → disparar flujo_nombre_correcto UNA sola vez
                if (S.nombre.trim().length === 1 && !S.nombreEscrito) {
                    flujo_nombre_correcto();
                }
            });
        });
    }

    function actualizarDisplayNombre() {
        const el = document.getElementById('mk-nombre-texto');
        if (el) el.textContent = S.nombre;
        const cursor = document.getElementById('mk-cursor');
        if (cursor) cursor.style.display = S.nombre.length >= MAX_NOMBRE ? 'none' : 'inline-block';
    }

    function _clic() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator(), g = ctx.createGain();
            osc.connect(g); g.connect(ctx.destination);
            osc.type = 'sine'; osc.frequency.value = 620;
            g.gain.setValueAtTime(0.07, ctx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
            osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.055);
        } catch (e) {}
    }

    // Exponer para el botón "¿No sé mi nombre?" si existe en el HTML
    window.mkSinNombre = function () {
        if (S.faseAudio !== 'esperando_nombre') return;
        _cancelarTimerNombre();
        flujo_sin_nombre();
    };

    // ══════════════════════════════════════════════════════════════════
    // BOTÓN ¡A JUGAR!
    // ══════════════════════════════════════════════════════════════════

    function inicializarBtnEmpezar() {
        const btn = document.getElementById('btn-empezar');
        if (!btn) return;

        btn.addEventListener('click', async () => {
            // Cancelar cualquier timer o audio pendiente
            _cancelarTimerNombre();

            const nombre = S.nombre.trim() || 'Explorador';
            const avatar = S.avatar;

            // Actualizar estado global
            if (window.estadoApp) {
                window.estadoApp.jugador.nombre = nombre;
                window.estadoApp.jugador.avatar = avatar;
            }
            localStorage.setItem('mk_nombre', nombre);
            localStorage.setItem('mk_avatar', avatar);

            const nomEl = document.getElementById('nombre-jugador');
            if (nomEl) nomEl.textContent = '¡Hola, ' + nombre + '!';
            actualizarAvatarHUD(avatar);

            // Audio de despedida (bloquea hasta que termina)
            await flujo_despedida();

            // Silenciar música de fondo
            if (window.mkAudio) window.mkAudio.detener();

            // Ocultar modal → mostrar mundo 3D
            const modal = document.getElementById('modal-perfil');
            if (modal) {
                modal.style.transition = 'opacity 0.5s';
                modal.style.opacity    = '0';
                setTimeout(() => {
                    modal.classList.add('oculto');
                    modal.style.opacity = '';
                    const canvas3d = document.getElementById('canvas-3d');
                    if (canvas3d && !window.mundo3D) {
                        try { window.mundo3D = new Mundo3D(canvas3d); } catch (e) {}
                    }
                    if (window.estadoApp) window.estadoApp.cargado = true;
                }, 520);
            }

            await _guardarPerfilBackend(nombre, avatar);
        });
    }

    async function _guardarPerfilBackend(nombre, avatar) {
        try {
            const resp = await fetch('api/crear-perfil.php', {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ nombre, avatar }),
            });
            const data = await resp.json();
            if (data.usuario_id || data.id) {
                const uid = data.usuario_id || data.id;
                localStorage.setItem('mk_usuario_id', uid);
                if (window.estadoApp) window.estadoApp.jugador.id = uid;
                await fetch('api/registrar-sesion.php', {
                    method:  'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body:    JSON.stringify({ usuario_id: uid }),
                }).catch(() => {});
            }
        } catch (e) {
            console.info('[MK] Modo offline — perfil guardado solo localmente.');
            if (!localStorage.getItem('mk_usuario_id')) {
                localStorage.setItem('mk_usuario_id', 'local_' + Date.now());
            }
        }
    }

    // ══════════════════════════════════════════════════════════════════
    // RESTAURAR SESIÓN EXISTENTE
    // ══════════════════════════════════════════════════════════════════

    function restaurarSesionSiExiste() {
        const uid    = localStorage.getItem('mk_usuario_id');
        const nombre = localStorage.getItem('mk_nombre');
        const avatar = localStorage.getItem('mk_avatar') || 'conejo';

        if (!uid || !nombre) return false;

        if (window.estadoApp) {
            window.estadoApp.jugador.id     = uid;
            window.estadoApp.jugador.nombre = nombre;
            window.estadoApp.jugador.avatar = avatar;
        }

        const nomEl = document.getElementById('nombre-jugador');
        if (nomEl) nomEl.textContent = '¡Hola, ' + nombre + '!';
        actualizarAvatarHUD(avatar);

        const modal = document.getElementById('modal-perfil');
        if (modal) modal.classList.add('oculto');

        if (window.mkAudio) window.mkAudio.detener();

        const canvas3d = document.getElementById('canvas-3d');
        if (canvas3d && !window.mundo3D) {
            try { window.mundo3D = new Mundo3D(canvas3d); } catch (e) {}
        }
        if (window.estadoApp) window.estadoApp.cargado = true;

        return true;
    }

    // ══════════════════════════════════════════════════════════════════
    // INICIALIZACIÓN
    // ══════════════════════════════════════════════════════════════════

    function init() {
        inicializarAvatares();
        inicializarTeclado();
        inicializarBtnEmpezar();

        // Pre-rellenar si hay datos guardados
        const nombreGuardado = localStorage.getItem('mk_nombre');
        const avatarGuardado = localStorage.getItem('mk_avatar');
        if (nombreGuardado && nombreGuardado !== 'Explorador') {
            S.nombre = nombreGuardado;
            actualizarDisplayNombre();
        }
        if (avatarGuardado) {
            const btn = document.querySelector(`[data-avatar="${avatarGuardado}"]`);
            if (btn) {
                btn.classList.add('seleccionado');
                btn.setAttribute('aria-pressed', 'true');
                S.avatar = avatarGuardado;
            }
        }

        const toggleVoz = document.getElementById('toggle-voz');
        if (toggleVoz) {
            S.vozActiva = toggleVoz.checked;
            toggleVoz.addEventListener('change', () => {
                S.vozActiva = toggleVoz.checked;
                const ind = document.getElementById('mk-voz-indicador');
                if (ind) ind.style.display = S.vozActiva ? 'flex' : 'none';
            });
        }

        // Arrancar flujo de audio: bienvenida → elige personaje
        flujo_bienvenida();
    }

    function esperarModalVisible() {
        const modal = document.getElementById('modal-perfil');
        if (!modal) { setTimeout(esperarModalVisible, 100); return; }

        if (restaurarSesionSiExiste()) return;

        if (!modal.classList.contains('oculto')) { init(); return; }

        const obs = new MutationObserver(() => {
            if (!modal.classList.contains('oculto')) {
                obs.disconnect();
                if (!restaurarSesionSiExiste()) init();
            }
        });
        obs.observe(modal, { attributes: true, attributeFilter: ['class'] });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', esperarModalVisible);
    } else {
        esperarModalVisible();
    }

})();