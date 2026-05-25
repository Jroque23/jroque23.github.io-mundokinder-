/**
 * numeros_3d.js — Isla de los Números v2
 *
 * MEJORAS v2:
 *  ① Raycasting SOLO contra hitboxes — elimina clicks falsos en semillas/hojas
 *  ② Distribución de frutas con separación mínima garantizada (no colisiones)
 *  ③ Frutas 3D reales via GLB de poly.pizza (fresa, plátano, sandía, manzana)
 *     Naranja mantiene geometría procedimental rica.
 *
 * FIXES v2.1:
 *  ④ touchend usa preventDefault() + stopPropagation() → evita doble disparo
 *     touch→click que seleccionaba 2 frutas de golpe
 *  ⑤ Guard _clickEnProceso bloquea clicks simultáneos durante animación pop
 *  ⑥ Radio de detección 2D ajustado por DPR para móviles de alta densidad
 *
 * DINÁMICA (sin cambios):
 *  - Aparece el número del nivel (1-10) en 3D en el centro de la isla
 *  - Se reproduce audio: "El número N. Encuentra N [fruta]"
 *  - Aparecen N+1 frutas 3D mezcladas sobre la isla (las correctas + 1 distractora)
 *  - El niño selecciona exactamente N frutas del tipo correcto
 *  - Si acierta → audio correcto → siguiente nivel
 *  - Si falla   → audio error   → puede reintentar (pista a los 4 s)
 */
'use strict';

// ══════════════════════════════════════════════════════════════════════
// CONFIGURACIÓN
// ══════════════════════════════════════════════════════════════════════

const AUDIO_BASE = '../../publico/audio/numeros/';

const GLB_URLS = {
    fresa:   'https://static.poly.pizza/0aaffbda-0863-443b-b703-67ece2eba56a.glb',
    platano: 'https://static.poly.pizza/f3d8a507-c4e3-4ba5-8c06-036cde6bc756.glb',
    sandia:  'https://static.poly.pizza/67e341d9-1584-424d-b8c3-ec55effe4498.glb',
    manzana: 'https://static.poly.pizza/abddde72-bb29-4034-9516-0e6f1ceff856.glb',
};

const GLB_CONFIG = {
    fresa:   { targetRadius: 0.42, offsetY:  0.00, rotationFix: null },
    platano: { targetRadius: 0.62, offsetY:  0.00, rotationFix: null }, // más grande para mejor selección
    sandia:  { targetRadius: 0.44, offsetY:  0.00, rotationFix: null },
    manzana: { targetRadius: 0.42, offsetY:  0.00, rotationFix: { x: -Math.PI / 2, y: 0, z: 0 } },
};

const _glbCache = {};

const FRUTAS = {
    fresa:   { nombre:'fresa',   color:0xE53935, colorHoja:0x43A047, emoji:'🍓' },
    platano: { nombre:'plátano', color:0xFDD835, colorHoja:0x558B2F, emoji:'🍌' },
    manzana: { nombre:'manzana', color:0xF44336, colorHoja:0x2E7D32, emoji:'🍎' },
    naranja: { nombre:'naranja', color:0xFF6F00, colorHoja:0x33691E, emoji:'🍊' },
    sandia:  { nombre:'sandía',  color:0x4CAF50, colorStripe:0x388E3C, colorPulpa:0xE53935, emoji:'🍉' },
};

// Nivel N → N frutas correctas + 1 distractora = N+1 frutas en pantalla
const NIVELES = [
    { num:1,  fruta:'fresa',   distractoras:['platano'],  total:2  },
    { num:2,  fruta:'platano', distractoras:['fresa'],    total:3  },
    { num:3,  fruta:'manzana', distractoras:['sandia'],   total:4  },
    { num:4,  fruta:'naranja', distractoras:['platano'],  total:5  },
    { num:5,  fruta:'sandia',  distractoras:['manzana'],  total:6  },
    { num:6,  fruta:'fresa',   distractoras:['naranja'],  total:7  },
    { num:7,  fruta:'platano', distractoras:['sandia'],   total:8  },
    { num:8,  fruta:'manzana', distractoras:['fresa'],    total:9  },
    { num:9,  fruta:'naranja', distractoras:['platano'],  total:10 },
    { num:10, fruta:'sandia',  distractoras:['manzana'],  total:11 },
];

// ══════════════════════════════════════════════════════════════════════
// ESTADO
// ══════════════════════════════════════════════════════════════════════

const E = {
    nivel:         0,
    seleccionadas: [],
    frutasMesh:    [],
    hitboxUUIDs:   new Set(),
    hitboxArray:   [],
    pausado:       false,
    juegoActivo:   false,
    panelMostrado: false,
    aciertos:      0,
    errores:       0,
    estrellas:     0,
    racha:         0,
    pistaTimer:    null,
    numeroMesh:    null,
};

// ══════════════════════════════════════════════════════════════════════
// THREE.JS
// ══════════════════════════════════════════════════════════════════════

let escena, camara, renderer, raycaster, mouse, gltfLoader;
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

    // CRÍTICO: el callback solo se ejecuta UNA vez.
    // Sin esta guardia: onerror + .catch() disparan done() dos veces
    // → _cargarNivel se llama dos veces → frutas duplicadas en escena.
    let _llamado = false;
    const done = () => {
        if (_llamado) return;
        _llamado = true;
        if (ind) ind.classList.remove('on');
        if (cb) cb();
    };
    _aud.onended = done;
    _aud.onerror = done;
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
    if (escena && renderer) {
        _precargarGLBs().then(() => {
            _startGame();
            _loop();
        });
    } else {
        const bur = document.getElementById('burbuja');
        if (bur) bur.textContent = 'Error al cargar Three.js';
        console.error('[Números] Three.js no inicializó — revisa la consola');
    }
});

// ══════════════════════════════════════════════════════════════════════
// CARGA DE GLBs
// ══════════════════════════════════════════════════════════════════════

function _cargarGLB(tipo) {
    return new Promise(resolve => {
        if (_glbCache[tipo]) { resolve(_glbCache[tipo]); return; }
        if (!gltfLoader)     { resolve(null); return; }
        gltfLoader.load(
            GLB_URLS[tipo],
            gltf => {
                gltf.scene.traverse(o => {
                    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
                });
                _glbCache[tipo] = gltf.scene;
                resolve(gltf.scene);
            },
            undefined,
            err => {
                console.warn('[Números] GLB no cargó para', tipo, err);
                resolve(null);
            }
        );
    });
}

