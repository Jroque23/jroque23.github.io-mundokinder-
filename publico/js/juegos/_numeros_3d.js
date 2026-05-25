/**
 * numeros_3d.js — Isla de los Números v1
 *
 * DINÁMICA:
 *  - Aparece el número del nivel (1-10) en 3D en el centro de la isla
 *  - Se reproduce audio: "El número N. Encuentra N [fruta]"
 *  - Aparecen frutas 3D mezcladas sobre la isla (las correctas + distractoras)
 *  - El niño selecciona exactamente N frutas del tipo correcto
 *  - Si acierta → audio correcto → siguiente nivel
 *  - Si falla   → audio error   → puede reintentar (pista a los 4 s)
 *  - Paisaje 3D idéntico al de Vocales y Colores
 *
 * FRUTAS POR NIVEL:
 *  1→Fresa  2→Plátano  3→Manzana  4→Naranja  5→Sandía
 *  6→Fresa  7→Plátano  8→Manzana  9→Naranja  10→Sandía
 */
'use strict';

// ══════════════════════════════════════════════════════════════════════
// CONFIGURACIÓN
// ══════════════════════════════════════════════════════════════════════

const AUDIO_BASE = '../../publico/audio/numeros/';

const FRUTAS = {
    fresa:   { nombre:'fresa',   color:0xE53935, colorHoja:0x43A047, emoji:'🍓' },
    platano: { nombre:'plátano', color:0xFDD835, colorHoja:0x558B2F, emoji:'🍌' },
    manzana: { nombre:'manzana', color:0xF44336, colorHoja:0x2E7D32, emoji:'🍎' },
    naranja: { nombre:'naranja', color:0xFF6F00, colorHoja:0x33691E, emoji:'🍊' },
    sandia:  { nombre:'sandía',  color:0x4CAF50, colorStripe:0x388E3C, colorPulpa:0xE53935, emoji:'🍉' },
};

// nivel → { cantidad, fruta objetivo, frutas distractoras }
const NIVELES = [
    { num:1,  fruta:'fresa',   distractoras:['platano'],                 total:3  },
    { num:2,  fruta:'platano', distractoras:['fresa'],                   total:4  },
    { num:3,  fruta:'manzana', distractoras:['fresa','naranja'],         total:5  },
    { num:4,  fruta:'naranja', distractoras:['manzana','platano'],       total:6  },
    { num:5,  fruta:'sandia',  distractoras:['fresa','naranja'],         total:7  },
    { num:6,  fruta:'fresa',   distractoras:['manzana','sandia'],        total:8  },
    { num:7,  fruta:'platano', distractoras:['naranja','manzana'],       total:8  },
    { num:8,  fruta:'manzana', distractoras:['fresa','platano','sandia'],total:10 },
    { num:9,  fruta:'naranja', distractoras:['fresa','manzana','sandia'],total:11 },
    { num:10, fruta:'sandia',  distractoras:['fresa','platano','manzana','naranja'], total:13 },
];

// ══════════════════════════════════════════════════════════════════════
// ESTADO
// ══════════════════════════════════════════════════════════════════════

const E = {
    nivel:         0,       // índice 0-9
    seleccionadas: [],      // ids de frutas seleccionadas
    frutasMesh:    [],      // { id, tipo, mesh, grupo }
    pausado:       false,
    juegoActivo:   false,
    panelMostrado: false,
    aciertos:      0,
    errores:       0,
    estrellas:     0,
    racha:         0,
    pistaTimer:    null,
    numeroMesh:    null,    // grupo del número 3D
};

// ══════════════════════════════════════════════════════════════════════
// THREE.JS
// ══════════════════════════════════════════════════════════════════════

let escena, camara, renderer, raycaster, mouse;
const _nubes = [], _arboles = [];
let _cascada = null, _arcoiris = null;

// ══════════════════════════════════════════════════════════════════════
// AUDIO
// ══════════════════════════════════════════════════════════════════════

let _aud = null;
function _play(file, cb) {
    const ind = document.getElementById('indicador-audio');
    if (ind) ind.classList.add('on');
    if (!_aud) { _aud = new Audio(); _aud.volume = 1; }
    _aud.pause();
    _aud.onended = null; _aud.onerror = null;
    try { _aud.currentTime = 0; } catch(_) {}
    _aud.src = AUDIO_BASE + file;
    const done = () => { if (ind) ind.classList.remove('on'); if (cb) cb(); };
    _aud.onended = done; _aud.onerror = done;
    _aud.play().catch(done);
}

function _iniciarPista() {
    _cancelarPista();
    const nv = NIVELES[E.nivel];
    E.pistaTimer = setTimeout(() => {
        _play('num_pista_' + nv.num + '_' + nv.fruta + '.mp3');
    }, 4000);
}
function _cancelarPista() {
    if (E.pistaTimer) { clearTimeout(E.pistaTimer); E.pistaTimer = null; }
}

// ══════════════════════════════════════════════════════════════════════
// ENTRADA
// ══════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    _initThree();
    _initUI();
    // Solo arrancar el juego y el bucle si Three.js inicializó correctamente
    if (escena && renderer) {
        _startGame();
        _loop();
    } else {
        // Mostrar mensaje de error amigable si Three.js falló
        const bur = document.getElementById('burbuja');
        if (bur) bur.textContent = 'Error al cargar Three.js';
        console.error('[Números] Three.js no inicializó — revisa la consola');
    }
});

// ══════════════════════════════════════════════════════════════════════
// THREE.JS INIT
// ══════════════════════════════════════════════════════════════════════

