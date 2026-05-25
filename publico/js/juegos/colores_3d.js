/**
 * colores_3d.js — Isla de los Colores v8
 *
 * - Paisaje 3D idéntico al original v4 (mismo código de entorno)
 * - Esferas: MeshPhongMaterial color puro con emissive leve (nunca negras)
 * - Fusión 3D al completar nivel: esferas vuelan al centro, se funden
 *   en una sola esfera del color resultado y avanzan solas al siguiente nivel
 * - Sin panel inferior
 */
'use strict';

// ══════════════════════════════════════════════════════════════════════════
// DATOS
// ══════════════════════════════════════════════════════════════════════════

const NIVELES = [
    { id:1, colores:['rojo','azul'],
      combi:{ nombre:'Morado',  hex:'#8B2FC9', hex3:0x8B2FC9, emoji:'🟣', audio:'combinacion_morado.mp3'  } },
    { id:2, colores:['rojo','amarillo'],
      combi:{ nombre:'Naranja', hex:'#F57C00', hex3:0xF57C00, emoji:'🟠', audio:'combinacion_naranja.mp3' } },
    { id:3, colores:['azul','amarillo'],
      combi:{ nombre:'Verde',   hex:'#43A047', hex3:0x43A047, emoji:'🟢', audio:'combinacion_verde.mp3'   } },
    { id:4, colores:['rojo','azul','amarillo'],
      combi:{ nombre:'Marron',  hex:'#795548', hex3:0x795548, emoji:'🟤', audio:'combinacion_marron.mp3'  } },
    { id:5, colores:['rojo','blanco'],
      combi:{ nombre:'Rosado',  hex:'#F48FB1', hex3:0xF48FB1, emoji:'🌸', audio:'combinacion_rosado.mp3'  } },
    { id:6, colores:['azul','blanco'],
      combi:{ nombre:'Celeste', hex:'#4FC3F7', hex3:0x4FC3F7, emoji:'🩵', audio:'combinacion_celeste.mp3' } },
];

// Timer de pista (se cancela/resetea en cada acción del niño)
let _pistaTimer = null;
function _iniciarPista(cid) {
    _cancelarPista();
    _pistaTimer = setTimeout(() => {
        _play(COLORES[cid].audio_pista);
    }, 4000);
}
function _cancelarPista() {
    if (_pistaTimer) { clearTimeout(_pistaTimer); _pistaTimer = null; }
}

const COLORES = {
    rojo:     { nombre:'Rojo',     hex:'#E53935', hex3:0xE53935, emoji:'🔴',
                audio_busca:'color_busca_rojo.mp3',     audio_pista:'color_pista_rojo.mp3',
                audio_correcto:'color_correcto_rojo.mp3', audio_error:'color_error_rojo.mp3' },
    azul:     { nombre:'Azul',     hex:'#1E88E5', hex3:0x1E88E5, emoji:'🔵',
                audio_busca:'color_busca_azul.mp3',     audio_pista:'color_pista_azul.mp3',
                audio_correcto:'color_correcto_azul.mp3', audio_error:'color_error_azul.mp3' },
    amarillo: { nombre:'Amarillo', hex:'#FDD835', hex3:0xFDD835, emoji:'🟡',
                audio_busca:'color_busca_amarillo.mp3', audio_pista:'color_pista_amarillo.mp3',
                audio_correcto:'color_correcto_amarillo.mp3', audio_error:'color_error_amarillo.mp3' },
    blanco:   { nombre:'Blanco',   hex:'#ECEFF1', hex3:0xECEFF1, emoji:'⚪',
                audio_busca:'color_busca_blanco.mp3',   audio_pista:'color_pista_blanco.mp3',
                audio_correcto:'color_correcto_blanco.mp3', audio_error:'color_error_blanco.mp3' },
};

const POS = {
    rojo:     [-2.6, 0.65,  0.8],
    azul:     [ 2.6, 0.65,  0.6],
    amarillo: [-0.2, 0.65, -2.0],
    blanco:   [ 1.8, 0.65,  2.2],
};

const AUDIO_BASE = '../../publico/audio/colores/';

// ══════════════════════════════════════════════════════════════════════════
// ESTADO
// ══════════════════════════════════════════════════════════════════════════

const E = {
    nivel:0, objIdx:0, encontrados:[],
    aciertos:0, errores:0, estrellas:0, racha:0,
    activo:false, pausado:false, panelFin:false,
    esferas:[], fusionando:false,
};

// ══════════════════════════════════════════════════════════════════════════
// THREE.JS — variables
// ══════════════════════════════════════════════════════════════════════════

let G = {
    escena:null, camara:null, renderer:null, raycaster:null, mouse:null,
    nubes:[], arboles:[], cascada:null, arcoiris:null, luzMezcla:null,
    particulasSistemas:[], ok:false,
};

// ══════════════════════════════════════════════════════════════════════════
// AUDIO
// ══════════════════════════════════════════════════════════════════════════

let _aud = null;
function _play(file, cb) {
    const ind = document.getElementById('indicador-audio');
    if (ind) ind.classList.add('on');
    if (!_aud) { _aud = new Audio(); _aud.volume = 1; }
    // Detener audio anterior antes de arrancar el nuevo (sin cruces)
    _aud.pause();
    _aud.onended = null;
    _aud.onerror = null;
    try { _aud.currentTime = 0; } catch(_) {}
    _aud.src = AUDIO_BASE + file;
    const done = () => { if (ind) ind.classList.remove('on'); if (cb) cb(); };
    _aud.onended = done; _aud.onerror = done;
    _aud.play().catch(done);
}

// ══════════════════════════════════════════════════════════════════════════
// ENTRADA
// ══════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    _initThree();
    _initUI();
    _buildDots();
    _startGame();
    if (G.ok) _loop();
});

