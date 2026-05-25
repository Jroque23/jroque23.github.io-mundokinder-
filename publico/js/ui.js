/**
 * ui.js — Mundo Kínder 3D v4
 *
 * NUEVO: Modal de Logros (botón "Logros" en menú hamburguesa)
 *  - Pestaña "Mis Logros": tarjeta por cada isla con estrellas y progreso del niño
 *  - Pestaña "Reporte Maestra": tabla completa de todos los niños para la profesora
 *  - Botón Salir: limpia sesión y permite que otro niño ingrese
 */

// ===== TOAST =====
let timeoutToast = null;
function mostrarToast(mensaje, duracion = 2500) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.add('visible');
    clearTimeout(timeoutToast);
    timeoutToast = setTimeout(() => toast.classList.remove('visible'), duracion);
}

// ===== PARTÍCULAS CSS =====
function lanzarParticulasCSS(cx, cy, colorBase) {
    const capa = document.getElementById('capa-particulas');
    if (!capa) return;
    const colores = [colorBase, '#FFD166', '#7C3AED', '#FFFFFF', '#F97316', '#EC4899', '#059669'];
    for (let i = 0; i < 18; i++) {
        const p = document.createElement('div');
        p.className = 'particula';
        const tamano   = 6 + Math.random() * 12;
        const angulo   = Math.random() * 360;
        const radio    = 30 + Math.random() * 80;
        const dur      = 0.8 + Math.random() * 0.5;
        p.style.cssText = `width:${tamano}px;height:${tamano}px;left:${cx}px;top:${cy}px;background:${colores[Math.floor(Math.random()*colores.length)]};animation-duration:${dur}s;animation-delay:${Math.random()*0.1}s;transform:translate(${Math.cos(angulo*Math.PI/180)*radio}px,${Math.sin(angulo*Math.PI/180)*radio}px);`;
        capa.appendChild(p);
        setTimeout(() => p.remove(), (dur + 0.2) * 1000);
    }
}