function _initThree() {
    const canvas = document.getElementById('canvas-numeros');
    if (!canvas) { console.error('[Números] canvas-numeros no encontrado'); return; }
    if (typeof THREE === 'undefined') { console.error('[Números] Three.js no cargado'); return; }

    escena = new THREE.Scene();
    escena.background = new THREE.Color(0x87CEEB);
    escena.fog = new THREE.Fog(0xB8DFF5, 40, 130);

    camara = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 200);
    camara.position.set(0, 5.5, 15);
    camara.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setClearColor(0x87CEEB, 1);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    raycaster = new THREE.Raycaster();
    mouse     = new THREE.Vector2();

    window.addEventListener('resize', () => {
        camara.aspect = window.innerWidth / window.innerHeight;
        camara.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    _crearIluminacion();
    _crearEntorno();
    _crearOrbitControls();
}

// ══════════════════════════════════════════════════════════════════════
// ILUMINACIÓN
// ══════════════════════════════════════════════════════════════════════

function _crearIluminacion() {
    escena.add(new THREE.AmbientLight(0xFFF8E7, 0.90));
    const sol = new THREE.DirectionalLight(0xFFFFE8, 1.3);
    sol.position.set(20, 30, 10);
    sol.castShadow = true;
    sol.shadow.mapSize.width = sol.shadow.mapSize.height = 2048;
    sol.shadow.camera.left = sol.shadow.camera.bottom = -20;
    sol.shadow.camera.right = sol.shadow.camera.top   =  20;
    sol.shadow.camera.far   = 80;
    sol.shadow.bias = -0.0005;
    escena.add(sol);
    const fill = new THREE.DirectionalLight(0xC0E8FF, 0.45);
    fill.position.set(-15, 8, -15);
    escena.add(fill);
}

// ══════════════════════════════════════════════════════════════════════
// ENTORNO 3D (idéntico al de Vocales/Colores)
// ══════════════════════════════════════════════════════════════════════

function _dark(h, f) {
    return ((Math.round(((h>>16)&0xFF)*(1-f)))<<16)
         | ((Math.round(((h>> 8)&0xFF)*(1-f)))<< 8)
         |   Math.round(( h      &0xFF)*(1-f));
}
function _mL(c) { return new THREE.MeshLambertMaterial({ color:c }); }

function _crearEntorno() {
    // Sol decorativo
    const solM = new THREE.Mesh(new THREE.SphereGeometry(2.2,20,16), new THREE.MeshBasicMaterial({color:0xFFF59D}));
    solM.position.set(22,22,-25); escena.add(solM);
    for (let i=0;i<8;i++) {
        const a=(i/8)*Math.PI*2;
        const r=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.03,3.5,5),new THREE.MeshBasicMaterial({color:0xFFEE58}));
        r.position.set(22+Math.cos(a)*4,22+Math.sin(a)*4,-25); r.rotation.z=a; escena.add(r);
    }
    // Terreno
    const geo=new THREE.PlaneGeometry(100,100,38,38), pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getY(i);pos.setZ(i,Math.sin(x*0.18)*Math.cos(z*0.22)*0.5+Math.sin(x*0.35+1)*Math.sin(z*0.3)*0.25);}
    geo.computeVertexNormals();
    const suelo=new THREE.Mesh(geo,_mL(0x4CAF50));
    suelo.rotation.x=-Math.PI/2; suelo.position.y=-1.8; suelo.receiveShadow=true; escena.add(suelo);
    // Isla
    const isla=new THREE.Mesh(new THREE.CylinderGeometry(4.5,3.8,1.0,22),_mL(0x8D6E63));
    isla.position.y=-1.3; isla.castShadow=isla.receiveShadow=true; escena.add(isla);
    const hierba=new THREE.Mesh(new THREE.CylinderGeometry(4.65,4.65,0.30,22),_mL(0x66BB6A));
    hierba.position.y=-0.73; escena.add(hierba);
    // Borde dorado con números
    const borde=new THREE.Mesh(new THREE.TorusGeometry(4.65,0.28,8,24),_mL(0xFFD700));
    borde.rotation.x=Math.PI/2; borde.position.y=-0.70; escena.add(borde);
    // Montañas
    [[-18,-15,8,10,0x66BB6A,false],[-6,-18,7,9,0x81C784,false],[6,-18,9,12,0x4CAF50,true],
     [18,-14,7,9,0x388E3C,false],[-25,-10,6,7,0x43A047,false],[24,-10,6,7,0x388E3C,false]
    ].forEach(([mx,mz,mr,mh,mc,nieve])=>{
        const g=new THREE.Group(),gM=new THREE.ConeGeometry(mr,mh,13,5),pM=gM.attributes.position;
        for(let i=0;i<pM.count;i++){if(pM.getY(i)<mh*0.45){pM.setX(i,pM.getX(i)+(Math.random()-0.5)*mr*0.2);pM.setZ(i,pM.getZ(i)+(Math.random()-0.5)*mr*0.2);}}
        gM.computeVertexNormals();
        const m=new THREE.Mesh(gM,_mL(mc)); m.position.y=mh/2; m.castShadow=true; g.add(m);
        if(nieve){const sn=new THREE.Mesh(new THREE.ConeGeometry(mr*0.35,mh*0.22,9),_mL(0xF5F5F5));sn.position.y=mh*0.88;g.add(sn);}
        g.position.set(mx,-1.8,mz); escena.add(g);
    });
    // Río
    const rMat=new THREE.MeshPhongMaterial({color:0x29B6F6,specular:0xFFFFFF,shininess:80,transparent:true,opacity:0.78});
    [[10,-8,2,5],[7,-4,1.8,4],[4,0,1.6,4],[1,4,1.5,5]].forEach(([x,z,w,l])=>{
        const m=new THREE.Mesh(new THREE.BoxGeometry(w,0.15,l),rMat); m.position.set(x,-1.72,z); escena.add(m);
    });
    // Cascada
    _cascada=new THREE.Mesh(new THREE.BoxGeometry(1.3,6,0.35),new THREE.MeshPhongMaterial({color:0x81D4FA,specular:0xFFFFFF,shininess:100,transparent:true,opacity:0.75}));
    _cascada.position.set(5.2,1.2,-17.5); escena.add(_cascada);
    // Arcoíris
    _arcoiris=new THREE.Group();
    [0xFF1744,0xFF6D00,0xFFD600,0x00E676,0x2979FF,0xAA00FF].forEach((c,i)=>{
        _arcoiris.add(new THREE.Mesh(new THREE.TorusGeometry(11+i*1.4,0.52,8,50,Math.PI),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.62-i*0.03})));
    });
    _arcoiris.position.set(-4,2,-20); _arcoiris.rotation.set(-0.08,0.22,0); escena.add(_arcoiris);
    // Árboles
    [[-9,2,1.1,0x2E7D32],[9,2,1.0,0x388E3C],[-11,-2,0.9,0x1B5E20],[11,-2,1.1,0x43A047],
     [-7,8,1.0,0x33691E],[7,8,0.9,0x2E7D32],[-12,6,1.2,0x388E3C],[12,6,1.0,0x1B5E20],
     [-5,-10,0.9,0x43A047],[5,-10,1.0,0x2E7D32],[0,12,1.1,0x388E3C],
     [-8,-8,0.85,0x33691E],[8,-8,0.95,0x2E7D32],[-14,0,1.0,0x43A047],[14,0,0.9,0x388E3C]
    ].forEach(([x,z,s,c],idx)=>{
        const g=_crearArbol(c,s); g.position.set(x,-1.8,z); escena.add(g);
        _arboles.push({g,sp:0.8+Math.random()*0.6,ph:idx*0.71,amp:0.02+Math.random()*0.015});
    });
    // Flores
    const fc=[0xFF5252,0xFF9800,0xFFEB3B,0xEC407A,0xAB47BC,0x26C6DA];
    for(let i=0;i<55;i++){
        const fa=Math.random()*Math.PI*2,fd=5+Math.random()*14,fx=Math.cos(fa)*fd,fz=Math.sin(fa)*fd;
        const t=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.45,5),_mL(0x558B2F)); t.position.set(fx,-1.55,fz); escena.add(t);
        const f=new THREE.Mesh(new THREE.SphereGeometry(0.12+Math.random()*0.07,6,5),_mL(fc[Math.floor(Math.random()*fc.length)])); f.position.set(fx,-1.32,fz); escena.add(f);
    }
    // Nubes
    const nP=[[0,0,0,1],[-.9,-.18,.1,.78],[.9,-.1,-.1,.82],[-.45,.38,0,.62],[.48,.42,.1,.58],[0,.52,0,.48],[-.28,-.14,.65,.52],[.28,-.14,-.55,.52]];
    const nM=_mL(0xFFFFFF);
    [[-12,9,-7,1,.007],[5,10,-4,.85,.011],[14,10,-11,1.2,.006],[-3,11,7,.9,.009],[-18,8,3,1.1,.008],[20,9,2,.75,.01],[0,12,-13,1.3,.005]].forEach(([x,y,z,s,v])=>{
        const g=new THREE.Group();
        nP.forEach(([dx,dy,dz,r])=>{const e=new THREE.Mesh(new THREE.SphereGeometry(r*s,9,7),nM);e.position.set(dx*s,dy*s,dz*s);g.add(e);});
        g.position.set(x,y,z); g.userData.v=v; escena.add(g); _nubes.push(g);
    });
}