async function _precargarGLBs() {
    const tipos  = Object.keys(GLB_URLS);
    const emojis = { fresa:'🍓', platano:'🍌', sandia:'🍉', manzana:'🍎' };
    let cargados = 0;
    await Promise.all(tipos.map(t => _cargarGLB(t).then(() => {
        cargados++;
        const bur = document.getElementById('burbuja');
        if (bur) bur.textContent = emojis[t] + ' Cargando... ' + Math.round(cargados/tipos.length*100) + '%';
    })));
    console.log('[Números] GLBs listos:', Object.keys(_glbCache));
}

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

    try {
        if (typeof THREE.GLTFLoader !== 'undefined')      gltfLoader = new THREE.GLTFLoader();
        else if (typeof GLTFLoader  !== 'undefined')      gltfLoader = new GLTFLoader();
        else console.warn('[Números] GLTFLoader no encontrado — frutas usarán geometría fallback');
    } catch(e) { console.warn('[Números] Error GLTFLoader:', e); }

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
    const front = new THREE.DirectionalLight(0xFFEEDD, 0.35);
    front.position.set(0, 4, 14);
    escena.add(front);
}

// ══════════════════════════════════════════════════════════════════════
// ENTORNO 3D
// ══════════════════════════════════════════════════════════════════════

function _dark(h, f) {
    return ((Math.round(((h>>16)&0xFF)*(1-f)))<<16)
         | ((Math.round(((h>> 8)&0xFF)*(1-f)))<< 8)
         |   Math.round(( h      &0xFF)*(1-f));
}
function _mL(c) { return new THREE.MeshLambertMaterial({ color:c }); }

function _crearEntorno() {
    const solM = new THREE.Mesh(new THREE.SphereGeometry(2.2,20,16), new THREE.MeshBasicMaterial({color:0xFFF59D}));
    solM.position.set(22,22,-25); escena.add(solM);
    for (let i=0;i<8;i++) {
        const a=(i/8)*Math.PI*2;
        const r=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.03,3.5,5),new THREE.MeshBasicMaterial({color:0xFFEE58}));
        r.position.set(22+Math.cos(a)*4,22+Math.sin(a)*4,-25); r.rotation.z=a; escena.add(r);
    }
    const geo=new THREE.PlaneGeometry(100,100,38,38), pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getY(i);pos.setZ(i,Math.sin(x*0.18)*Math.cos(z*0.22)*0.5+Math.sin(x*0.35+1)*Math.sin(z*0.3)*0.25);}
    geo.computeVertexNormals();
    const suelo=new THREE.Mesh(geo,_mL(0x4CAF50));
    suelo.rotation.x=-Math.PI/2; suelo.position.y=-1.8; suelo.receiveShadow=true; escena.add(suelo);
    const isla=new THREE.Mesh(new THREE.CylinderGeometry(6.0,5.0,1.0,22),_mL(0x8D6E63));
    isla.position.y=-1.3; isla.castShadow=isla.receiveShadow=true; escena.add(isla);
    const hierba=new THREE.Mesh(new THREE.CylinderGeometry(6.15,6.15,0.30,22),_mL(0x66BB6A));
    hierba.position.y=-0.73; escena.add(hierba);
    const borde=new THREE.Mesh(new THREE.TorusGeometry(6.15,0.28,8,24),_mL(0xFFD700));
    borde.rotation.x=Math.PI/2; borde.position.y=-0.70; escena.add(borde);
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
    const rMat=new THREE.MeshPhongMaterial({color:0x29B6F6,specular:0xFFFFFF,shininess:80,transparent:true,opacity:0.78});
    [[10,-8,2,5],[7,-4,1.8,4],[4,0,1.6,4],[1,4,1.5,5]].forEach(([x,z,w,l])=>{
        const m=new THREE.Mesh(new THREE.BoxGeometry(w,0.15,l),rMat); m.position.set(x,-1.72,z); escena.add(m);
    });
    _cascada=new THREE.Mesh(new THREE.BoxGeometry(1.3,6,0.35),new THREE.MeshPhongMaterial({color:0x81D4FA,specular:0xFFFFFF,shininess:100,transparent:true,opacity:0.75}));
    _cascada.position.set(5.2,1.2,-17.5); escena.add(_cascada);
    _arcoiris=new THREE.Group();
    [0xFF1744,0xFF6D00,0xFFD600,0x00E676,0x2979FF,0xAA00FF].forEach((c,i)=>{
        _arcoiris.add(new THREE.Mesh(new THREE.TorusGeometry(11+i*1.4,0.52,8,50,Math.PI),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.62-i*0.03})));
    });
    _arcoiris.position.set(-4,2,-20); _arcoiris.rotation.set(-0.08,0.22,0); escena.add(_arcoiris);
    [[-9,2,1.1,0x2E7D32],[9,2,1.0,0x388E3C],[-11,-2,0.9,0x1B5E20],[11,-2,1.1,0x43A047],
     [-7,8,1.0,0x33691E],[7,8,0.9,0x2E7D32],[-12,6,1.2,0x388E3C],[12,6,1.0,0x1B5E20],
     [-5,-10,0.9,0x43A047],[5,-10,1.0,0x2E7D32],[0,12,1.1,0x388E3C],
     [-8,-8,0.85,0x33691E],[8,-8,0.95,0x2E7D32],[-14,0,1.0,0x43A047],[14,0,0.9,0x388E3C]
    ].forEach(([x,z,s,c],idx)=>{
        const g=_crearArbol(c,s); g.position.set(x,-1.8,z); escena.add(g);
        _arboles.push({g,sp:0.8+Math.random()*0.6,ph:idx*0.71,amp:0.02+Math.random()*0.015});
    });
    const fc=[0xFF5252,0xFF9800,0xFFEB3B,0xEC407A,0xAB47BC,0x26C6DA];
    for(let i=0;i<55;i++){
        const fa=Math.random()*Math.PI*2,fd=7+Math.random()*12,fx=Math.cos(fa)*fd,fz=Math.sin(fa)*fd;
        const t=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.45,5),_mL(0x558B2F)); t.position.set(fx,-1.55,fz); escena.add(t);
        const f=new THREE.Mesh(new THREE.SphereGeometry(0.12+Math.random()*0.07,6,5),_mL(fc[Math.floor(Math.random()*fc.length)])); f.position.set(fx,-1.32,fz); escena.add(f);
    }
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
    if (!renderer || !escena || !camara) return;
    requestAnimationFrame(_loop);
    const t=Date.now()*0.001, dt=Math.min(t-_lt,0.05); _lt=t;
    E.frutasMesh.forEach(fm=>{
        if(fm.grupo) fm.grupo.position.y = fm.yBase + Math.sin(t*2.2 + fm.off)*0.10;
    });
    if(E.numeroMesh) E.numeroMesh.rotation.y=Math.sin(t*0.8)*0.18;
    _nubes.forEach(n=>{n.position.x+=n.userData.v;if(n.position.x>25)n.position.x=-25;});
    _arboles.forEach(a=>{a.g.rotation.z=Math.sin(t*a.sp+a.ph)*a.amp;});
    if(_cascada)  _cascada.material.opacity=0.62+Math.sin(t*3.5)*0.13;
    if(_arcoiris) _arcoiris.children.forEach((c,i)=>{c.material.opacity=0.52+Math.sin(t*0.8+i*0.3)*0.12;});
    if (renderer && escena && camara) {
        renderer.render(escena, camara);
        _actualizarCoords2D();
    }
}

