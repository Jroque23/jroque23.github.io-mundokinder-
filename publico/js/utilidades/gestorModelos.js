/**
 * Gestor de Modelos 3D - Mundo Kínder
 * Carga y cachea modelos GLB desde el servidor
 * Soporta carga progresiva y fallback a geometrías simples
 */

class GestorModelos {
    constructor() {
        this.cache = new Map();
        this.loader = null;
        this._inicializarLoader();
    }

    _inicializarLoader() {
        // Intentar cargar GLTFLoader si está disponible
        if (typeof THREE !== 'undefined' && THREE.GLTFLoader) {
            this.loader = new THREE.GLTFLoader();
        } else if (typeof THREE !== 'undefined') {
            // Cargar GLTFLoader dinámicamente
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/js/loaders/GLTFLoader.js';
            script.onload = () => {
                this.loader = new THREE.GLTFLoader();
                console.log('[GestorModelos] GLTFLoader cargado');
            };
            document.head.appendChild(script);
        }
    }

    /**
     * Carga un modelo GLB (con caché)
     * @param {string} ruta - Ruta al archivo .glb
     * @returns {Promise<THREE.Group>}
     */
    async cargarModelo(ruta) {
        // Verificar caché
        if (this.cache.has(ruta)) {
            console.log(`[GestorModelos] Cache hit: ${ruta}`);
            return this.cache.get(ruta).clone(true);
        }

        // Verificar si el loader está listo
        if (!this.loader) {
            console.warn('[GestorModelos] GLTFLoader no disponible, usando fallback');
            return this._crearModeloFallback(ruta);
        }

        return new Promise((resolve, reject) => {
            this.loader.load(
                ruta,
                (gltf) => {
                    // Guardar en caché
                    this.cache.set(ruta, gltf.scene.clone(true));
                    console.log(`[GestorModelos] Modelo cargado: ${ruta}`);
                    resolve(gltf.scene);
                },
                (progreso) => {
                    // Progreso de carga
                    if (progreso.total > 0) {
                        const pct = Math.round((progreso.loaded / progreso.total) * 100);
                        console.log(`[GestorModelos] Cargando ${ruta}: ${pct}%`);
                    }
                },
                (error) => {
                    console.warn(`[GestorModelos] Error cargando ${ruta}, usando fallback:`, error.message);
                    resolve(this._crearModeloFallback(ruta));
                }
            );
        });
    }

    /**
     * Crea un modelo 3D simple como fallback si el GLB no carga
     * @param {string} ruta - Ruta original (para extraer la letra)
     * @returns {THREE.Group}
     */
    _crearModeloFallback(ruta) {
        const grupo = new THREE.Group();
        
        // Extraer vocal del nombre del archivo (ej: "letra_a.glb" -> "A")
        const match = ruta.match(/letra_([aeiou])/i);
        const vocal = match ? match[1].toUpperCase() : '?';
        
        // Color según vocal
        const colores = {
            'A': 0xFF8FAB, // Rosa
            'E': 0xA8D8EA, // Azul
            'I': 0xB5EAD7, // Verde
            'O': 0xFFD166, // Dorado
            'U': 0xC5A3FF, // Morado
        };
        const color = colores[vocal] || 0xFFFFFF;
        
        // Crear cubo colorido como placeholder
        const geometria = new THREE.BoxGeometry(0.8, 1.2, 0.4);
        const material = new THREE.MeshLambertMaterial({ color: color });
        const cubo = new THREE.Mesh(geometria, material);
        cubo.castShadow = true;
        cubo.receiveShadow = true;
        cubo.userData.esVocal = true;
        cubo.userData.vocal = vocal;
        
        // Borde decorativo
        const bordeGeo = new THREE.EdgesGeometry(geometria);
        const bordeMat = new THREE.LineBasicMaterial({ color: 0xFFFFFF });
        const borde = new THREE.LineSegments(bordeGeo, bordeMat);
        cubo.add(borde);
        
        grupo.add(cubo);
        grupo.userData.vocal = vocal;
        
        return grupo;
    }

    /**
     * Verifica si un modelo existe en el servidor
     * @param {string} ruta 
     * @returns {Promise<boolean>}
     */
    async existeModelo(ruta) {
        try {
            const respuesta = await fetch(ruta, { method: 'HEAD' });
            return respuesta.ok;
        } catch {
            return false;
        }
    }
}

// Exponer globalmente
window.gestorModelos = new GestorModelos();