function _crearArbol(color,s) {
    const g=new THREE.Group();
    const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.16*s,0.25*s,1.6*s,8),_mL(0x795548)); tr.position.y=0.8*s; tr.castShadow=true; g.add(tr);
    [[1.7,1.2,color],[2.5,0.95,_dark(color,0.08)],[3.2,0.7,_dark(color,0.04)]].forEach(([y,r,c])=>{
        const ge=new THREE.SphereGeometry(r*s,10,8),p=ge.attributes.position;
        for(let i=0;i<p.count;i++){p.setX(i,p.getX(i)+(Math.random()-0.5)*r*s*0.18);p.setZ(i,p.getZ(i)+(Math.random()-0.5)*r*s*0.18);}
        ge.computeVertexNormals();
        const e=new THREE.Mesh(ge,_mL(c)); e.position.y=y*s; e.castShadow=true; g.add(e);
    });
    return g;
}

function _crearOrbitControls() {
    const canvas=document.getElementById('canvas-numeros');
    if(!canvas)return;
    let drag=false,ux=0,uy=0,th=0,ph=0.38,di=12;
    const upd=()=>{camara.position.set(di*Math.sin(ph)*Math.sin(th),Math.max(2,di*Math.cos(ph)+1),di*Math.sin(ph)*Math.cos(th));camara.lookAt(0,0,0);};
    canvas.addEventListener('mousedown',e=>{if(e.button===0){drag=true;ux=e.clientX;uy=e.clientY;}});
    window.addEventListener('mousemove',e=>{if(!drag)return;th-=(e.clientX-ux)*0.005;ph=Math.max(0.12,Math.min(1.25,ph-(e.clientY-uy)*0.005));ux=e.clientX;uy=e.clientY;upd();});
    window.addEventListener('mouseup',()=>drag=false);
    canvas.addEventListener('touchstart',e=>{if(e.touches.length===1){drag=true;ux=e.touches[0].clientX;uy=e.touches[0].clientY;}},{passive:true});
    canvas.addEventListener('touchmove',e=>{if(!drag||e.touches.length!==1)return;th-=(e.touches[0].clientX-ux)*0.005;ph=Math.max(0.12,Math.min(1.25,ph-(e.touches[0].clientY-uy)*0.005));ux=e.touches[0].clientX;uy=e.touches[0].clientY;upd();},{passive:true});
    canvas.addEventListener('touchend',()=>drag=false);
    canvas.addEventListener('wheel',e=>{e.preventDefault();di=Math.max(6,Math.min(18,di+e.deltaY*0.012));upd();},{passive:false});
    upd();
}

// ══════════════════════════════════════════════════════════════════════
// BUCLE
// ══════════════════════════════════════════════════════════════════════

let _lt=0;
function _loop() {
    if (!renderer || !escena || !camara) return; // no rearmar el loop si no hay renderer
    requestAnimationFrame(_loop);
    const t=Date.now()*0.001, dt=Math.min(t-_lt,0.05); _lt=t;
    // Flotar frutas
    E.frutasMesh.forEach(({grupo,yBase,off})=>{
        if(grupo)grupo.position.y=yBase+Math.sin(t*2.2+off)*0.10;
    });
    // Rotar número lentamente
    if(E.numeroMesh) E.numeroMesh.rotation.y=Math.sin(t*0.8)*0.18;
    // Entorno
    _nubes.forEach(n=>{n.position.x+=n.userData.v;if(n.position.x>25)n.position.x=-25;});
    _arboles.forEach(a=>{a.g.rotation.z=Math.sin(t*a.sp+a.ph)*a.amp;});
    if(_cascada)  _cascada.material.opacity=0.62+Math.sin(t*3.5)*0.13;
    if(_arcoiris) _arcoiris.children.forEach((c,i)=>{c.material.opacity=0.52+Math.sin(t*0.8+i*0.3)*0.12;});
    if (renderer && escena && camara) renderer.render(escena, camara);
}

// ══════════════════════════════════════════════════════════════════════
// FRUTAS 3D — geometrías ricas y reconocibles para niños
// ══════════════════════════════════════════════════════════════════════

/**
 * Helper: crea un material Phong vibrante
 */
function _ph(color, specular=0xFFFFFF, shininess=60, emissive=null, ei=0.06) {
    return new THREE.MeshPhongMaterial({
        color, specular, shininess,
        emissive: emissive ?? color, emissiveIntensity: ei,
    });
}
function _lb(color) { return new THREE.MeshLambertMaterial({ color }); }

