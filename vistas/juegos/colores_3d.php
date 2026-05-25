<?php
// Vista: Isla de los Colores v8
// La mezcla de colores ocurre en el espacio 3D (sin panel inferior)
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>Isla de los Colores — Mundo Kínder</title>
    <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@700;800;900&display=swap" rel="stylesheet">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js"></script>
    <link rel="stylesheet" href="../../publico/css/juego-colores.css">
</head>
<body>

    <canvas id="canvas-colores"></canvas>

    <div id="capa-esferas"></div>
    <div id="mezcla-overlay"></div>
    <div id="capa-particulas"></div>

    <header id="hud">
        <button id="btn-volver" title="Volver al mundo">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
                <path d="M15 18L9 12L15 6" stroke="#4CAF50" stroke-width="2.5" stroke-linecap="round"/>
            </svg>
        </button>
        <div id="hud-centro">
            <span id="hud-nivel">Nivel 1 / 6</span>
            <div id="hud-instruccion">¡Preparando la isla!</div>
        </div>
        <div id="hud-estrellas">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="#FFD166" stroke="#C8860A" stroke-width="1.5"/>
            </svg>
            <span id="hud-est-num">0</span>
        </div>
    </header>

    <div id="burbuja">¡Cargando isla!</div>
    <div id="indicador-audio">
        <span class="onda"><b></b><b></b><b></b><b></b></span>
        Escucha...
    </div>

    <div id="puntos-nivel"></div>
    <div id="toast"></div>

    <div id="panel-fin" class="oculto">
        <div id="fin-caja">
            <h2 id="fin-titulo">¡Artista del color! 🏆</h2>
            <div id="fin-estrellas"></div>
            <p id="fin-msg">¡Completaste todos los niveles!</p>
            <button id="btn-repetir" class="btn-accion verde">🔄 Jugar otra vez</button>
            <button id="btn-mundo"   class="btn-accion morado">🌍 Ir al mundo</button>
        </div>
    </div>

    <script src="../../publico/js/audio.js"></script>
    <script src="../../publico/js/juegos/colores_3d.js"></script>
</body>
</html>