// _coords2D ahora guarda el bbox 2D real de cada fruta proyectado en pantalla:
//   { cx, cy, minX, maxX, minY, maxY }
// Esto permite detectar clicks en cualquier parte del modelo, no solo en su centro.
const _coords2D = {};
const _tmpV3    = new THREE.Vector3();
const _tmpBox3  = new THREE.Box3();

// Puntos del bbox 3D del hitbox que proyectamos a pantalla
const _bboxPuntos = [
    new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
    new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
];

function _actualizarCoords2D() {
    if (!camara || !renderer) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const W = rect.width, H = rect.height;

    for (const fm of E.frutasMesh) {
        if (!fm.grupo) continue;

        // Calcular bbox 3D del grupo completo (modelo GLB incluido)
        _tmpBox3.setFromObject(fm.grupo);

        // Añadir margen extra en XZ para modelos alargados (plátano)
        // Padding proporcional al tamaño del bbox
        const size = _tmpBox3.getSize(new THREE.Vector3());
        const padX = Math.max(0.20, size.x * 0.25);
        const padY = Math.max(0.15, size.y * 0.20);
        const padZ = Math.max(0.20, size.z * 0.25);
        _tmpBox3.min.x -= padX; _tmpBox3.max.x += padX;
        _tmpBox3.min.y -= padY; _tmpBox3.max.y += padY;
        _tmpBox3.min.z -= padZ; _tmpBox3.max.z += padZ;

        // Las 8 esquinas del bbox expandido
        const mn = _tmpBox3.min, mx = _tmpBox3.max;
        _bboxPuntos[0].set(mn.x, mn.y, mn.z);
        _bboxPuntos[1].set(mx.x, mn.y, mn.z);
        _bboxPuntos[2].set(mn.x, mx.y, mn.z);
        _bboxPuntos[3].set(mx.x, mx.y, mn.z);
        _bboxPuntos[4].set(mn.x, mn.y, mx.z);
        _bboxPuntos[5].set(mx.x, mn.y, mx.z);
        _bboxPuntos[6].set(mn.x, mx.y, mx.z);
        _bboxPuntos[7].set(mx.x, mx.y, mx.z);

        // Proyectar cada esquina a pantalla y calcular el rect 2D envolvente
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const p of _bboxPuntos) {
            p.project(camara);
            const sx = ( p.x + 1) / 2 * W;
            const sy = (-p.y + 1) / 2 * H;
            if (sx < minX) minX = sx;
            if (sx > maxX) maxX = sx;
            if (sy < minY) minY = sy;
            if (sy > maxY) maxY = sy;
        }

        _coords2D[fm.id] = {
            cx: (minX + maxX) / 2,
            cy: (minY + maxY) / 2,
            minX, maxX, minY, maxY,
        };
    }
}

// ══════════════════════════════════════════════════════════════════════
// FRUTAS 3D
// ══════════════════════════════════════════════════════════════════════

function _ph(color, specular=0xFFFFFF, shininess=60, emissive=null, ei=0.05) {
    return new THREE.MeshPhongMaterial({
        color, specular, shininess,
        emissive: emissive ?? color, emissiveIntensity: ei,
    });
}
function _lb(color) { return new THREE.MeshLambertMaterial({ color }); }
function _texturaPiel(colorHex, fn) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#' + colorHex.toString(16).padStart(6,'0');
    ctx.fillRect(0,0,256,256);
    fn(ctx, 256);
    const t = new THREE.CanvasTexture(cv);
    t.needsUpdate = true;
    return t;
}

function _crearFruta(tipo) {
    const hitbox = new THREE.Mesh(
        new THREE.SphereGeometry(0.50, 8, 6),
        new THREE.MeshBasicMaterial({
            colorWrite: false,
            depthWrite: false,
            side: THREE.FrontSide,
        })
    );
    hitbox.userData.esFruta = true;
    hitbox.userData.tipo    = tipo;
    hitbox.userData.hitbox  = hitbox;

    const cached = _glbCache[tipo];
    if (cached) {
        const modelo = cached.clone(true);
        const cfg    = GLB_CONFIG[tipo] || { targetRadius: 0.42, offsetY: 0, rotationFix: null };
        const box0  = new THREE.Box3().setFromObject(modelo);
        const size0 = box0.getSize(new THREE.Vector3());
        const maxDim = Math.max(size0.x, size0.y, size0.z);
        const escala = maxDim > 0 ? (cfg.targetRadius * 2) / maxDim : 1;
        modelo.scale.setScalar(escala);
        if (cfg.rotationFix) {
            modelo.rotation.set(cfg.rotationFix.x, cfg.rotationFix.y, cfg.rotationFix.z);
        }
        modelo.updateMatrixWorld(true);
        const box1   = new THREE.Box3().setFromObject(modelo);
        const center = box1.getCenter(new THREE.Vector3());
        modelo.position.sub(center);
        modelo.position.y += (cfg.offsetY || 0);
        modelo.traverse(o => { delete o.userData.esFruta; });
        hitbox.add(modelo);
    } else {
        const proc = _crearFrutaProcedimental(tipo);
        hitbox.add(proc);
    }

    hitbox.userData.tipo = tipo;
    return hitbox;
}

