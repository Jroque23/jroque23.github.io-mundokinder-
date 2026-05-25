-- =============================================
-- ESQUEMA: Mundo Kínder 3D - Fase 3
-- Motor: MySQL 8+ / MariaDB 10.5+
-- =============================================

CREATE DATABASE IF NOT EXISTS mundo_kinder_3d
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE mundo_kinder_3d;

-- Tabla de usuarios (niños)
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(12) NOT NULL,
    avatar VARCHAR(20) NOT NULL DEFAULT 'conejo',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ultima_sesion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    activo TINYINT(1) DEFAULT 1
) ENGINE=InnoDB;

-- Tabla de progreso por juego
CREATE TABLE progreso (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    juego VARCHAR(30) NOT NULL COMMENT 'vocales, numeros, colores',
    estrellas INT DEFAULT 0,
    nivel INT DEFAULT 1,
    completado TINYINT(1) DEFAULT 0,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    UNIQUE KEY unico_progreso (usuario_id, juego)
) ENGINE=InnoDB;

-- Tabla de configuración parental
CREATE TABLE configuracion (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL UNIQUE,
    sonido_activo TINYINT(1) DEFAULT 1,
    voz_activa TINYINT(1) DEFAULT 1,
    tiempo_limite TINYINT(1) DEFAULT 0,
    dificultad_adaptativa TINYINT(1) DEFAULT 1,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Índices para rendimiento
CREATE INDEX idx_progreso_usuario ON progreso(usuario_id);
CREATE INDEX idx_progreso_juego ON progreso(juego);