// ══════════════════════════════════════════════════════════════════════════
// INIT THREE.JS
// ══════════════════════════════════════════════════════════════════════════

function _initThree() {
    try {
        const canvas = document.getElementById('canvas-colores');
        if (!canvas || typeof THREE === 'undefined') return;

        G.escena = new THREE.Scene();
        G.escena.background = new THREE.Color(0x87CEEB);
        G.escena.fog = new THREE.Fog(0xB8DFF5, 40, 130);

        G.camara = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 200);
        G.camara.position.set(0, 4.5, 14);
        G.camara.lookAt(0, 0, 0);

        G.renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
        G.renderer.setClearColor(0x87CEEB, 1);
        G.renderer.setSize(window.innerWidth, window.innerHeight);
        G.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        G.renderer.shadowMap.enabled = true;

        G.raycaster = new THREE.Raycaster();
        G.mouse = new THREE.Vector2();

        window.addEventListener('resize', () => {
            G.camara.aspect = window.innerWidth / window.innerHeight;
            G.camara.updateProjectionMatrix();
            G.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        G.renderer.render(G.escena, G.camara);
        G.ok = true;

        _buildEnv();
        _buildOrbitControls();
    } catch(err) {
        console.warn('[Colores] Three.js no disponible:', err.message);
    }
}

// ══════════════════════════════════════════════════════════════════════════
// ENTORNO 3D — fiel al original v4
// ══════════════════════════════════════════════════════════════════════════

function _dark(h, f) {
    return ((Math.round(((h>>16)&0xFF)*(1-f)))<<16)
         | ((Math.round(((h>> 8)&0xFF)*(1-f)))<< 8)
         |   Math.round(( h      &0xFF)*(1-f));
}
function _mL(color) { return new THREE.MeshLambertMaterial({ color }); }

function _buildEnv() {
    if (!G.ok) return;

    const s = G.escena;

    // ── Luces ──────────────────────────────────────────────────────────
    s.add(new THREE.AmbientLight(0xFFF8E7, 0.9));

    const sun = new THREE.DirectionalLight(0xFFFFE8, 1.2);
    sun.position.set(20, 30, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.width = sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.left = sun.shadow.camera.bottom = -20;
    sun.shadow.camera.right = sun.shadow.camera.top = 20;
    sun.shadow.bias = -0.0005;
    s.add(sun);

    const fill = new THREE.DirectionalLight(0xC0E8FF, 0.4);
    fill.position.set(-15, 8, -15);   // ← set() correcto, sin Object.assign
    s.add(fill);

    // Luz de mezcla (empieza apagada)
    G.luzMezcla = new THREE.PointLight(0xFFFFFF, 0, 10);
    G.luzMezcla.position.set(0, 3, 0);
    s.add(G.luzMezcla);

    // ── Sol decorativo ─────────────────────────────────────────────────
    const solM = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 16, 14),
        new THREE.MeshBasicMaterial({ color:0xFFF59D })
    );
    solM.position.set(22, 22, -25);
    s.add(solM);
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.03, 3.5, 5),
            new THREE.MeshBasicMaterial({ color:0xFFEE58 })
        );
        r.position.set(22 + Math.cos(a)*4, 22 + Math.sin(a)*4, -25);
        r.rotation.z = a;
        s.add(r);
    }

    // ── Suelo ondulado ─────────────────────────────────────────────────
    const geo = new THREE.PlaneGeometry(100, 100, 32, 32);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getY(i);
        pos.setZ(i, Math.sin(x*0.18)*Math.cos(z*0.22)*0.5 + Math.sin(x*0.35+1)*Math.sin(z*0.3)*0.25);
    }
    geo.computeVertexNormals();
    const suelo = new THREE.Mesh(geo, _mL(0x4CAF50));
    suelo.rotation.x = -Math.PI / 2;
    suelo.position.y = -1.8;
    suelo.receiveShadow = true;
    s.add(suelo);

    // ── Isla ───────────────────────────────────────────────────────────
    const isla = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 3.8, 1.0, 22), _mL(0x8D6E63));
    isla.position.y = -1.3; isla.castShadow = isla.receiveShadow = true; s.add(isla);

    const hierba = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.3, 22), _mL(0x66BB6A));
    hierba.position.y = -0.73; s.add(hierba);

    const borde = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.3, 8, 24), _mL(0xFFD700));
    borde.rotation.x = Math.PI / 2; borde.position.y = -0.70; s.add(borde);

    // ── Montañas ───────────────────────────────────────────────────────
    [
        [-18,-15, 8,10, 0x66BB6A, false],
        [ -6,-18, 7, 9, 0x81C784, false],
        [  6,-18, 9,12, 0x4CAF50, true ],
        [ 18,-14, 7, 9, 0x388E3C, false],
        [-25,-10, 6, 7, 0x43A047, false],
        [ 24,-10, 6, 7, 0x388E3C, false],
    ].forEach(([mx, mz, mr, mh, mc, snow]) => {
        const g  = new THREE.Group();
        const gM = new THREE.ConeGeometry(mr, mh, 13, 5);
        const pM = gM.attributes.position;
        for (let i = 0; i < pM.count; i++) {
            if (pM.getY(i) < mh * 0.45) {
                pM.setX(i, pM.getX(i) + (Math.random()-0.5)*mr*0.2);
                pM.setZ(i, pM.getZ(i) + (Math.random()-0.5)*mr*0.2);
            }
        }
        gM.computeVertexNormals();
        const m = new THREE.Mesh(gM, _mL(mc));
        m.position.y = mh / 2; m.castShadow = true; g.add(m);
        if (snow) {
            const sn = new THREE.Mesh(new THREE.ConeGeometry(mr*0.35, mh*0.22, 9), _mL(0xF5F5F5));
            sn.position.y = mh * 0.88; g.add(sn);
        }
        g.position.set(mx, -1.8, mz); s.add(g);
    });

    // ── Río ────────────────────────────────────────────────────────────
    const rioMat = new THREE.MeshPhongMaterial({ color:0x29B6F6, transparent:true, opacity:0.78 });
    [[10,-8,2,5],[7,-4,1.8,4],[4,0,1.6,4],[1,4,1.5,5]].forEach(([x,z,w,l]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, l), rioMat);
        m.position.set(x, -1.72, z); s.add(m);
    });

    // ── Cascada ────────────────────────────────────────────────────────
    G.cascada = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 6, 0.35),
        new THREE.MeshPhongMaterial({ color:0x81D4FA, transparent:true, opacity:0.75 })
    );
    G.cascada.position.set(5.2, 1.2, -17.5); s.add(G.cascada);

    // ── Arcoíris ───────────────────────────────────────────────────────
    G.arcoiris = new THREE.Group();
    [0xFF1744,0xFF6D00,0xFFD600,0x00E676,0x2979FF,0xAA00FF].forEach((c, i) => {
        G.arcoiris.add(new THREE.Mesh(
            new THREE.TorusGeometry(11 + i*1.5, 0.65, 8, 50, Math.PI),
            new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:0.70 - i*0.03 })
        ));
    });
    G.arcoiris.position.set(-4, 2, -20);
    G.arcoiris.rotation.set(-0.08, 0.22, 0);
    s.add(G.arcoiris);

    // ── Árboles ────────────────────────────────────────────────────────
    [
        [-9,2,1.1,0x2E7D32],[9,2,1.0,0x388E3C],[-11,-2,0.9,0x1B5E20],[11,-2,1.1,0x43A047],
        [-7,8,1.0,0x33691E],[7,8,0.9,0x2E7D32],[-12,6,1.2,0x388E3C],[12,6,1.0,0x1B5E20],
        [-5,-10,0.9,0x43A047],[5,-10,1.0,0x2E7D32],[0,12,1.1,0x388E3C],
    ].forEach(([x, z, sc, c], idx) => {
        const g  = new THREE.Group();
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16*sc, 0.25*sc, 1.6*sc, 8), _mL(0x795548));
        tr.position.y = 0.8 * sc; g.add(tr);
        [[1.7,1.2,c],[2.5,0.95,_dark(c,0.08)],[3.2,0.7,_dark(c,0.04)]].forEach(([y, r, col]) => {
            const ge = new THREE.SphereGeometry(r*sc, 10, 8);
            const p  = ge.attributes.position;
            for (let i = 0; i < p.count; i++) {
                p.setX(i, p.getX(i) + (Math.random()-0.5)*r*sc*0.18);
                p.setZ(i, p.getZ(i) + (Math.random()-0.5)*r*sc*0.18);
            }
            ge.computeVertexNormals();
            const e = new THREE.Mesh(ge, _mL(col));
            e.position.y = y * sc; g.add(e);
        });
        g.position.set(x, -1.8, z); s.add(g);
        G.arboles.push({ g, sp:0.8+Math.random()*0.6, ph:idx*0.71, amp:0.02+Math.random()*0.015 });
    });

    // ── Flores multicolor ──────────────────────────────────────────────
    const fc = [0xFF5252,0xFF9800,0xFFEB3B,0xEC407A,0xAB47BC,0x26C6DA,0x43A047,0xFF7043];
    for (let i = 0; i < 55; i++) {
        const fa = Math.random()*Math.PI*2, fd = 5+Math.random()*14;
        const fx = Math.cos(fa)*fd, fz = Math.sin(fa)*fd;
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.45,5), _mL(0x558B2F));
        t.position.set(fx, -1.55, fz); s.add(t);
        const f = new THREE.Mesh(
            new THREE.SphereGeometry(0.13+Math.random()*0.08, 7, 6),
            _mL(fc[Math.floor(Math.random()*fc.length)])
        );
        f.position.set(fx, -1.32, fz); s.add(f);
    }

    // ── Nubes ──────────────────────────────────────────────────────────
    const nP = [[0,0,0,1],[-.9,-.18,.1,.8],[.9,-.1,-.1,.82],[-.45,.38,0,.62],[.48,.42,.1,.58],[0,.52,0,.48]];
    const nMat = _mL(0xFFFFFF);
    [[-12,9,-7,1,0.007],[5,10,-4,0.85,0.011],[14,10,-11,1.2,0.006],
     [-3,11,7,0.9,0.009],[-18,8,3,1.1,0.008],[20,9,2,0.75,0.01],[0,12,-13,1.3,0.005]
    ].forEach(([x,y,z,sc,v]) => {
        const g = new THREE.Group();
        nP.forEach(([dx,dy,dz,r]) => {
            const e = new THREE.Mesh(new THREE.SphereGeometry(r*sc, 9, 7), nMat);
            e.position.set(dx*sc, dy*sc, dz*sc); g.add(e);
        });
        g.position.set(x, y, z); g.userData.v = v; s.add(g); G.nubes.push(g);
    });
}