function _crearFruta(tipo) {
    const g = new THREE.Group();

    if (tipo === 'fresa') {
        // ── Cuerpo: corazón invertido (esfera + cono) ──
        const cuerpo = new THREE.Mesh(
            new THREE.SphereGeometry(0.40, 16, 14),
            _ph(0xD32F2F, 0xFF8A80, 80)
        );
        cuerpo.scale.set(0.95, 1.15, 0.95);
        g.add(cuerpo);

        // Parte inferior más puntiaguda
        const punta = new THREE.Mesh(
            new THREE.ConeGeometry(0.26, 0.38, 12),
            _ph(0xC62828, 0xFF8A80, 70)
        );
        punta.position.y = -0.38;
        g.add(punta);

        // Semillas: pequeños óvalos amarillo-verdosos en superficie
        for (let i = 0; i < 18; i++) {
            const theta = (Math.random() * 0.75 + 0.1) * Math.PI;
            const phi   = Math.random() * Math.PI * 2;
            const r = 0.39;
            const sem = new THREE.Mesh(
                new THREE.SphereGeometry(0.030, 5, 4),
                _lb(0xF9A825)
            );
            sem.position.set(
                Math.sin(theta)*Math.cos(phi)*r,
                Math.sin(theta)*Math.sin(phi)*r * 1.1,
                Math.cos(theta)*r
            );
            sem.scale.set(0.6, 1, 0.6);
            g.add(sem);
        }

        // Sépalos verdes (corona)
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const sep = new THREE.Mesh(
                new THREE.SphereGeometry(0.14, 6, 5),
                _ph(0x43A047, 0xA5D6A7, 30)
            );
            sep.scale.set(0.5, 0.3, 1.2);
            sep.position.set(Math.cos(a)*0.20, 0.42, Math.sin(a)*0.20);
            sep.rotation.z = Math.PI / 6;
            g.add(sep);
        }
        // Tallo
        const tallo = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.025, 0.28, 7),
            _lb(0x33691E)
        );
        tallo.position.y = 0.60;
        g.add(tallo);

    } else if (tipo === 'platano') {
        // ── Plátano curvado: segmentos progresivos ──
        const matP = _ph(0xFDD835, 0xFFF9C4, 50, 0xFBC02D, 0.05);
        const matTip = _lb(0x795548);
        const N = 10;
        for (let i = 0; i < N; i++) {
            const t = i / (N - 1);
            const angle = t * 1.0 - 0.50;          // curva de 0.5 rad
            const rx = 0.115 - t * 0.04;            // se adelgaza
            const seg = new THREE.Mesh(
                new THREE.SphereGeometry(rx, 8, 7),
                matP
            );
            seg.position.set(
                Math.sin(angle) * 0.58,
                (t - 0.5) * 1.0,
                0
            );
            seg.scale.set(1, 0.55, 0.85);
            g.add(seg);
        }
        // Punta oscura arriba e inferior
        [-1, 1].forEach(side => {
            const tip = new THREE.Mesh(
                new THREE.SphereGeometry(0.06, 6, 5),
                matTip
            );
            const t = side < 0 ? 0 : 1;
            const angle = t * 1.0 - 0.50;
            tip.position.set(Math.sin(angle)*0.58, (t-0.5)*1.05, 0);
            g.add(tip);
        });
        // Tallo
        const tallo = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.04, 0.18, 6),
            _lb(0x5D4037)
        );
        tallo.position.set(0, -0.62, 0);
        g.add(tallo);

    } else if (tipo === 'manzana') {
        // ── Manzana roja con hendidura superior ──
        const cuerpo = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 18, 14),
            _ph(0xE53935, 0xFF8A80, 90, 0xC62828, 0.07)
        );
        cuerpo.scale.set(1, 0.92, 1);
        g.add(cuerpo);

        // Hendidura inferior suave
        const hend = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 10, 8),
            _ph(0xB71C1C, 0xFF8A80, 60)
        );
        hend.scale.set(1, 0.45, 1);
        hend.position.y = -0.35;
        g.add(hend);

        // Tallo marrón
        const tallo = new THREE.Mesh(
            new THREE.CylinderGeometry(0.040, 0.028, 0.30, 7),
            _lb(0x4E342E)
        );
        tallo.position.y = 0.45;
        tallo.rotation.z = 0.15;
        g.add(tallo);

        // Hoja
        const hoja = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 8, 6),
            _ph(0x43A047, 0xA5D6A7, 30)
        );
        hoja.scale.set(1.3, 0.28, 0.8);
        hoja.position.set(0.18, 0.55, 0);
        hoja.rotation.z = -0.4;
        g.add(hoja);

        // Brillo especular (punto blanco)
        const brillo = new THREE.Mesh(
            new THREE.SphereGeometry(0.10, 8, 7),
            new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.22 })
        );
        brillo.position.set(0.18, 0.20, 0.30);
        g.add(brillo);

    } else if (tipo === 'naranja') {
        // ── Naranja con textura de piel ──
        const cuerpo = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 18, 14),
            _ph(0xFF6F00, 0xFFCC80, 45, 0xE65100, 0.06)
        );
        g.add(cuerpo);

        // Piel texturada: pequeños bumps
        for (let i = 0; i < 28; i++) {
            const theta = Math.random() * Math.PI;
            const phi   = Math.random() * Math.PI * 2;
            const r = 0.42;
            const bump = new THREE.Mesh(
                new THREE.SphereGeometry(0.035, 4, 4),
                _ph(0xE65100, 0xFFCC80, 20)
            );
            bump.position.set(
                Math.sin(theta)*Math.cos(phi)*r,
                Math.cos(theta)*r,
                Math.sin(theta)*Math.sin(phi)*r
            );
            g.add(bump);
        }

        // Ombligo inferior
        const ombligo = new THREE.Mesh(
            new THREE.TorusGeometry(0.085, 0.025, 6, 14),
            _lb(0xBF360C)
        );
        ombligo.position.y = -0.38;
        ombligo.rotation.x = Math.PI / 2;
        g.add(ombligo);

        // Tallo + hoja
        const tallo = new THREE.Mesh(
            new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6),
            _lb(0x4E342E)
        );
        tallo.position.y = 0.46;
        g.add(tallo);
        const hoja = new THREE.Mesh(
            new THREE.SphereGeometry(0.15, 8, 6),
            _ph(0x388E3C, 0xA5D6A7, 25)
        );
        hoja.scale.set(1.4, 0.25, 0.8);
        hoja.position.set(0.16, 0.52, 0);
        hoja.rotation.z = -0.5;
        g.add(hoja);

    } else if (tipo === 'sandia') {
        // ── Rodaja de sandía cortada (mitad de esfera vista desde arriba) ──
        // El niño reconoce la sandía CORTADA, no entera.

        // Corteza verde exterior (semiesfera)
        const corteza = new THREE.Mesh(
            new THREE.SphereGeometry(0.50, 18, 12, 0, Math.PI*2, 0, Math.PI/2),
            _ph(0x388E3C, 0xA5D6A7, 35)
        );
        corteza.rotation.x = Math.PI; // vista desde arriba = cara plana hacia el niño
        g.add(corteza);

        // Banda blanca interior (entre corteza y pulpa)
        const blanca = new THREE.Mesh(
            new THREE.SphereGeometry(0.46, 16, 10, 0, Math.PI*2, 0, Math.PI/2),
            _lb(0xF5F5F5)
        );
        blanca.rotation.x = Math.PI;
        g.add(blanca);

        // Pulpa roja
        const pulpa = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI*2, 0, Math.PI/2),
            _ph(0xE53935, 0xFF8A80, 50, 0xC62828, 0.08)
        );
        pulpa.rotation.x = Math.PI;
        g.add(pulpa);

        // Rayas oscuras en la corteza
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const raya = new THREE.Mesh(
                new THREE.TorusGeometry(0.48, 0.018, 4, 24, Math.PI * 0.45),
                _lb(0x1B5E20)
            );
            raya.rotation.y = a;
            raya.rotation.x = -Math.PI / 2;
            g.add(raya);
        }

        // Semillas negras sobre la pulpa (cara plana)
        for (let i = 0; i < 10; i++) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * 0.30;
            const sem = new THREE.Mesh(
                new THREE.SphereGeometry(0.038, 6, 5),
                _lb(0x1A1A1A)
            );
            sem.position.set(Math.cos(a)*r, 0.01, Math.sin(a)*r);
            sem.scale.set(1, 0.45, 0.65);
            sem.rotation.y = a;
            g.add(sem);
        }

        // Cara plana (círculo tapando la base)
        const cara = new THREE.Mesh(
            new THREE.CircleGeometry(0.50, 22),
            _ph(0xE53935, 0xFF8A80, 40)
        );
        cara.rotation.x = -Math.PI / 2;
        cara.position.y = 0.01;
        g.add(cara);

        // Orientar para que la cara plana quede hacia arriba (visible al niño)
        g.rotation.x = -Math.PI / 2;
        g.position.y += 0.05;
    }

    // Hitbox invisible para raycasting preciso
    const hitbox = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.userData.esFruta = true;
    hitbox.userData.tipo    = tipo;
    g.add(hitbox);

    g.userData.esFruta = true;
    g.userData.tipo    = tipo;
    return g;
}

// ══════════════════════════════════════════════════════════════════════
// NÚMEROS 3D — shapes extruidas precisas, legibles para niños
// Cada dígito dibujado con THREE.Shape (igual que las vocales)
// ══════════════════════════════════════════════════════════════════════

/**
 * _crearNumero3D — mismo patrón que crearLetra3D en vocales_3d.js
 * Bloque redondeado + forma del dígito extruida como THREE.Shape.
 * Sin Canvas, sin texturas — pura geometría Three.js.
 */