function _crearFrutaProcedimental(tipo) {
    const g = new THREE.Group();

    if (tipo === 'fresa') {
        const matCuerpo = _ph(0xCC2222, 0xFF8A80, 90, 0xAA1100, 0.06);
        matCuerpo.map = _texturaPiel(0xCC2222, (ctx, S) => {
            for (let i = 0; i < 60; i++) {
                ctx.fillStyle = `rgba(80,0,0,${0.08+Math.random()*0.10})`;
                ctx.beginPath();
                ctx.ellipse(Math.random()*S, Math.random()*S, 4+Math.random()*8, 3+Math.random()*6, Math.random()*Math.PI, 0, Math.PI*2);
                ctx.fill();
            }
        });
        const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), matCuerpo);
        cuerpo.scale.set(0.92, 1.18, 0.92); g.add(cuerpo);
        const punta = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 14), _ph(0xBB1111, 0xFF8A80, 70));
        punta.position.y = -0.42; g.add(punta);
        for (let i = 0; i < 22; i++) {
            const theta=(Math.random()*0.72+0.12)*Math.PI, phi=Math.random()*Math.PI*2, r=0.41;
            const sem=new THREE.Mesh(new THREE.SphereGeometry(0.026,6,5),_ph(0xF9A825,0xFFF176,50));
            sem.position.set(Math.sin(theta)*Math.cos(phi)*r*0.92,Math.sin(theta)*Math.sin(phi)*r*1.15,Math.cos(theta)*r);
            sem.scale.set(0.55,1.1,0.55); g.add(sem);
        }
        const matSep=_ph(0x2E7D32,0xA5D6A7,35,0x1B5E20,0.04);
        for (let i=0;i<7;i++){const a=(i/7)*Math.PI*2;const sep=new THREE.Mesh(new THREE.SphereGeometry(0.13,8,6),matSep);sep.scale.set(0.38,0.28,1.3);sep.position.set(Math.cos(a)*0.22,0.46,Math.sin(a)*0.22);sep.rotation.z=Math.PI/8;g.add(sep);}
        for (let i=0;i<7;i++){const a=(i/7+0.5/7)*Math.PI*2;const sep=new THREE.Mesh(new THREE.SphereGeometry(0.09,6,5),matSep);sep.scale.set(0.35,0.25,1.1);sep.position.set(Math.cos(a)*0.18,0.50,Math.sin(a)*0.18);g.add(sep);}
        const tallo=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.022,0.32,8),_lb(0x388E3C));tallo.position.set(0.04,0.64,0);tallo.rotation.z=0.18;g.add(tallo);

    } else if (tipo === 'platano') {
        const matP=_ph(0xF9C300,0xFFF9C4,55,0xE5A800,0.05);
        matP.map=_texturaPiel(0xF9C300,(ctx,S)=>{for(let n=0;n<5;n++){const x=S*(0.15+n*0.17);ctx.strokeStyle=`rgba(180,110,0,0.18)`;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+12,S);ctx.stroke();}});
        const N=14;
        for(let i=0;i<N;i++){const t=i/(N-1);const angle=t*1.15-0.58;const rx=0.125-t*0.042;const seg=new THREE.Mesh(new THREE.SphereGeometry(1,8,7),matP);seg.scale.set(rx,0.50,rx*0.80);seg.position.set(Math.sin(angle)*0.62,(t-0.5)*1.06,0);g.add(seg);}
        const matTip=_ph(0x5D4037,0x8D6E63,30);
        [-1,1].forEach(side=>{const t=side<0?0:1;const angle=t*1.15-0.58;const tip=new THREE.Mesh(new THREE.SphereGeometry(0.058,7,6),matTip);tip.position.set(Math.sin(angle)*0.62,(t-0.5)*1.10,0);g.add(tip);});
        const matCosta=_ph(0xD4A800,0xFFF9C4,30,0xC8960A,0.03);
        for(let k=0;k<3;k++){const aK=(k/3)*Math.PI*2/1.5;for(let i=1;i<N-1;i++){const t=i/(N-1);const angle=t*1.15-0.58;const rx=0.125-t*0.042;const rib=new THREE.Mesh(new THREE.SphereGeometry(0.018,4,4),matCosta);rib.position.set(Math.sin(angle)*0.62+Math.cos(aK)*rx*0.82,(t-0.5)*1.06,Math.sin(aK)*rx*0.60);g.add(rib);}}
        const tallo=new THREE.Mesh(new THREE.CylinderGeometry(0.038,0.028,0.22,8),_lb(0x4E342E));tallo.position.set(-0.02,-0.64,0);tallo.rotation.z=0.3;g.add(tallo);

    } else if (tipo === 'manzana') {
        const matManz=_ph(0xDD2222,0xFF8A80,100,0xBB1100,0.07);
        matManz.map=_texturaPiel(0xDD2222,(ctx,S)=>{const grd=ctx.createLinearGradient(0,0,S,0);grd.addColorStop(0,'rgba(255,100,100,0.18)');grd.addColorStop(0.55,'rgba(0,0,0,0)');grd.addColorStop(1,'rgba(0,0,0,0.12)');ctx.fillStyle=grd;ctx.fillRect(0,0,S,S);});
        const cuerpo=new THREE.Mesh(new THREE.SphereGeometry(0.44,22,16),matManz);cuerpo.scale.set(1,0.90,1);g.add(cuerpo);
        const hSup=new THREE.Mesh(new THREE.SphereGeometry(0.13,12,8),_ph(0xAA0000,0xFF8A80,50));hSup.scale.set(1,0.38,1);hSup.position.y=0.37;g.add(hSup);
        const hInf=new THREE.Mesh(new THREE.SphereGeometry(0.12,12,8),_ph(0xAA0000,0xFF8A80,50));hInf.scale.set(1,0.35,1);hInf.position.y=-0.37;g.add(hInf);
        const tallo=new THREE.Mesh(new THREE.CylinderGeometry(0.038,0.025,0.35,8),_lb(0x3E2723));tallo.position.set(0.04,0.50,0);tallo.rotation.z=0.18;g.add(tallo);
        const matHoja=_ph(0x388E3C,0xA5D6A7,28);
        const hoja=new THREE.Mesh(new THREE.SphereGeometry(0.19,10,7),matHoja);hoja.scale.set(1.5,0.22,0.85);hoja.position.set(0.20,0.56,0);hoja.rotation.z=-0.45;g.add(hoja);
        const hoja2=new THREE.Mesh(new THREE.SphereGeometry(0.13,8,6),matHoja);hoja2.scale.set(1.2,0.20,0.75);hoja2.position.set(-0.16,0.54,0.08);hoja2.rotation.z=0.55;g.add(hoja2);
        const brillo=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,7),new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:0.28}));brillo.position.set(0.20,0.22,0.33);g.add(brillo);

    } else if (tipo === 'naranja') {
        const matNar=_ph(0xFF7400,0xFFCC80,50,0xE06000,0.06);
        matNar.map=_texturaPiel(0xFF7400,(ctx,S)=>{for(let i=0;i<180;i++){const r=1.5+Math.random()*3;ctx.fillStyle=`rgba(${Math.random()>0.5?'255,120,0':'180,60,0'},${0.06+Math.random()*0.10})`;ctx.beginPath();ctx.arc(Math.random()*S,Math.random()*S,r,0,Math.PI*2);ctx.fill();}});
        const cuerpo=new THREE.Mesh(new THREE.SphereGeometry(0.44,22,16),matNar);g.add(cuerpo);
        const ombligo=new THREE.Mesh(new THREE.SphereGeometry(0.10,10,8),_ph(0xCC5200,0xFFCC80,30));ombligo.scale.set(1,0.32,1);ombligo.position.y=-0.39;g.add(ombligo);
        const anilloOmb=new THREE.Mesh(new THREE.TorusGeometry(0.09,0.022,7,16),_lb(0xCC5500));anilloOmb.rotation.x=Math.PI/2;anilloOmb.position.y=-0.40;g.add(anilloOmb);
        for(let i=0;i<10;i++){const a=(i/10)*Math.PI*2;const seg=new THREE.Mesh(new THREE.TorusGeometry(0.43,0.012,4,28,Math.PI),_lb(0xD45F00));seg.rotation.y=a;seg.rotation.x=Math.PI/2;g.add(seg);}
        const tallo=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.020,0.18,7),_lb(0x4E342E));tallo.position.y=0.47;g.add(tallo);
        const matHoja=_ph(0x2E7D32,0xA5D6A7,25);
        const hoja=new THREE.Mesh(new THREE.SphereGeometry(0.18,10,7),matHoja);hoja.scale.set(1.55,0.22,0.80);hoja.position.set(0.19,0.54,0);hoja.rotation.z=-0.50;g.add(hoja);

    } else if (tipo === 'sandia') {
        const matCorteza=_ph(0x2E7D32,0xA5D6A7,30,0x1B5E20,0.04);
        matCorteza.map=_texturaPiel(0x2E7D32,(ctx,S)=>{for(let n=0;n<9;n++){const a=(n/9)*Math.PI*2;ctx.strokeStyle='rgba(20,60,20,0.30)';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(S/2,S/2);ctx.lineTo(S/2+Math.cos(a)*S,S/2+Math.sin(a)*S);ctx.stroke();}});
        const corteza=new THREE.Mesh(new THREE.SphereGeometry(0.52,22,14,0,Math.PI*2,0,Math.PI/2),matCorteza);corteza.rotation.x=Math.PI;g.add(corteza);
        const blanca=new THREE.Mesh(new THREE.SphereGeometry(0.47,20,12,0,Math.PI*2,0,Math.PI/2),_lb(0xF5F5F5));blanca.rotation.x=Math.PI;g.add(blanca);
        const matPulpa=_ph(0xE53935,0xFF8A80,55,0xC62828,0.08);
        const pulpa=new THREE.Mesh(new THREE.SphereGeometry(0.43,20,12,0,Math.PI*2,0,Math.PI/2),matPulpa);pulpa.rotation.x=Math.PI;g.add(pulpa);
        const matRaya=_lb(0x1A5C1A);
        for(let i=0;i<9;i++){const a=(i/9)*Math.PI*2;const raya=new THREE.Mesh(new THREE.TorusGeometry(0.50,0.016,4,28,Math.PI*0.42),matRaya);raya.rotation.y=a;raya.rotation.x=-Math.PI/2;g.add(raya);}
        const matSem=_lb(0x111111);
        for(let i=0;i<14;i++){const a=Math.random()*Math.PI*2;const r=Math.random()*0.28;const sem=new THREE.Mesh(new THREE.SphereGeometry(0.036,7,5),matSem);sem.position.set(Math.cos(a)*r,0.015,Math.sin(a)*r);sem.scale.set(1,0.40,0.60);sem.rotation.y=a;g.add(sem);}
        const cara=new THREE.Mesh(new THREE.CircleGeometry(0.43,24),_ph(0xE53935,0xFF8A80,40));cara.rotation.x=-Math.PI/2;cara.position.y=0.012;g.add(cara);
        g.rotation.x=-Math.PI/2; g.position.y+=0.05;
    }

    return g;
}