// ── Controles de órbita ────────────────────────────────────────────────
function _buildOrbitControls() {
    const canvas = document.getElementById('canvas-colores');
    if (!canvas || !G.ok) return;
    let drag=false, ux=0, uy=0, th=0, ph=0.42, di=10;
    const upd = () => {
        G.camara.position.set(
            di*Math.sin(ph)*Math.sin(th),
            Math.max(1.5, di*Math.cos(ph)+1),
            di*Math.sin(ph)*Math.cos(th)
        );
        G.camara.lookAt(0, 0, 0);
    };
    canvas.addEventListener('mousedown', e => { if(e.button===0){drag=true;ux=e.clientX;uy=e.clientY;} });
    window.addEventListener('mousemove', e => {
        if (!drag) return;
        th -= (e.clientX-ux)*0.005; ph = Math.max(0.12, Math.min(1.25, ph-(e.clientY-uy)*0.005));
        ux=e.clientX; uy=e.clientY; upd();
    });
    window.addEventListener('mouseup', () => drag=false);
    canvas.addEventListener('touchstart', e => {
        if(e.touches.length===1){drag=true;ux=e.touches[0].clientX;uy=e.touches[0].clientY;}
    }, {passive:true});
    canvas.addEventListener('touchmove', e => {
        if(!drag||e.touches.length!==1)return;
        th -= (e.touches[0].clientX-ux)*0.005;
        ph = Math.max(0.12, Math.min(1.25, ph-(e.touches[0].clientY-uy)*0.005));
        ux=e.touches[0].clientX; uy=e.touches[0].clientY; upd();
    }, {passive:true});
    canvas.addEventListener('touchend', () => drag=false);
    canvas.addEventListener('wheel', e => {
        e.preventDefault(); di=Math.max(5, Math.min(16, di+e.deltaY*0.012)); upd();
    }, {passive:false});
    upd();
}

