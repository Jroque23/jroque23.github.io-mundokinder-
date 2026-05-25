<?php
// Vista del minijuego de Vocales 3D — v3
// Correcciones: panel resultado mejorado, botón "Ir al mundo" sin pantalla de carga
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>Isla de las Vocales - Mundo Kinder</title>
    <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js"></script>
    <link rel="stylesheet" href="../../publico/css/estilos.css">
    <link rel="stylesheet" href="../../publico/css/juego-vocales.css">
    <style>
        /* ── Panel de resultado mejorado ── */
        #panel-resultado {
            position: fixed;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(30, 20, 60, 0.72);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            z-index: 200;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.45s ease;
        }
        #panel-resultado.visible {
            opacity: 1;
            pointer-events: all;
        }
        #panel-resultado.oculto {
            display: none;
        }
        #resultado-contenido {
            background: white;
            border-radius: 28px;
            padding: clamp(24px, 5vw, 44px) clamp(28px, 6vw, 56px);
            text-align: center;
            box-shadow: 0 24px 64px rgba(0,0,0,0.35);
            max-width: 420px;
            width: 90vw;
            animation: entradaPanel 0.5s cubic-bezier(0.34,1.56,0.64,1) both;
        }
        @keyframes entradaPanel {
            from { transform: scale(0.7) translateY(40px); opacity: 0; }
            to   { transform: scale(1)   translateY(0);    opacity: 1; }
        }
        @keyframes eGana {
            from { transform: scale(0) rotate(-20deg); opacity: 0; }
            to   { transform: scale(1) rotate(0deg);   opacity: 1; }
        }
        #titulo-resultado {
            font-size: clamp(22px, 5vw, 34px);
            font-weight: 900;
            color: #3D3A5C;
            margin-bottom: 14px;
        }
        #estrellas-ganadas {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin: 14px 0 10px;
        }
        #mensaje-resultado {
            font-size: clamp(14px, 3vw, 17px);
            color: #666;
            font-weight: 600;
            margin-bottom: 24px;
        }
        #botones-resultado {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        .boton-juego {
            font-family: Nunito, sans-serif;
            font-weight: 800;
            font-size: clamp(15px, 3.5vw, 18px);
            border: none;
            border-radius: 50px;
            padding: 14px 28px;
            cursor: pointer;
            transition: transform 0.15s, box-shadow 0.15s;
            width: 100%;
        }
        .boton-juego:hover  { transform: translateY(-2px); }
        .boton-juego:active { transform: translateY(0); }

        /* Botón principal: Jugar otra vez */
        .boton-juego.primario {
            background: linear-gradient(135deg, #7C3AED, #9F67F5);
            color: white;
            box-shadow: 0 6px 20px rgba(124,58,237,0.40);
        }
        /* Botón secundario: Ir al mundo 3D */
        .boton-juego.mundo {
            background: linear-gradient(135deg, #059669, #34D399);
            color: white;
            box-shadow: 0 6px 20px rgba(5,150,105,0.35);
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
        }
    </style>
</head>
<body class="modo-juego">

    <header id="hud-juego" role="banner">
        <button id="btn-volver-mundo" aria-label="Volver al mundo" title="Volver al mundo">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
                <path d="M15 18L9 12L15 6" stroke="#7B6FA8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        </button>

        <div id="info-ronda">
            <span id="ronda-actual">Ronda 1/10</span>
            <div id="mensaje-vocal" aria-live="polite" aria-label="Vocal que debes encontrar">
                <span style="font-size:16px;color:#7B6FA8;font-weight:700;">Cargando...</span>
            </div>
        </div>

        <div id="marcador-juego">
            <div class="marcador-item" aria-label="Aciertos consecutivos">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                          fill="#FFD166" stroke="#C8860A" stroke-width="1.5"/>
                </svg>
                <span id="contador-aciertos">0</span>
            </div>
            <div id="tiempo-restante" class="marcador-item" style="display:none;" aria-live="polite">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="#FF6B6B" stroke-width="2"/>
                    <path d="M12 6V12L16 14" stroke="#FF6B6B" stroke-width="2" stroke-linecap="round"/>
                </svg>
                <span id="segundos-restantes">30</span>
            </div>
        </div>
    </header>

    <canvas id="canvas-vocales" aria-label="Juego de vocales 3D"></canvas>

    <div id="capa-etiquetas-vocales" aria-hidden="true"></div>
    <div id="capa-particulas-juego" aria-hidden="true"></div>

    <!-- ══════════════════════════════════════════════
         PANEL DE RESULTADO FINAL
         Aparece al terminar las 10 rondas.
         Muestra: título, estrellas, resumen de aciertos
         y dos botones:
           1. "Jugar otra vez"  → reinicia el juego
           2. "Ir al mundo"     → vuelve a index.php
                                  sin pantalla de carga
                                  ni selección de perfil
    ══════════════════════════════════════════════ -->
    <div id="panel-resultado" class="oculto" role="dialog" aria-modal="true" aria-labelledby="titulo-resultado">
        <div id="resultado-contenido">

            <h2 id="titulo-resultado">¡Muy bien!</h2>

            <!-- Estrellas 0–3, generadas por JS -->
            <div id="estrellas-ganadas" aria-label="Estrellas ganadas" role="img"></div>

            <p id="mensaje-resultado">¡Encontraste todas las vocales!</p>

            <div id="botones-resultado">
                <!-- Botón 1: repetir el juego -->
                <button id="btn-repetir" class="boton-juego primario">
                    🔄 Jugar otra vez
                </button>

                <!-- Botón 2: ir al mundo 3D directamente -->
                <button id="btn-ir-mundo" class="boton-juego mundo">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="white" stroke-width="2"/>
                        <path d="M2 12h20M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20" stroke="white" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                    Ir al mundo
                </button>
            </div>

        </div>
    </div>

    <div id="toast-juego" role="status" aria-live="polite"></div>

    <script src="../../publico/js/audio.js"></script>
    <script src="../../publico/js/utilidades/gestorModelos.js"></script>
    <script src="../../publico/js/juegos/vocales_3d.js"></script>
</body>
</html>
