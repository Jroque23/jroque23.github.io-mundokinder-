/**
 * mundo3d.js — Mundo Kínder
 * Paisaje cartoon 3D: montañas, árboles, cascada, arcoíris, nubes.
 * Islas: Vocales (A,E,I 3D), Números (1,2,3 3D), Colores (esferas RGB).
 */
'use strict';

const DATOS_ISLAS = [
    { id:'vocales', nombre:'Isla de las Vocales',  descripcion:'Aprende A,E,I,O,U jugando', color:0xFF6B8A, posicion:{x:-5.5,y:0.4,z:1.5},  desbloqueado:true  },
    { id:'numeros', nombre:'Isla de los Números',  descripcion:'Cuenta del 1 al 10',        color:0x5BB5F5, posicion:{x:5.5, y:0.4,z:-1.0}, desbloqueado:true  },
    { id:'colores', nombre:'Isla de los Colores',  descripcion:'Mezcla colores mágicos',    color:0x7BDF7B, posicion:{x:0.5, y:0.4,z:5.5},  desbloqueado:true  },
];

// ── TÍTULO REBOTANTE (solo para el mundo principal, no la carga) ─────────
function crearTituloRebotante() {
    if (document.getElementById('mk-titulo-rebote')) return;
    const wrap = document.createElement('div');
    wrap.id = 'mk-titulo-rebote';
    wrap.style.cssText = 'position:fixed;top:82px;left:50%;transform:translateX(-50%);display:flex;align-items:flex-end;z-index:200;pointer-events:none;user-select:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.22));white-space:nowrap;';
    const texto = 'Mundo Kinder';
    const cols  = ['#FF5252','#FF9800','#FFEB3B','#4CAF50','#2196F3','#9C27B0','#FF5252','#FF9800','#FFEB3B','#4CAF50','#2196F3','#9C27B0'];
    const fs = window.innerWidth < 500 ? '28px' : '44px';
    const letras = [];
    [...texto].forEach((ch, i) => {
        const el = document.createElement('span');
        el.textContent = ch === ' ' ? '\u00a0' : ch;
        el.style.cssText = `color:${cols[i%cols.length]};font-size:${fs};font-family:Nunito,sans-serif;font-weight:900;-webkit-text-stroke:2px rgba(0,0,0,0.18);text-shadow:0 4px 0 rgba(0,0,0,0.15);display:inline-block;line-height:1;`;
        wrap.appendChild(el);
        letras.push(el);
    });
    document.body.appendChild(wrap);
    const amps = letras.map(() => 9 + Math.random() * 9);
    const vels = letras.map(() => 1.8 + Math.random() * 0.8);
    const fase = letras.map((_, i) => i * 0.38);
    let t = 0;
    (function tick() {
        t += 0.016;
        letras.forEach((el, i) => { el.style.transform = `translateY(${-Math.abs(Math.sin(t*vels[i]+fase[i]))*amps[i]}px)`; });
        requestAnimationFrame(tick);
    })();
}

// ── CLASE PRINCIPAL ─────────────────────────────────────────────────────────
class Mundo3D {
    constructor(canvas) {
        this.canvas     = canvas;
        this.reloj      = new THREE.Clock();
        this.grupoIslas = [];
        this.grupoNubes = [];
        this.arboles    = [];
        this.cascadaMesh = null;
        this.arcoiris   = null;
        this.raycaster  = new THREE.Raycaster();
        this.mouse      = new THREE.Vector2();
        this.islaHover  = null;
        this._init();
    }