function _crearNumero3D(num) {
    const g = new THREE.Group();
    const PALETA = [
        0xFF6B9D, 0x4ECDC4, 0x95D97D, 0xFFD93D, 0xAB7DF8,
        0xFF8C00, 0x00BCD4, 0xFF5722, 0x8BC34A, 0xE91E63,
    ];
    const color  = PALETA[(num - 1) % PALETA.length];
    const isWide = (num === 10);
    const bW     = isWide ? 1.10 : 0.88;
    const bH     = 1.00;
    const bR     = 0.18;

    // ── Bloque base redondeado (idéntico al de crearLetra3D) ─────────
    const shapeBloque = new THREE.Shape();
    shapeBloque.moveTo(-bW+bR, -bH);
    shapeBloque.lineTo( bW-bR, -bH); shapeBloque.quadraticCurveTo( bW,-bH, bW,-bH+bR);
    shapeBloque.lineTo( bW,  bH-bR); shapeBloque.quadraticCurveTo( bW, bH, bW-bR, bH);
    shapeBloque.lineTo(-bW+bR, bH);  shapeBloque.quadraticCurveTo(-bW, bH,-bW, bH-bR);
    shapeBloque.lineTo(-bW, -bH+bR); shapeBloque.quadraticCurveTo(-bW,-bH,-bW+bR,-bH);

    const extBloque = new THREE.ExtrudeGeometry(shapeBloque, {
        depth: 0.55, bevelEnabled: true,
        bevelThickness: 0.10, bevelSize: 0.08, bevelSegments: 5,
    });
    extBloque.center();
    const meshBloque = new THREE.Mesh(extBloque, new THREE.MeshLambertMaterial({ color }));
    meshBloque.castShadow = meshBloque.receiveShadow = true;
    g.add(meshBloque);

    // ── Sombra del bloque ────────────────────────────────────────────
    const extSomb = new THREE.ExtrudeGeometry(shapeBloque, { depth: 0.12, bevelEnabled: false });
    extSomb.center();
    const meshSomb = new THREE.Mesh(extSomb,
        new THREE.MeshLambertMaterial({ color: _dark(color, 0.35), transparent: true, opacity: 0.65 })
    );
    meshSomb.position.set(0.10, -0.12, -0.02);
    g.add(meshSomb);

    // ── Dígito blanco extruido ────────────────────────────────────────
    // ── Dígito blanco extruido ────────────────────────────────────────
    // _crearFormaDigito devuelve array de shapes.
    // Cada shape se extruye por separado, se centra con .center() y se
    // posiciona con el offset 2D calculado a partir de los puntos del path.
    // Esto evita el problema de Box3.setFromObject antes de añadir a escena.
    const formasDigito = _crearFormaDigito(num);
    if (formasDigito && formasDigito.length > 0) {
        // Calcular bbox conjunta de todos los puntos 2D de todas las shapes
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        formasDigito.forEach(sh => {
            sh.getPoints(12).forEach(p => {
                if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
                if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
            });
        });
        // Offset para centrar el grupo en (0,0)
        const offX = -(minX + maxX) / 2;
        const offY = -(minY + maxY) / 2;

        const matBlanco = new THREE.MeshLambertMaterial({ color: 0xFFFFFF });
        const matSombra = new THREE.MeshLambertMaterial({
            color: _dark(color, 0.45), transparent: true, opacity: 0.50
        });

        formasDigito.forEach(sh => {
            // Geometría principal
            const extDig = new THREE.ExtrudeGeometry(sh, {
                depth: 0.22, bevelEnabled: true,
                bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3,
            });
            const meshDig = new THREE.Mesh(extDig, matBlanco);
            meshDig.position.set(offX, offY, 0.34 - 0.11); // -0.11 = -depth/2 para centrar Z
            meshDig.castShadow = true;
            g.add(meshDig);

            // Sombra
            const extDS = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false });
            const meshDS = new THREE.Mesh(extDS, matSombra);
            meshDS.position.set(offX + 0.06, offY - 0.08, 0.28 - 0.03);
            g.add(meshDS);
        });
    }

    // ── Borde blanco exterior ────────────────────────────────────────
    const bW2 = bW+0.06, bH2 = bH+0.06, bR2 = bR+0.05;
    const shapeBorde = new THREE.Shape();
    shapeBorde.moveTo(-bW2+bR2,-bH2);
    shapeBorde.lineTo( bW2-bR2,-bH2); shapeBorde.quadraticCurveTo( bW2,-bH2, bW2,-bH2+bR2);
    shapeBorde.lineTo( bW2, bH2-bR2); shapeBorde.quadraticCurveTo( bW2, bH2, bW2-bR2, bH2);
    shapeBorde.lineTo(-bW2+bR2, bH2); shapeBorde.quadraticCurveTo(-bW2, bH2,-bW2, bH2-bR2);
    shapeBorde.lineTo(-bW2,-bH2+bR2); shapeBorde.quadraticCurveTo(-bW2,-bH2,-bW2+bR2,-bH2);
    const extBorde = new THREE.ExtrudeGeometry(shapeBorde, { depth: 0.08, bevelEnabled: false });
    extBorde.center();
    const meshBorde = new THREE.Mesh(extBorde,
        new THREE.MeshLambertMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.85 })
    );
    meshBorde.position.z = -0.31;
    g.add(meshBorde);

    // ── Hitbox invisible ─────────────────────────────────────────────
    const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 2.4, 1.0),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    g.add(hitbox);

    // ── Peana ────────────────────────────────────────────────────────
    const peana = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.70, 0.26, 22),
        _lb(_dark(color, 0.22))
    );
    peana.position.y = -1.22;
    peana.castShadow = peana.receiveShadow = true;
    g.add(peana);

    const anillo = new THREE.Mesh(
        new THREE.TorusGeometry(0.64, 0.058, 8, 22), _lb(0xFFD166)
    );
    anillo.rotation.x = Math.PI / 2;
    anillo.position.y = -1.08;
    g.add(anillo);

    return g;
}

/**
 * _crearFormaDigito — mismo enfoque que _crearFormaVocal en vocales_3d.js.
 * Cada dígito es un THREE.Shape dibujado a mano con moveTo/lineTo/absarc.
 * Grosor de trazo (tw) uniforme para todos los trazos del dígito.
 * Coordenadas dentro del rango aprox [-0.42, 0.42] en X y [-0.55, 0.55] en Y.
 */
/**
 * _crearFormaDigito — devuelve UN SOLO THREE.Shape por número.
 * Mismo enfoque que _crearFormaVocal: una shape completa, sin multi-partes.
 * ExtrudeGeometry + .center() se encarga del centrado (igual que vocales).
 *
 * Para dígitos con agujero (0,6,8,9): usa shape.holes igual que la O en vocales.
 * Para dígitos compuestos (10): un shape que incluye el 1 y el 0 juntos.
 * Coordenadas en [-0.42..0.42] X, [-0.55..0.55] Y para escalar igual que vocales.
 */
/**
 * _crearFormaDigito — devuelve ARRAY de THREE.Shape.
 * Cada shape es simple y correcta (sin paths que se crucen).
 * La centración se hace externamente usando los puntos 2D (getPoints).
 *
 * Principio: cada trazo/arco del dígito es una shape independiente,
 * igual que _crearFormaVocal pero devolviendo array.
 */
