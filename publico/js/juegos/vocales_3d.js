/**
 * vocales_3d.js — Isla de las Vocales
 *
 * CORRECCIONES v3:
 *  - Vocal A: path 2D corregido con dos piernas diagonales que cierran en punta real
 *  - Vocal U: semicírculo invertido con absarc correcto (sin auto-cierre que borraba el arco)
 *  - Al finalizar: se reproduce vocal_felicitaciones.mp3 antes de mostrar panel
 *  - Panel resultado: muestra estrellas ganadas (0–3) + botón "Ir al mundo" → index.php
 *  - Puntaje guardado en backend con aciertos, errores, porcentaje y estrellas
 */

'use strict';

// ===== CONFIGURACIÓN =====
const CONFIG_JUEGO = {
    vocales: ['A', 'E', 'I', 'O', 'U'],
    rondasMaximas: 10,
    aciertosParaEstrella: 3,
    dificultad: {
        facil:   { opciones: 2, giro: false, tiempo: 0,  desdeRonda: 1 },
        medio:   { opciones: 3, giro: true,  tiempo: 25, desdeRonda: 4 },
        dificil: { opciones: 5, giro: true,  tiempo: 15, desdeRonda: 7 },
    },
    colores: {
        A: { principal: 0xFF6B9D, hover: 0xFF8FB5, texto: '#FF6B9D' },
        E: { principal: 0x4ECDC4, hover: 0x7EDDD8, texto: '#26A69A' },
        I: { principal: 0x95D97D, hover: 0xB0E699, texto: '#4CAF50' },
        O: { principal: 0xFFD93D, hover: 0xFFE57F, texto: '#F9A825' },
        U: { principal: 0xAB7DF8, hover: 0xC4A0FA, texto: '#7B1FA2' },
    },
};

// ===== ESTADO =====
const estadoJuego = {
    rondaActual: 0,
    aciertosConsecutivos: 0,
    totalAciertos: 0,
    totalErrores: 0,
    estrellasGanadas: 0,
    vocalObjetivo: null,
    letrasEnEscena: [],
    tiempoRestante: 0,
    temporizador: null,
    juegoActivo: false,
    pausado: false,
    arrastrando: false,
    panelMostrado: false,  // evita mostrar el panel dos veces
};

// ===== THREE.JS =====
let escena, camara, renderer, raycaster, mouse;

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    inicializarEscena();
    configurarControlesOrbita();
    configurarEventos();
    iniciarPartida();
});

function inicializarEscena() {
    const canvas = document.getElementById('canvas-vocales');
    if (!canvas) { console.error('[Vocales] canvas-vocales no encontrado'); return; }

    escena = new THREE.Scene();
    escena.background = new THREE.Color(0x87CEEB);
    escena.fog = new THREE.Fog(0xB8DFF5, 40, 130);

    camara = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 200);
    camara.position.set(0, 4.5, 14);
    camara.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setClearColor(0x87CEEB, 1);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    _configurarIluminacion();
    _crearEntorno();

    raycaster = new THREE.Raycaster();
    raycaster.params.Mesh.threshold = 0.15;
    mouse = new THREE.Vector2();

    window.addEventListener('resize', _onResize);
    _animar();
}

// ===== ILUMINACIÓN =====
function _configurarIluminacion() {
    escena.add(new THREE.AmbientLight(0xFFF8E7, 0.90));
    const sol = new THREE.DirectionalLight(0xFFFFE8, 1.3);
    sol.position.set(20, 30, 10);
    sol.castShadow = true;
    sol.shadow.mapSize.width = sol.shadow.mapSize.height = 2048;
    sol.shadow.camera.left = sol.shadow.camera.bottom = -20;
    sol.shadow.camera.right = sol.shadow.camera.top = 20;
    sol.shadow.camera.far = 80;
    sol.shadow.bias = -0.0005;
    escena.add(sol);
    const fill = new THREE.DirectionalLight(0xC0E8FF, 0.45);
    fill.position.set(-15, 8, -15);
    escena.add(fill);
}

// ===== ENTORNO =====
const _nubesJuego = [], _arbolesJuego = [];
let _cascadaJuego = null, _arcoirisJuego = null;

function _dark(hex, f) {
    return ((Math.round(((hex>>16)&0xFF)*(1-f)))<<16)
         | ((Math.round(((hex>> 8)&0xFF)*(1-f)))<< 8)
         |   Math.round(((hex    )&0xFF)*(1-f));
}