    _init() {
        const W = window.innerWidth, H = window.innerHeight;

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
        this.renderer.setSize(W, H);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;

        // Escena
        this.escena = new THREE.Scene();
        this.escena.background = new THREE.Color(0x87CEEB);
        this.escena.fog = new THREE.Fog(0xB8DFF5, 55, 160);

        // Cámara
        this.camara = new THREE.PerspectiveCamera(58, W / H, 0.1, 200);
        this.camara.position.set(0, 9, 20);
        this.camara.lookAt(0, 1, 0);

        this._luces();
        this._sol();
        this._terreno();
        this._montanas();
        this._rio();
        this._cascada();
        this._arcoiris();
        this._arboles();
        this._flores();
        this._nubes();
        this._islas();
        this._controles();

        window.addEventListener('resize',         () => this._resize());
        this.canvas.addEventListener('click',     e  => this._clic(e));
        this.canvas.addEventListener('mousemove', e  => this._hover(e));
        this.canvas.addEventListener('touchend',  e  => this._touch(e));

        crearTituloRebotante();
        this._loop();
    }

    _luces() {
        this.escena.add(new THREE.AmbientLight(0xFFF8E7, 0.85));
        const sol = new THREE.DirectionalLight(0xFFFFE8, 1.3);
        sol.position.set(20, 30, 10);
        sol.castShadow = true;
        sol.shadow.mapSize.width  = 2048;
        sol.shadow.mapSize.height = 2048;
        sol.shadow.camera.left   = -40;
        sol.shadow.camera.right  =  40;
        sol.shadow.camera.top    =  40;
        sol.shadow.camera.bottom = -40;
        sol.shadow.camera.far    = 100;
        sol.shadow.bias = -0.0005;
        this.escena.add(sol);
        const fill = new THREE.DirectionalLight(0xC0E8FF, 0.45);
        fill.position.set(-15, 8, -15);
        this.escena.add(fill);
    }