function _crearFormaDigito(num) {
    const tw = 0.11; // grosor de trazo

    // Helper: rectángulo relleno
    function rect(x1, y1, x2, y2) {
        const s = new THREE.Shape();
        s.moveTo(x1, y1); s.lineTo(x2, y1);
        s.lineTo(x2, y2); s.lineTo(x1, y2);
        s.closePath();
        return s;
    }

    // Helper: anillo circular/elíptico (shape con hole)
    function anillo(cx, cy, rx, ry, grosor) {
        const s = new THREE.Shape();
        s.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, false, 0);
        const h = new THREE.Path();
        h.absellipse(cx, cy, rx - grosor, ry - grosor, 0, Math.PI * 2, true, 0);
        s.holes.push(h);
        return s;
    }

    // Helper: arco abierto como shape (trazo curvo)
    // startDeg, endDeg en grados, abierto = sin cerrar los extremos
    function arcoShape(cx, cy, rx, ry, startDeg, endDeg, grosor) {
        const N = 24;
        const s1 = startDeg * Math.PI / 180;
        const s2 = endDeg   * Math.PI / 180;
        const pts_out = [], pts_in = [];
        for (let i = 0; i <= N; i++) {
            const a = s1 + (i / N) * (s2 - s1);
            pts_out.push([cx + Math.cos(a) * rx,         cy + Math.sin(a) * ry]);
            pts_in.push ([cx + Math.cos(a) * (rx-grosor), cy + Math.sin(a) * (ry-grosor)]);
        }
        const s = new THREE.Shape();
        s.moveTo(pts_out[0][0], pts_out[0][1]);
        pts_out.forEach(([x, y]) => s.lineTo(x, y));
        [...pts_in].reverse().forEach(([x, y]) => s.lineTo(x, y));
        s.closePath();
        return s;
    }

    switch (num) {

        // ── 1 ────────────────────────────────────────────────────────
        // Trazo vertical + serifa superior izquierda
        case 1: {
            const s = new THREE.Shape();
            s.moveTo(-tw * 0.5, -0.54);
            s.lineTo( tw * 0.5, -0.54);
            s.lineTo( tw * 0.5,  0.40);
            s.lineTo(-0.20,      0.54);
            s.lineTo(-0.20,      0.54 - tw * 1.1);
            s.lineTo( tw * 0.5 - 0.02, 0.40 - tw * 0.5);
            s.lineTo(-tw * 0.5,  0.40);
            s.closePath();
            return [s];
        }

        // ── 2 ────────────────────────────────────────────────────────
        // Semicírculo superior + diagonal + base
        case 2: {
            // Arco superior (media luna abierta hacia abajo)
            const arcoSup = arcoShape(0, 0.20, 0.28, 0.28, 0, 180, tw);
            // Diagonal (de derecha-arriba a izquierda-abajo)
            const diag = new THREE.Shape();
            diag.moveTo( 0.28,        0.20);
            diag.lineTo( 0.28 - tw,   0.20);
            diag.lineTo(-0.28,        -0.42);
            diag.lineTo(-0.28 + tw,   -0.42);
            diag.closePath();
            // Base horizontal
            const base = rect(-0.28, -0.54, 0.28, -0.54 + tw);
            return [arcoSup, diag, base];
        }

        // ── 3 ────────────────────────────────────────────────────────
        // DOS medias lunas abiertas a la izquierda
        case 3: {
            // Arco superior: de -30° a 210° (abierto a la izquierda)
            const sup = arcoShape(0,  0.26, 0.27, 0.26, -30, 210, tw);
            // Arco inferior: de -30° a 210°
            const inf = arcoShape(0, -0.18, 0.27, 0.26, -30, 210, tw);
            return [sup, inf];
        }

        // ── 4 ────────────────────────────────────────────────────────
        // Pata derecha vertical + travesaño + pata izq corta arriba
        case 4: {
            const pataD    = rect( 0.14, -0.54,  0.14 + tw,  0.54);
            const travesano= rect(-0.28,  0.04,  0.14 + tw,  0.04 + tw);
            const pataI    = rect(-0.28,  0.04 + tw, -0.28 + tw, 0.54);
            return [pataD, travesano, pataI];
        }

        // ── 5 ────────────────────────────────────────────────────────
        // Tope + pata izq arriba + travesaño + semicírculo inferior
        case 5: {
            const tope   = rect(-0.28, 0.54 - tw, 0.28, 0.54);
            const pataI  = rect(-0.28, 0.04 + tw, -0.28 + tw, 0.54 - tw);
            const trav   = rect(-0.28, 0.04, 0.22, 0.04 + tw);
            // Semicírculo inferior derecho: de 90° a 270° (abre a la izquierda? no)
            // El 5 tiene la curva a la derecha-abajo: de 90° hacia 270° = media luna
            const curva  = arcoShape(0, -0.18, 0.26, 0.26, -90, 210, tw);
            return [tope, pataI, trav, curva];
        }

        // ── 6 ────────────────────────────────────────────────────────
        // Pata izq + tope pequeño + círculo inferior completo
        case 6: {
            const pataI  = rect(-0.28, -0.18, -0.28 + tw, 0.54);
            const tope   = rect(-0.28, 0.54 - tw, 0.10, 0.54);
            const circulo= anillo(0, -0.18, 0.28, 0.28, tw);
            return [pataI, tope, circulo];
        }

        // ── 7 ────────────────────────────────────────────────────────
        // Tope horizontal + diagonal
        case 7: {
            const tope = rect(-0.28, 0.54 - tw, 0.28, 0.54);
            const diag = new THREE.Shape();
            diag.moveTo( 0.28,      0.54 - tw);
            diag.lineTo( 0.28,      0.54 - tw * 2);
            diag.lineTo(-0.14,     -0.54);
            diag.lineTo(-0.14 + tw,-0.54);
            diag.closePath();
            return [tope, diag];
        }

        // ── 8 ────────────────────────────────────────────────────────
        // Dos anillos superpuestos
        case 8: {
            const sup = anillo(0,  0.26, 0.26, 0.26, tw);
            const inf = anillo(0, -0.26, 0.26, 0.26, tw);
            return [sup, inf];
        }

        // ── 9 ────────────────────────────────────────────────────────
        // Círculo superior + pata derecha hacia abajo
        case 9: {
            const circulo= anillo(0,  0.20, 0.28, 0.28, tw);
            const pataD  = rect(0.28 - tw, -0.54, 0.28, 0.20);
            return [circulo, pataD];
        }

        // ── 10 ───────────────────────────────────────────────────────
        // "1" a la izquierda + "0" a la derecha
        case 10: {
            // "1" desplazado a la izquierda
            const uno = new THREE.Shape();
            uno.moveTo(-0.50 - tw*0.5, -0.54);
            uno.lineTo(-0.50 + tw*0.5, -0.54);
            uno.lineTo(-0.50 + tw*0.5,  0.40);
            uno.lineTo(-0.50 - 0.16,    0.54);
            uno.lineTo(-0.50 - 0.16,    0.54 - tw * 1.1);
            uno.lineTo(-0.50 + tw*0.5 - 0.02, 0.40 - tw*0.5);
            uno.lineTo(-0.50 - tw*0.5,  0.40);
            uno.closePath();
            // "0" desplazado a la derecha
            const cero = anillo(0.26, 0, 0.24, 0.46, tw);
            return [uno, cero];
        }

        default: return null;
    }
}


// ══════════════════════════════════════════════════════════════════════
// LÓGICA DEL JUEGO
// ══════════════════════════════════════════════════════════════════════

function _startGame() {
    E.nivel=0; E.aciertos=0; E.errores=0; E.estrellas=0; E.racha=0;
    E.juegoActivo=true; E.pausado=false; E.panelMostrado=false;
    _cargarNivel(0);
}