function _crearEntorno() {
    // Sol decorativo
    const solMesh = new THREE.Mesh(new THREE.SphereGeometry(2.2,20,16), new THREE.MeshBasicMaterial({color:0xFFF59D}));
    solMesh.position.set(22,22,-25); escena.add(solMesh);
    for(let i=0;i<8;i++){
        const a=(i/8)*Math.PI*2;
        const r=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.03,3.5,5),new THREE.MeshBasicMaterial({color:0xFFEE58}));
        r.position.set(22+Math.cos(a)*4,22+Math.sin(a)*4,-25); r.rotation.z=a; escena.add(r);
    }
    // Terreno
    const geo=new THREE.PlaneGeometry(100,100,38,38), pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getY(i);pos.setZ(i,Math.sin(x*0.18)*Math.cos(z*0.22)*0.5+Math.sin(x*0.35+1)*Math.sin(z*0.3)*0.25);}
    geo.computeVertexNormals();
    const suelo=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:0x4CAF50}));
    suelo.rotation.x=-Math.PI/2; suelo.position.y=-1.8; suelo.receiveShadow=true; escena.add(suelo);
    // Isla
    const plat=new THREE.Mesh(new THREE.CylinderGeometry(4.5,3.8,1.0,22),new THREE.MeshLambertMaterial({color:0x8D6E63}));
    plat.position.y=-1.3; plat.castShadow=plat.receiveShadow=true; escena.add(plat);
    const hierba=new THREE.Mesh(new THREE.CylinderGeometry(4.65,4.65,0.30,22),new THREE.MeshLambertMaterial({color:0x66BB6A}));
    hierba.position.y=-0.73; escena.add(hierba);
    const borde=new THREE.Mesh(new THREE.TorusGeometry(4.65,0.28,8,24),new THREE.MeshLambertMaterial({color:0xFF6B8A}));
    borde.rotation.x=Math.PI/2; borde.position.y=-0.70; escena.add(borde);
    // Montañas
    [[-18,-15,8,10,0x66BB6A,false],[-6,-18,7,9,0x81C784,false],[6,-18,9,12,0x4CAF50,true],[18,-14,7,9,0x388E3C,false],[-25,-10,6,7,0x43A047,false],[24,-10,6,7,0x388E3C,false]].forEach(([mx,mz,mr,mh,mc,nieve])=>{
        const g=new THREE.Group(),geoM=new THREE.ConeGeometry(mr,mh,13,5),posM=geoM.attributes.position;
        for(let i=0;i<posM.count;i++){if(posM.getY(i)<mh*0.45){posM.setX(i,posM.getX(i)+(Math.random()-0.5)*mr*0.20);posM.setZ(i,posM.getZ(i)+(Math.random()-0.5)*mr*0.20);}}
        geoM.computeVertexNormals(); g.add(new THREE.Mesh(geoM,new THREE.MeshLambertMaterial({color:mc})));
        if(nieve){const sn=new THREE.Mesh(new THREE.ConeGeometry(mr*0.35,mh*0.22,9),new THREE.MeshLambertMaterial({color:0xF5F5F5}));sn.position.y=mh*0.88;g.add(sn);}
        g.position.set(mx,-1.8,mz); escena.add(g);
    });
    // Río
    const matRio=new THREE.MeshPhongMaterial({color:0x29B6F6,specular:0xFFFFFF,shininess:80,transparent:true,opacity:0.78});
    [[10,-8,2,5],[7,-4,1.8,4],[4,0,1.6,4],[1,4,1.5,5]].forEach(([x,z,w,l])=>{
        const m=new THREE.Mesh(new THREE.BoxGeometry(w,0.15,l),matRio); m.position.set(x,-1.72,z); escena.add(m);
    });
    // Cascada
    _cascadaJuego=new THREE.Mesh(new THREE.BoxGeometry(1.3,6,0.35),new THREE.MeshPhongMaterial({color:0x81D4FA,specular:0xFFFFFF,shininess:100,transparent:true,opacity:0.75}));
    _cascadaJuego.position.set(5.2,1.2,-17.5); escena.add(_cascadaJuego);
    // Arcoíris
    _arcoirisJuego=new THREE.Group();
    [0xFF1744,0xFF6D00,0xFFD600,0x00E676,0x2979FF,0xAA00FF].forEach((c,i)=>{
        _arcoirisJuego.add(new THREE.Mesh(new THREE.TorusGeometry(11+i*1.4,0.52,8,50,Math.PI),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.62-i*0.03})));
    });
    _arcoirisJuego.position.set(-4,2,-20); _arcoirisJuego.rotation.set(-0.08,0.22,0); escena.add(_arcoirisJuego);
    // Árboles
    [[-9,2,1.1,0x2E7D32],[9,2,1.0,0x388E3C],[-11,-2,0.9,0x1B5E20],[11,-2,1.1,0x43A047],[-7,8,1.0,0x33691E],[7,8,0.9,0x2E7D32],[-12,6,1.2,0x388E3C],[12,6,1.0,0x1B5E20],[-5,-10,0.9,0x43A047],[5,-10,1.0,0x2E7D32],[0,12,1.1,0x388E3C],[-8,-8,0.85,0x33691E],[8,-8,0.95,0x2E7D32],[-14,0,1.0,0x43A047],[14,0,0.9,0x388E3C]].forEach(([x,z,s,c],idx)=>{
        const g=_crearArbol(c,s); g.position.set(x,-1.8,z); escena.add(g);
        _arbolesJuego.push({grupo:g,sp:0.8+Math.random()*0.6,ph:idx*0.71,amp:0.020+Math.random()*0.015});
    });
    // Flores
    const florCols=[0xFF5252,0xFF9800,0xFFEB3B,0xEC407A,0xAB47BC,0x26C6DA];
    for(let i=0;i<50;i++){
        const fa=Math.random()*Math.PI*2,fd=5+Math.random()*14,fx=Math.cos(fa)*fd,fz=Math.sin(fa)*fd;
        const tallo=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.45,5),new THREE.MeshLambertMaterial({color:0x558B2F}));
        tallo.position.set(fx,-1.55,fz); escena.add(tallo);
        const flor=new THREE.Mesh(new THREE.SphereGeometry(0.12+Math.random()*0.07,6,5),new THREE.MeshLambertMaterial({color:florCols[Math.floor(Math.random()*florCols.length)]}));
        flor.position.set(fx,-1.32,fz); escena.add(flor);
    }
    // Nubes
    const nubeParts=[[0,0,0,1.0],[-1.0,-0.18,0.1,0.78],[0.9,-0.1,-0.1,0.82],[-0.45,0.38,0,0.62],[0.48,0.42,0.1,0.58],[0,0.52,0,0.48],[-0.28,-0.14,0.65,0.52],[0.28,-0.14,-0.55,0.52]];
    const nubeMat=new THREE.MeshLambertMaterial({color:0xFFFFFF});
    [[-12,9,-7,1.0,0.007],[5,10,-4,0.85,0.011],[14,10,-11,1.2,0.006],[-3,11,7,0.9,0.009],[-18,8,3,1.1,0.008],[20,9,2,0.75,0.010],[0,12,-13,1.3,0.005]].forEach(([x,y,z,s,v])=>{
        const g=new THREE.Group();
        nubeParts.forEach(([dx,dy,dz,r])=>{const esf=new THREE.Mesh(new THREE.SphereGeometry(r*s,9,7),nubeMat);esf.position.set(dx*s,dy*s,dz*s);g.add(esf);});
        g.position.set(x,y,z); g.userData.vel=v; escena.add(g); _nubesJuego.push(g);
    });
}

function _crearArbol(color,s){
    const g=new THREE.Group();
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.16*s,0.25*s,1.6*s,8),new THREE.MeshLambertMaterial({color:0x795548}));
    trunk.position.y=0.8*s; trunk.castShadow=true; g.add(trunk);
    [[1.7,1.2,color],[2.5,0.95,_dark(color,0.08)],[3.2,0.7,_dark(color,0.04)]].forEach(([y,r,c])=>{
        const geo=new THREE.SphereGeometry(r*s,10,8),pos=geo.attributes.position;
        for(let i=0;i<pos.count;i++){pos.setX(i,pos.getX(i)+(Math.random()-0.5)*r*s*0.18);pos.setZ(i,pos.getZ(i)+(Math.random()-0.5)*r*s*0.18);}
        geo.computeVertexNormals();
        const esf=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:c}));
        esf.position.y=y*s; esf.castShadow=true; g.add(esf);
    });
    return g;
}

