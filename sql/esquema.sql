-- =============================================
-- ESQUEMA: Mundo Kínder 3D — v3
-- Motor: MySQL 8+ / MariaDB 10.5+
-- Cambios v3:
--   · progreso: agrega aciertos, errores, porcentaje, ultima_vez
--   · sesiones: registra cada sesión del niño (login / logout)
--   · VIEW reporte_nino: resumen por niño y por isla para la maestra
-- =============================================

CREATE DATABASE IF NOT EXISTS mundo_kinder_3d
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE mundo_kinder_3d;

-- ── Tabla de usuarios (niños) ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS usuarios (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre          VARCHAR(12)  NOT NULL,
    avatar          VARCHAR(20)  NOT NULL DEFAULT 'conejo',
    fecha_creacion  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    ultima_sesion   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    activo          TINYINT(1)   DEFAULT 1
) ENGINE=InnoDB;

-- ── Tabla de progreso por isla ────────────────────────────────────────────
-- Una fila por (usuario, juego). Se actualiza si el nuevo resultado es mejor.
CREATE TABLE IF NOT EXISTS progreso (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id          INT          NOT NULL,
    juego               VARCHAR(30)  NOT NULL  COMMENT 'vocales | numeros | colores',
    estrellas           TINYINT      DEFAULT 0 COMMENT '0-3',
    nivel_alcanzado     TINYINT      DEFAULT 1,
    aciertos            SMALLINT     DEFAULT 0,
    errores             SMALLINT     DEFAULT 0,
    porcentaje          TINYINT      DEFAULT 0 COMMENT '0-100',
    completado          TINYINT(1)   DEFAULT 0,
    veces_jugado        SMALLINT     DEFAULT 0,
    fecha_actualizacion TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    UNIQUE KEY unico_progreso (usuario_id, juego)
) ENGINE=InnoDB;

-- ── Tabla de sesiones ─────────────────────────────────────────────────────
-- Cada vez que un niño "entra" se crea una fila; al hacer "Salir" se cierra.
CREATE TABLE IF NOT EXISTS sesiones (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id  INT        NOT NULL,
    inicio      TIMESTAMP  DEFAULT CURRENT_TIMESTAMP,
    fin         TIMESTAMP  NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── Tabla de configuración parental ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS configuracion (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id            INT        NOT NULL UNIQUE,
    sonido_activo         TINYINT(1) DEFAULT 1,
    voz_activa            TINYINT(1) DEFAULT 1,
    dificultad_adaptativa TINYINT(1) DEFAULT 1,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── Índices ───────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_progreso_usuario ON progreso(usuario_id);
CREATE INDEX IF NOT EXISTS idx_progreso_juego   ON progreso(juego);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones(usuario_id);

-- ── Vista: reporte por niño (para la maestra) ─────────────────────────────
-- Muestra una fila por niño con sus resultados en cada isla.
CREATE OR REPLACE VIEW reporte_nino AS
SELECT
    u.id                                                    AS usuario_id,
    u.nombre,
    u.avatar,
    u.fecha_creacion,
    u.ultima_sesion,

    -- Isla de las Vocales
    COALESCE(MAX(CASE WHEN p.juego='vocales'  THEN p.estrellas  END), 0) AS vocales_estrellas,
    COALESCE(MAX(CASE WHEN p.juego='vocales'  THEN p.porcentaje END), 0) AS vocales_porcentaje,
    COALESCE(MAX(CASE WHEN p.juego='vocales'  THEN p.aciertos   END), 0) AS vocales_aciertos,
    COALESCE(MAX(CASE WHEN p.juego='vocales'  THEN p.errores    END), 0) AS vocales_errores,
    COALESCE(MAX(CASE WHEN p.juego='vocales'  THEN p.veces_jugado END),0) AS vocales_veces,

    -- Isla de los Números
    COALESCE(MAX(CASE WHEN p.juego='numeros'  THEN p.estrellas  END), 0) AS numeros_estrellas,
    COALESCE(MAX(CASE WHEN p.juego='numeros'  THEN p.porcentaje END), 0) AS numeros_porcentaje,
    COALESCE(MAX(CASE WHEN p.juego='numeros'  THEN p.aciertos   END), 0) AS numeros_aciertos,
    COALESCE(MAX(CASE WHEN p.juego='numeros'  THEN p.errores    END), 0) AS numeros_errores,

    -- Isla de los Colores
    COALESCE(MAX(CASE WHEN p.juego='colores'  THEN p.estrellas  END), 0) AS colores_estrellas,
    COALESCE(MAX(CASE WHEN p.juego='colores'  THEN p.porcentaje END), 0) AS colores_porcentaje,
    COALESCE(MAX(CASE WHEN p.juego='colores'  THEN p.aciertos   END), 0) AS colores_aciertos,
    COALESCE(MAX(CASE WHEN p.juego='colores'  THEN p.errores    END), 0) AS colores_errores,

    -- Total estrellas de todas las islas
    COALESCE(SUM(p.estrellas), 0)                           AS total_estrellas,

    -- Promedio general
    COALESCE(ROUND(AVG(p.porcentaje), 1), 0)                AS promedio_general

FROM usuarios u
LEFT JOIN progreso p ON p.usuario_id = u.id
WHERE u.activo = 1
GROUP BY u.id, u.nombre, u.avatar, u.fecha_creacion, u.ultima_sesion
ORDER BY u.ultima_sesion DESC;