function _cargarNivel(idx) {
    if (idx >= NIVELES.length) { _finJuego(); return; }
    if (!escena) { console.error('[Números] escena null en _cargarNivel'); return; }
    _cancelarPista();
    E.nivel=idx; E.seleccionadas=[];
    _limpiarEscenaJuego();

    const nv = NIVELES[idx];
    _actualizarHUD();
    _actualizarDots();

    // Número 3D en el centro de la isla
    // _crearNumero3D ya incluye el dígito extruido internamente
    const grupoNum = _crearNumero3D(nv.num);
    grupoNum.position.set(0, 2.2, -1.5);
    grupoNum.scale.setScalar(1.4);
    escena.add(grupoNum);
    E.numeroMesh = grupoNum;

    // Mostrar contador de seleccionadas
    _updateContador();

    // Reproducir audio: "El número N. Encuentra N [fruta]"
    E.pausado = true;
    _play('num_presenta_' + nv.num + '.mp3', () => {
        _play('num_busca_' + nv.num + '_' + nv.fruta + '.mp3', () => {
            E.pausado = false;
            _colocarFrutas(nv);
            _iniciarPista();
        });
    });

    // Burbuja
    const f = FRUTAS[nv.fruta];
    _setBurbuja('Selecciona ' + nv.num + ' ' + f.nombre + ' ' + f.emoji, '#FF6B8A');
}

function _colocarFrutas(nv) {
    if (!escena) return;
    const posiciones = _generarPosiciones(nv.total);
    let idx = 0;

    // Colocar las frutas correctas
    for (let i = 0; i < nv.num; i++) {
        const g = _crearFruta(nv.fruta);
        const p = posiciones[idx++];
        g.position.set(p.x, p.y, p.z);
        const id = 'f_' + idx + '_' + nv.fruta;
        g.userData.id = id; g.userData.tipo = nv.fruta; g.userData.esObjetivo = true;
        // Recorrer hijos para asignar id al hitbox
        g.traverse(o=>{ if(o.userData.esFruta){ o.userData.id=id; o.userData.esObjetivo=true; } });
        escena.add(g);
        E.frutasMesh.push({ id, tipo:nv.fruta, grupo:g, yBase:p.y, off:Math.random()*Math.PI*2 });
    }

    // Frutas distractoras
    const distTotal = nv.total - nv.num;
    for (let i = 0; i < distTotal; i++) {
        const tipo = nv.distractoras[i % nv.distractoras.length];
        const g = _crearFruta(tipo);
        const p = posiciones[idx++];
        g.position.set(p.x, p.y, p.z);
        const id = 'd_' + idx + '_' + tipo;
        g.userData.id = id; g.userData.tipo = tipo; g.userData.esObjetivo = false;
        g.traverse(o=>{ if(o.userData.esFruta){ o.userData.id=id; o.userData.esObjetivo=false; } });
        escena.add(g);
        E.frutasMesh.push({ id, tipo, grupo:g, yBase:p.y, off:Math.random()*Math.PI*2 });
    }
}

function _generarPosiciones(n) {
    // Distribuir en espiral dentro de la isla
    const pos = [], radio = 3.6;
    for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
        const r   = 0.8 + Math.random() * (radio - 0.8);
        pos.push({ x: Math.cos(ang)*r, y: 0.25, z: Math.sin(ang)*r });
    }
    // Mezclar
    for (let i = pos.length-1; i > 0; i--) {
        const j = Math.floor(Math.random()*(i+1));
        [pos[i],pos[j]] = [pos[j],pos[i]];
    }
    return pos;
}

function _limpiarEscenaJuego() {
    // Eliminar frutas anteriores
    E.frutasMesh.forEach(({grupo}) => {
        if (grupo && escena) {
            escena.remove(grupo);
            grupo.traverse(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material)o.material.dispose(); });
        }
    });
    E.frutasMesh = [];
    // Eliminar número anterior
    if (E.numeroMesh) {
        escena.remove(E.numeroMesh);
        E.numeroMesh.traverse(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material)o.material.dispose(); });
        E.numeroMesh = null;
    }
    E.seleccionadas = [];
    _updateContador();
    _clearParticulas2D();
}

// ══════════════════════════════════════════════════════════════════════
// INTERACCIÓN — CLICKS
// ══════════════════════════════════════════════════════════════════════

function _handleClick(evt) {
    if (!E.juegoActivo || E.pausado) return;
    if (!renderer || !raycaster) return;

    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x =  ((evt.clientX - rect.left) / rect.width)  * 2 - 1;
    mouse.y = -((evt.clientY - rect.top)  / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camara);

    const meshes = [];
    E.frutasMesh.forEach(({grupo}) => { if(grupo) grupo.traverse(o=>{ if(o.userData.esFruta) meshes.push(o); }); });

    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return;

    const hit = hits[0].object;
    const id  = hit.userData.id;
    const tipo= hit.userData.tipo;
    const nv  = NIVELES[E.nivel];

    // ¿Es del tipo correcto?
    if (tipo !== nv.fruta) {
        _onError(id);
        return;
    }
    // ¿Ya estaba seleccionada?
    if (E.seleccionadas.includes(id)) return;

    // Seleccionar fruta
    _seleccionarFruta(id, hit);
}

function _seleccionarFruta(id, hitObj) {
    E.seleccionadas.push(id);
    const nv = NIVELES[E.nivel];

    // Efecto visual: escalar hacia arriba + tinte verde
    const sp = E.frutasMesh.find(f=>f.id===id);
    if (sp?.grupo) {
        sp.grupo.traverse(o=>{ if(o.material && !o.material.visible===false) o.material.emissive && (o.material.emissive.set(0x00E676)); });
        sp.grupo.scale.setScalar(1.25);
        setTimeout(()=>{ if(sp.grupo) sp.grupo.scale.setScalar(1.0); }, 200);
    }

    _burst(null, null, FRUTAS[nv.fruta].color, 12);
    _updateContador();

    // ¿Completó la cantidad correcta?
    if (E.seleccionadas.length === nv.num) {
        _onAcierto();
    }
}

function _onAcierto() {
    _cancelarPista();
    E.aciertos++; E.racha++;
    if (E.racha >= 3) { E.estrellas = Math.min(3, E.estrellas+1); E.racha=0; _burst(null,null,0xFFD166,30); }
    E.pausado = true;
    _actualizarHUD();
    _toast('¡Muy bien! 🎉');
    _burst(null, null, FRUTAS[NIVELES[E.nivel].fruta].color, 25);

    _play('num_correcto_' + NIVELES[E.nivel].num + '.mp3', () => {
        E.pausado = false;
        setTimeout(() => _cargarNivel(E.nivel + 1), 600);
    });
}

function _onError(id) {
    _cancelarPista();
    E.errores++; E.racha=0;
    const nv = NIVELES[E.nivel];
    const f  = FRUTAS[nv.fruta];
    _toast('Esa no es la ' + f.nombre + ' ' + f.emoji);
    _actualizarHUD();

    // Sacudir la fruta equivocada
    const sp = E.frutasMesh.find(fm=>fm.id===id);
    if (sp?.grupo) {
        const ox=sp.grupo.position.x; let i=0;
        const iv=setInterval(()=>{ sp.grupo.position.x=ox+Math.sin(i*3.5)*0.15; i++; if(i>10){clearInterval(iv);sp.grupo.position.x=ox;} },30);
    }

    E.pausado = true;
    _play('num_error_' + nv.num + '_' + nv.fruta + '.mp3', () => {
        E.pausado = false;
        _iniciarPista();
    });
}

