<?php
// Cargar configuración global
require_once __DIR__ . '/config/globales.php';
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>Mundo Kínder 3D</title>

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet">

    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js"></script>

    <link rel="stylesheet" href="publico/css/estilos.css">
    <link rel="stylesheet" href="publico/css/pantalla-carga.css">
    <link rel="stylesheet" href="publico/css/modal-perfil.css">
</head>
<body>

    <!-- ===== PANTALLA DE CARGA — Paisaje cartoon 3D ===== -->
    <div id="pantalla-carga">

        <!-- Canvas Three.js: paisaje verde (ocupa todo el fondo) -->
        <canvas id="carga-canvas-3d" style="background:#87CEEB;"></canvas>

        <!-- Título "Mundo Kinder" rebotante letra por letra -->
        <div id="carga-titulo-rebote" aria-label="Mundo Kinder"></div>

        <!-- Panel UI inferior: barra + botón -->
        <div id="carga-ui-panel">

            <!-- Mensaje de estado -->
            <p id="carga-mensaje">¡Preparando tu mundo mágico!</p>

            <!-- Barra de progreso -->
            <div id="carga-barra-wrap">
                <div id="carga-barra-track">
                    <div id="carga-barra-fill"></div>
                </div>
                <div id="carga-porcentaje">0%</div>
            </div>

            <!-- Puntos animados -->
            <div id="carga-puntos">
                <div class="carga-punto"></div>
                <div class="carga-punto"></div>
                <div class="carga-punto"></div>
            </div>

            <!-- Botón de inicio (aparece al 100%) -->
            <button id="carga-btn-inicio" aria-label="¡A jugar!">
                🌿 ¡A jugar!
            </button>

        </div><!-- /#carga-ui-panel -->

        <!-- Crédito -->
        <div id="carga-footer">Mundo Kínder 3D &nbsp;·&nbsp; Aprendizaje Interactivo</div>

    </div>

    <!-- ===== MODAL DE PERFIL — VERSIÓN NIÑOS 4-6 AÑOS ===== -->
    <div id="modal-perfil" class="oculto">

        <!-- Franja superior: mascota + burbuja -->
        <div class="mk-header-franja">
            <div class="mk-mascota-bienvenida" aria-hidden="true">
                <svg viewBox="0 0 80 80" width="72" height="72" fill="none">
                    <ellipse cx="40" cy="50" rx="22" ry="22" fill="#C5A3FF"/>
                    <ellipse cx="18" cy="54" rx="10" ry="6" fill="#A87DE0" transform="rotate(-20 18 54)"/>
                    <ellipse cx="62" cy="54" rx="10" ry="6" fill="#A87DE0" transform="rotate(20 62 54)"/>
                    <ellipse cx="40" cy="56" rx="13" ry="11" fill="#FFE8F5"/>
                    <circle cx="32" cy="44" r="8" fill="white"/>
                    <circle cx="48" cy="44" r="8" fill="white"/>
                    <circle cx="32" cy="44" r="5" fill="#3D3A5C"/>
                    <circle cx="48" cy="44" r="5" fill="#3D3A5C"/>
                    <circle cx="34" cy="42" r="2" fill="white"/>
                    <circle cx="50" cy="42" r="2" fill="white"/>
                    <polygon points="40,49 36,53 44,53" fill="#FFAB76"/>
                    <polygon points="24,28 20,16 30,24" fill="#A87DE0"/>
                    <polygon points="56,28 60,16 50,24" fill="#A87DE0"/>
                    <ellipse cx="40" cy="30" rx="18" ry="16" fill="#C5A3FF"/>
                </svg>
            </div>
            <div class="mk-burbuja" id="mk-burbuja" role="status" aria-live="polite">
                Hola! Soy Luna, tu guía
            </div>
        </div>

        <!-- Tarjeta principal: llena el resto de la pantalla -->
        <div class="mk-tarjeta">

            <!-- PERSONAJE -->
            <p class="mk-seccion-label">Elige tu personaje</p>
            <div id="seleccion-avatar" role="group" aria-label="Selecciona tu personaje">

                <button class="opcion-avatar seleccionado" data-avatar="conejo" aria-label="Conejo" aria-pressed="true">
                    <svg viewBox="0 0 40 40" width="44" height="44" fill="none">
                        <ellipse cx="20" cy="24" rx="10" ry="10" fill="#7C3AED"/>
                        <ellipse cx="15" cy="13" rx="3.5" ry="7" fill="#7C3AED"/>
                        <ellipse cx="25" cy="13" rx="3.5" ry="7" fill="#7C3AED"/>
                        <ellipse cx="15" cy="13" rx="2" ry="5" fill="#EC4899"/>
                        <ellipse cx="25" cy="13" rx="2" ry="5" fill="#EC4899"/>
                        <circle cx="17" cy="25" r="2" fill="#3D3A5C"/>
                        <circle cx="23" cy="25" r="2" fill="#3D3A5C"/>
                        <circle cx="20" cy="29" r="1.5" fill="#EC4899"/>
                    </svg>
                    <span class="avatar-nombre">Conejo</span>
                </button>

                <button class="opcion-avatar" data-avatar="oso" aria-label="Oso" aria-pressed="false">
                    <svg viewBox="0 0 40 40" width="44" height="44" fill="none">
                        <circle cx="20" cy="22" r="12" fill="#FFAB76"/>
                        <circle cx="10" cy="13" r="5" fill="#FFAB76"/>
                        <circle cx="30" cy="13" r="5" fill="#FFAB76"/>
                        <circle cx="10" cy="13" r="3" fill="#E11D48"/>
                        <circle cx="30" cy="13" r="3" fill="#E11D48"/>
                        <circle cx="16" cy="22" r="2" fill="#3D3A5C"/>
                        <circle cx="24" cy="22" r="2" fill="#3D3A5C"/>
                        <ellipse cx="20" cy="27" rx="4" ry="3" fill="#E11D48"/>
                        <circle cx="20" cy="27" r="1.5" fill="#3D3A5C"/>
                    </svg>
                    <span class="avatar-nombre">Oso</span>
                </button>

                <button class="opcion-avatar" data-avatar="gato" aria-label="Gato" aria-pressed="false">
                    <svg viewBox="0 0 40 40" width="44" height="44" fill="none">
                        <ellipse cx="20" cy="24" rx="11" ry="10" fill="#0EA5E9"/>
                        <polygon points="10,16 14,8 16,18" fill="#0EA5E9"/>
                        <polygon points="30,16 26,8 24,18" fill="#0EA5E9"/>
                        <polygon points="11,15 14,9 15,17" fill="#F0ABFC"/>
                        <polygon points="29,15 26,9 25,17" fill="#F0ABFC"/>
                        <circle cx="16" cy="23" r="2" fill="#3D3A5C"/>
                        <circle cx="24" cy="23" r="2" fill="#3D3A5C"/>
                        <ellipse cx="20" cy="28" rx="2" ry="1.5" fill="#EC4899"/>
                    </svg>
                    <span class="avatar-nombre">Gato</span>
                </button>

                <button class="opcion-avatar" data-avatar="dinosaurio" aria-label="Dinosaurio" aria-pressed="false">
                    <svg viewBox="0 0 40 40" width="44" height="44" fill="none">
                        <ellipse cx="20" cy="24" rx="11" ry="10" fill="#059669"/>
                        <polygon points="14,14 17,7 20,14" fill="#059669"/>
                        <polygon points="20,12 23,5 26,12" fill="#059669"/>
                        <circle cx="16" cy="23" r="2" fill="#3D3A5C"/>
                        <circle cx="24" cy="23" r="2" fill="#3D3A5C"/>
                        <ellipse cx="20" cy="28" rx="3" ry="2" fill="#34D399"/>
                        <circle cx="17" cy="27" r="1" fill="white"/>
                        <circle cx="23" cy="27" r="1" fill="white"/>
                    </svg>
                    <span class="avatar-nombre">Dino</span>
                </button>

                <button class="opcion-avatar" data-avatar="leon" aria-label="León" aria-pressed="false">
                    <svg viewBox="0 0 40 40" width="44" height="44" fill="none">
                        <circle cx="20" cy="22" r="10" fill="#F59E0B"/>
                        <circle cx="20" cy="22" r="14" fill="none" stroke="#D97706" stroke-width="4" stroke-dasharray="2 2"/>
                        <circle cx="15" cy="20" r="2" fill="#3D3A5C"/>
                        <circle cx="25" cy="20" r="2" fill="#3D3A5C"/>
                        <ellipse cx="20" cy="26" rx="4" ry="3" fill="#D97706"/>
                        <circle cx="20" cy="25" r="1.5" fill="#3D3A5C"/>
                    </svg>
                    <span class="avatar-nombre">León</span>
                </button>

                <button class="opcion-avatar" data-avatar="unicornio" aria-label="Unicornio" aria-pressed="false">
                    <svg viewBox="0 0 40 40" width="44" height="44" fill="none">
                        <ellipse cx="20" cy="26" rx="12" ry="10" fill="#D946EF"/>
                        <polygon points="20,6 22,18 18,18" fill="#FFD166"/>
                        <ellipse cx="20" cy="18" rx="9" ry="8" fill="#D946EF"/>
                        <circle cx="16" cy="17" r="2" fill="#3D3A5C"/>
                        <circle cx="24" cy="17" r="2" fill="#3D3A5C"/>
                        <ellipse cx="20" cy="22" rx="2" ry="1.5" fill="#F472B6"/>
                        <path d="M13 12 Q16 8 20 10 Q24 8 27 12" stroke="#F472B6" stroke-width="2" fill="none"/>
                    </svg>
                    <span class="avatar-nombre">Unicornio</span>
                </button>

                <button class="opcion-avatar" data-avatar="elefante" aria-label="Elefante" aria-pressed="false">
                    <svg viewBox="0 0 40 40" width="44" height="44" fill="none">
                        <circle cx="20" cy="22" r="12" fill="#64748B"/>
                        <ellipse cx="10" cy="16" rx="5" ry="7" fill="#64748B"/>
                        <ellipse cx="30" cy="16" rx="5" ry="7" fill="#64748B"/>
                        <ellipse cx="20" cy="28" rx="5" ry="3" fill="#475569"/>
                        <ellipse cx="20" cy="30" rx="3" ry="5" fill="#64748B"/>
                        <circle cx="16" cy="21" r="2" fill="#3D3A5C"/>
                        <circle cx="24" cy="21" r="2" fill="#3D3A5C"/>
                    </svg>
                    <span class="avatar-nombre">Elefante</span>
                </button>

                <button class="opcion-avatar" data-avatar="zorro" aria-label="Zorro" aria-pressed="false">
                    <svg viewBox="0 0 40 40" width="44" height="44" fill="none">
                        <ellipse cx="20" cy="26" rx="12" ry="10" fill="#F97316"/>
                        <polygon points="10,18 14,8 18,20" fill="#F97316"/>
                        <polygon points="30,18 26,8 22,20" fill="#F97316"/>
                        <polygon points="11,17 14,9 17,19" fill="white"/>
                        <polygon points="29,17 26,9 23,19" fill="white"/>
                        <circle cx="16" cy="24" r="2" fill="#3D3A5C"/>
                        <circle cx="24" cy="24" r="2" fill="#3D3A5C"/>
                        <ellipse cx="20" cy="29" rx="3" ry="2" fill="white"/>
                        <circle cx="20" cy="28" r="1.5" fill="#3D3A5C"/>
                    </svg>
                    <span class="avatar-nombre">Zorro</span>
                </button>

            </div>

            <!-- NOMBRE -->
            <p class="mk-seccion-label">Mi nombre (opcional)</p>
            <div class="mk-nombre-wrap">
                <div class="mk-nombre-display" id="mk-nombre-display" role="textbox" aria-label="Tu nombre">
                    <span id="mk-nombre-texto"></span>
                    <span class="mk-nombre-cursor" id="mk-cursor"></span>
                </div>
                <p class="mk-nombre-hint">Toca las letras para escribir tu nombre</p>
            </div>

            <!-- TECLADO VISUAL -->
            <div id="mk-teclado" aria-label="Teclado para escribir tu nombre">
                <div class="mk-fila-teclado">
                    <?php foreach(['Q','W','E','R','T','Y','U','I','O','P'] as $l): ?>
                    <button class="mk-tecla" data-letra="<?= $l ?>"><?= $l ?></button>
                    <?php endforeach; ?>
                </div>
                <div class="mk-fila-teclado">
                    <?php foreach(['A','S','D','F','G','H','J','K','L'] as $l): ?>
                    <button class="mk-tecla" data-letra="<?= $l ?>"><?= $l ?></button>
                    <?php endforeach; ?>
                </div>
                <div class="mk-fila-teclado">
                    <?php foreach(['Z','X','C','V','B','N','M'] as $l): ?>
                    <button class="mk-tecla" data-letra="<?= $l ?>"><?= $l ?></button>
                    <?php endforeach; ?>
                    <button class="mk-tecla especial" data-accion="borrar" aria-label="Borrar">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
                            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill="currentColor"/>
                        </svg>
                    </button>
                </div>
                <div class="mk-fila-teclado">
                    <button class="mk-tecla espacio" data-accion="espacio" aria-label="Espacio">Espacio</button>
                </div>
            </div>

            <!-- FILA INFERIOR: sin-nombre + botón A jugar -->
            <div class="mk-fila-accion">
                <button class="mk-sin-nombre-btn" type="button" onclick="mkSinNombre()" aria-label="Continuar sin nombre">
                    Sin nombre
                </button>
                <button id="btn-empezar" aria-label="Comenzar a jugar">
                    ¡A jugar! 🚀
                </button>
            </div>

            <!-- Indicador de voz -->
            <div class="mk-voz-indicador" id="mk-voz-indicador">
                <div class="mk-voz-dot"></div>
                <span>Luna te está hablando...</span>
            </div>

        </div><!-- /.mk-tarjeta -->
    </div><!-- /#modal-perfil -->

    <!-- ===== CANVAS 3D ===== -->
    <canvas id="canvas-3d" aria-label="Mundo Kinder 3D"></canvas>

    <!-- ===== CAPA DE PARTÍCULAS ===== -->
    <div id="capa-particulas" aria-hidden="true"></div>

    <!-- ===== BARRA SUPERIOR (HUD) ===== -->
    <header id="barra-superior" role="banner">
        <div id="avatar-jugador" role="img" aria-label="Avatar del jugador" title="Tu personaje">
            <svg viewBox="0 0 40 40" width="32" height="32" fill="none">
                <ellipse cx="20" cy="24" rx="10" ry="10" fill="#C5A3FF"/>
                <ellipse cx="15" cy="13" rx="3.5" ry="7" fill="#C5A3FF"/>
                <ellipse cx="25" cy="13" rx="3.5" ry="7" fill="#7C3AED"/>
                <ellipse cx="15" cy="13" rx="2" ry="5" fill="#FFB3D9"/>
                <ellipse cx="25" cy="13" rx="2" ry="5" fill="#FFB3D9"/>
                <circle cx="17" cy="25" r="2" fill="#3D3A5C"/>
                <circle cx="23" cy="25" r="2" fill="#3D3A5C"/>
                <circle cx="20" cy="29" r="1.5" fill="#EC4899"/>
            </svg>
        </div>
        <div id="info-jugador">
            <div id="nombre-jugador">Hola, Explorador!</div>
            <div id="nivel-jugador">Nivel 1 - Aprendiz</div>
        </div>
        <div id="contenedor-estrellas" aria-live="polite" aria-label="Estrellas ganadas">
            <svg id="icono-estrella-hud" viewBox="0 0 24 24" fill="none" aria-hidden="true" width="24" height="24">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                      fill="#FFD166" stroke="#C8860A" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span id="conteo-estrellas">0</span>
        </div>
        <button id="btn-parental" aria-label="Configuracion parental" title="Zona de padres">
            <svg viewBox="0 0 24 24" fill="none" width="26" height="26">
                <rect x="5" y="11" width="14" height="10" rx="2" fill="#C5A3FF" stroke="#7B6FA8" stroke-width="1.5"/>
                <path d="M8 11V7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7V11" stroke="#7B6FA8" stroke-width="1.5"/>
                <circle cx="12" cy="16" r="1.5" fill="#7B6FA8"/>
            </svg>
            <div id="badge-parental" aria-hidden="true">P</div>
        </button>
    </header>

    <button id="btn-menu" aria-label="Abrir menu de juegos" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" width="26" height="26">
            <path d="M3 12H21M3 6H21M3 18H21" stroke="#7B6FA8" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
    </button>

    <nav id="menu-lateral" class="oculto" aria-label="Menu de juegos">
        <button class="btn-nav activo" data-seccion="mundo" aria-label="Mundo">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
                <path d="M3 9.5L12 3L21 9.5V20C21 20.5523 20.5523 21 20 21H15V16H9V21H4C3.44772 21 3 20.5523 3 20V9.5Z" fill="#C5A3FF" stroke="#7B6FA8" stroke-width="1.5"/>
            </svg>
            <span>Mundo</span>
        </button>
        <div class="divisor-menu"></div>
        <button class="btn-nav" data-seccion="juegos" aria-label="Juegos">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
                <path d="M4 4H10C11.1046 4 12 4.89543 12 6V20C12 20 11 19 10 19H4V4Z" fill="#A8D8EA" stroke="#5B9BBF" stroke-width="1.5"/>
                <path d="M20 4H14C12.8954 4 12 4.89543 12 6V20C12 20 13 19 14 19H20V4Z" fill="#A8D8EA" stroke="#5B9BBF" stroke-width="1.5"/>
            </svg>
            <span>Juegos</span>
        </button>
        <button class="btn-nav" data-seccion="progreso" aria-label="Mis Logros">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="#FFD166" stroke="#C8860A" stroke-width="1.5"/>
            </svg>
            <span>Logros</span>
        </button>
        <div class="divisor-menu"></div>
        <button class="btn-nav" id="btn-sonido" data-seccion="sonido" aria-label="Sonido">
            <svg id="icono-sonido" viewBox="0 0 24 24" width="26" height="26" fill="none">
                <path d="M11 5L6 9H2V15H6L11 19V5Z" fill="#B5EAD7" stroke="#4DAA8A" stroke-width="1.5"/>
                <path d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53" stroke="#4DAA8A" stroke-width="1.5"/>
            </svg>
            <span>Sonido</span>
        </button>
    </nav>

    <div id="etiqueta-isla" role="dialog" aria-label="Informacion de isla">
        <h3 id="etiqueta-isla-nombre">Isla de las Vocales</h3>
        <p id="etiqueta-isla-desc">Aprende las letras jugando</p>
        <button id="btn-jugar-isla">A jugar!</button>
    </div>


    <div id="modal-parental" role="dialog" aria-modal="true">
        <div id="panel-parental">
            <h2 id="titulo-parental">Zona de Padres</h2>
            <p>Configuracion del modo educativo para tu hijo/a.</p>
            <div class="opcion-parental">
                <div>
                    <label for="toggle-sonido">Sonidos del juego</label>
                    <small>Efectos y retroalimentacion sonora</small>
                </div>
                <label class="toggle">
                    <input type="checkbox" id="toggle-sonido" checked>
                    <span class="toggle-slider"></span>
                </label>
            </div>
            <div class="opcion-parental">
                <div>
                    <label for="toggle-voz">Narracion por voz</label>
                    <small>Luna habla para guiar al nino</small>
                </div>
                <label class="toggle">
                    <input type="checkbox" id="toggle-voz" checked>
                    <span class="toggle-slider"></span>
                </label>
            </div>
            <div class="opcion-parental">
                <div>
                    <label for="toggle-dificultad">Dificultad adaptativa</label>
                    <small>El juego ajusta nivel segun el progreso</small>
                </div>
                <label class="toggle">
                    <input type="checkbox" id="toggle-dificultad" checked>
                    <span class="toggle-slider"></span>
                </label>
            </div>
            <button id="btn-cerrar-parental">Guardar y cerrar</button>
        </div>
    </div>

    <div id="toast" role="status" aria-live="polite"></div>

    <!-- app.js primero: define estado global que usan el resto -->
    <script src="publico/js/pantalla-carga.js"></script>
    <script src="publico/js/app.js"></script>
    <script src="publico/js/audio.js"></script>
    <script src="publico/js/mundo3d.js"></script>
    <script src="publico/js/ui.js"></script>
    <script src="publico/js/login.js"></script>
</body>