// ══════════════════════════════════════════════════════════════════════
// DISTRIBUCIÓN CON SEPARACIÓN MÍNIMA GARANTIZADA
// ══════════════════════════════════════════════════════════════════════

const HITBOX_R   = 0.46;
const SEP_MIN    = 1.50;
const ISLA_R     = 5.20;
const ISLA_R_MIN = 0.80;

// Zona prohibida: rectángulo donde aparece el bloque del número.
// El bloque está en position(0, 2.2, -1.5) escala 1.4 →
// ocupa aprox X: ±2.2, Z: -3.5 … 0.5  (con margen generoso)
const ZONA_PROHIBIDA = { minX: -2.2, maxX: 2.2, minZ: -3.8, maxZ: 0.8 };

function _enZonaProhibida(x, z) {
    return x >= ZONA_PROHIBIDA.minX && x <= ZONA_PROHIBIDA.maxX &&
           z >= ZONA_PROHIBIDA.minZ && z <= ZONA_PROHIBIDA.maxZ;
}

// Empuja un punto fuera de la zona prohibida al punto más cercano
// en el borde de dicha zona (en el eje más corto).
function _expulsarDeZona(x, z) {
    if (!_enZonaProhibida(x, z)) return { x, z };
    const zp = ZONA_PROHIBIDA;
    const distL = x - zp.minX;   // distancia al borde izquierdo
    const distR = zp.maxX - x;   // distancia al borde derecho
    const distT = z - zp.minZ;   // distancia al borde trasero
    const distB = zp.maxZ - z;   // distancia al borde frontal
    const minD  = Math.min(distL, distR, distT, distB);
    if      (minD === distL) return { x: zp.minX - 0.10, z };
    else if (minD === distR) return { x: zp.maxX + 0.10, z };
    else if (minD === distT) return { x, z: zp.minZ - 0.10 };
    else                     return { x, z: zp.maxZ + 0.10 };
}