// ===== BUCLE DE ANIMACIÓN =====
function _animar() {
    requestAnimationFrame(_animar);
    const t = Date.now() * 0.001;
    estadoJuego.letrasEnEscena.forEach(({grupo,flotando,yBase,offset})=>{
        if(flotando) grupo.position.y=yBase+Math.sin(t*2.2+offset)*0.14;
        if(grupo.userData.girando) grupo.rotation.y+=grupo.userData.velGiro||0.007;
    });
    _nubesJuego.forEach(n=>{n.position.x+=n.userData.vel;if(n.position.x>25)n.position.x=-25;});
    _arbolesJuego.forEach(a=>{a.grupo.rotation.z=Math.sin(t*a.sp+a.ph)*a.amp;});
    if(_cascadaJuego) _cascadaJuego.material.opacity=0.62+Math.sin(t*3.5)*0.13;
    if(_arcoirisJuego) _arcoirisJuego.children.forEach((c,i)=>{c.material.opacity=0.52+Math.sin(t*0.8+i*0.3)*0.12;});
    renderer.render(escena,camara);
}

// ===== CREACIÓN DE LETRAS 3D =====
function crearLetra3D(vocal) {
    const grupo = new THREE.Group();
    const cfg   = CONFIG_JUEGO.colores[vocal];

    // Bloque base redondeado
    const shapeBloque = new THREE.Shape();
    const bW=0.88, bH=1.0, bR=0.18;
    shapeBloque.moveTo(-bW+bR,-bH); shapeBloque.lineTo(bW-bR,-bH);
    shapeBloque.quadraticCurveTo(bW,-bH,bW,-bH+bR); shapeBloque.lineTo(bW,bH-bR);
    shapeBloque.quadraticCurveTo(bW,bH,bW-bR,bH); shapeBloque.lineTo(-bW+bR,bH);
    shapeBloque.quadraticCurveTo(-bW,bH,-bW,bH-bR); shapeBloque.lineTo(-bW,-bH+bR);
    shapeBloque.quadraticCurveTo(-bW,-bH,-bW+bR,-bH);
    const extBloque=new THREE.ExtrudeGeometry(shapeBloque,{depth:0.55,bevelEnabled:true,bevelThickness:0.10,bevelSize:0.08,bevelSegments:5});
    extBloque.center();
    const meshBloque=new THREE.Mesh(extBloque,new THREE.MeshLambertMaterial({color:cfg.principal}));
    meshBloque.castShadow=meshBloque.receiveShadow=true;
    meshBloque.userData.esVocal=true; meshBloque.userData.vocal=vocal;
    grupo.add(meshBloque);

    // Sombra del bloque
    const extSomb=new THREE.ExtrudeGeometry(shapeBloque,{depth:0.12,bevelEnabled:false});
    extSomb.center();
    const meshSomb=new THREE.Mesh(extSomb,new THREE.MeshLambertMaterial({color:_dark(cfg.principal,0.35),transparent:true,opacity:0.65}));
    meshSomb.position.set(0.10,-0.12,-0.02); grupo.add(meshSomb);

    // Letra blanca extruida
    const formaLetra = _crearFormaVocal(vocal);
    if (formaLetra) {
        const extLetra=new THREE.ExtrudeGeometry(formaLetra,{depth:0.22,bevelEnabled:true,bevelThickness:0.04,bevelSize:0.03,bevelSegments:3});
        extLetra.center();
        const meshLetra=new THREE.Mesh(extLetra,new THREE.MeshLambertMaterial({color:0xFFFFFF}));
        meshLetra.position.set(0,0,0.34); meshLetra.castShadow=true;
        meshLetra.userData.esVocal=true; meshLetra.userData.vocal=vocal;
        grupo.add(meshLetra);
        // Sombra de la letra
        const extLS=new THREE.ExtrudeGeometry(formaLetra,{depth:0.06,bevelEnabled:false});
        extLS.center();
        const meshLS=new THREE.Mesh(extLS,new THREE.MeshLambertMaterial({color:_dark(cfg.principal,0.45),transparent:true,opacity:0.50}));
        meshLS.position.set(0.06,-0.08,0.28); grupo.add(meshLS);
    }

    // Contorno blanco
    const bordeShape=new THREE.Shape();
    const bW2=bW+0.06,bH2=bH+0.06,bR2=bR+0.05;
    bordeShape.moveTo(-bW2+bR2,-bH2); bordeShape.lineTo(bW2-bR2,-bH2);
    bordeShape.quadraticCurveTo(bW2,-bH2,bW2,-bH2+bR2); bordeShape.lineTo(bW2,bH2-bR2);
    bordeShape.quadraticCurveTo(bW2,bH2,bW2-bR2,bH2); bordeShape.lineTo(-bW2+bR2,bH2);
    bordeShape.quadraticCurveTo(-bW2,bH2,-bW2,bH2-bR2); bordeShape.lineTo(-bW2,-bH2+bR2);
    bordeShape.quadraticCurveTo(-bW2,-bH2,-bW2+bR2,-bH2);
    const extBorde=new THREE.ExtrudeGeometry(bordeShape,{depth:0.08,bevelEnabled:false});
    extBorde.center();
    const meshBorde=new THREE.Mesh(extBorde,new THREE.MeshLambertMaterial({color:0xFFFFFF,transparent:true,opacity:0.85}));
    meshBorde.position.z=-0.31; grupo.add(meshBorde);

    // Hitbox invisible
    const hitbox=new THREE.Mesh(new THREE.BoxGeometry(2.0,2.4,1.0),new THREE.MeshBasicMaterial({visible:false}));
    hitbox.userData.esVocal=true; hitbox.userData.vocal=vocal; grupo.add(hitbox);

    // Peana
    const peana=new THREE.Mesh(new THREE.CylinderGeometry(0.60,0.68,0.28,24),new THREE.MeshLambertMaterial({color:_dark(cfg.principal,0.22)}));
    peana.position.y=-1.22; peana.castShadow=peana.receiveShadow=true; grupo.add(peana);
    const anillo=new THREE.Mesh(new THREE.TorusGeometry(0.62,0.055,8,22),new THREE.MeshLambertMaterial({color:0xFFD166}));
    anillo.rotation.x=Math.PI/2; anillo.position.y=-1.08; grupo.add(anillo);

    grupo.userData.esVocal=true; grupo.userData.vocal=vocal;
    return grupo;
}