// ══════════════════════════════════════════════════════════════════════
// FIN DE JUEGO
// ══════════════════════════════════════════════════════════════════════

function _finJuego() {
    if (E.panelMostrado) return;
    E.juegoActivo = false;
    for(let i=0;i<10;i++) setTimeout(()=>_burst(Math.random()*window.innerWidth,60+Math.random()*window.innerHeight*0.4,
        [0xFFD166,0xFF8FAB,0xC5A3FF,0x7BDF7B,0xF97316][Math.floor(Math.random()*5)],22),i*160);
    let shown=false;
    const show=()=>{ if(shown)return; shown=true; _mostrarPanelFin(); };
    const fb=setTimeout(show,3500);
    _play('num_felicitaciones.mp3',()=>{ clearTimeout(fb); show(); });
}

function _mostrarPanelFin() {
    E.panelMostrado=true;
    const titulo=document.getElementById('fin-titulo');
    if(titulo) titulo.textContent=E.estrellas>=3?'¡Experto en números! 🏆':E.estrellas>=1?'¡Muy bien contado! 🌟':'¡Sigue practicando! 💪';
    const msg=document.getElementById('fin-msg');
    if(msg) msg.textContent='Completaste los 10 niveles de números';
    const cont=document.getElementById('fin-estrellas'); if(cont) cont.innerHTML='';
    for(let i=0;i<3;i++){
        const g=i<E.estrellas;
        const sv=document.createElementNS('http://www.w3.org/2000/svg','svg');
        sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('width','52');sv.setAttribute('height','52');sv.setAttribute('fill','none');
        sv.style.cssText='opacity:'+(g?'1':'.22')+';filter:'+(g?'drop-shadow(0 0 8px #FFD166)':'none')+';';
        sv.innerHTML='<path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="'+(g?'#FFD166':'#CCC')+'" stroke="'+(g?'#C8860A':'#AAA')+'" stroke-width="1.5"/>';
        cont.appendChild(sv);
    }
    const p=document.getElementById('panel-fin');
    if(p){p.classList.remove('oculto');requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.add('visible')));}
    _guardarProgreso();
}

async function _guardarProgreso() {
    const uid=localStorage.getItem('mk_usuario_id')||1;
    const pct=Math.round(E.aciertos/Math.max(1,E.aciertos+E.errores)*100);
    try{localStorage.setItem('mk_progreso_numeros',JSON.stringify({estrellas:E.estrellas,aciertos:E.aciertos,errores:E.errores,porcentaje:pct,fecha:new Date().toISOString()}));}catch(_){}
    try{await fetch('../../api/guardar-progreso.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({usuario_id:uid,juego:'numeros',estrellas:E.estrellas,nivel:E.nivel+1,aciertos:E.aciertos,errores:E.errores,porcentaje:pct})});}catch(e){console.info('[Números] sin backend');}
}

// ══════════════════════════════════════════════════════════════════════
// UI — INICIALIZACIÓN Y EVENTOS
// ══════════════════════════════════════════════════════════════════════

function _initUI() {
    const canvas = document.getElementById('canvas-numeros');
    let drag=false, mx=0, my=0;
    canvas.addEventListener('mousedown',e=>{mx=e.clientX;my=e.clientY;drag=false;});
    window.addEventListener('mousemove',e=>{if(Math.abs(e.clientX-mx)>5||Math.abs(e.clientY-my)>5)drag=true;});
    window.addEventListener('mouseup',()=>setTimeout(()=>drag=false,80));
    canvas.addEventListener('click',e=>{if(!drag)_handleClick(e);});
    canvas.addEventListener('touchend',e=>{if(e.changedTouches.length>0)_handleClick({clientX:e.changedTouches[0].clientX,clientY:e.changedTouches[0].clientY});});
    document.getElementById('btn-volver')?.addEventListener('click',()=>window.location.href='../../index.php');
    document.getElementById('btn-repetir')?.addEventListener('click',()=>{
        const p=document.getElementById('panel-fin');
        p?.classList.remove('visible'); setTimeout(()=>p?.classList.add('oculto'),400);
        E.panelMostrado=false; _limpiarEscenaJuego(); _startGame();
    });
    document.getElementById('btn-mundo')?.addEventListener('click',()=>window.location.href='../../index.php');
    _buildDots();
}

function _setBurbuja(texto, color) {
    const bur=document.getElementById('burbuja'); if(!bur)return;
    bur.textContent=texto; bur.style.borderColor=color||'#FF6B8A';
    bur.style.animation='none'; requestAnimationFrame(()=>{bur.style.animation='burIn .45s cubic-bezier(.34,1.56,.64,1) both';});
}

function _updateContador() {
    const nv=NIVELES[E.nivel];
    const el=document.getElementById('contador-seleccion');
    if(el) el.textContent=E.seleccionadas.length+' / '+nv.num;
}

function _buildDots(){
    const b=document.getElementById('puntos-nivel');if(!b)return;b.innerHTML='';
    NIVELES.forEach((_,i)=>{const d=document.createElement('div');d.className='dot';d.id='dot'+i;b.appendChild(d);});
}
function _actualizarDots(){
    NIVELES.forEach((_,i)=>{const d=document.getElementById('dot'+i);if(!d)return;d.className='dot';if(i<E.nivel)d.classList.add('hecho');if(i===E.nivel)d.classList.add('actual');});
}
function _actualizarHUD(){
    const n=document.getElementById('hud-nivel'),e=document.getElementById('hud-est-num');
    if(n)n.textContent='Nivel '+(E.nivel+1)+' / '+NIVELES.length;
    if(e)e.textContent=E.estrellas;
}
let _tt=null;
function _toast(msg,dur=2200){const el=document.getElementById('toast');if(!el)return;el.textContent=msg;el.classList.add('on');clearTimeout(_tt);_tt=setTimeout(()=>el.classList.remove('on'),dur);}

function _ensurePS(){if(document.getElementById('pst'))return;const s=document.createElement('style');s.id='pst';s.textContent='@keyframes pv{0%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.15)}}';document.head.appendChild(s);}
function _clearParticulas2D(){document.querySelectorAll('.part2d').forEach(e=>e.remove());}
function _burst(cx,cy,color,n=18){
    _ensurePS(); const capa=document.getElementById('capa-particulas');if(!capa)return;
    cx=cx??window.innerWidth/2; cy=cy??window.innerHeight/2;
    const c='#'+color.toString(16).padStart(6,'0');
    for(let i=0;i<n;i++){
        const p=document.createElement('div'); p.className='part2d';
        const t=6+Math.random()*14,a=Math.random()*360,r=28+Math.random()*88,dur=0.6+Math.random()*0.55;
        p.style.cssText='position:absolute;width:'+t+'px;height:'+t+'px;border-radius:50%;left:'+cx+'px;top:'+cy+'px;pointer-events:none;background:'+c+';animation:pv '+dur+'s ease-out forwards;--dx:'+Math.cos(a*Math.PI/180)*r+'px;--dy:'+Math.sin(a*Math.PI/180)*r+'px;';
        capa.appendChild(p); setTimeout(()=>p.remove(),(dur+0.2)*1000);
    }
}