function _generarPosiciones(n) {
    const pos = [];
    const MAX_INTENTOS = 180;  // más intentos para respetar zona prohibida

    for (let i = 0; i < n; i++) {
        let mejor = null, mejorSolape = Infinity;
        for (let intento = 0; intento < MAX_INTENTOS; intento++) {
            const ang = Math.random() * Math.PI * 2;
            const r   = ISLA_R_MIN + Math.random() * (ISLA_R - ISLA_R_MIN);
            let cx  = Math.cos(ang) * r;
            let cz  = Math.sin(ang) * r;

            // Rechazar posiciones dentro de la zona prohibida
            if (_enZonaProhibida(cx, cz)) continue;

            let minDist = Infinity;
            for (const p of pos) {
                const d = Math.hypot(cx - p.x, cz - p.z);
                if (d < minDist) minDist = d;
            }
            if (minDist >= SEP_MIN || pos.length === 0) {
                mejor = { x: cx, y: 0.25, z: cz };
                break;
            }
            if (minDist > mejorSolape) {
                mejorSolape = minDist;
                mejor = { x: cx, y: 0.25, z: cz };
            }
        }
        if (mejorSolape < SEP_MIN && pos.length > 0) {
            let fx = mejor.x, fz = mejor.z;
            for (let paso = 0; paso < 60; paso++) {
                let dx = 0, dz = 0;
                for (const p of pos) {
                    const ex = fx - p.x, ez = fz - p.z;
                    const d  = Math.hypot(ex, ez) + 0.001;
                    if (d < SEP_MIN) { const f = (SEP_MIN - d) / d; dx += ex * f; dz += ez * f; }
                }
                fx += dx * 0.5; fz += dz * 0.5;
                // Respetar límites de isla
                const rr = Math.hypot(fx, fz);
                if (rr > ISLA_R) { fx *= ISLA_R/rr; fz *= ISLA_R/rr; }
                if (rr < ISLA_R_MIN) { const a2=Math.atan2(fz,fx); fx=Math.cos(a2)*ISLA_R_MIN; fz=Math.sin(a2)*ISLA_R_MIN; }
                // Respetar zona prohibida del número
                if (_enZonaProhibida(fx, fz)) { const e = _expulsarDeZona(fx, fz); fx = e.x; fz = e.z; }
            }
            mejor = { x: fx, y: 0.25, z: fz };
        }
        pos.push(mejor);
    }
    for (let i = pos.length-1; i > 0; i--) {
        const j = Math.floor(Math.random()*(i+1));
        [pos[i],pos[j]] = [pos[j],pos[i]];
    }
    return pos;
}

// ══════════════════════════════════════════════════════════════════════
// NÚMEROS 3D
// ══════════════════════════════════════════════════════════════════════