// ══════════════════════════════════════════════════════════════════════════
// BUCLE DE ANIMACIÓN
// ══════════════════════════════════════════════════════════════════════════

let _lastTime = 0;

function _loop() {
    if (!G.ok) return;
    requestAnimationFrame(_loop);
    const now = Date.now() * 0.001;
    const dt  = Math.min(now - _lastTime, 0.05);
    _lastTime = now;
    const t = now;

    if (!E.fusionando) {
        E.esferas.forEach(({ grupo, yBase, off }) => {
            if (grupo) grupo.position.y = yBase + Math.sin(t*2+off)*0.15;
        });
    }
    G.nubes.forEach(n => { n.position.x += n.userData.v; if(n.position.x>25) n.position.x=-25; });
    G.arboles.forEach(a => { a.g.rotation.z = Math.sin(t*a.sp+a.ph)*a.amp; });
    if (G.cascada)  G.cascada.material.opacity = 0.62+Math.sin(t*3.5)*0.13;
    if (G.arcoiris) G.arcoiris.children.forEach((c,i) => { c.material.opacity = 0.56+Math.sin(t*0.8+i*0.3)*0.12; });

    _updateParticulas(dt);
    _updateLabels();
    G.renderer.render(G.escena, G.camara);
}

// ══════════════════════════════════════════════════════════════════════════
// PARTÍCULAS 3D (efecto de fusión)
// ══════════════════════════════════════════════════════════════════════════

function _crearParticulas(position, color, count) {
    if (!G.ok) return;
    const geom = new THREE.BufferGeometry();
    const pos3 = new Float32Array(count*3);
    const col3 = new Float32Array(count*3);
    const vel  = [];
    const c  = new THREE.Color(color);
    const c2 = new THREE.Color(0xFFFFFF);
    for (let i = 0; i < count; i++) {
        pos3[i*3]=position.x; pos3[i*3+1]=position.y; pos3[i*3+2]=position.z;
        const theta=Math.random()*Math.PI*2, phi=Math.acos(2*Math.random()-1);
        const sp=0.6+Math.random()*2.5;
        vel.push(Math.sin(phi)*Math.cos(theta)*sp, Math.sin(phi)*Math.sin(theta)*sp, Math.cos(phi)*sp);
        const t=Math.random();
        col3[i*3]=c.r+(c2.r-c.r)*t; col3[i*3+1]=c.g+(c2.g-c.g)*t; col3[i*3+2]=c.b+(c2.b-c.b)*t;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(pos3,3));
    geom.setAttribute('color',    new THREE.BufferAttribute(col3,3));
    const mat = new THREE.PointsMaterial({ size:0.20, vertexColors:true, transparent:true, opacity:1, sizeAttenuation:true });
    const pts = new THREE.Points(geom, mat);
    pts.userData.vel  = vel;
    pts.userData.life = 1.0;
    G.escena.add(pts);
    G.particulasSistemas.push(pts);
}

function _updateParticulas(dt) {
    for (let si = G.particulasSistemas.length-1; si >= 0; si--) {
        const pts = G.particulasSistemas[si];
        pts.userData.life -= dt * 0.9;
        pts.material.opacity = Math.max(0, pts.userData.life);
        const p = pts.geometry.attributes.position.array;
        const v = pts.userData.vel;
        for (let i = 0; i < p.length/3; i++) {
            p[i*3]   += v[i*3]   * dt;
            p[i*3+1] += v[i*3+1] * dt - 0.8*dt;
            p[i*3+2] += v[i*3+2] * dt;
        }
        pts.geometry.attributes.position.needsUpdate = true;
        if (pts.userData.life <= 0) {
            G.escena.remove(pts); pts.geometry.dispose(); pts.material.dispose();
            G.particulasSistemas.splice(si, 1);
        }
    }
}

// ══════════════════════════════════════════════════════════════════════════
// FUSIÓN DE ESFERAS
// ══════════════════════════════════════════════════════════════════════════

