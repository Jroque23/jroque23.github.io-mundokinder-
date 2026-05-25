<?php
/**
 * api/registrar-sesion.php — Mundo Kínder 3D v3
 *
 * POST { usuario_id }
 * → Inserta una nueva fila en `sesiones` con fin=NULL (sesión abierta).
 * → Responde { exito, sesion_id }
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

$input     = json_decode(file_get_contents('php://input'), true);
$usuarioId = (int)($input['usuario_id'] ?? 0);

if (!$usuarioId) {
    echo json_encode(['exito' => false, 'error' => 'usuario_id requerido']);
    exit;
}

require_once __DIR__ . '/../config/globales.php';

try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    $stmt = $pdo->prepare('INSERT INTO sesiones (usuario_id) VALUES (?)');
    $stmt->execute([$usuarioId]);
    $sesionId = $pdo->lastInsertId();

    $pdo->prepare('UPDATE usuarios SET ultima_sesion=NOW() WHERE id=?')
        ->execute([$usuarioId]);

    echo json_encode(['exito' => true, 'sesion_id' => (int)$sesionId]);

} catch (PDOException $e) {
    error_log('[MK] registrar-sesion: ' . $e->getMessage());
    echo json_encode(['exito' => true, 'modo' => 'local']);
}
