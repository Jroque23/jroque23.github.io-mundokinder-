<?php // Vista: Isla de los Números v1 ?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>Isla de los Números — Mundo Kínder</title>
    <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800;900&family=Nunito:wght@700;800;900&display=swap" rel="stylesheet">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js"></script>
    <!-- GLTFLoader compatible con r134 — necesario para los modelos 3D de frutas -->
    <script src="https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/GLTFLoader.js"></script>
    <link rel="stylesheet" href="../../publico/css/estilos.css">
    <link rel="stylesheet" href="../../publico/css/juego-numeros.css">
</head>
<body>
    <canvas id="canvas-numeros"></canvas>
    <div id="capa-particulas"></div>
    <header id="hud">
        <button id="btn-volver" title="Volver al mundo">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
                <path d="M15 18L9 12L15 6" stroke="#FF6B8A" stroke-width="2.5" stroke-linecap="round"/>
            </svg>
        </button>
        <div id="hud-centro">
            <span id="hud-nivel">Nivel 1 / 10</span>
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
    <div id="panel-contador">
        <span id="contador-label">Seleccionadas:</span>
        <span id="contador-seleccion">0 / 0</span>
    </div>
    <div id="puntos-nivel"></div>
    <div id="toast"></div>
    <div id="panel-fin" class="oculto">
        <div id="fin-caja">
            <h2 id="fin-titulo">¡Experto en números! 🏆</h2>
            <div id="fin-estrellas"></div>
            <p id="fin-msg">¡Completaste los 10 niveles!</p>
            <button id="btn-repetir" class="btn-accion verde">🔄 Jugar otra vez</button>
            <button id="btn-mundo"   class="btn-accion morado">🌍 Ir al mundo</button>
        </div>
    </div>
    <script src="../../publico/js/audio.js"></script>
    <script src="../../publico/js/juegos/numeros_3d.js"></script>
</body>
</html>