function _iniciarFusion() {
    if (!G.ok || E.fusionando) return;
    E.fusionando = true;
    E.pausado    = true;

    const nv     = NIVELES[E.nivel];
    const centro = new THREE.Vector3(0, 1.5, 0);

    // Ocultar etiquetas HTML completamente durante la fusion
    // display:none garantiza que NO aparezcan encima de la esfera resultado
    document.querySelectorAll('.etiq').forEach(el => {
        el.style.transition = 'opacity .2s';
        el.style.opacity    = '0';
        el.style.pointerEvents = 'none';
        setTimeout(() => { el.style.display = 'none'; }, 220);
    });

    _setBurbuja('✨ Mezclando...', '#FFD700');

    // Guardar posiciones de origen de cada esfera
    const posOrigen = E.esferas.map(sp => sp.grupo ? sp.grupo.position.clone() : centro.clone());
    const colOrigen = E.esferas.map(sp => new THREE.Color(COLORES[sp.id].hex3));
    const colDest   = new THREE.Color(nv.combi.hex3);

    const T = 900, t0 = Date.now();

    function viajeFrame() {
        const raw  = (Date.now()-t0) / T;
        const prog = Math.min(raw, 1);
        // ease in-out cuadrático
        const ease = prog < 0.5 ? 2*prog*prog : 1 - Math.pow(-2*prog+2,2)/2;

        E.esferas.forEach((sp, i) => {
            if (!sp.grupo) return;
            sp.grupo.position.lerpVectors(posOrigen[i], centro, ease);
            sp.grupo.scale.setScalar(Math.max(0, 1 - ease*0.9));
            // Lerp de color de la esfera hacia el color resultado
            if (sp.mesh && sp.mesh.material) {
                sp.mesh.material.color.copy(colOrigen[i]).lerp(colDest, ease);
                sp.mesh.material.emissive.copy(colOrigen[i]).lerp(colDest, ease);
            }
        });

        if (prog < 1) { requestAnimationFrame(viajeFrame); }
        else           { _completarFusion(centro, nv); }
    }
    requestAnimationFrame(viajeFrame);
}

function _completarFusion(centro, nv) {
    // Eliminar esferas originales
    E.esferas.forEach(sp => {
        if (!sp.grupo) return;
        G.escena.remove(sp.grupo);
        sp.grupo.traverse(o => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) o.material.dispose();
        });
    });

    // Partículas 3D
    _crearParticulas(centro, nv.combi.hex3, 80);
    _crearParticulas(centro, 0xFFFFFF, 25);

    // Pulso de luz del color resultado
    G.luzMezcla.color.set(nv.combi.hex3);
    G.luzMezcla.intensity = 5;
    const decLuz = () => { G.luzMezcla.intensity *= 0.85; if(G.luzMezcla.intensity>0.05) setTimeout(decLuz,40); else G.luzMezcla.intensity=0; };
    setTimeout(decLuz, 60);

    // Esfera resultado
    const esfRes = _crearEsferaResultado(centro, nv);

    // Entrada: escala 0 → 1.3 → 1.0
    const T_ENT=650, t1=Date.now();
    function entradaFrame() {
        const prog = Math.min((Date.now()-t1)/T_ENT, 1);
        const ease = prog < 0.5 ? 4*prog*prog*prog : 1-Math.pow(-2*prog+2,3)/2;
        const sc   = prog <= 0.75 ? ease*(1.3/0.75) : 1.3-(ease-0.75)*(0.3/0.25);
        esfRes.scale.setScalar(Math.max(0, sc));
        if (prog < 1) requestAnimationFrame(entradaFrame);
    }
    requestAnimationFrame(entradaFrame);

    // Burbuja con el resultado
    setTimeout(() => {
        const txt = nv.colores.map(c=>COLORES[c].nombre).join(' + ') + ' = ' + nv.combi.nombre + ' ' + nv.combi.emoji;
        _setBurbuja(txt, nv.combi.hex);
    }, 350);

    _play(nv.combi.audio);
    _burst(null, null, nv.combi.hex, 35);

    // Tras 2.5s → encoger y pasar al siguiente nivel
    setTimeout(() => {
        const T_SAL=400, t2=Date.now();
        function salidaFrame() {
            const prog = Math.min((Date.now()-t2)/T_SAL, 1);
            esfRes.scale.setScalar(Math.max(0, 1-prog));
            if (prog < 1) { requestAnimationFrame(salidaFrame); }
            else {
                G.escena.remove(esfRes);
                esfRes.traverse(o => { if(o.geometry)o.geometry.dispose(); if(o.material)o.material.dispose(); });
                document.getElementById('etiq-resultado')?.remove();
                E.fusionando = false;
                _loadLevel(E.nivel + 1);
            }
        }
        requestAnimationFrame(salidaFrame);
    }, 2500);
}

function _crearEsferaResultado(pos, nv) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.scale.setScalar(0);

    // Esfera principal — color puro, brillante
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 28, 22),
        new THREE.MeshPhongMaterial({
            color:    nv.combi.hex3,
            specular: 0xFFFFFF,
            shininess: 75,
            emissive:  nv.combi.hex3,
            emissiveIntensity: 0.20,
        })
    );
    mesh.castShadow = true;
    g.add(mesh);

    // Anillo dorado
    const anillo = new THREE.Mesh(
        new THREE.TorusGeometry(1.08, 0.07, 8, 32),
        _mL(0xFFD700)
    );
    anillo.rotation.x = Math.PI/2;
    g.add(anillo);

    // Halo suave del color
    const halo = new THREE.Mesh(
        new THREE.SphereGeometry(1.30, 16, 12),
        new THREE.MeshBasicMaterial({ color:nv.combi.hex3, transparent:true, opacity:0.13, side:THREE.BackSide })
    );
    g.add(halo);

    G.escena.add(g);

    // Etiqueta HTML flotante
    const etiq = document.createElement('div');
    etiq.id = 'etiq-resultado';
    etiq.innerHTML = '<span class="res-emoji">'+nv.combi.emoji+'</span><span class="res-nombre">'+nv.combi.nombre+'</span>';
    document.body.appendChild(etiq);
    g.userData.etiqHTML = etiq;

    return g;
}

// ══════════════════════════════════════════════════════════════════════════
// UI — EVENTOS
// ══════════════════════════════════════════════════════════════════════════

let _dragging=false, _mx=0, _my=0;