/**
 * _crearFormaVocal — Paths 2D corregidos.
 *
 * A: outline completo de letra A mayúscula.
 *    Dos piernas que convergen en la punta superior. Travesaño en el tercio inferior.
 *    El path está construido a mano para garantizar que el winding sea correcto
 *    y Three.js ExtrudeGeometry lo rellene sin agujeros.
 *
 * U: dos pilares verticales unidos por un semicírculo en la base.
 *    El absarc usa el sentido correcto para que el semicírculo quede en la parte
 *    inferior (curva hacia abajo = forma de U) y no se auto-cierre.
 */
function _crearFormaVocal(vocal) {
    switch (vocal) {

        // ── A ─────────────────────────────────────────────────────────────────
        case 'A': {
            const s = new THREE.Shape();
            const tw = 0.105; // grosor del trazo

            // Construimos el outline externo de la A como un solo polígono cerrado.
            // La A tiene la punta en (0, 0.55) y las bases en (-0.42, -0.55) y (0.42, -0.55).
            // El travesaño está a la altura y = -0.10 (tercio inferior).

            // Empezamos en la punta y bajamos por la pierna derecha exterior
            s.moveTo(0,  0.55);
            s.lineTo( 0.42, -0.55);     // base derecha exterior

            // Subimos por el interior de la pierna derecha
            s.lineTo( 0.42 - tw * 1.05, -0.55); // base derecha interior
            // Diagonal interior derecha hasta el travesaño
            s.lineTo( 0.195, -0.10 + tw * 0.45);

            // Travesaño (de derecha a izquierda)
            s.lineTo( 0.195, -0.10 - tw * 0.55);
            s.lineTo(-0.195, -0.10 - tw * 0.55);
            s.lineTo(-0.195, -0.10 + tw * 0.45);

            // Diagonal interior izquierda desde el travesaño hasta la base
            s.lineTo(-0.42 + tw * 1.05, -0.55); // base izquierda interior
            s.lineTo(-0.42, -0.55);              // base izquierda exterior

            // Subimos por la pierna izquierda exterior de vuelta a la punta
            s.closePath(); // cierra hasta (0, 0.55)

            return s;
        }

        // ── E ─────────────────────────────────────────────────────────────────
        case 'E': {
            const s=new THREE.Shape(), t=0.115;
            s.moveTo(-0.38,-0.55); s.lineTo(-0.38,0.55); s.lineTo(0.38,0.55);
            s.lineTo(0.38,0.55-t); s.lineTo(-0.38+t,0.55-t); s.lineTo(-0.38+t,t*0.6);
            s.lineTo(0.26,t*0.6); s.lineTo(0.26,-t*0.6); s.lineTo(-0.38+t,-t*0.6);
            s.lineTo(-0.38+t,-0.55+t); s.lineTo(0.38,-0.55+t); s.lineTo(0.38,-0.55);
            s.closePath(); return s;
        }

        // ── I ─────────────────────────────────────────────────────────────────
        case 'I': {
            const s=new THREE.Shape(), tw=0.12;
            s.moveTo(-0.36,0.55); s.lineTo(0.36,0.55); s.lineTo(0.36,0.55-tw);
            s.lineTo(tw,0.55-tw); s.lineTo(tw,-0.55+tw); s.lineTo(0.36,-0.55+tw);
            s.lineTo(0.36,-0.55); s.lineTo(-0.36,-0.55); s.lineTo(-0.36,-0.55+tw);
            s.lineTo(-tw,-0.55+tw); s.lineTo(-tw,0.55-tw); s.lineTo(-0.36,0.55-tw);
            s.closePath(); return s;
        }

        // ── O ─────────────────────────────────────────────────────────────────
        case 'O': {
            const outer=new THREE.Shape();
            outer.absellipse(0,0,0.42,0.55,0,Math.PI*2,false,0);
            const inner=new THREE.Path();
            inner.absellipse(0,0,0.24,0.36,0,Math.PI*2,true,0);
            outer.holes.push(inner);
            return outer;
        }

        // ── U ─────────────────────────────────────────────────────────────────
        case 'U': {
            // Estrategia: trazamos el contorno completo de la U como un solo shape.
            // Empezamos en la esquina superior-izquierda exterior y recorremos
            // en sentido anti-horario (CCW en coords de pantalla Three.js = horario visual).
            //
            //  extR  = radio exterior del semicírculo = ancho medio del pilar exterior
            //  intR  = radio interior = extR - grosor_trazo
            //  arcCY = coordenada Y del centro del semicírculo (donde el pilar termina)

            const s    = new THREE.Shape();
            const tw   = 0.115;   // grosor del trazo
            const extR = 0.38;    // radio exterior
            const intR = extR - tw; // radio interior
            const topY = 0.55;    // tope de los pilares
            const arcCY= -0.18;   // centro Y del arco (los pilares llegan hasta aquí)

            // ── Exterior (borde exterior de la U) ──────────────────────────
            // Esquina sup-izquierda → baja por el pilar izq. exterior
            s.moveTo(-extR, topY);
            s.lineTo(-extR, arcCY);
            // Semicírculo exterior de izquierda (PI) a derecha (0), sentido horario (false)
            s.absarc(0, arcCY, extR, Math.PI, 0, false);
            // Sube por el pilar derecho exterior
            s.lineTo(extR, topY);

            // ── Retorno por el interior (borde interior de la U) ───────────
            // Baja por el interior del pilar derecho
            s.lineTo(intR, topY);
            s.lineTo(intR, arcCY);
            // Semicírculo interior de derecha (0) a izquierda (PI), sentido anti-horario (true)
            s.absarc(0, arcCY, intR, 0, Math.PI, true);
            // Sube por el interior del pilar izquierdo
            s.lineTo(-intR, topY);

            // Cierra el rectángulo superior izquierdo (vuelve al punto de inicio)
            s.closePath();
            return s;
        }

        default: return null;
    }
}

// ===== LIMPIAR LETRAS =====
function limpiarLetras() {
    estadoJuego.letrasEnEscena.forEach(({grupo})=>{
        escena.remove(grupo);
        grupo.traverse(obj=>{
            if(obj.geometry) obj.geometry.dispose();
            if(obj.material){
                if(Array.isArray(obj.material)) obj.material.forEach(m=>m.dispose());
                else obj.material.dispose();
            }
        });
    });
    estadoJuego.letrasEnEscena=[];
    const capEt=document.getElementById('capa-etiquetas-vocales');
    if(capEt) capEt.innerHTML='';
}

