/**
 * pantalla-carga.js — Mundo Kínder 3D v3
 *
 * CAMBIO CLAVE v3:
 *   Si ya existe sesión (mk_usuario_id + mk_nombre en localStorage)
 *   se SALTA completamente la pantalla de carga y el modal de perfil
 *   → se va directo al Mundo 3D. Esto cubre el caso de que el niño
 *   regresa al mundo después de jugar una isla.
 */
(function () {
    'use strict';

    const CONFIG = {
        audioSrc:        'publico/audio/inicio.mp3',
        volumenNormal:   0.40,
        volumenDuck:     0.08,
        duracionCargaMs: 4800,
        mensajesCarga: [
            '¡Preparando tu mundo mágico!',
            'Cargando árboles y montañas...',
            'Despertando a Luna, tu guía...',
            '¡Todo listo para explorar!',
        ],
    };

    /* ── AUDIO ─────────────────────────────────────────────────────── */
    let audioEl = null, fadeTimer = null;
    function _fadeVol(desde, hasta, durMs, cb) {
        clearInterval(fadeTimer);
        if (!audioEl) { if (cb) cb(); return; }
        const pasos = 24, step = (hasta - desde) / pasos;
        let p = 0;
        audioEl.volume = Math.max(0, Math.min(1, desde));
        fadeTimer = setInterval(() => {
            p++;
            audioEl.volume = Math.max(0, Math.min(1, desde + step * p));
            if (p >= pasos) { clearInterval(fadeTimer); if (cb) cb(); }
        }, durMs / pasos);
    }
    window.mkAudio = {
        duck:    () => _fadeVol(audioEl ? audioEl.volume : CONFIG.volumenNormal, CONFIG.volumenDuck, 400),
        unduck:  () => _fadeVol(audioEl ? audioEl.volume : CONFIG.volumenDuck, CONFIG.volumenNormal, 800),
        detener: (cb) => _fadeVol(audioEl ? audioEl.volume : 0, 0, 700, () => { if (audioEl) audioEl.pause(); if (cb) cb(); }),
    };
    function iniciarAudio() {
        try {
            audioEl = new Audio(CONFIG.audioSrc);
            audioEl.loop = true;
            audioEl.volume = 0;
            const play = () => audioEl.play()
                .then(() => _fadeVol(0, CONFIG.volumenNormal, 2200))
                .catch(() => {
                    ['click','touchstart','keydown'].forEach(ev =>
                        document.addEventListener(ev, () => audioEl.play().then(() => _fadeVol(0, CONFIG.volumenNormal, 2200)).catch(()=>{}), { once: true })
                    );
                });
            play();
        } catch(e) {}
    }

    /* ── TÍTULO REBOTANTE ──────────────────────────────────────────── */
    function crearTituloRebotante() {
        const cont = document.getElementById('carga-titulo-rebote');
        if (!cont) return;
        cont.innerHTML = '';
        const texto  = 'Mundo Kinder';
        const cols   = ['#FF5252','#FF9800','#FFEB3B','#4CAF50','#2196F3','#9C27B0',
                        '#FF5252','#FF9800','#FFEB3B','#4CAF50','#2196F3','#9C27B0'];
        const letras = [];
        const fs = window.innerWidth < 500 ? '30px' : '48px';
        [...texto].forEach((ch, i) => {
            const el = document.createElement('span');
            el.className   = 'mk-letra-rebote';
            el.textContent = ch === ' ' ? '\u00a0' : ch;
            el.style.cssText = `color:${cols[i%cols.length]};font-size:${fs};font-family:Nunito,sans-serif;font-weight:900;-webkit-text-stroke:2px rgba(0,0,0,0.18);text-shadow:0 5px 0 rgba(0,0,0,0.13);display:inline-block;line-height:1;opacity:0;transform:translateY(-90px);transition:opacity 0.4s ease,transform 0.55s cubic-bezier(0.34,1.56,0.64,1);`;
            cont.appendChild(el);
            letras.push(el);
        });
        letras.forEach((el, i) => setTimeout(() => { el.style.opacity='1'; el.style.transform='translateY(0)'; }, 300 + i * 85));
        const amps = letras.map(() => 8 + Math.random() * 9);
        const vels = letras.map(() => 1.8 + Math.random() * 0.8);
        const fases = letras.map((_, i) => i * 0.38);
        let t = 0, activo = true;
        (function tick() {
            if (!activo) return;
            t += 0.016;
            letras.forEach((el, i) => {
                if (parseFloat(el.style.opacity || 0) < 0.9) return;
                el.style.transform = `translateY(${-Math.abs(Math.sin(t * vels[i] + fases[i])) * amps[i]}px)`;
            });
            requestAnimationFrame(tick);
        })();
        window._detenerTituloRebote = () => { activo = false; };
    }

    /* ── ESCENA 3D ─────────────────────────────────────────────────── */
    let escenaActiva = true;

    function dark(hex, f) {
        return ((Math.round(((hex>>16)&0xFF)*(1-f)))<<16)
             | ((Math.round(((hex>> 8)&0xFF)*(1-f)))<< 8)
             |   Math.round(((hex    )&0xFF)*(1-f));
    }

    function construirEscena3D() {
        const canvas = document.getElementById('carga-canvas-3d');
        if (!canvas || !window.THREE) return;
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        renderer.setClearColor(0x87CEEB, 1);
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x87CEEB);
        scene.fog = new THREE.Fog(0xBDE8F5, 55, 160);
        const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 200);
        camera.position.set(0, 9, 20);
        camera.lookAt(0, 1, 0);
        scene.add(new THREE.AmbientLight(0xFFFDE7, 1.1));
        const dLight = new THREE.DirectionalLight(0xFFFFDD, 1.2);
        dLight.position.set(20, 30, 10); dLight.castShadow = true;
        dLight.shadow.camera.left = dLight.shadow.camera.bottom = -40;
        dLight.shadow.camera.right = dLight.shadow.camera.top = 40;
        dLight.shadow.camera.far = 100;
        dLight.shadow.mapSize.width = dLight.shadow.mapSize.height = 1024;
        scene.add(dLight);
        const fLight = new THREE.DirectionalLight(0xC0E8FF, 0.4);
        fLight.position.set(-15, 8, -15); scene.add(fLight);
        const solMesh = new THREE.Mesh(new THREE.SphereGeometry(2.8,20,16), new THREE.MeshBasicMaterial({color:0xFFF59D}));
        solMesh.position.set(28,28,-30); scene.add(solMesh);
        for(let i=0;i<8;i++){const a=(i/8)*Math.PI*2;const rayo=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.04,4.5,5),new THREE.MeshBasicMaterial({color:0xFFEE58}));rayo.position.set(28+Math.cos(a)*5.5,28+Math.sin(a)*5.5,-30);rayo.rotation.z=a;scene.add(rayo);}
        const geoSuelo=new THREE.PlaneGeometry(120,120,40,40),posSuelo=geoSuelo.attributes.position;
        for(let i=0;i<posSuelo.count;i++){const x=posSuelo.getX(i),z=posSuelo.getY(i);posSuelo.setZ(i,Math.sin(x*0.18)*Math.cos(z*0.22)*0.55+Math.sin(x*0.36+1)*Math.sin(z*0.31)*0.28);}
        geoSuelo.computeVertexNormals();
        const suelo=new THREE.Mesh(geoSuelo,new THREE.MeshLambertMaterial({color:0x4CAF50}));
        suelo.rotation.x=-Math.PI/2; suelo.position.y=-0.5; suelo.receiveShadow=true; scene.add(suelo);
        let cxM=12,czM=-16,chM=12;
        [[-22,-18,9,11,0x66BB6A,false],[-8,-20,7,9,0x81C784,false],[6,-22,10,13,0x4CAF50,true],[20,-18,8,10,0x66BB6A,false],[28,-14,6,7,0x388E3C,false],[-28,-12,7,8,0x43A047,false],[12,-16,7,12,0x388E3C,true,true]].forEach(([mx,mz,mr,mh,mc,nieve,cas])=>{
            const g=new THREE.Group(),geoM=new THREE.ConeGeometry(mr,mh,14,6),posM=geoM.attributes.position;
            for(let i=0;i<posM.count;i++){if(posM.getY(i)<mh*0.45){posM.setX(i,posM.getX(i)+(Math.random()-0.5)*mr*0.20);posM.setZ(i,posM.getZ(i)+(Math.random()-0.5)*mr*0.20);}}
            geoM.computeVertexNormals();const mont=new THREE.Mesh(geoM,new THREE.MeshLambertMaterial({color:mc}));mont.position.y=mh/2;mont.castShadow=mont.receiveShadow=true;g.add(mont);
            if(nieve){const sn=new THREE.Mesh(new THREE.ConeGeometry(mr*0.35,mh*0.22,10),new THREE.MeshLambertMaterial({color:0xF5F5F5}));sn.position.y=mh*0.88;g.add(sn);}
            g.position.set(mx,-0.4,mz);scene.add(g);if(cas){cxM=mx;czM=mz;chM=mh;}
        });
        const matRio=new THREE.MeshPhongMaterial({color:0x29B6F6,specular:0xFFFFFF,shininess:80,transparent:true,opacity:0.80});
        [[12,-10,2.5,6,0.4],[9,-6,2.2,5,0.3],[6,-2,2.0,5,0.2],[3,2,1.8,5,0.1],[0,6,1.8,6,0]].forEach(([x,z,w,l,ry])=>{const seg=new THREE.Mesh(new THREE.BoxGeometry(w,0.18,l),matRio);seg.position.set(x,-0.44,z);seg.rotation.y=ry;scene.add(seg);});
        const cascadaMat=new THREE.MeshPhongMaterial({color:0x81D4FA,specular:0xFFFFFF,shininess:100,transparent:true,opacity:0.75});
        const cascadaMesh=new THREE.Mesh(new THREE.BoxGeometry(1.6,chM*0.55,0.4),cascadaMat);
        cascadaMesh.position.set(cxM-0.8,chM*0.25,czM+2.0);scene.add(cascadaMesh);
        const arcoGrp=new THREE.Group();
        [0xFF1744,0xFF6D00,0xFFD600,0x00E676,0x2979FF,0xAA00FF].forEach((c,i)=>{arcoGrp.add(new THREE.Mesh(new THREE.TorusGeometry(14+i*1.7,0.62,8,60,Math.PI),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.65-i*0.03})));});
        arcoGrp.position.set(-5,3,-22);arcoGrp.rotation.set(-0.08,0.25,0);scene.add(arcoGrp);
        const arboles=[];
        function crearArbol(color,s){const g=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.18*s,0.28*s,1.8*s,8),new THREE.MeshLambertMaterial({color:0x795548}));trunk.position.y=0.9*s;trunk.castShadow=true;g.add(trunk);[[1.9,1.3,color],[2.8,1.05,dark(color,0.08)],[3.5,0.75,dark(color,0.04)]].forEach(([y,r,c])=>{const geo=new THREE.SphereGeometry(r*s,11,9),pos=geo.attributes.position;for(let i=0;i<pos.count;i++){pos.setX(i,pos.getX(i)+(Math.random()-0.5)*r*s*0.18);pos.setZ(i,pos.getZ(i)+(Math.random()-0.5)*r*s*0.18);}geo.computeVertexNormals();const esf=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:c}));esf.position.y=y*s;esf.castShadow=esf.receiveShadow=true;g.add(esf);});return g;}
        [[-14,4,1.1,0x2E7D32],[-12,8,0.9,0x388E3C],[-16,0,1.3,0x1B5E20],[-18,8,1.0,0x43A047],[-10,-4,0.85,0x388E3C],[14,4,1.2,0x2E7D32],[16,8,0.95,0x33691E],[18,2,1.1,0x1B5E20],[12,-4,0.9,0x388E3C],[20,-2,1.0,0x43A047],[-4,-12,1.1,0x2E7D32],[2,-10,0.9,0x388E3C],[-8,13,1.2,0x43A047],[8,14,1.0,0x2E7D32],[0,15,0.85,0x388E3C]].forEach(([ax,az,as_,ac],idx)=>{const g=crearArbol(ac,as_);g.position.set(ax,-0.45,az);scene.add(g);arboles.push({grupo:g,sp:0.8+Math.random()*0.6,ph:idx*0.71,amp:0.022+Math.random()*0.016});});
        const florCols=[0xFF5252,0xFF9800,0xFFEB3B,0xEC407A,0xAB47BC,0x26C6DA];
        for(let i=0;i<55;i++){const fa=Math.random()*Math.PI*2,fd=3+Math.random()*16,fx=Math.cos(fa)*fd,fz=Math.sin(fa)*fd;const tallo=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.5,5),new THREE.MeshLambertMaterial({color:0x558B2F}));tallo.position.set(fx,-0.2,fz);scene.add(tallo);const flor=new THREE.Mesh(new THREE.SphereGeometry(0.14+Math.random()*0.08,7,5),new THREE.MeshLambertMaterial({color:florCols[Math.floor(Math.random()*florCols.length)]}));flor.position.set(fx,0.08,fz);scene.add(flor);}
        const nubes=[];const nubeParts=[[0,0,0,1.0],[-1.1,-0.2,0.1,0.8],[1.0,-0.1,-0.1,0.85],[-0.5,0.4,0,0.65],[0.5,0.45,0.1,0.6],[0,0.55,0,0.5],[-0.3,-0.15,0.7,0.55],[0.3,-0.15,-0.6,0.55]];
        const nubeMat=new THREE.MeshLambertMaterial({color:0xFFFFFF});
        [[-14,10,-8,1.1,0.008],[6,11,-5,0.9,0.012],[16,12,-12,1.3,0.007],[-4,13,8,1.0,0.010],[-20,9,4,1.2,0.009],[22,10,2,0.8,0.011],[0,14,-14,1.4,0.006]].forEach(([nx,ny,nz,ns,nv])=>{const g=new THREE.Group();nubeParts.forEach(([dx,dy,dz,r])=>{const esf=new THREE.Mesh(new THREE.SphereGeometry(r*ns,9,7),nubeMat);esf.position.set(dx*ns,dy*ns,dz*ns);g.add(esf);});g.position.set(nx,ny,nz);g.userData.vel=nv;scene.add(g);nubes.push(g);});
        const onResize=()=>{renderer.setSize(window.innerWidth,window.innerHeight);camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();};
        window.addEventListener('resize',onResize);
        const clock=new THREE.Clock();let rafId;
        (function loop(){if(!escenaActiva)return;rafId=requestAnimationFrame(loop);const t=clock.getElapsedTime();arboles.forEach(a=>{a.grupo.rotation.z=Math.sin(t*a.sp+a.ph)*a.amp;});nubes.forEach(n=>{n.position.x+=n.userData.vel;if(n.position.x>30)n.position.x=-30;});cascadaMesh.material.opacity=0.60+Math.sin(t*3.5)*0.15;arcoGrp.children.forEach((c,i)=>{c.material.opacity=0.55+Math.sin(t*0.8+i*0.3)*0.12;});camera.position.x=Math.sin(t*0.04)*20;camera.position.z=Math.cos(t*0.04)*20;camera.position.y=9+Math.sin(t*0.18)*1.5;camera.lookAt(0,1,0);renderer.render(scene,camera);})();
        window._detenerCargaScene=()=>{escenaActiva=false;cancelAnimationFrame(rafId);window.removeEventListener('resize',onResize);renderer.dispose();};
    }

    /* ── BARRA DE PROGRESO ─────────────────────────────────────────── */
    function animarProgreso(alTerminar) {
        const fill  = document.getElementById('carga-barra-fill');
        const pct   = document.getElementById('carga-porcentaje');
        const msgEl = document.getElementById('carga-mensaje');
        const msgs  = CONFIG.mensajesCarga;
        const t0    = performance.now();
        let msgIdx  = 0;
        if (msgEl) msgEl.textContent = msgs[0];
        (function tick(now) {
            const p = Math.min((now - t0) / CONFIG.duracionCargaMs, 1);
            const v = p < 0.5 ? 2*p*p : 1 - Math.pow(-2*p+2, 2)/2;
            const n = Math.floor(v * 100);
            if (fill) fill.style.width = n + '%';
            if (pct)  pct.textContent  = n + '%';
            const ni = Math.min(Math.floor(v * msgs.length), msgs.length - 1);
            if (ni !== msgIdx && msgEl) {
                msgIdx = ni;
                msgEl.style.opacity = '0';
                setTimeout(() => { msgEl.textContent = msgs[ni]; msgEl.style.opacity = '1'; }, 220);
            }
            if (p < 1) requestAnimationFrame(tick);
            else       setTimeout(alTerminar, 300);
        })(t0);
    }

    /* ── BOTÓN Y TRANSICIÓN (primera vez) ──────────────────────────── */
    function mostrarBoton() {
        const btn   = document.getElementById('carga-btn-inicio');
        const msgEl = document.getElementById('carga-mensaje');
        if (msgEl) {
            msgEl.style.opacity = '0';
            setTimeout(() => { msgEl.textContent = '¡Todo listo para la aventura!'; msgEl.style.opacity = '1'; }, 220);
        }
        if (btn) {
            btn.classList.add('visible');
            btn.addEventListener('click', transicion, { once: true });
        }
    }

    function transicion() {
        if (window._detenerCargaScene)   window._detenerCargaScene();
        if (window._detenerTituloRebote) window._detenerTituloRebote();
        const canvas3d = document.getElementById('canvas-3d');
        if (canvas3d && !window.mundo3D) {
            try { window.mundo3D = new Mundo3D(canvas3d); } catch(e) { console.error('[MK]', e); }
        }
        const pantalla = document.getElementById('pantalla-carga');
        const modal    = document.getElementById('modal-perfil');
        if (pantalla) {
            pantalla.classList.add('saliendo');
            setTimeout(() => {
                pantalla.classList.add('oculto');
                if (modal) modal.classList.remove('oculto');
                if (window.estadoApp) window.estadoApp.cargado = true;
            }, 950);
        }
    }

    /* ── SALTAR DIRECTO AL MUNDO 3D (sesión ya activa) ─────────────── */
    /**
     * Si el niño ya tiene sesión (mk_usuario_id + mk_nombre en localStorage)
     * ocultamos la pantalla de carga y el modal en el mismo frame,
     * y levantamos el Mundo3D de inmediato.
     * Esto sucede cuando el niño regresa de una isla (vocales, números, colores).
     */
    function saltarAlMundo() {
        // Ocultar pantalla de carga sin animación
        const pantalla = document.getElementById('pantalla-carga');
        if (pantalla) {
            pantalla.style.transition = 'none';
            pantalla.classList.add('oculto');
        }

        // Ocultar modal de perfil
        const modal = document.getElementById('modal-perfil');
        if (modal) modal.classList.add('oculto');

        // Restaurar HUD con los datos del niño
        const nombre = localStorage.getItem('mk_nombre') || 'Explorador';
        const avatar = localStorage.getItem('mk_avatar') || 'conejo';
        const totalEst = parseInt(localStorage.getItem('mk_total_estrellas') || '0');

        const nomEl = document.getElementById('nombre-jugador');
        if (nomEl) nomEl.textContent = '¡Hola, ' + nombre + '!';

        const contEst = document.getElementById('conteo-estrellas');
        if (contEst) contEst.textContent = totalEst;

        if (window.estadoApp) {
            window.estadoApp.jugador.id       = localStorage.getItem('mk_usuario_id');
            window.estadoApp.jugador.nombre   = nombre;
            window.estadoApp.jugador.avatar   = avatar;
            window.estadoApp.jugador.estrellas = totalEst;
            window.estadoApp.cargado          = true;
        }

        // Iniciar Mundo3D
        const canvas3d = document.getElementById('canvas-3d');
        if (canvas3d && !window.mundo3D) {
            try { window.mundo3D = new Mundo3D(canvas3d); } catch(e) { console.error('[MK]', e); }
        }
    }

    /* ── COMPRUEBA SI HAY SESIÓN ACTIVA ────────────────────────────── */
    function tieneSesionActiva() {
        const uid    = localStorage.getItem('mk_usuario_id');
        const nombre = localStorage.getItem('mk_nombre');
        return !!(uid && nombre);
    }

    /* ── INIT ──────────────────────────────────────────────────────── */
    function init() {
        // ── CASO 1: El niño ya tiene sesión → ir directo al mundo ────
        if (tieneSesionActiva()) {
            saltarAlMundo();
            return;
        }

        // ── CASO 2: Primera vez → pantalla de carga + modal de perfil ─
        const pantalla = document.getElementById('pantalla-carga');
        if (pantalla) pantalla.classList.remove('oculto');
        const modal = document.getElementById('modal-perfil');
        if (modal) modal.classList.add('oculto');

        crearTituloRebotante();
        construirEscena3D();
        iniciarAudio();
        animarProgreso(mostrarBoton);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

})();