function _initUI() {
    const canvas = document.getElementById('canvas-colores');
    canvas.addEventListener('mousedown', e => { _mx=e.clientX; _my=e.clientY; _dragging=false; });
    window.addEventListener('mousemove', e => { if(Math.abs(e.clientX-_mx)>5||Math.abs(e.clientY-_my)>5) _dragging=true; });
    window.addEventListener('mouseup', () => setTimeout(()=>_dragging=false, 80));
    canvas.addEventListener('click', e => { if(!_dragging) _handleClick(e); });
    canvas.addEventListener('touchend', e => {
        if (e.changedTouches.length>0)
            _handleClick({clientX:e.changedTouches[0].clientX, clientY:e.changedTouches[0].clientY});
    });
    document.getElementById('btn-volver')?.addEventListener('click', () => window.location.href='../../index.php');
    document.getElementById('btn-repetir')?.addEventListener('click', () => {
        const p=document.getElementById('panel-fin');
        p.classList.remove('visible'); setTimeout(()=>p.classList.add('oculto'),400);
        E.panelFin=false; _restartGame();
    });
    document.getElementById('btn-mundo')?.addEventListener('click', () => window.location.href='../../index.php');
}

function _handleClick(evt) {
    if (!E.activo || E.pausado || E.fusionando || !G.ok) return;
    G.mouse.x =  (evt.clientX/window.innerWidth)  * 2 - 1;
    G.mouse.y = -(evt.clientY/window.innerHeight) * 2 + 1;
    G.raycaster.setFromCamera(G.mouse, G.camara);
    const meshes = E.esferas.filter(s=>!E.encontrados.includes(s.id)).map(s=>s.mesh).filter(Boolean);
    const hits   = G.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) _evalColor(hits[0].object.userData.cid);
}

// ══════════════════════════════════════════════════════════════════════════
// LÓGICA DEL JUEGO
// ══════════════════════════════════════════════════════════════════════════

function _startGame() {
    E.nivel=0; E.aciertos=0; E.errores=0; E.estrellas=0; E.racha=0;
    E.activo=true; E.pausado=false; E.panelFin=false; E.fusionando=false;
    _loadLevel(0);
}

function _restartGame() {
    E.activo=false; E.fusionando=false;
    _clearSpheres();
    document.getElementById('etiq-resultado')?.remove();
    setTimeout(_startGame, 150);
}

function _loadLevel(idx) {
    if (idx >= NIVELES.length) { _endGame(); return; }
    _cancelarPista();   // cancelar pista del nivel anterior
    E.nivel=idx; E.objIdx=0; E.encontrados=[]; E.fusionando=false;
    _updateHUD(); _updateDots();
    _clearSpheres();
    document.getElementById('etiq-resultado')?.remove();

    _placeSpheres(NIVELES[idx].colores);
    _setBurbuja('Nivel '+(idx+1)+': '+NIVELES[idx].colores.map(c=>COLORES[c].emoji).join(' + ')+'!', '#7C3AED');

    E.pausado=true;
    setTimeout(() => { E.pausado=false; _askColor(); }, 500);
}

function _askColor() {
    const cid = NIVELES[E.nivel].colores[E.objIdx];
    const c   = COLORES[cid];
    _highlightTarget(cid);
    _setBurbuja(c.emoji+' Encuentra el color '+c.nombre+'!', c.hex);
    const hi = document.getElementById('hud-instruccion');
    if (hi) hi.textContent = c.emoji+' Busca: '+c.nombre;
    // Reproducir "busca el color X" y al terminar arrancar el timer de pista (4 s)
    _play(c.audio_busca, () => {
        _iniciarPista(cid);
    });
}

function _evalColor(cid) {
    const esperado = NIVELES[E.nivel].colores[E.objIdx];
    if (cid===esperado) _onCorrect(cid);
    else                _onWrong(cid);
}

function _onCorrect(cid) {
    _cancelarPista();   // cancelar pista pendiente
    E.aciertos++; E.racha++;
    if (E.racha>=3) { E.estrellas=Math.min(3,E.estrellas+1); E.racha=0; _burst(null,null,'#FFD166',28); }
    E.encontrados.push(cid);
    _markFound(cid);
    _updateHUD();
    _burst(null,null,COLORES[cid].hex,18);
    _toast('¡Correcto! '+COLORES[cid].emoji+' '+COLORES[cid].nombre);
    E.pausado=true;
    // Reproducir audio correcto específico del color y esperar a que termine
    _play(COLORES[cid].audio_correcto, () => {
        E.objIdx++;
        if (E.objIdx >= NIVELES[E.nivel].colores.length) {
            // Todos los colores encontrados: audio de nivel completo → fusión
            _play('color_nivel_completo.mp3', () => _iniciarFusion());
        } else {
            // Pedir el siguiente color
            E.pausado=false; _askColor();
        }
    });
}

function _onWrong(cid) {
    _cancelarPista();   // cancelar pista pendiente
    E.errores++; E.racha=0;
    const c      = COLORES[cid];
    const espId  = NIVELES[E.nivel].colores[E.objIdx];
    const esp    = COLORES[espId];
    _toast('Ese es '+c.emoji+' '+c.nombre+' — busca '+esp.emoji+' '+esp.nombre);
    _shakeLabel(cid);
    _updateHUD();
    // Bloquear clics mientras suena el error
    E.pausado = true;
    _play(esp.audio_error, () => {
        // Al terminar el error: desbloquear y reiniciar timer de pista (4 s)
        E.pausado = false;
        _iniciarPista(espId);
    });
}

// ══════════════════════════════════════════════════════════════════════════
// ESFERAS 3D
// ══════════════════════════════════════════════════════════════════════════