// ===== COLOCAR LETRAS =====
function colocarLetrasEnEscena(opciones, usarGiro) {
    const cantidad=opciones.length;
    const radio=Math.min(3.8,1.8+cantidad*0.55);
    const yBase=0.6;
    opciones.forEach((vocal,idx)=>{
        const angulo=(idx/cantidad)*Math.PI*2-Math.PI/2;
        const grupo=crearLetra3D(vocal);
        grupo.position.set(Math.cos(angulo)*radio, yBase, Math.sin(angulo)*radio*0.72);
        grupo.lookAt(0,yBase,20);
        grupo.userData.girando=usarGiro;
        grupo.userData.velGiro=0.006+Math.random()*0.01;
        escena.add(grupo);
        estadoJuego.letrasEnEscena.push({grupo,vocal,yBase,flotando:true,offset:idx*1.4});
    });
    _crearCapaEtiquetasHTML();
}

function _crearCapaEtiquetasHTML() {
    let capa=document.getElementById('capa-etiquetas-vocales');
    if(!capa){
        capa=document.createElement('div'); capa.id='capa-etiquetas-vocales';
        capa.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:50;overflow:hidden;';
        document.body.appendChild(capa);
    }
    capa.innerHTML='';
    estadoJuego.letrasEnEscena.forEach(({grupo,vocal})=>{
        const et=document.createElement('div');
        et.className='etiqueta-vocal-3d'; et.dataset.vocal=vocal; et.textContent=vocal;
        const cfg=CONFIG_JUEGO.colores[vocal];
        et.style.cssText=['position:absolute','transform:translate(-50%,-50%)',`color:${cfg.texto}`,'font-family:Nunito,sans-serif','font-size:clamp(28px,6vw,52px)','font-weight:900','text-shadow:0 0 12px rgba(255,255,255,0.9),0 3px 0 rgba(0,0,0,0.15)','-webkit-text-stroke:2px white','pointer-events:none','will-change:transform,left,top'].join(';');
        capa.appendChild(et);
        grupo.userData.etiquetaEl=et;
    });
    _actualizarEtiquetasLoop();
}

