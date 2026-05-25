<?php
/**
 * API: Crear Perfil de Jugador
 * Método: POST
 * Parámetros: { nombre: string, avatar: string }
 * Respuesta:  { usuario_id: int, nombre: string, avatar: string }
 * 
 * Fase 3: Conexión real con MySQL
 * Fase 1: Respuesta simulada para desarrollo
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Preflight CORS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Solo aceptar POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Método no permitido']);
    exit;
}

// Obtener datos del body
$input = json_decode(file_get_contents('php://input'), true);

if (!$input || empty($input['nombre'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Nombre requerido']);
    exit;
}

$nombre = trim(substr($input['nombre'], 0, 12));
$avatar = $input['avatar'] ?? 'conejo';

// ===== SIMULACIÓN: sin base de datos =====
// En Fase 3 se conectará a MySQL:
// require_once __DIR__ . '/../config/database.php';
// $db = new PDO(...);
// $stmt = $db->prepare("INSERT INTO usuarios (nombre, avatar) VALUES (?, ?)");
// $stmt->execute([$nombre, $avatar]);
// $usuarioId = $db->lastInsertId();

$usuarioId = rand(1000, 9999); // Temporal

$respuesta = [
    'exito'      => true,
    'usuario_id' => $usuarioId,
    'nombre'     => $nombre,
    'avatar'     => $avatar,
    'mensaje'    => "¡Perfil creado para $nombre!"
];

http_response_code(201);
echo json_encode($respuesta, JSON_UNESCAPED_UNICODE);