    _sol() {
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(2.8, 20, 16),
            new THREE.MeshBasicMaterial({ color: 0xFFF59D })
        );
        mesh.position.set(28, 28, -30);
        this.escena.add(mesh);
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const r = new THREE.Mesh(
                new THREE.CylinderGeometry(0.1, 0.04, 4, 5),
                new THREE.MeshBasicMaterial({ color: 0xFFEE58 })
            );
            r.position.set(28 + Math.cos(a) * 5, 28 + Math.sin(a) * 5, -30);
            r.rotation.z = a;
            this.escena.add(r);
        }
    }

    _terreno() {
        const geo = new THREE.PlaneGeometry(120, 120, 42, 42);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), z = pos.getY(i);
            pos.setZ(i, Math.sin(x * 0.18) * Math.cos(z * 0.22) * 0.55 + Math.sin(x * 0.36 + 1) * Math.sin(z * 0.31) * 0.28);
        }
        geo.computeVertexNormals();
        const suelo = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x4CAF50 }));
        suelo.rotation.x = -Math.PI / 2;
        suelo.position.y = -0.5;
        suelo.receiveShadow = true;
        this.escena.add(suelo);
    }

    _montanas() {
        const defs = [
            [-22,-18, 9, 11, 0x66BB6A, false, false],
            [ -8,-20, 7,  9, 0x81C784, false, false],
            [  6,-22,10, 13, 0x4CAF50, true,  false],
            [ 20,-18, 8, 10, 0x66BB6A, false, false],
            [ 28,-14, 6,  7, 0x388E3C, false, false],
            [-28,-12, 7,  8, 0x43A047, false, false],
            [ 12,-16, 7, 12, 0x388E3C, true,  true ],
        ];
        defs.forEach(([mx, mz, mr, mh, mc, nieve, cas]) => {
            const g = new THREE.Group();
            const geo = new THREE.ConeGeometry(mr, mh, 14, 6);
            const pos = geo.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                if (pos.getY(i) < mh * 0.45) {
                    pos.setX(i, pos.getX(i) + (Math.random() - 0.5) * mr * 0.20);
                    pos.setZ(i, pos.getZ(i) + (Math.random() - 0.5) * mr * 0.20);
                }
            }
            geo.computeVertexNormals();
            const mont = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: mc }));
            mont.position.y = mh / 2;
            mont.castShadow = mont.receiveShadow = true;
            g.add(mont);
            if (nieve) {
                const sn = new THREE.Mesh(
                    new THREE.ConeGeometry(mr * 0.35, mh * 0.22, 10),
                    new THREE.MeshLambertMaterial({ color: 0xF5F5F5 })
                );
                sn.position.y = mh * 0.88;
                g.add(sn);
            }
            g.position.set(mx, -0.4, mz);
            this.escena.add(g);
            if (cas) { this._cxM = mx; this._czM = mz; this._chM = mh; }
        });
    }

    _rio() {
        const mat = new THREE.MeshPhongMaterial({ color:0x29B6F6, specular:0xFFFFFF, shininess:80, transparent:true, opacity:0.80 });
        [[12,-10,2.5,6,0.4],[9,-6,2.2,5,0.3],[6,-2,2.0,5,0.2],[3,2,1.8,5,0.1],[0,6,1.8,6,0]].forEach(([x,z,w,l,ry]) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, l), mat);
            m.position.set(x, -0.44, z);
            m.rotation.y = ry;
            this.escena.add(m);
        });
    }

    _cascada() {
        const cx = this._cxM ?? 12, cz = this._czM ?? -16, ch = this._chM ?? 12;
        this.cascadaMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.6, ch * 0.55, 0.4),
            new THREE.MeshPhongMaterial({ color:0x81D4FA, specular:0xFFFFFF, shininess:100, transparent:true, opacity:0.75 })
        );
        this.cascadaMesh.position.set(cx - 0.8, ch * 0.25, cz + 2.0);
        this.escena.add(this.cascadaMesh);
        const bruma = new THREE.Mesh(
            new THREE.CylinderGeometry(2.8, 2.8, 0.18, 18),
            new THREE.MeshBasicMaterial({ color:0xE0F7FA, transparent:true, opacity:0.42 })
        );
        bruma.position.set(cx - 0.8, -0.36, cz + 2.5);
        this.escena.add(bruma);
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            const p = new THREE.Mesh(
                new THREE.SphereGeometry(0.25 + Math.random() * 0.18, 7, 5),
                new THREE.MeshLambertMaterial({ color: [0xAAAAAA,0x9E9E9E,0xBDBDBD][i%3] })
            );
            p.position.set(cx - 0.8 + Math.cos(a) * 2, -0.35, cz + 2.5 + Math.sin(a) * 1.8);
            p.scale.y = 0.55;
            this.escena.add(p);
        }
    }

    _arcoiris() {
        this.arcoiris = new THREE.Group();
        [0xFF1744,0xFF6D00,0xFFD600,0x00E676,0x2979FF,0xAA00FF].forEach((c, i) => {
            this.arcoiris.add(new THREE.Mesh(
                new THREE.TorusGeometry(14 + i * 1.7, 0.62, 8, 60, Math.PI),
                new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:0.65 - i * 0.03 })
            ));
        });
        this.arcoiris.position.set(-5, 3, -22);
        this.arcoiris.rotation.set(-0.08, 0.25, 0);
        this.escena.add(this.arcoiris);
    }

    _arboles() {
        [[-14,4,1.1,0x2E7D32],[-12,8,0.9,0x388E3C],[-16,0,1.3,0x1B5E20],[-18,8,1.0,0x43A047],[-10,-4,0.85,0x388E3C],
         [14,4,1.2,0x2E7D32],[16,8,0.95,0x33691E],[18,2,1.1,0x1B5E20],[12,-4,0.9,0x388E3C],[20,-2,1.0,0x43A047],
         [-4,-12,1.1,0x2E7D32],[2,-10,0.9,0x388E3C],[-8,13,1.2,0x43A047],[8,14,1.0,0x2E7D32],[0,15,0.85,0x388E3C],
        ].forEach(([x,z,s,c], idx) => {
            const g = this._arbol(c, s);
            g.position.set(x, -0.45, z);
            this.escena.add(g);
            this.arboles.push({ grupo:g, sp:0.8+Math.random()*0.6, ph:idx*0.71, amp:0.022+Math.random()*0.016 });
        });
    }

    _arbol(color, s) {
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18*s, 0.28*s, 1.8*s, 8),
            new THREE.MeshLambertMaterial({ color:0x795548 })
        );
        trunk.position.y = 0.9 * s;
        trunk.castShadow = true;
        g.add(trunk);
        [[1.9,1.3,color],[2.8,1.05,this._dark(color,0.08)],[3.5,0.75,this._dark(color,0.04)]].forEach(([y,r,c]) => {
            const geo = new THREE.SphereGeometry(r*s, 11, 9);
            const pos = geo.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                pos.setX(i, pos.getX(i)+(Math.random()-0.5)*r*s*0.18);
                pos.setZ(i, pos.getZ(i)+(Math.random()-0.5)*r*s*0.18);
            }
            geo.computeVertexNormals();
            const esf = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color:c }));
            esf.position.y = y * s;
            esf.castShadow = esf.receiveShadow = true;
            g.add(esf);
        });
        return g;
    }

    _dark(hex, f) {
        return ((Math.round(((hex>>16)&0xFF)*(1-f)))<<16)
             | ((Math.round(((hex>> 8)&0xFF)*(1-f)))<< 8)
             |   Math.round(((hex    )&0xFF)*(1-f));
    }

    _flores() {
        const cols = [0xFF5252,0xFF9800,0xFFEB3B,0xEC407A,0xAB47BC,0x26C6DA];
        for (let i = 0; i < 55; i++) {
            const a = Math.random()*Math.PI*2, d = 3+Math.random()*16;
            const x = Math.cos(a)*d, z = Math.sin(a)*d;
            const tallo = new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.5,5), new THREE.MeshLambertMaterial({color:0x558B2F}));
            tallo.position.set(x,-0.2,z);
            this.escena.add(tallo);
            const flor = new THREE.Mesh(new THREE.SphereGeometry(0.14+Math.random()*0.08,7,5), new THREE.MeshLambertMaterial({color:cols[Math.floor(Math.random()*cols.length)]}));
            flor.position.set(x,0.08,z);
            this.escena.add(flor);
        }
    }

    _nubes() {
        const partes = [[0,0,0,1.0],[-1.1,-0.2,0.1,0.8],[1.0,-0.1,-0.1,0.85],[-0.5,0.4,0,0.65],[0.5,0.45,0.1,0.6],[0,0.55,0,0.5],[-0.3,-0.15,0.7,0.55],[0.3,-0.15,-0.6,0.55]];
        const mat = new THREE.MeshLambertMaterial({ color:0xFFFFFF });
        [[-14,10,-8,1.1,0.008],[6,11,-5,0.9,0.012],[16,12,-12,1.3,0.007],[-4,13,8,1.0,0.010],[-20,9,4,1.2,0.009],[22,10,2,0.8,0.011],[0,14,-14,1.4,0.006]].forEach(([x,y,z,s,v]) => {
            const g = new THREE.Group();
            partes.forEach(([dx,dy,dz,r]) => {
                const esf = new THREE.Mesh(new THREE.SphereGeometry(r*s,9,7), mat);
                esf.position.set(dx*s,dy*s,dz*s);
                g.add(esf);
            });
            g.position.set(x,y,z);
            g.userData.velocidad = v;
            this.escena.add(g);
            this.grupoNubes.push(g);
        });
    }

    // ── ISLAS ───────────────────────────────────────────────────────────────
    _islas() {
        DATOS_ISLAS.forEach((d, idx) => {
            const g = new THREE.Group();

            // Plataforma
            const plat = new THREE.Mesh(
                new THREE.CylinderGeometry(2.0, 1.6, 0.9, 20),
                new THREE.MeshLambertMaterial({ color:0x8D6E63 })
            );
            plat.position.y = 0.45;
            plat.castShadow = plat.receiveShadow = true;
            g.add(plat);

            // Hierba
            const hierba = new THREE.Mesh(
                new THREE.CylinderGeometry(2.15, 2.15, 0.26, 20),
                new THREE.MeshLambertMaterial({ color:0x66BB6A })
            );
            hierba.position.y = 0.92;
            g.add(hierba);

            // Borde torus colorido
            const borde = new THREE.Mesh(
                new THREE.TorusGeometry(2.15, 0.24, 8, 22),
                new THREE.MeshLambertMaterial({ color:d.color })
            );
            borde.rotation.x = Math.PI / 2;
            borde.position.y = 0.95;
            g.add(borde);

            if (idx === 0) {
                // ── VOCALES: A, E, I ─────────────────────────────
                [{l:'A',c:0xFF5252,x:-0.85,z:0.2},{l:'E',c:0xFF9800,x:0.0,z:-0.85},{l:'I',c:0xFFEB3B,x:0.85,z:0.2}].forEach(v => {
                    const obj = this._letra3D(v.l, v.c);
                    obj.position.set(v.x, 1.55, v.z);
                    obj.userData.rota = true;
                    g.add(obj);
                });

            } else if (idx === 1) {
                // ── NÚMEROS: 1, 2, 3 ────────────────────────────
                [{n:'1',c:0x42A5F5,x:-0.85,z:0.2},{n:'2',c:0xAB47BC,x:0.0,z:-0.85},{n:'3',c:0x26C6DA,x:0.85,z:0.2}].forEach(n => {
                    const obj = this._numero3D(n.n, n.c);
                    obj.position.set(n.x, 1.55, n.z);
                    obj.userData.rota = true;
                    g.add(obj);
                });

            } else if (idx === 2) {
                // ── COLORES: RGB ─────────────────────────────────
                [{c:0xFF1744,x:-0.8,z:0.2,f:0},{c:0xFFD600,x:0.0,z:-0.82,f:1.1},{c:0x2979FF,x:0.8,z:0.2,f:2.2}].forEach(e => {
                    const obj = this._esferaColor(e.c, e.f);
                    obj.position.set(e.x, 1.68, e.z);
                    obj.userData.rota = true;
                    obj.userData.flotaFase = e.f;
                    g.add(obj);
                });
            }

            g.position.set(d.posicion.x, d.posicion.y, d.posicion.z);
            g.userData = { esIsla:true, idIsla:d.id, datos:d, baseY:d.posicion.y, phase:idx*2.1 };
            this.escena.add(g);
            this.grupoIslas.push(g);
        });
    }

    // ── LETRA 3D ────────────────────────────────────────────────────────────
    _letra3D(letra, color) {
        const g  = new THREE.Group();
        const mt = new THREE.MeshPhongMaterial({ color, specular:0xFFFFFF, shininess:60 });
        const dp = 0.26;
        const box = (w, h, x, y) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mt);
            m.position.set(x, y, 0);
            m.castShadow = true;
            g.add(m);
        };
        if (letra === 'A') {
            box(0.20, 1.0, -0.26,  0.02);
            box(0.20, 1.0,  0.26,  0.02);
            box(0.22, 0.20, 0.0,   0.45);
            box(0.32, 0.20, 0.0,   0.05);
            box(0.26, 0.20,-0.30, -0.44);
            box(0.26, 0.20, 0.30, -0.44);
        } else if (letra === 'E') {
            box(0.20, 1.0, -0.26,  0.0 );
            box(0.54, 0.20, 0.01,  0.45);
            box(0.42, 0.20,-0.04,  0.03);
            box(0.54, 0.20, 0.01, -0.45);
        } else if (letra === 'I') {
            box(0.20, 1.0,  0.0,   0.0 );
            box(0.50, 0.20, 0.0,   0.45);
            box(0.50, 0.20, 0.0,  -0.45);
        }
        const peana = new THREE.Mesh(
            new THREE.CylinderGeometry(0.40, 0.40, 0.13, 16),
            new THREE.MeshLambertMaterial({ color: this._dark(color, 0.20) })
        );
        peana.position.y = -0.57;
        g.add(peana);
        return g;
    }

    // ── NÚMERO 3D ────────────────────────────────────────────────────────────
    _numero3D(num, color) {
        const g  = new THREE.Group();
        const mt = new THREE.MeshPhongMaterial({ color, specular:0xFFFFFF, shininess:60 });
        const dp = 0.26;
        const box = (w, h, x, y) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mt);
            m.position.set(x, y, 0);
            m.castShadow = true;
            g.add(m);
        };
        if (num === '1') {
            box(0.20, 1.0,  0.0,   0.0 );
            box(0.28, 0.20,-0.07,  0.45);
            box(0.50, 0.20, 0.0,  -0.45);
        } else if (num === '2') {
            box(0.52, 0.20, 0.0,   0.45);
            box(0.20, 0.36, 0.24,  0.24);
            box(0.52, 0.20, 0.0,   0.05);
            box(0.20, 0.34,-0.24, -0.18);
            box(0.52, 0.20, 0.0,  -0.45);
        } else if (num === '3') {
            box(0.52, 0.20, 0.0,   0.45);
            box(0.20, 0.38, 0.24,  0.24);
            box(0.52, 0.20, 0.0,   0.05);
            box(0.20, 0.38, 0.24, -0.18);
            box(0.52, 0.20, 0.0,  -0.45);
        }
        const peana = new THREE.Mesh(
            new THREE.CylinderGeometry(0.40, 0.40, 0.13, 16),
            new THREE.MeshLambertMaterial({ color: this._dark(color, 0.20) })
        );
        peana.position.y = -0.57;
        g.add(peana);
        return g;
    }

    // ── ESFERA DE COLOR ──────────────────────────────────────────────────────
    _esferaColor(color, fase) {
        const g = new THREE.Group();
        const esf = new THREE.Mesh(
            new THREE.SphereGeometry(0.44, 22, 16),
            new THREE.MeshPhongMaterial({ color, specular:0xFFFFFF, shininess:100, emissive:color, emissiveIntensity:0.10 })
        );
        esf.castShadow = true;
        g.add(esf);
        const anillo = new THREE.Mesh(
            new THREE.TorusGeometry(0.52, 0.07, 8, 24),
            new THREE.MeshLambertMaterial({ color: this._dark(color, 0.25) })
        );
        anillo.rotation.x = Math.PI / 2 + 0.28 + fase * 0.2;
        g.add(anillo);
        const brillo = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 8, 8),
            new THREE.MeshBasicMaterial({ color:0xFFFFFF, transparent:true, opacity:0.70 })
        );
        brillo.position.set(0.18, 0.24, 0.32);
        g.add(brillo);
        return g;
    }

    // ── CONTROLES ÓRBITA ────────────────────────────────────────────────────
    _controles() {
        let drag = false, ox = 0, oy = 0, theta = 0, phi = 0.44;
        const R = 20;
        const upd = () => {
            const x = R * Math.sin(phi) * Math.sin(theta);
            const y = Math.max(4, R * Math.cos(phi) + 2);
            const z = R * Math.sin(phi) * Math.cos(theta);
            this.camara.position.set(x, y, z);
            this.camara.lookAt(0, 1.5, 0);
        };
        this.canvas.addEventListener('mousedown', e => { if (e.button===0){drag=true;ox=e.clientX;oy=e.clientY;} });
        window.addEventListener('mousemove', e => {
            if (!drag) return;
            theta -= (e.clientX-ox)*0.005;
            phi = Math.max(0.18, Math.min(1.3, phi-(e.clientY-oy)*0.004));
            ox=e.clientX; oy=e.clientY; upd();
        });
        window.addEventListener('mouseup', () => { drag=false; });
        this.canvas.addEventListener('touchstart', e => {
            if (e.touches.length===1){drag=true;ox=e.touches[0].clientX;oy=e.touches[0].clientY;}
        },{passive:true});
        this.canvas.addEventListener('touchmove', e => {
            if (!drag||e.touches.length!==1) return;
            theta-=(e.touches[0].clientX-ox)*0.005;
            phi=Math.max(0.18,Math.min(1.3,phi-(e.touches[0].clientY-oy)*0.004));
            ox=e.touches[0].clientX; oy=e.touches[0].clientY; upd();
        },{passive:true});
        this.canvas.addEventListener('touchend', ()=>{drag=false;});
        this.canvas.addEventListener('wheel', e => {
            const l = this.camara.position.length();
            this.camara.position.normalize().multiplyScalar(Math.max(10,Math.min(32,l+e.deltaY*0.025)));
        },{passive:true});
    }

    // ── RAYCASTING ──────────────────────────────────────────────────────────
    _islaEn(cx, cy) {
        this.mouse.x =  (cx/window.innerWidth)*2-1;
        this.mouse.y = -(cy/window.innerHeight)*2+1;
        this.raycaster.setFromCamera(this.mouse, this.camara);
        for (const g of this.grupoIslas) {
            const hijos=[]; g.traverse(o=>{if(o.isMesh)hijos.push(o);});
            if (this.raycaster.intersectObjects(hijos,false).length>0) return g;
        }
        return null;
    }
    _hover(e) {
        const isla=this._islaEn(e.clientX,e.clientY);
        if (isla!==this.islaHover) {
            if (this.islaHover) this.islaHover.scale.setScalar(1.0);
            this.canvas.style.cursor = isla ? 'pointer' : 'grab';
            if (isla) isla.scale.setScalar(1.08);
            this.islaHover=isla;
        }
    }
    _clic(e) {
        const isla=this._islaEn(e.clientX,e.clientY);
        if (isla) this._select(isla,e.clientX,e.clientY);
        else if (typeof ocultarEtiquetaIsla==='function') ocultarEtiquetaIsla();
    }
    _touch(e) {
        if (e.changedTouches.length>0) {
            const t=e.changedTouches[0];
            const isla=this._islaEn(t.clientX,t.clientY);
            if (isla) this._select(isla,t.clientX,t.clientY);
        }
    }
    _select(g,cx,cy) {
        const d=g.userData.datos;
        if (window.estadoApp) window.estadoApp.islaSeleccionada=d.id;
        this._rebote(g);
        if (typeof mostrarEtiquetaIsla==='function') mostrarEtiquetaIsla(d);
        if (typeof lanzarParticulasCSS==='function') lanzarParticulasCSS(cx,cy,d.color);
    }
    _rebote(g) {
        const base=g.userData.baseY; let t=0;
        const f=()=>{t+=0.12;g.position.y=base+Math.sin(t)*0.8*Math.max(0,1-t/Math.PI);if(t<Math.PI)requestAnimationFrame(f);else g.position.y=base;};
        f();
    }
    _resize() {
        const W=window.innerWidth,H=window.innerHeight;
        this.camara.aspect=W/H; this.camara.updateProjectionMatrix();
        this.renderer.setSize(W,H);
    }

    // ── LOOP ────────────────────────────────────────────────────────────────
    _loop() {
        requestAnimationFrame(()=>this._loop());
        const t = this.reloj.getElapsedTime();

        // Islas flotando + rotación objetos decorativos
        this.grupoIslas.forEach((g, gi) => {
            g.position.y = g.userData.baseY + Math.sin(t * 0.65 + g.userData.phase) * 0.18;
            g.children.forEach(child => {
                if (child.userData.rota) {
                    child.rotation.y = t * 0.7 + gi * 1.2;
                }
            });
        });

        // Nubes
        this.grupoNubes.forEach(n => {
            n.position.x += n.userData.velocidad;
            if (n.position.x > 30) n.position.x = -30;
        });

        // Árboles con viento
        this.arboles.forEach(a => {
            a.grupo.rotation.z = Math.sin(t * a.sp + a.ph) * a.amp;
        });

        // Cascada pulsante
        if (this.cascadaMesh) {
            this.cascadaMesh.material.opacity = 0.65 + Math.sin(t * 3.5) * 0.12;
        }

        // Arcoíris
        if (this.arcoiris) {
            this.arcoiris.children.forEach((c, i) => {
                c.material.opacity = 0.55 + Math.sin(t * 0.8 + i * 0.3) * 0.12;
            });
        }

        this.renderer.render(this.escena, this.camara);
    }
}

window.Mundo3D = Mundo3D;