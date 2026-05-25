/**
 * App Principal - Mundo Kínder 3D
 * Define el estado global de la aplicación.
 * La lógica de pantalla de carga está en pantalla-carga.js
 */

const estadoApp = {
    jugador: {
        id: null,
        nombre: 'Explorador',
        avatar: 'conejo',
        estrellas: 0,
        nivel: 1,
    },
    sonidoActivo: true,
    menuAbierto: false,
    islaSeleccionada: null,
    cargado: false,
};

// Exponer estado global para que otros módulos lo usen
window.estadoApp = estadoApp;