function _placeSpheres(ids) {
    ids.forEach((id, idx) => {
        const cfg = COLORES[id];
        const [px,py,pz] = POS[id] || [(idx-1)*2.5, 0.65, 0];
        let grupo=null, mesh=null;

        if (G.ok) {
            grupo = new THREE.Group();

            // MeshPhongMaterial con emissive leve: el color nunca se ve negro
            mesh = new THREE.Mesh(
                new THREE.SphereGeometry(0.72, 22, 18),
                new THREE.MeshPhongMaterial({
                    color:     cfg.hex3,
                    specular:  0xFFFFFF,
                    shininess: 90,
                    emissive:  cfg.hex3,
                    emissiveIntensity: 0.15,
                })
            );
            mesh.castShadow = true;
            mesh.userData.cid = id;
            grupo.add(mesh);

            // Peana
            const peana = new THREE.Mesh(
                new THREE.CylinderGeometry(0.55,0.65,0.22,18),
                _mL(_dark(cfg.hex3, 0.22))
            );
            peana.position.y = -0.82; peana.receiveShadow=true; grupo.add(peana);

            // Anillo dorado
            const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.58,0.05,8,20), _mL(0xFFD166));
            anillo.rotation.x = Math.PI/2; anillo.position.y = -0.70; grupo.add(anillo);

            grupo.position.set(px, py, pz);
            grupo.userData.cid = id;
            G.escena.add(grupo);
        }

        E.esferas.push({ id, mesh, grupo, yBase:py, off:idx*1.3 });
    });
    _buildLabels();
}

function _clearSpheres() {
    E.esferas.forEach(({ grupo }) => {
        if (!grupo || !G.ok) return;
        G.escena.remove(grupo);
        grupo.traverse(o => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) { if(Array.isArray(o.material)) o.material.forEach(m=>m.dispose()); else o.material.dispose(); }
        });
    });
    E.esferas=[];
    const c = document.getElementById('capa-esferas');
    if (c) c.innerHTML='';
}

function _buildLabels() {
    const capa = document.getElementById('capa-esferas'); if (!capa) return;
    capa.innerHTML='';
    E.esferas.forEach(({ id, grupo }) => {
        const cfg = COLORES[id];
        const div = document.createElement('div');
        div.className='etiq'; div.dataset.cid=id;
        div.innerHTML =
            '<div class="etiq-circulo" style="background:'+cfg.hex+'">'+
                '<span style="filter:drop-shadow(0 2px 4px rgba(0,0,0,.3))">'+cfg.emoji+'</span>'+
            '</div>'+
            '<span class="etiq-nombre">'+cfg.nombre+'</span>';
        div.addEventListener('click', () => {
            if (!E.activo||E.pausado||E.fusionando) return;
            if (!E.encontrados.includes(id)) _evalColor(id);
        });
        capa.appendChild(div);
        if (grupo) grupo.userData.label = div;
    });
    if (!G.ok) _layoutLabelsStatic();
}

function _layoutLabelsStatic() {
    const items=document.querySelectorAll('.etiq'), n=items.length;
    const cx=window.innerWidth/2, cy=window.innerHeight*0.58;
    const r=Math.min(window.innerWidth,window.innerHeight)*0.28;
    items.forEach((el,i) => {
        const a=(i/n)*Math.PI*2-Math.PI/2;
        el.style.left=(cx+Math.cos(a)*r)+'px'; el.style.top=(cy+Math.sin(a)*r)+'px'; el.style.opacity='1';
    });
}

function _updateLabels() {
    if (!G.ok) return;

    // Durante la fusión: solo actualizar la etiqueta del resultado,
    // NUNCA las etiquetas de las esferas originales (evita que aparezcan
    // encima de la esfera resultado al volar hacia el centro)
    if (E.fusionando) {
        G.escena.children.forEach(obj => {
            if (!obj.userData?.etiqHTML) return;
            const p = new THREE.Vector3();
            obj.getWorldPosition(p); p.project(G.camara);
            const el = obj.userData.etiqHTML;
            if (p.z < 1) {
                el.style.left = ((p.x*0.5+0.5)*window.innerWidth)+'px';
                el.style.top  = ((-p.y*0.5+0.5)*window.innerHeight-95)+'px';
                el.style.opacity = '1';
            }
        });
        return; // <-- salir: no tocar etiquetas de esferas originales
    }

    // Modo normal: posicionar etiquetas de esferas activas
    E.esferas.forEach(({ grupo }) => {
        const lbl = grupo?.userData?.label;
        if (!lbl) return;
        const p = new THREE.Vector3();
        grupo.getWorldPosition(p); p.project(G.camara);
        if (p.z > 1) { lbl.style.opacity='0'; return; }
        lbl.style.opacity = '1';
        lbl.style.left = ((p.x*0.5+0.5)*window.innerWidth)+'px';
        lbl.style.top  = ((-p.y*0.5+0.5)*window.innerHeight-62)+'px';
    });
}

function _highlightTarget(id) {
    document.querySelectorAll('.etiq').forEach(e=>e.classList.remove('objetivo'));
    document.querySelector('[data-cid="'+id+'"]')?.classList.add('objetivo');
}

function _markFound(id) {
    const el = document.querySelector('[data-cid="'+id+'"]');
    if (el) { el.classList.remove('objetivo'); el.classList.add('found'); }
    const sp = E.esferas.find(s=>s.id===id);
    if (sp?.mesh?.material) { sp.mesh.material.transparent=true; sp.mesh.material.opacity=0.38; }
}

function _shakeLabel(id) {
    const el = document.querySelector('[data-cid="'+id+'"]'); if (!el) return;
    if (!document.getElementById('shk-st')) {
        const s=document.createElement('style'); s.id='shk-st';
        s.textContent='@keyframes shk{0%,100%{transform:translate(-50%,-60%)}20%{transform:translate(-62%,-60%)}60%{transform:translate(-38%,-60%)}}';
        document.head.appendChild(s);
    }
    el.style.animation='none'; requestAnimationFrame(()=>{el.style.animation='shk .4s ease-out';});
}

// ══════════════════════════════════════════════════════════════════════════
// HUD / DOTS / BURBUJA / TOAST / PARTÍCULAS 2D
// ══════════════════════════════════════════════════════════════════════════