function mostrarEstrellaRecompensa(cx, cy) {
    const capa = document.getElementById('capa-particulas');
    if (!capa) return;
    const el = document.createElement('div');
    el.className = 'estrella-recompensa';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<svg viewBox="0 0 24 24" width="40" height="40" fill="none"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="#FFD166" stroke="#C8860A" stroke-width="1.5"/></svg>`;
    el.style.cssText = `left:${cx-20}px;top:${cy-40}px;`;
    capa.appendChild(el);
    setTimeout(() => el.remove(), 1000);
}

// ===== ETIQUETA DE ISLA =====
function mostrarEtiquetaIsla(datos) {
    const panel    = document.getElementById('etiqueta-isla');
    const nombre   = document.getElementById('etiqueta-isla-nombre');
    const desc     = document.getElementById('etiqueta-isla-desc');
    const btnJugar = document.getElementById('btn-jugar-isla');
    if (!panel) return;
    nombre.textContent = datos.nombre;
    desc.textContent   = datos.descripcion;
    if (datos.desbloqueado) {
        btnJugar.textContent = '¡Jugar aquí!';
        btnJugar.style.background = datos.colorHex;
        btnJugar.style.color = '#3D3A5C';
        btnJugar.style.opacity = '1';
        btnJugar.onclick = () => {
            if      (datos.id === 'vocales') window.location.href = 'vistas/juegos/vocales_3d.php';
            else if (datos.id === 'numeros') window.location.href = 'vistas/juegos/numeros_3d.php';
            else if (datos.id === 'colores') window.location.href = 'vistas/juegos/colores_3d.php';
            else mostrarToast(`¡"${datos.nombre}" estará listo pronto!`);
        };
    } else {
        btnJugar.textContent = '🔒 Bloqueado — ¡pronto!';
        btnJugar.style.background = '#CCC';
        btnJugar.style.color = '#888';
        btnJugar.style.opacity = '0.7';
        btnJugar.onclick = () => mostrarToast('¡Completa la Isla de las Vocales primero!');
    }
    panel.classList.add('visible');
}

function ocultarEtiquetaIsla() {
    const panel = document.getElementById('etiqueta-isla');
    if (panel) panel.classList.remove('visible');
}

// ===== ESTRELLAS HUD =====
function agregarEstrella(cantidad = 1) {
    const app = window.estadoApp;
    if (!app) return;
    app.jugador.estrellas += cantidad;
    const prev = parseInt(localStorage.getItem('mk_total_estrellas') || '0');
    localStorage.setItem('mk_total_estrellas', prev + cantidad);
    const contador = document.getElementById('conteo-estrellas');
    if (contador) contador.textContent = app.jugador.estrellas;
    const cont = document.getElementById('contenedor-estrellas');
    if (cont) { cont.style.transform = 'scale(1.2)'; setTimeout(() => { cont.style.transform = 'scale(1)'; }, 200); }
    mostrarEstrellaRecompensa(window.innerWidth - 80, 52);
}

function sincronizarEstrellas() {
    const total = parseInt(localStorage.getItem('mk_total_estrellas') || '0');
    if (window.estadoApp) window.estadoApp.jugador.estrellas = total;
    const contador = document.getElementById('conteo-estrellas');
    if (contador) contador.textContent = total;
}

// ===== BOTÓN SALIR =====
function configurarBotonSalir() {
    if (document.getElementById('btn-salir-sesion')) return;
    const nav = document.getElementById('menu-lateral');
    if (!nav) return;
    const div = document.createElement('div');
    div.style.cssText = 'margin-top:auto;padding:10px 8px 4px;border-top:2px dashed rgba(124,58,237,0.15);';
    const btn = document.createElement('button');
    btn.id = 'btn-salir-sesion';
    btn.style.cssText = 'display:flex;align-items:center;gap:8px;width:100%;background:rgba(255,107,107,0.12);border:2px solid rgba(255,107,107,0.4);border-radius:16px;padding:10px 14px;font-family:Nunito,sans-serif;font-weight:800;font-size:14px;color:#C62828;cursor:pointer;transition:background 0.2s;';
    btn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M17 16L21 12M21 12L17 8M21 12H7" stroke="#C62828" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 4H5C3.9 4 3 4.9 3 6V18C3 19.1 3.9 20 5 20H13" stroke="#C62828" stroke-width="2" stroke-linecap="round"/></svg><span>Salir</span>`;
    btn.addEventListener('mouseenter', () => btn.style.background = 'rgba(255,107,107,0.25)');
    btn.addEventListener('mouseleave', () => btn.style.background = 'rgba(255,107,107,0.12)');
    btn.addEventListener('click', _cerrarSesion);
    div.appendChild(btn);
    nav.appendChild(div);
}

async function _cerrarSesion() {
    const uid = localStorage.getItem('mk_usuario_id');
    try {
        await fetch('api/cerrar-sesion.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario_id: parseInt(uid) || 0 }),
        });
    } catch (_) {}
    ['mk_usuario_id','mk_nombre','mk_avatar','mk_total_estrellas',
     'mk_progreso_vocales','mk_progreso_numeros','mk_progreso_colores']
        .forEach(k => localStorage.removeItem(k));
    window.location.reload();
}