function _crearNumero3D(num) {
    const g = new THREE.Group();
    const PALETA = [
        0xFF6B9D, 0x4ECDC4, 0x95D97D, 0xFFD93D, 0xAB7DF8,
        0xFF8C00, 0x00BCD4, 0xFF5722, 0x8BC34A, 0xE91E63,
    ];
    const color  = PALETA[(num - 1) % PALETA.length];
    const isWide = (num === 10);
    const bW     = isWide ? 1.12 : 0.90;
    const bH     = 1.00;
    const bR     = 0.18;

    const shBase = new THREE.Shape();
    shBase.moveTo(-bW+bR,-bH); shBase.lineTo(bW-bR,-bH);
    shBase.quadraticCurveTo(bW,-bH,bW,-bH+bR); shBase.lineTo(bW,bH-bR);
    shBase.quadraticCurveTo(bW,bH,bW-bR,bH); shBase.lineTo(-bW+bR,bH);
    shBase.quadraticCurveTo(-bW,bH,-bW,bH-bR); shBase.lineTo(-bW,-bH+bR);
    shBase.quadraticCurveTo(-bW,-bH,-bW+bR,-bH);
    const extBase = new THREE.ExtrudeGeometry(shBase, {
        depth:0.55, bevelEnabled:true,
        bevelThickness:0.10, bevelSize:0.08, bevelSegments:5,
    });
    extBase.center();
    const bloque = new THREE.Mesh(extBase, new THREE.MeshLambertMaterial({ color }));
    bloque.castShadow = bloque.receiveShadow = true;
    g.add(bloque);

    const bW2=bW+0.06, bH2=bH+0.06, bR2=bR+0.05;
    const shBorde = new THREE.Shape();
    shBorde.moveTo(-bW2+bR2,-bH2); shBorde.lineTo(bW2-bR2,-bH2);
    shBorde.quadraticCurveTo(bW2,-bH2,bW2,-bH2+bR2); shBorde.lineTo(bW2,bH2-bR2);
    shBorde.quadraticCurveTo(bW2,bH2,bW2-bR2,bH2); shBorde.lineTo(-bW2+bR2,bH2);
    shBorde.quadraticCurveTo(-bW2,bH2,-bW2,bH2-bR2); shBorde.lineTo(-bW2,-bH2+bR2);
    shBorde.quadraticCurveTo(-bW2,-bH2,-bW2+bR2,-bH2);
    const extBorde = new THREE.ExtrudeGeometry(shBorde,{depth:0.08,bevelEnabled:false});
    extBorde.center();
    g.add(new THREE.Mesh(extBorde,
        new THREE.MeshLambertMaterial({color:0xFFFFFF,transparent:true,opacity:0.85})
    ));

    const planeW = isWide ? bW * 1.50 : bH * 1.35;
    const planeH = bH * 1.35;
    const planeMat = new THREE.MeshBasicMaterial({
        side: THREE.FrontSide, depthTest: false, depthWrite: false,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), planeMat);
    plane.position.z = 0.50; plane.renderOrder = 1;
    g.add(plane);

    function dibujar(usarBaloo) {
        const SIZE = 512;
        const cv   = document.createElement('canvas');
        cv.width   = cv.height = SIZE;
        const ctx  = cv.getContext('2d');
        const hex  = '#' + color.toString(16).padStart(6, '0');
        ctx.fillStyle = hex;
        ctx.beginPath();
        const pad = 12, r = 48;
        ctx.moveTo(pad+r, pad); ctx.lineTo(SIZE-pad-r, pad);
        ctx.quadraticCurveTo(SIZE-pad, pad, SIZE-pad, pad+r);
        ctx.lineTo(SIZE-pad, SIZE-pad-r);
        ctx.quadraticCurveTo(SIZE-pad, SIZE-pad, SIZE-pad-r, SIZE-pad);
        ctx.lineTo(pad+r, SIZE-pad);
        ctx.quadraticCurveTo(pad, SIZE-pad, pad, SIZE-pad-r);
        ctx.lineTo(pad, pad+r);
        ctx.quadraticCurveTo(pad, pad, pad+r, pad);
        ctx.closePath(); ctx.fill();
        const fs  = (num === 10) ? 240 : 320;
        const fam = usarBaloo
            ? "'Baloo 2', 'Nunito', 'Arial Rounded MT Bold', sans-serif"
            : "'Nunito', 'Arial Rounded MT Bold', Arial Black, sans-serif";
        ctx.font = `900 ${fs}px ${fam}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 16;
        ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 6;
        const darkenHex = '#' + _dark(color, 0.28).toString(16).padStart(6,'0');
        ctx.strokeStyle = darkenHex; ctx.lineWidth = 28; ctx.lineJoin = 'round';
        ctx.strokeText(String(num), SIZE/2, SIZE/2 + 12);
        ctx.shadowColor = 'transparent'; ctx.fillStyle = '#FFFFFF';
        ctx.fillText(String(num), SIZE/2, SIZE/2 + 12);
        const grd = ctx.createRadialGradient(SIZE*0.30, SIZE*0.26, 0, SIZE*0.30, SIZE*0.26, SIZE*0.18);
        grd.addColorStop(0, 'rgba(255,255,255,0.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, SIZE, SIZE);
        const tex = new THREE.CanvasTexture(cv);
        tex.needsUpdate = true;
        return tex;
    }
    planeMat.map = dibujar(false);
    planeMat.needsUpdate = true;
    if (document.fonts && document.fonts.load) {
        document.fonts.load("900 200px 'Baloo 2'").then(() => {
            planeMat.map = dibujar(true);
            planeMat.needsUpdate = true;
        }).catch(() => {});
    }

    const peana = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.70, 0.26, 22),
        new THREE.MeshLambertMaterial({ color: _dark(color, 0.22) })
    );
    peana.position.y = -1.22; peana.castShadow = peana.receiveShadow = true;
    g.add(peana);
    const anillo = new THREE.Mesh(
        new THREE.TorusGeometry(0.64, 0.058, 8, 22),
        new THREE.MeshLambertMaterial({ color: 0xFFD166 })
    );
    anillo.rotation.x = Math.PI/2; anillo.position.y = -1.08;
    g.add(anillo);
    return g;
}

// ══════════════════════════════════════════════════════════════════════
// LÓGICA DEL JUEGO
// ══════════════════════════════════════════════════════════════════════

function _startGame() {
    E.nivel=0; E.aciertos=0; E.errores=0; E.estrellas=0; E.racha=0;
    E.juegoActivo=true; E.pausado=false; E.panelMostrado=false;
    _aciertoEnCurso = false;
    _cargandoNivel = false;  // reset guardia al iniciar
    _cargarNivel(0);
}

let _cargandoNivel = false;

function _cargarNivel(idx) {
    if (idx >= NIVELES.length) { _finJuego(); return; }
    if (!escena) { console.error('[Números] escena null en _cargarNivel'); return; }
    // Guardia: evita que dos llamadas simultáneas (p.ej. doble callback de audio)
    // coloquen frutas dos veces en la misma escena.
    if (_cargandoNivel) {
        console.warn('[Números] _cargarNivel llamado mientras otro está en curso — ignorado');
        return;
    }
    _cargandoNivel = true;
    _cancelarPista();
    E.nivel=idx; E.seleccionadas=[];
    _limpiarEscenaJuego();

    const nv = NIVELES[idx];

    // Verificar que total === num + 1 (1 distractora siempre)
    console.assert(nv.total === nv.num + 1,
        `[Números] Nivel ${idx}: total (${nv.total}) debería ser num+1 (${nv.num+1})`);

    _actualizarHUD();
    _actualizarDots();

    const grupoNum = _crearNumero3D(nv.num);
    grupoNum.position.set(0, 2.2, -1.5);
    grupoNum.scale.setScalar(1.4);
    escena.add(grupoNum);
    E.numeroMesh = grupoNum;

    _updateContador();

    E.pausado = true;
    _play('num_presenta_' + nv.num + '.mp3', () => {
        _play('num_busca_' + nv.num + '_' + nv.fruta + '.mp3', () => {
            // Liberar guardia ANTES de colocar frutas — el nivel ya está limpio
            _cargandoNivel = false;
            E.pausado = false;
            _colocarFrutas(nv);
            _iniciarPista();
        });
    });

    const f = FRUTAS[nv.fruta];
    _setBurbuja('Selecciona ' + nv.num + ' ' + f.nombre + ' ' + f.emoji, '#FF6B8A');
}

function _colocarFrutas(nv) {
    if (!escena) return;

    // Generar exactamente nv.total posiciones (= nv.num + 1 siempre)
    const posiciones = _generarPosiciones(nv.total);

    const _agregar = (tipo, esObjetivo, posIdx) => {
        const hb = _crearFruta(tipo);
        const p  = posiciones[posIdx];
        hb.position.set(p.x, p.y, p.z);
        const id = (esObjetivo ? 'f' : 'd') + '_' + posIdx + '_' + tipo;
        hb.userData.id         = id;
        hb.userData.tipo       = tipo;
        hb.userData.esObjetivo = esObjetivo;
        escena.add(hb);
        E.frutasMesh.push({ id, tipo, grupo: hb, hitbox: hb, yBase: p.y, off: Math.random() * Math.PI * 2 });
        E.hitboxUUIDs.add(hb.uuid);
        E.hitboxArray.push(hb);
    };

    // nv.num frutas correctas
    for (let i = 0; i < nv.num; i++) {
        _agregar(nv.fruta, true, i);
    }

    // Exactamente 1 distractora (nv.total - nv.num = 1)
    const distTotal = nv.total - nv.num;  // siempre 1
    for (let i = 0; i < distTotal; i++) {
        _agregar(nv.distractoras[i % nv.distractoras.length], false, nv.num + i);
    }

    console.log(`[Números] Nivel ${nv.num}: ${nv.num} ${nv.fruta}(s) + ${distTotal} distractora(s) = ${nv.total} frutas`);
}

function _limpiarEscenaJuego() {
    E.frutasMesh.forEach(fm => {
        if (fm.grupo && escena) {
            escena.remove(fm.grupo);
            fm.grupo.traverse(o => {
                if (o.geometry) o.geometry.dispose();
                if (o.material) {
                    (Array.isArray(o.material) ? o.material : [o.material])
                        .forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
                }
            });
            fm.grupo = null;
        }
    });
    E.frutasMesh = [];
    E.hitboxUUIDs.clear();
    E.hitboxArray = [];
    for (const k in _coords2D) delete _coords2D[k];

    if (E.numeroMesh) {
        escena.remove(E.numeroMesh);
        E.numeroMesh.traverse(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material){ if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose(); } });
        E.numeroMesh = null;
    }
    E.seleccionadas = [];
    _updateContador();
    _clearParticulas2D();
}

// ══════════════════════════════════════════════════════════════════════
// DETECCIÓN DE CLICK — PROYECCIÓN 2D
//
// FIX: Se separan los manejadores de touch y mouse para que un solo
// toque no dispare dos veces (touchend + click sintético del browser).
//
// La arquitectura es:
//   · touchstart: guarda punto inicial
//   · touchend:   si no hubo arrastre, procesa el toque Y llama
//                 preventDefault() para cancelar el click sintético
//   · mouseup:    sólo actúa si el evento es mouse real (isTrusted &&
//                 no hubo toque reciente)
//
// Además se añade _clickEnProceso para bloquear selecciones durante
// la animación pop (≈380 ms).
// ══════════════════════════════════════════════════════════════════════

// Radio de detección en píxeles CSS (independiente del DPR)
const CLICK_RADIO_PX = 80;

// Bloqueo anti-doble-selección durante la animación pop
let _clickEnProceso = false;

// Timestamp del último toque procesado (para ignorar el click sintético)
let _ultimoTouchMs = 0;

function _pickFruta(clientX, clientY) {
    if (!E.juegoActivo || E.pausado) return;
    if (_clickEnProceso) return;
    if (E.frutasMesh.length === 0) return;

    const rect   = renderer.domElement.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const clickY = clientY - rect.top;

    // ── Paso 1: buscar frutas cuyo bbox 2D contiene el punto de click ──
    // Si el click cae dentro del rectángulo del modelo → hit directo.
    // Si no → fallback por distancia al centro (con radio CLICK_RADIO_PX).

    let mejorFruta    = null;
    let mejorDistCtro = Infinity;  // distancia al centro (para desempate)

    for (const fm of E.frutasMesh) {
        if (!fm.grupo) continue;
        if (E.seleccionadas.includes(fm.id)) continue;

        const c = _coords2D[fm.id];
        if (!c) continue;

        // Hit exacto: el punto cae dentro del bbox proyectado
        const enbbox = clickX >= c.minX && clickX <= c.maxX &&
                       clickY >= c.minY && clickY <= c.maxY;

        if (enbbox) {
            // Entre todas las que contienen el click, preferir la más cercana al centro
            const d = Math.hypot(clickX - c.cx, clickY - c.cy);
            if (d < mejorDistCtro) {
                mejorDistCtro = d;
                mejorFruta    = fm;
            }
        }
    }

    // ── Paso 2 (fallback): si ningún bbox contenía el click,
    //    buscar la más cercana por distancia al centro con radio generoso ──
    if (!mejorFruta) {
        let mejorDist = Infinity;
        for (const fm of E.frutasMesh) {
            if (!fm.grupo) continue;
            if (E.seleccionadas.includes(fm.id)) continue;
            const c = _coords2D[fm.id];
            if (!c) continue;
            const dist = Math.hypot(clickX - c.cx, clickY - c.cy);
            if (dist < mejorDist) {
                mejorDist  = dist;
                mejorFruta = fm;
            }
        }
        if (!mejorFruta || mejorDist > CLICK_RADIO_PX) return;
    }

    // Bloquear nuevos clicks hasta que termine la animación pop (~400ms)
    _clickEnProceso = true;
    setTimeout(() => { _clickEnProceso = false; }, 420);

    const nv = NIVELES[E.nivel];
    if (mejorFruta.tipo !== nv.fruta) {
        _onError(mejorFruta.id);
    } else {
        _seleccionarFruta(mejorFruta.id);
    }
}

// ──────────────────────────────────────────────────────────────────────
// Manejadores separados para touch y mouse
// ──────────────────────────────────────────────────────────────────────

function _onTouchEnd(e) {
    if (e.changedTouches.length === 0) return;
    // Cancelar el click sintético que el browser dispara después de touchend
    e.preventDefault();
    _ultimoTouchMs = Date.now();
    const t = e.changedTouches[0];
    _pickFruta(t.clientX, t.clientY);
}

function _onMouseClick(e) {
    // Ignorar si viene de un toque reciente (el browser genera click sintético)
    if (Date.now() - _ultimoTouchMs < 600) return;
    _pickFruta(e.clientX, e.clientY);
}

// ══════════════════════════════════════════════════════════════════════
// SELECCIÓN Y FEEDBACK
// ══════════════════════════════════════════════════════════════════════

function _seleccionarFruta(id) {
    E.seleccionadas.push(id);
    const nv = NIVELES[E.nivel];

    const sp = E.frutasMesh.find(f=>f.id===id);
    if (sp?.grupo) {
        const grupo = sp.grupo;

        // Retirar del array de hitboxes de inmediato
        E.hitboxArray = E.hitboxArray.filter(h => h !== sp.grupo);
        E.hitboxUUIDs.delete(sp.grupo.uuid);

        // Animación pop → encoge → desaparece
        const startTime = Date.now();
        const duracion  = 320;
        function _animarPop() {
            const t = Math.min((Date.now() - startTime) / duracion, 1);
            const escala = t < 0.30
                ? 1.0 + (t / 0.30) * 0.45
                : 1.45 * (1 - (t - 0.30) / 0.70);
            grupo.scale.setScalar(Math.max(0, escala));
            if (t < 1) {
                requestAnimationFrame(_animarPop);
            } else {
                if (escena) escena.remove(grupo);
                grupo.traverse(o => {
                    if (o.geometry) o.geometry.dispose();
                    if (o.material) {
                        (Array.isArray(o.material) ? o.material : [o.material])
                            .forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
                    }
                });
                sp.grupo = null;
            }
        }
        requestAnimationFrame(_animarPop);
    }

    _burst(null, null, FRUTAS[nv.fruta].color, 16);
    _updateContador();

    if (E.seleccionadas.length === nv.num) {
        E.pausado = true;
        setTimeout(_onAcierto, 380);
    }
}

let _aciertoEnCurso = false;

function _onAcierto() {
    if (_aciertoEnCurso) return;
    _aciertoEnCurso = true;

    _cancelarPista();
    E.pausado = true;
    E.aciertos++; E.racha++;
    if (E.racha >= 3) { E.estrellas = Math.min(3, E.estrellas+1); E.racha=0; _burst(null,null,0xFFD166,30); }
    _actualizarHUD();
    _toast('¡Muy bien! 🎉');
    _burst(null, null, FRUTAS[NIVELES[E.nivel].fruta].color, 25);
    const nivelActual = E.nivel;
    _play('num_correcto_' + NIVELES[nivelActual].num + '.mp3', () => {
        _aciertoEnCurso = false;
        E.pausado = false;
        setTimeout(() => _cargarNivel(nivelActual + 1), 400);
    });
}

function _onError(id) {
    _cancelarPista();
    E.errores++; E.racha=0;
    const nv = NIVELES[E.nivel];
    const f  = FRUTAS[nv.fruta];
    _toast('Esa no es la ' + f.nombre + ' ' + f.emoji);
    _actualizarHUD();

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
    _cargandoNivel = false;  // liberar por si acaso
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

    // ── Separar eventos touch y mouse para evitar doble disparo ────────
    // touch: usa { passive: false } para poder llamar preventDefault()
    canvas.addEventListener('touchend', _onTouchEnd, { passive: false });
    // mouse: ignora si fue generado por un toque reciente
    canvas.addEventListener('click', _onMouseClick);

    // Orbit controls usan sus propios listeners internos (sin conflicto)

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