function _setBurbuja(texto, borderColor) {
    const bur = document.getElementById('burbuja'); if (!bur) return;
    bur.textContent = texto;
    bur.style.borderColor = borderColor||'#7C3AED';
    bur.style.animation='none';
    requestAnimationFrame(()=>{bur.style.animation='burIn .45s cubic-bezier(.34,1.56,.64,1) both';});
}

function _buildDots() {
    const b=document.getElementById('puntos-nivel'); if (!b) return;
    b.innerHTML='';
    NIVELES.forEach((_,i)=>{ const d=document.createElement('div'); d.className='dot'; d.id='dot'+i; b.appendChild(d); });
}
function _updateDots() {
    NIVELES.forEach((_,i)=>{
        const d=document.getElementById('dot'+i); if (!d) return;
        d.className='dot';
        if (i<E.nivel)  d.classList.add('hecho');
        if (i===E.nivel) d.classList.add('actual');
    });
}
function _updateHUD() {
    const n=document.getElementById('hud-nivel'), e=document.getElementById('hud-est-num');
    if (n) n.textContent='Nivel '+(E.nivel+1)+' / '+NIVELES.length;
    if (e) e.textContent=E.estrellas;
}

let _tt=null;
function _toast(msg, dur=2400) {
    const el=document.getElementById('toast'); if (!el) return;
    el.textContent=msg; el.classList.add('on');
    clearTimeout(_tt); _tt=setTimeout(()=>el.classList.remove('on'), dur);
}

function _ensurePartStyle() {
    if (document.getElementById('pst')) return;
    const s=document.createElement('style'); s.id='pst';
    s.textContent='@keyframes pv{0%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.15)}}';
    document.head.appendChild(s);
}
function _burst(cx, cy, color, n=18) {
    _ensurePartStyle();
    const capa=document.getElementById('capa-particulas'); if (!capa) return;
    cx=cx??window.innerWidth/2; cy=cy??window.innerHeight/2;
    const cols=[color,'#FFD166','#FFF','#FF8FAB','#C5A3FF','#7BDF7B'];
    for (let i=0; i<n; i++) {
        const p=document.createElement('div');
        const t=6+Math.random()*14, a=Math.random()*360, r=28+Math.random()*88, dur=0.6+Math.random()*0.55;
        p.style.cssText='position:absolute;width:'+t+'px;height:'+t+'px;border-radius:50%;'
            +'left:'+cx+'px;top:'+cy+'px;pointer-events:none;'
            +'background:'+cols[Math.floor(Math.random()*cols.length)]+';'
            +'animation:pv '+dur+'s ease-out forwards;'
            +'--dx:'+Math.cos(a*Math.PI/180)*r+'px;--dy:'+Math.sin(a*Math.PI/180)*r+'px;';
        capa.appendChild(p); setTimeout(()=>p.remove(), (dur+0.2)*1000);
    }
}

// ══════════════════════════════════════════════════════════════════════════
// FIN DE JUEGO
// ══════════════════════════════════════════════════════════════════════════

function _endGame() {
    if (E.panelFin) return;
    E.activo=false;
    _saveProgress(E.estrellas);
    for (let i=0;i<10;i++)
        setTimeout(()=>_burst(
            Math.random()*window.innerWidth, 60+Math.random()*window.innerHeight*0.4,
            ['#FFD166','#FF8FAB','#C5A3FF','#7BDF7B','#ff842c'][Math.floor(Math.random()*5)], 22
        ), i*160);
    let ok=false;
    const show = ()=>{if(ok)return;ok=true;_showFin();};
    const fb=setTimeout(show, 3500);
    _play('colores_felicitaciones.mp3', ()=>{clearTimeout(fb);show();});
}

function _showFin() {
    E.panelFin=true;
    document.getElementById('fin-titulo').textContent =
        E.estrellas>=3?'¡Artista del color! 🏆':E.estrellas>=1?'¡Muy bien mezclado! 🎨':'¡Sigue practicando! 💪';
    document.getElementById('fin-msg').textContent = 'Completaste los '+NIVELES.length+' niveles de colores';
    const cont=document.getElementById('fin-estrellas'); cont.innerHTML='';
    for (let i=0;i<3;i++) {
        const g=i<E.estrellas;
        const sv=document.createElementNS('http://www.w3.org/2000/svg','svg');
        sv.setAttribute('viewBox','0 0 24 24'); sv.setAttribute('width','52'); sv.setAttribute('height','52'); sv.setAttribute('fill','none');
        sv.style.cssText='opacity:'+(g?'1':'.22')+';animation:eGana .55s cubic-bezier(.34,1.56,.64,1) '+(i*0.18)+'s both;filter:'+(g?'drop-shadow(0 0 8px #FFD166)':'none')+';';
        sv.innerHTML='<path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="'+(g?'#FFD166':'#CCC')+'" stroke="'+(g?'#C8860A':'#AAA')+'" stroke-width="1.5"/>';
        cont.appendChild(sv);
    }
    const p=document.getElementById('panel-fin');
    p.classList.remove('oculto');
    requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.add('visible')));
}

async function _saveProgress(est) {
    const uid=localStorage.getItem('mk_usuario_id')||1;
    const pct=Math.round(E.aciertos/Math.max(1,E.aciertos+E.errores)*100);
    try {
        const prev=parseInt(localStorage.getItem('mk_total_estrellas')||'0');
        localStorage.setItem('mk_total_estrellas',Math.max(prev,est));
        localStorage.setItem('mk_progreso_colores',JSON.stringify({estrellas:est,aciertos:E.aciertos,errores:E.errores,porcentaje:pct,fecha:new Date().toISOString()}));
    } catch(_) {}
    try {
        await fetch('../../api/guardar-progreso.php',{
            method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({usuario_id:uid,juego:'colores',estrellas:est,nivel:E.nivel+1,aciertos:E.aciertos,errores:E.errores,porcentaje:pct})
        });
    } catch(e) { console.info('[Colores] sin backend'); }
}