// ===== MODAL DE LOGROS =====
const ISLAS_CONFIG = [
    {
        id: 'vocales', nombre: 'Isla de las Vocales', emoji: '🔤',
        color: '#FF6B9D', colorLight: '#FFE4F0', local: 'mk_progreso_vocales',
        desc: 'Identificar las vocales A, E, I, O, U',
        logros: [
            { est: 1, titulo: 'Explorador Vocal',    desc: 'Completaste tu primera ronda',     emoji: '🌱' },
            { est: 2, titulo: 'Lector Veloz',         desc: 'Conseguiste 2 estrellas',           emoji: '⚡' },
            { est: 3, titulo: 'Maestro de Vocales',   desc: '¡Lograste las 3 estrellas!',        emoji: '🏆' },
        ],
    },
    {
        id: 'numeros', nombre: 'Isla de los Números', emoji: '🔢',
        color: '#5BB5F5', colorLight: '#E3F4FF', local: 'mk_progreso_numeros',
        desc: 'Reconocer y contar del 1 al 10',
        logros: [
            { est: 1, titulo: 'Contador Curioso',     desc: 'Completaste tu primera ronda',     emoji: '🌱' },
            { est: 2, titulo: 'Matemático Joven',     desc: 'Conseguiste 2 estrellas',           emoji: '⚡' },
            { est: 3, titulo: 'Genio Numérico',       desc: '¡Lograste las 3 estrellas!',        emoji: '🏆' },
        ],
    },
    {
        id: 'colores', nombre: 'Isla de los Colores', emoji: '🎨',
        color: '#7BDF7B', colorLight: '#E8FFE8', local: 'mk_progreso_colores',
        desc: 'Mezclar colores primarios para crear nuevos',
        logros: [
            { est: 1, titulo: 'Pintor Novato',        desc: 'Completaste tu primera ronda',     emoji: '🌱' },
            { est: 2, titulo: 'Artista en Formación', desc: 'Conseguiste 2 estrellas',           emoji: '⚡' },
            { est: 3, titulo: 'Maestro del Color',    desc: '¡Lograste las 3 estrellas!',        emoji: '🏆' },
        ],
    },
];

function _crearModalLogros() {
    if (document.getElementById('modal-logros')) return;

    const modal = document.createElement('div');
    modal.id = 'modal-logros';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'logros-titulo');
    modal.style.cssText = [
        'position:fixed;inset:0;z-index:500',
        'background:rgba(20,10,50,0.78);backdrop-filter:blur(10px)',
        'display:flex;align-items:center;justify-content:center',
        'opacity:0;pointer-events:none;transition:opacity 0.35s ease',
    ].join(';');

    modal.innerHTML = `
    <div style="
        background:#FAFBFF;border-radius:28px;
        width:min(96vw,560px);max-height:88vh;
        display:flex;flex-direction:column;
        box-shadow:0 32px 80px rgba(0,0,0,0.38);
        overflow:hidden;
        animation:entradaModal 0.45s cubic-bezier(0.34,1.56,0.64,1) both;
    ">
        <!-- Cabecera -->
        <div style="
            background:linear-gradient(135deg,#7C3AED,#C026D3);
            padding:20px 24px 16px;
            display:flex;align-items:center;justify-content:space-between;
            flex-shrink:0;
        ">
            <div>
                <h2 id="logros-titulo" style="color:white;font-family:Nunito,sans-serif;font-weight:900;font-size:clamp(18px,4vw,24px);margin:0;">
                    ⭐ Mis Logros
                </h2>
                <p id="logros-subtitulo" style="color:rgba(255,255,255,0.82);font-family:Nunito,sans-serif;font-size:13px;margin:2px 0 0;"></p>
            </div>
            <button id="btn-cerrar-logros" aria-label="Cerrar" style="
                background:rgba(255,255,255,0.18);border:none;border-radius:50%;
                width:36px;height:36px;cursor:pointer;display:flex;align-items:center;justify-content:center;
                font-size:20px;color:white;line-height:1;transition:background 0.2s;
            ">✕</button>
        </div>

        <!-- Pestañas -->
        <div style="display:flex;border-bottom:2px solid #EEE;flex-shrink:0;background:white;">
            <button class="tab-logro activo" data-tab="logros" style="
                flex:1;padding:12px 8px;border:none;background:none;cursor:pointer;
                font-family:Nunito,sans-serif;font-weight:800;font-size:13px;color:#7C3AED;
                border-bottom:3px solid #7C3AED;margin-bottom:-2px;transition:all 0.2s;
            ">🏅 Mis Logros</button>
            <button class="tab-logro" data-tab="reporte" style="
                flex:1;padding:12px 8px;border:none;background:none;cursor:pointer;
                font-family:Nunito,sans-serif;font-weight:800;font-size:13px;color:#999;
                border-bottom:3px solid transparent;margin-bottom:-2px;transition:all 0.2s;
            ">📊 Reporte Maestra</button>
        </div>

        <!-- Contenido scrollable -->
        <div id="logros-cuerpo" style="overflow-y:auto;flex:1;padding:20px 16px;">
            <!-- Llenado por JS -->
        </div>
    </div>

    <style>
        @keyframes entradaModal {
            from { transform:scale(0.75) translateY(30px); opacity:0; }
            to   { transform:scale(1)    translateY(0);    opacity:1; }
        }
        .tab-logro { outline:none; }
        .tab-logro:hover { background:#F5F0FF !important; color:#7C3AED !important; }
        .tab-logro.activo { color:#7C3AED !important; border-bottom-color:#7C3AED !important; }
        #logros-cuerpo::-webkit-scrollbar { width:5px; }
        #logros-cuerpo::-webkit-scrollbar-thumb { background:#DDD; border-radius:4px; }
        .logro-badge { transition:transform 0.2s; }
        .logro-badge:hover { transform:scale(1.06); }
    </style>`;

    document.body.appendChild(modal);

    // Cerrar
    modal.querySelector('#btn-cerrar-logros').addEventListener('click', _cerrarModalLogros);
    modal.addEventListener('click', e => { if (e.target === modal) _cerrarModalLogros(); });

    // Pestañas
    modal.querySelectorAll('.tab-logro').forEach(tab => {
        tab.addEventListener('click', () => {
            modal.querySelectorAll('.tab-logro').forEach(t => {
                t.classList.remove('activo');
                t.style.color = '#999';
                t.style.borderBottomColor = 'transparent';
            });
            tab.classList.add('activo');
            tab.style.color = '#7C3AED';
            tab.style.borderBottomColor = '#7C3AED';
            _renderTabLogros(tab.dataset.tab);
        });
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') _cerrarModalLogros();
    });
}