function _actualizarEtiquetasLoop() {
    function tick(){
        estadoJuego.letrasEnEscena.forEach(({grupo})=>{
            const et=grupo.userData.etiquetaEl;
            if(!et||!camara) return;
            const pos=new THREE.Vector3();
            grupo.getWorldPosition(pos); pos.project(camara);
            if(pos.z>1){et.style.opacity='0';return;}
            et.style.opacity='1';
            et.style.left=((pos.x*0.5+0.5)*window.innerWidth)+'px';
            et.style.top=((-pos.y*0.5+0.5)*window.innerHeight-70)+'px';
        });
        if(estadoJuego.juegoActivo) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

// ===== CONTROLES DE ÓRBITA =====
function configurarControlesOrbita() {
    const canvas=document.getElementById('canvas-vocales');
    let arrastrando=false,ultX=0,ultY=0,theta=0,phi=0.42,distancia=10;
    const distMin=5,distMax=16;
    const actualizar=()=>{
        camara.position.set(distancia*Math.sin(phi)*Math.sin(theta), Math.max(1.2,distancia*Math.cos(phi)+1), distancia*Math.sin(phi)*Math.cos(theta));
        camara.lookAt(0,0,0);
    };
    canvas.addEventListener('mousedown',e=>{if(e.button===0){arrastrando=true;ultX=e.clientX;ultY=e.clientY;estadoJuego.arrastrando=false;}});
    window.addEventListener('mousemove',e=>{if(!arrastrando)return;const dx=e.clientX-ultX,dy=e.clientY-ultY;if(Math.abs(dx)>3||Math.abs(dy)>3)estadoJuego.arrastrando=true;theta-=dx*0.005;phi=Math.max(0.12,Math.min(1.25,phi-dy*0.005));ultX=e.clientX;ultY=e.clientY;actualizar();});
    window.addEventListener('mouseup',()=>{arrastrando=false;setTimeout(()=>estadoJuego.arrastrando=false,80);});
    canvas.addEventListener('touchstart',e=>{if(e.touches.length===1){arrastrando=true;ultX=e.touches[0].clientX;ultY=e.touches[0].clientY;estadoJuego.arrastrando=false;}},{passive:true});
    canvas.addEventListener('touchmove',e=>{if(!arrastrando||e.touches.length!==1)return;const dx=e.touches[0].clientX-ultX,dy=e.touches[0].clientY-ultY;if(Math.abs(dx)>5||Math.abs(dy)>5)estadoJuego.arrastrando=true;theta-=dx*0.005;phi=Math.max(0.12,Math.min(1.25,phi-dy*0.005));ultX=e.touches[0].clientX;ultY=e.touches[0].clientY;actualizar();},{passive:true});
    canvas.addEventListener('touchend',()=>{arrastrando=false;setTimeout(()=>estadoJuego.arrastrando=false,80);});
    canvas.addEventListener('wheel',e=>{e.preventDefault();distancia=Math.max(distMin,Math.min(distMax,distancia+e.deltaY*0.012));actualizar();},{passive:false});
    actualizar();
}

function _onResize(){
    camara.aspect=window.innerWidth/window.innerHeight;
    camara.updateProjectionMatrix();
    renderer.setSize(window.innerWidth,window.innerHeight);
}

// ===== EVENTOS =====
function configurarEventos() {
    const canvas=document.getElementById('canvas-vocales');
    canvas.addEventListener('click',e=>{if(!estadoJuego.arrastrando)detectarClic(e);});
    canvas.addEventListener('touchend',e=>{if(!estadoJuego.arrastrando&&e.changedTouches.length>0)detectarClic({clientX:e.changedTouches[0].clientX,clientY:e.changedTouches[0].clientY});});
    // Botón atrás del HUD (durante el juego)
    document.getElementById('btn-volver-mundo')?.addEventListener('click', _irAlMundo);
    document.getElementById('btn-repetir')?.addEventListener('click',()=>{
        const panel=document.getElementById('panel-resultado');
        panel.classList.remove('visible');
        setTimeout(()=>panel.classList.add('oculto'),400);
        estadoJuego.panelMostrado=false;
        reiniciarPartida();
    });
    // Botón "Ir al mundo" del panel de resultado final
    document.getElementById('btn-ir-mundo')?.addEventListener('click', _irAlMundo);
    document.getElementById('btn-volver')?.addEventListener('click', _irAlMundo);
}

/**
 * _irAlMundo — Lleva al niño de vuelta a index.php.
 * pantalla-carga.js detecta la sesión en localStorage y salta
 * directamente al mundo 3D sin mostrar pantalla de carga ni modal de perfil.
 */
function _irAlMundo() {
    window.location.href = '../../index.php';
}

// ===== DETECCIÓN DE CLIC =====
function detectarClic(evt) {
    if(!estadoJuego.juegoActivo||estadoJuego.pausado) return;
    mouse.x=(evt.clientX/window.innerWidth)*2-1;
    mouse.y=-(evt.clientY/window.innerHeight)*2+1;
    raycaster.setFromCamera(mouse,camara);
    const candidatos=[];
    escena.traverse(obj=>{if(obj.isMesh&&obj.userData.esVocal)candidatos.push(obj);});
    if(!candidatos.length) return;
    const hits=raycaster.intersectObjects(candidatos,false);
    if(hits.length>0){
        let obj=hits[0].object;
        while(obj&&!obj.userData.vocal) obj=obj.parent;
        if(obj?.userData.vocal){
            const vocal=obj.userData.vocal;
            const entrada=estadoJuego.letrasEnEscena.find(e=>e.vocal===vocal);
            verificarRespuesta(vocal,entrada?.grupo||obj,evt);
        }
    }
}

// ===== RESPUESTA =====
function verificarRespuesta(vocal,grupo,evt){
    if(vocal===estadoJuego.vocalObjetivo) manejarAcierto(vocal,grupo,evt);
    else manejarError(vocal,grupo);
}

function manejarAcierto(vocal,grupo,evt){
    estadoJuego.aciertosConsecutivos++;
    estadoJuego.totalAciertos++;
    grupo.scale.set(1.4,1.4,1.4);
    setTimeout(()=>grupo.scale.set(1,1,1),350);
    grupo.traverse(obj=>{
        if(obj.isMesh&&obj.material?.color){
            const orig=obj.material.color.getHex();
            obj.material.color.setHex(0xFFD166);
            setTimeout(()=>obj.material.color.setHex(orig),400);
        }
    });
    efectoParticulas(evt.clientX,evt.clientY,CONFIG_JUEGO.colores[vocal].texto);
    efectoEstrellaFlotante(evt.clientX,evt.clientY);
    cancelarPistaTimer();
    actualizarHUD();
    mostrarToast('¡Muy bien!');
    estadoJuego.pausado = true;  // bloquear nuevos clics mientras suena el audio

    const _ganoEstrella = estadoJuego.aciertosConsecutivos >= CONFIG_JUEGO.aciertosParaEstrella;
    if (_ganoEstrella) {
        estadoJuego.estrellasGanadas = Math.min(3, estadoJuego.estrellasGanadas + 1);
        estadoJuego.aciertosConsecutivos = 0;
    }

    // Esperar a que vocal_correcto_X termine ANTES de pasar a la siguiente ronda
    reproducirAudioVocal('vocal_correcto_' + vocal + '.mp3', () => {
        if (_ganoEstrella) {
            // Si ganó estrella: reproducir vocal_estrella y luego siguiente ronda
            efectoParticulas(window.innerWidth / 2, 80, '#FFD166', 30);
            reproducirAudioVocal('vocal_estrella.mp3', () => {
                estadoJuego.pausado = false;
                siguienteRonda();
            });
        } else {
            // Sin estrella: pasar directamente a la siguiente ronda
            estadoJuego.pausado = false;
            siguienteRonda();
        }
    });
}

function manejarError(vocal, grupo) {
    estadoJuego.aciertosConsecutivos = 0;
    estadoJuego.totalErrores++;

    // Sacudida visual de la letra incorrecta
    const posOrig = grupo.position.x; let i = 0;
    const sacudir = setInterval(() => {
        grupo.position.x = posOrig + Math.sin(i * 3.5) * 0.18;
        i++;
        if (i > 10) { clearInterval(sacudir); grupo.position.x = posOrig; }
    }, 30);

    cancelarPistaTimer();
    actualizarHUD();

    // Bloquear clics mientras suena el audio de error
    estadoJuego.pausado = true;

    // Al terminar el error: desbloquear y reiniciar timer de pista (4 s)
    reproducirAudioVocal('vocal_error_' + estadoJuego.vocalObjetivo + '.mp3', () => {
        estadoJuego.pausado = false;
        iniciarPistaTimer(estadoJuego.vocalObjetivo);
    });
}

// ===== RONDAS =====
function iniciarPartida(){
    estadoJuego.rondaActual=0; estadoJuego.aciertosConsecutivos=0;
    estadoJuego.totalAciertos=0; estadoJuego.totalErrores=0;
    estadoJuego.estrellasGanadas=0; estadoJuego.juegoActivo=true;
    estadoJuego.pausado=false; estadoJuego.panelMostrado=false;
    limpiarLetras(); actualizarHUD(); siguienteRonda();
}

function reiniciarPartida(){
    estadoJuego.juegoActivo=false;
    if(estadoJuego.temporizador) clearInterval(estadoJuego.temporizador);
    limpiarLetras(); setTimeout(iniciarPartida,200);
}

function siguienteRonda(){
    if(estadoJuego.rondaActual>=CONFIG_JUEGO.rondasMaximas){finalizarPartida();return;}
    estadoJuego.rondaActual++;
    limpiarLetras();
    const dif=_dificultadActual();
    estadoJuego.vocalObjetivo=CONFIG_JUEGO.vocales[Math.floor(Math.random()*CONFIG_JUEGO.vocales.length)];
    colocarLetrasEnEscena(_generarOpciones(estadoJuego.vocalObjetivo,dif.opciones),dif.giro);
    mostrarVocalObjetivo(estadoJuego.vocalObjetivo);
    // Reproducir "busca la vocal X" y, al terminar, arrancar el timer de pista (4 s)
    // Así los 4 s cuentan desde que el niño ya escuchó la instrucción completa
    reproducirAudioVocal('vocal_busca_'+estadoJuego.vocalObjetivo+'.mp3', ()=>{
        iniciarPistaTimer(estadoJuego.vocalObjetivo);
    });
    if(dif.tiempo>0) iniciarTemporizador(dif.tiempo);
    actualizarHUD();
}

function _dificultadActual(){
    const r=estadoJuego.rondaActual;
    if(r>=CONFIG_JUEGO.dificultad.dificil.desdeRonda) return CONFIG_JUEGO.dificultad.dificil;
    if(r>=CONFIG_JUEGO.dificultad.medio.desdeRonda)   return CONFIG_JUEGO.dificultad.medio;
    return CONFIG_JUEGO.dificultad.facil;
}

function _generarOpciones(objetivo,cantidad){
    const lista=[objetivo],resto=CONFIG_JUEGO.vocales.filter(v=>v!==objetivo);
    while(lista.length<Math.min(cantidad,CONFIG_JUEGO.vocales.length)){
        const i=Math.floor(Math.random()*resto.length); lista.push(resto.splice(i,1)[0]);
    }
    return lista.sort(()=>Math.random()-0.5);
}

// ===== VOCAL OBJETIVO =====
function mostrarVocalObjetivo(vocal){
    const el=document.getElementById('mensaje-vocal'); if(!el)return;
    const cfg=CONFIG_JUEGO.colores[vocal];
    el.innerHTML=`<span style="font-size:clamp(24px,5vw,36px);font-weight:900;color:${cfg.texto};display:inline-flex;align-items:center;gap:10px;background:white;border-radius:16px;padding:7px 22px;box-shadow:0 4px 16px rgba(61,58,92,0.12);border:3px solid ${cfg.texto};animation:mkPulso 1.5s ease-in-out infinite;">Busca la vocal:<strong style="font-size:1.4em;letter-spacing:2px;">${vocal}</strong></span><style>@keyframes mkPulso{0%,100%{transform:scale(1);}50%{transform:scale(1.06);}}</style>`;
    el.style.display='block'; el.style.textAlign='center';
}

// ===== AUDIO =====
const AUDIO_VOCALES_BASE='../../publico/audio/vocales/';
let _audioVocalEl=null, _timerId_pista=null;

/**
 * reproducirAudioVocal — reproduce un archivo de audio de las vocales.
 * Cancela cualquier audio en curso antes de arrancar el nuevo.
 * @param {string} archivo  nombre del .mp3 (sin ruta)
 * @param {Function} [cb]   callback ejecutado cuando el audio TERMINA
 */
function reproducirAudioVocal(archivo, cb){
    if(!_audioVocalEl){ _audioVocalEl=new Audio(); _audioVocalEl.volume=1.0; }
    // Detener lo que esté sonando
    _audioVocalEl.pause();
    _audioVocalEl.onended = null;
    _audioVocalEl.onerror = null;
    try { _audioVocalEl.currentTime=0; } catch(_){}

    _audioVocalEl.src = AUDIO_VOCALES_BASE + archivo;
    _audioVocalEl.onended = ()=>{ if(cb) cb(); };
    _audioVocalEl.onerror = ()=>{ if(cb) cb(); };
    _audioVocalEl.play().catch(()=>{ if(cb) cb(); });
}

/**
 * iniciarPistaTimer — arranca el temporizador de pista (4 s).
 * Se llama DESPUÉS de que terminó vocal_busca_X, así los 4 s
 * cuentan desde que el niño ya sabe qué buscar.
 */
function iniciarPistaTimer(vocal){
    cancelarPistaTimer();
    _timerId_pista=setTimeout(()=>{
        reproducirAudioVocal('vocal_pista_'+vocal+'.mp3');
    }, 4000);
}
function cancelarPistaTimer(){
    if(_timerId_pista){ clearTimeout(_timerId_pista); _timerId_pista=null; }
}
function pronunciar(){}

// ===== TEMPORIZADOR =====
function iniciarTemporizador(segundos){
    if(estadoJuego.temporizador) clearInterval(estadoJuego.temporizador);
    estadoJuego.tiempoRestante=segundos;
    const barraEl=document.getElementById('tiempo-restante'),segsEl=document.getElementById('segundos-restantes');
    if(barraEl) barraEl.style.display='flex';
    if(segsEl){segsEl.textContent=segundos; segsEl.style.color='#C8860A';}
    estadoJuego.temporizador=setInterval(()=>{
        estadoJuego.tiempoRestante--;
        if(segsEl){segsEl.textContent=estadoJuego.tiempoRestante; if(estadoJuego.tiempoRestante<=5)segsEl.style.color='#FF4444';}
        if(estadoJuego.tiempoRestante<=0){
            clearInterval(estadoJuego.temporizador); cancelarPistaTimer();
            estadoJuego.aciertosConsecutivos=0; estadoJuego.totalErrores++;
            mostrarToast('¡Se acabó el tiempo!');
            reproducirAudioVocal('vocal_tiempo_agotado.mp3');
            if(window.audio) window.audio.error?.();
            actualizarHUD(); estadoJuego.pausado=true;
            setTimeout(()=>{estadoJuego.pausado=false;siguienteRonda();},1500);
        }
    },1000);
}

// ===== EFECTOS =====
function efectoParticulas(cx,cy,colorBase,cantidad=18){
    const capa=document.getElementById('capa-particulas-juego'); if(!capa)return;
    const cols=[colorBase,'#FFD166','#FFFFFF','#FFAB76','#C5A3FF'];
    for(let i=0;i<cantidad;i++){
        const p=document.createElement('div'); p.className='particula-juego';
        const tam=5+Math.random()*13,ang=Math.random()*360,rad=24+Math.random()*75;
        const dx=Math.cos(ang*Math.PI/180)*rad,dy=Math.sin(ang*Math.PI/180)*rad,dur=0.55+Math.random()*0.5;
        p.style.cssText=`width:${tam}px;height:${tam}px;left:${cx}px;top:${cy}px;background:${cols[Math.floor(Math.random()*cols.length)]};animation-duration:${dur}s;animation-delay:${Math.random()*0.1}s;transform:translate(${dx}px,${dy}px);border-radius:50%;`;
        capa.appendChild(p); setTimeout(()=>p.remove(),(dur+0.25)*1000);
    }
}

function efectoEstrellaFlotante(cx,cy){
    const capa=document.getElementById('capa-particulas-juego'); if(!capa)return;
    const el=document.createElement('div'); el.className='estrella-flotante'; el.textContent='⭐';
    el.style.cssText=`left:${cx-16}px;top:${cy-38}px;position:absolute;font-size:32px;animation:flotarEstrella 1.3s ease-out forwards;pointer-events:none;`;
    if(!document.getElementById('estilo-estrellaflotante')){
        const st=document.createElement('style'); st.id='estilo-estrellaflotante';
        st.textContent='@keyframes flotarEstrella{0%{opacity:1;transform:translateY(0) scale(1);}100%{opacity:0;transform:translateY(-80px) scale(1.5);}}';
        document.head.appendChild(st);
    }
    capa.appendChild(el); setTimeout(()=>el.remove(),1400);
}

// ===== HUD =====
function actualizarHUD(){
    const rEl=document.getElementById('ronda-actual'),aEl=document.getElementById('contador-aciertos');
    if(rEl) rEl.textContent=`Ronda ${estadoJuego.rondaActual}/${CONFIG_JUEGO.rondasMaximas}`;
    if(aEl) aEl.textContent=estadoJuego.aciertosConsecutivos;
}

let _toastTimer=null;
function mostrarToast(msg,dur=2200){
    const el=document.getElementById('toast-juego'); if(!el)return;
    el.textContent=msg; el.classList.add('visible');
    clearTimeout(_toastTimer); _toastTimer=setTimeout(()=>el.classList.remove('visible'),dur);
}

// ===== FINALIZACIÓN =====
/**
 * finalizarPartida — Flujo al terminar las 10 rondas:
 *
 *  1. Detiene el juego y guarda el progreso en el backend.
 *  2. Lanza confeti de celebración.
 *  3. Reproduce vocal_felicitaciones.mp3.
 *     → Al terminar el audio muestra el panel de resultado.
 *     → Si el audio no existe o tarda >3 s, el fallback muestra el panel de todas formas.
 *
 * Panel de resultado contiene:
 *  - Título según rendimiento (Excelente / Muy bien / Sigue practicando)
 *  - 3 estrellas SVG animadas (iluminadas según estrellasGanadas)
 *  - Resumen: "Encontraste X de 10 vocales"
 *  - Botón "Jugar otra vez"
 *  - Botón "Ir al mundo" → redirige a index.php (mundo con las 3 islas)
 */
function finalizarPartida(){
    if(estadoJuego.panelMostrado) return;
    estadoJuego.juegoActivo=false;
    if(estadoJuego.temporizador) clearInterval(estadoJuego.temporizador);
    cancelarPistaTimer();

    // Guardar progreso para evaluación del niño
    guardarProgreso(estadoJuego.estrellasGanadas);

    // Confeti de celebración
    for(let i=0;i<10;i++){
        setTimeout(()=>efectoParticulas(
            Math.random()*window.innerWidth,
            60+Math.random()*window.innerHeight*0.45,
            ['#FFD166','#FF8FAB','#C5A3FF','#B5EAD7'][Math.floor(Math.random()*4)],
            22
        ),i*160);
    }

    // Reproducir felicitaciones → callback abre el panel
    let _panelYaMostrado=false;
    const _abrirPanel=()=>{
        if(_panelYaMostrado) return;
        _panelYaMostrado=true;
        _mostrarPanelResultado();
    };

    // Fallback por si el archivo no existe (3 s)
    const fallback=setTimeout(_abrirPanel, 3000);

    if(!_audioVocalEl){_audioVocalEl=new Audio(); _audioVocalEl.volume=1.0;}
    _audioVocalEl.src=AUDIO_VOCALES_BASE+'vocal_felicitaciones.mp3';
    _audioVocalEl.onended=()=>{clearTimeout(fallback); _abrirPanel();};
    _audioVocalEl.onerror=()=>{clearTimeout(fallback); _abrirPanel();};
    _audioVocalEl.play().catch(()=>{clearTimeout(fallback); _abrirPanel();});
}

function _mostrarPanelResultado(){
    if(estadoJuego.panelMostrado) return;
    estadoJuego.panelMostrado=true;

    const pct=Math.round((estadoJuego.totalAciertos/CONFIG_JUEGO.rondasMaximas)*100);

    // Título motivacional
    const titulos = {
        alto:  '¡Excelente! 🏆',
        medio: '¡Muy bien! 🎉',
        bajo:  '¡Sigue practicando! 💪',
    };
    const titulo = pct>=80 ? titulos.alto : pct>=50 ? titulos.medio : titulos.bajo;
    document.getElementById('titulo-resultado').textContent = titulo;

    // Resumen de aciertos
    document.getElementById('mensaje-resultado').textContent =
        `Encontraste ${estadoJuego.totalAciertos} de ${CONFIG_JUEGO.rondasMaximas} vocales`;

    // Estrellas animadas (0–3)
    const cont=document.getElementById('estrellas-ganadas');
    cont.innerHTML='';
    for(let i=0;i<3;i++){
        const ganada=(i<estadoJuego.estrellasGanadas);
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 24 24');
        svg.setAttribute('width','56'); svg.setAttribute('height','56');
        svg.setAttribute('fill','none');
        svg.style.cssText=`opacity:${ganada?'1':'0.22'};animation:eGana 0.55s cubic-bezier(0.34,1.56,0.64,1) ${i*0.18}s both;filter:${ganada?'drop-shadow(0 0 8px #FFD166)':'none'};`;
        svg.innerHTML=`<path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="${ganada?'#FFD166':'#CCC'}" stroke="${ganada?'#C8860A':'#AAA'}" stroke-width="1.5"/>`;
        cont.appendChild(svg);
    }

    // Botones — actualizamos el btn-volver para que diga "Ir al mundo"
    const btnVolver=document.getElementById('btn-volver');
    if(btnVolver){
        btnVolver.textContent='🌍 Ir al mundo';
        btnVolver.className='boton-juego secundario';
    }

    // Mostrar panel con transición suave
    const panel=document.getElementById('panel-resultado');
    panel.classList.remove('oculto');
    requestAnimationFrame(()=>{
        requestAnimationFrame(()=>panel.classList.add('visible'));
    });
}

// ===== BACKEND =====
async function guardarProgreso(estrellas){
    const uid=localStorage.getItem('mk_usuario_id')||1;
    const pct=Math.round((estadoJuego.totalAciertos/CONFIG_JUEGO.rondasMaximas)*100);

    // Guardar en localStorage SIEMPRE (el HUD del mundo lo lee al regresar)
    try{
        const prevEst=parseInt(localStorage.getItem('mk_total_estrellas')||'0');
        localStorage.setItem('mk_total_estrellas', Math.max(prevEst, estrellas));
        localStorage.setItem('mk_progreso_vocales', JSON.stringify({
            estrellas, aciertos:estadoJuego.totalAciertos,
            errores:estadoJuego.totalErrores, porcentaje:pct,
            fecha:new Date().toISOString(),
        }));
    }catch(_){}

    // Enviar al backend
    try{
        await fetch('../../api/guardar-progreso.php',{
            method:'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({
                usuario_id:   uid,
                juego:        'vocales',
                estrellas,
                nivel:        estadoJuego.rondaActual,
                aciertos:     estadoJuego.totalAciertos,
                errores:      estadoJuego.totalErrores,
                porcentaje:   pct,
            }),
        });
    }catch(e){
        console.info('[Vocales] Sin conexión al backend — progreso guardado localmente');
    }
}