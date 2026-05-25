<?php
/**
 * API: Guardar Progreso del Jugador
 * Método: POST
 * Parámetros: { usuario_id: int, juego: string, estrellas: int, nivel: int }
 * Respuesta:  { exito: bool, total_estrellas: int }
 * Fase 3: Persistencia en MySQL
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Método no permitido']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || empty($input['usuario_id']) || empty($input['juego'])) {
    http_response_code(400);
    echo json_encode(['error' => 'usuario_id y juego son requeridos']);
    exit;
}

$usuarioId = (int) $input['usuario_id'];
$juego     = $input['juego'];
$estrellas = (int) ($input['estrellas'] ?? 1);
$nivel     = (int) ($input['nivel'] ?? 1);

// SIMULACIÓN
$totalEstrellas = $estrellas * 3;

echo json_encode([
    'exito'           => true,
    'total_estrellas' => $totalEstrellas,
    'juego'           => $juego,
    'nivel'           => $nivel
]);