function _abrirModalLogros() {
    _crearModalLogros();
    const modal = document.getElementById('modal-logros');
    if (!modal) return;
    _renderTabLogros('logros');

    // Nombre del niño en subtítulo
    const nombre = localStorage.getItem('mk_nombre') || 'Explorador';
    const sub = modal.querySelector('#logros-subtitulo');
    if (sub) sub.textContent = `¡Hola, ${nombre}! Aquí están tus logros`;

    modal.style.opacity = '0';
    modal.style.pointerEvents = 'all';
    requestAnimationFrame(() => requestAnimationFrame(() => modal.style.opacity = '1'));
}

function _cerrarModalLogros() {
    const modal = document.getElementById('modal-logros');
    if (!modal) return;
    modal.style.opacity = '0';
    modal.style.pointerEvents = 'none';
}

// ── Renderizar pestaña ──────────────────────────────────────────────────────
function _renderTabLogros(tab) {
    const cuerpo = document.getElementById('logros-cuerpo');
    if (!cuerpo) return;
    cuerpo.innerHTML = '';
    if (tab === 'logros') _renderLogrosNino(cuerpo);
    else                  _renderReporteMaestra(cuerpo);
}

// ── Pestaña: Logros del niño ────────────────────────────────────────────────
function _renderLogrosNino(contenedor) {
    let totalEst = 0;

    ISLAS_CONFIG.forEach(isla => {
        // Leer progreso de localStorage
        let prog = null;
        try { prog = JSON.parse(localStorage.getItem(isla.local) || 'null'); } catch (_) {}
        const jugado    = prog !== null;
        const estrellas = jugado ? (prog.estrellas || 0) : 0;
        const pct       = jugado ? (prog.porcentaje || 0) : 0;
        const aciertos  = jugado ? (prog.aciertos || 0) : 0;
        const errores   = jugado ? (prog.errores || 0) : 0;
        totalEst += estrellas;

        // Tarjeta de isla
        const card = document.createElement('div');
        card.style.cssText = `
            background:${jugado ? isla.colorLight : '#F8F8F8'};
            border:2px solid ${jugado ? isla.color : '#E8E8E8'};
            border-radius:20px;margin-bottom:14px;padding:16px;
            transition:transform 0.2s;
        `;
        card.addEventListener('mouseenter', () => card.style.transform = 'translateY(-2px)');
        card.addEventListener('mouseleave', () => card.style.transform = 'translateY(0)');

        // Cabecera de la tarjeta
        const header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;gap:12px;margin-bottom:12px;';
        header.innerHTML = `
            <div style="width:48px;height:48px;border-radius:50%;background:${jugado ? isla.color : '#CCC'};display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;">
                ${jugado ? isla.emoji : '🔒'}
            </div>
            <div style="flex:1;">
                <div style="font-family:Nunito,sans-serif;font-weight:900;font-size:15px;color:#3D3A5C;">${isla.nombre}</div>
                <div style="font-family:Nunito,sans-serif;font-size:12px;color:#888;">${jugado ? isla.desc : 'Aún no visitada'}</div>
            </div>
            <div style="display:flex;gap:3px;">
                ${[0,1,2].map(i => `
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                            fill="${i < estrellas ? '#FFD166' : '#DDD'}"
                            stroke="${i < estrellas ? '#C8860A' : '#BBB'}"
                            stroke-width="1.5"/>
                    </svg>`).join('')}
            </div>`;
        card.appendChild(header);

        if (jugado) {
            // Barra de progreso
            const barraWrap = document.createElement('div');
            barraWrap.style.cssText = 'margin-bottom:10px;';
            barraWrap.innerHTML = `
                <div style="display:flex;justify-content:space-between;font-family:Nunito,sans-serif;font-size:11px;color:#666;margin-bottom:4px;">
                    <span>Progreso</span><span style="font-weight:800;color:${isla.color};">${pct}%</span>
                </div>
                <div style="background:#E8E8E8;border-radius:8px;height:10px;overflow:hidden;">
                    <div style="height:100%;width:0%;background:${isla.color};border-radius:8px;transition:width 1s ease;" data-ancho="${pct}%"></div>
                </div>`;
            card.appendChild(barraWrap);

            // Stats
            const stats = document.createElement('div');
            stats.style.cssText = 'display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;';
            stats.innerHTML = `
                <span style="background:rgba(76,175,80,0.15);color:#2E7D32;border-radius:10px;padding:3px 10px;font-family:Nunito,sans-serif;font-size:11px;font-weight:800;">✅ ${aciertos} aciertos</span>
                <span style="background:rgba(244,67,54,0.12);color:#C62828;border-radius:10px;padding:3px 10px;font-family:Nunito,sans-serif;font-size:11px;font-weight:800;">❌ ${errores} errores</span>`;
            card.appendChild(stats);

            // Logros / insignias desbloqueadas
            const insignias = document.createElement('div');
            insignias.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
            isla.logros.forEach(logro => {
                const desbloqueado = estrellas >= logro.est;
                const badge = document.createElement('div');
                badge.className = 'logro-badge';
                badge.title = desbloqueado ? logro.desc : '🔒 Aún no desbloqueado';
                badge.style.cssText = `
                    display:flex;flex-direction:column;align-items:center;gap:3px;
                    background:${desbloqueado ? 'white' : '#F0F0F0'};
                    border:2px solid ${desbloqueado ? isla.color : '#DDD'};
                    border-radius:14px;padding:8px 12px;min-width:72px;
                    opacity:${desbloqueado ? '1' : '0.45'};
                    filter:${desbloqueado ? 'none' : 'grayscale(1)'};
                `;
                badge.innerHTML = `
                    <span style="font-size:22px;">${desbloqueado ? logro.emoji : '🔒'}</span>
                    <span style="font-family:Nunito,sans-serif;font-size:10px;font-weight:800;color:#3D3A5C;text-align:center;line-height:1.2;">${logro.titulo}</span>`;
                insignias.appendChild(badge);
            });
            card.appendChild(insignias);
        } else {
            // No visitada
            const aviso = document.createElement('p');
            aviso.style.cssText = 'font-family:Nunito,sans-serif;font-size:13px;color:#AAA;margin:0;text-align:center;padding:6px 0;';
            aviso.textContent = '¡Visita esta isla para desbloquear tus logros!';
            card.appendChild(aviso);
        }

        contenedor.appendChild(card);
    });

    // Total
    const total = document.createElement('div');
    total.style.cssText = 'text-align:center;padding:12px;font-family:Nunito,sans-serif;';
    total.innerHTML = `
        <div style="display:inline-flex;align-items:center;gap:10px;background:linear-gradient(135deg,#FFD166,#FFA000);border-radius:20px;padding:10px 24px;box-shadow:0 4px 16px rgba(255,160,0,0.3);">
            <span style="font-size:26px;">⭐</span>
            <div style="text-align:left;">
                <div style="font-size:11px;color:#7a4c00;font-weight:700;">Total de estrellas</div>
                <div style="font-size:22px;font-weight:900;color:#3D3A5C;line-height:1;">${totalEst} / 9</div>
            </div>
        </div>`;
    contenedor.appendChild(total);

    // Animar barras
    requestAnimationFrame(() => {
        contenedor.querySelectorAll('[data-ancho]').forEach(b => {
            b.style.width = b.dataset.ancho;
        });
    });
}

// ── Pestaña: Reporte para la Maestra ───────────────────────────────────────
async function _renderReporteMaestra(contenedor) {
    contenedor.innerHTML = `
        <div style="text-align:center;padding:20px;font-family:Nunito,sans-serif;">
            <div style="font-size:32px;margin-bottom:8px;">📊</div>
            <div style="font-weight:800;color:#3D3A5C;font-size:16px;">Cargando reporte...</div>
        </div>`;

    let datos;
    try {
        const r = await fetch('api/reporte.php');
        datos = await r.json();
    } catch (e) {
        contenedor.innerHTML = _htmlReporteSinConexion();
        return;
    }

    const ninos = datos.ninos || [];
    if (!ninos.length) {
        contenedor.innerHTML = `<div style="text-align:center;padding:30px;font-family:Nunito,sans-serif;color:#AAA;">
            <div style="font-size:40px;margin-bottom:10px;">👶</div>
            <div style="font-weight:700;">Aún no hay niños registrados.</div></div>`;
        return;
    }

    contenedor.innerHTML = '';

    // Cabecera del reporte
    const cabecera = document.createElement('div');
    cabecera.style.cssText = 'margin-bottom:14px;';
    cabecera.innerHTML = `
        <p style="font-family:Nunito,sans-serif;font-size:12px;color:#888;margin:0 0 8px;">
            ${ninos.length} niño${ninos.length !== 1 ? 's' : ''} registrado${ninos.length !== 1 ? 's' : ''}
            · Actualizado: ${new Date().toLocaleTimeString('es', {hour:'2-digit',minute:'2-digit'})}
        </p>`;
    contenedor.appendChild(cabecera);

    const AVATARES = { conejo:'🐰',oso:'🐻',gato:'🐱',dinosaurio:'🦕',leon:'🦁',unicornio:'🦄',elefante:'🐘',zorro:'🦊' };

    ninos.forEach(n => {
        const pct   = parseFloat(n.promedio_general) || 0;
        const badge = pct >= 70 ? { bg:'#d4edda', color:'#155724', label:'Excelente' }
                    : pct >= 40 ? { bg:'#fff3cd', color:'#856404', label:'En progreso' }
                    :             { bg:'#f8d7da', color:'#721c24', label:'Necesita apoyo' };
        const fecha = n.ultima_sesion
            ? new Date(n.ultima_sesion).toLocaleDateString('es', {day:'2-digit',month:'short'})
            : '—';

        const card = document.createElement('div');
        card.style.cssText = 'background:white;border-radius:18px;padding:14px;margin-bottom:12px;box-shadow:0 2px 12px rgba(0,0,0,0.08);border:1.5px solid #F0F0F0;';

        // Cabecera niño
        card.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1.5px dashed #F0F0F0;">
                <div style="width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#C5A3FF,#7C3AED);display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0;">
                    ${AVATARES[n.avatar] || '👦'}
                </div>
                <div style="flex:1;">
                    <div style="font-family:Nunito,sans-serif;font-weight:900;font-size:15px;color:#3D3A5C;">${_esc(n.nombre)}</div>
                    <div style="font-family:Nunito,sans-serif;font-size:11px;color:#AAA;">Última sesión: ${fecha}</div>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
                    <span style="background:${badge.bg};color:${badge.color};border-radius:10px;padding:2px 10px;font-family:Nunito,sans-serif;font-size:11px;font-weight:800;">${badge.label}</span>
                    <div style="display:flex;align-items:center;gap:4px;">
                        <span style="font-size:14px;">⭐</span>
                        <span style="font-family:Nunito,sans-serif;font-weight:900;font-size:14px;color:#C8860A;">${n.total_estrellas}/9</span>
                    </div>
                </div>
            </div>`;

        // Fila por isla
        const filasIsla = [
            { key:'vocales', nombre:'Vocales', emoji:'🔤', color:'#FF6B9D' },
            { key:'numeros', nombre:'Números', emoji:'🔢', color:'#5BB5F5' },
            { key:'colores', nombre:'Colores', emoji:'🎨', color:'#7BDF7B' },
        ].map(isla => {
            const est  = parseInt(n[isla.key + '_estrellas'])  || 0;
            const pctI = parseInt(n[isla.key + '_porcentaje']) || 0;
            const ac   = parseInt(n[isla.key + '_aciertos'])   || 0;
            const jugado = pctI > 0;
            return `
                <div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #F8F8F8;">
                    <span style="font-size:16px;width:24px;text-align:center;">${isla.emoji}</span>
                    <div style="flex:1;">
                        <div style="font-family:Nunito,sans-serif;font-size:11px;font-weight:800;color:#3D3A5C;margin-bottom:3px;">${isla.nombre}</div>
                        <div style="background:#EEE;border-radius:6px;height:7px;overflow:hidden;">
                            <div style="height:100%;width:${pctI}%;background:${isla.color};border-radius:6px;"></div>
                        </div>
                    </div>
                    <div style="text-align:right;min-width:60px;">
                        ${jugado
                            ? `<div style="font-family:Nunito,sans-serif;font-size:11px;font-weight:800;color:${isla.color};">${pctI}% · ${ac}✅</div>
                               <div style="display:flex;gap:1px;justify-content:flex-end;">${[0,1,2].map(i=>`<svg viewBox="0 0 24 24" width="12" height="12" fill="none"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="${i<est?'#FFD166':'#DDD'}" stroke="${i<est?'#C8860A':'#CCC'}" stroke-width="1.5"/></svg>`).join('')}</div>`
                            : `<span style="font-family:Nunito,sans-serif;font-size:10px;color:#CCC;">No visitada</span>`}
                    </div>
                </div>`;
        }).join('');

        const filasCont = document.createElement('div');
        filasCont.innerHTML = filasIsla;
        card.appendChild(filasCont);

        contenedor.appendChild(card);
    });
}

function _htmlReporteSinConexion() {
    return `
        <div style="text-align:center;padding:24px;font-family:Nunito,sans-serif;">
            <div style="font-size:40px;margin-bottom:10px;">⚠️</div>
            <div style="font-weight:800;color:#3D3A5C;font-size:15px;margin-bottom:6px;">Sin conexión al servidor</div>
            <div style="color:#888;font-size:13px;">Verifica que el backend PHP esté activo y la BD configurada en <code>config/globales.php</code>.</div>
        </div>`;
}

function _esc(str) {
    return (str || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// ===== MENÚ LATERAL =====
function configurarMenuLateral() {
    const btnMenu = document.getElementById('btn-menu');
    const menu    = document.getElementById('menu-lateral');
    if (!btnMenu || !menu) return;
    btnMenu.addEventListener('click', () => {
        const abierto = !menu.classList.contains('oculto');
        if (abierto) {
            menu.classList.add('oculto');
            btnMenu.setAttribute('aria-expanded', 'false');
        } else {
            menu.classList.remove('oculto');
            btnMenu.setAttribute('aria-expanded', 'true');
            if (window.audio) audio.menuAbrir?.();
        }
        if (window.estadoApp) window.estadoApp.menuAbierto = !abierto;
    });
}

function configurarBotonesNav() {
    document.querySelectorAll('.btn-nav').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.btn-nav').forEach(b => b.classList.remove('activo'));
            btn.classList.add('activo');
            const seccion = btn.dataset.seccion;

            if (seccion === 'progreso') {
                // Cerrar menú y abrir modal de logros
                document.getElementById('menu-lateral')?.classList.add('oculto');
                document.getElementById('btn-menu')?.setAttribute('aria-expanded', 'false');
                _abrirModalLogros();

            } else if (seccion === 'sonido') {
                const app = window.estadoApp;
                if (app) {
                    app.sonidoActivo = !app.sonidoActivo;
                    if (window.audio) audio.activo = app.sonidoActivo;
                    mostrarToast(app.sonidoActivo ? 'Sonido activado 🔊' : 'Sonido desactivado 🔇');
                }
            } else if (seccion === 'mundo') {
                document.getElementById('menu-lateral')?.classList.add('oculto');
            } else {
                mostrarToast(`"${seccion}" — disponible próximamente`);
            }
        });
    });
}

function configurarBarraInferior() {
    document.querySelectorAll('.btn-inferior').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.btn-inferior').forEach(b => b.classList.remove('activo'));
            btn.classList.add('activo');
            const accion = btn.dataset.accion;
            if (accion === 'logros') {
                _abrirModalLogros();
            } else if (accion !== 'mundo') {
                mostrarToast(`"${accion}" estará disponible próximamente`);
            }
        });
    });
}

// ===== PANEL PARENTAL =====
function configurarPanelParental() {
    const btnParental = document.getElementById('btn-parental');
    const modal       = document.getElementById('modal-parental');
    const btnCerrar   = document.getElementById('btn-cerrar-parental');
    if (!btnParental || !modal) return;
    let toques = 0, timer = null;
    btnParental.addEventListener('click', () => {
        toques++;
        clearTimeout(timer);
        if (toques >= 3) { toques = 0; modal.classList.add('visible'); }
        else timer = setTimeout(() => { toques = 0; }, 2000);
    });
    btnCerrar?.addEventListener('click', () => {
        modal.classList.remove('visible');
        const sonido = document.getElementById('toggle-sonido')?.checked ?? true;
        if (window.audio) audio.activo = sonido;
        if (window.estadoApp) window.estadoApp.sonidoActivo = sonido;
        mostrarToast('Configuración guardada');
    });
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('visible'); });
}

// ===== ATAJOS DE TECLADO =====
function configurarAtajosTeclado() {
    document.addEventListener('keydown', e => {
        if (!window.estadoApp?.cargado) return;
        switch (e.key) {
            case 'Escape':
                ocultarEtiquetaIsla();
                _cerrarModalLogros();
                document.getElementById('modal-parental')?.classList.remove('visible');
                break;
            case 'm': case 'M':
                document.getElementById('btn-menu')?.click();
                break;
            case 's': case 'S':
                if (window.estadoApp) {
                    window.estadoApp.sonidoActivo = !window.estadoApp.sonidoActivo;
                    if (window.audio) audio.activo = window.estadoApp.sonidoActivo;
                    mostrarToast(window.estadoApp.sonidoActivo ? 'Sonido ON 🔊' : 'Sonido OFF 🔇');
                }
                break;
        }
    });
}

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    configurarMenuLateral();
    configurarBotonesNav();
    configurarBarraInferior();
    configurarPanelParental();
    configurarAtajosTeclado();
    sincronizarEstrellas();

    // Botón Salir: se agrega cuando la sesión ya está activa (modal oculto)
    const modalPerfil = document.getElementById('modal-perfil');
    if (modalPerfil) {
        const obs = new MutationObserver(() => {
            if (modalPerfil.classList.contains('oculto')) configurarBotonSalir();
        });
        obs.observe(modalPerfil, { attributes: true, attributeFilter: ['class'] });
        if (modalPerfil.classList.contains('oculto')) configurarBotonSalir();
    }
});