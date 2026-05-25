<?php
/**
 * api/cerrar-sesion.php — Mundo Kínder 3D v3
 *
 * POST { usuario_id }
 * → Cierra la sesión activa del niño en la tabla `sesiones`.
 * → Responde { exito: bool }
 *
 * Este endpoint se llama cuando el niño presiona "Salir" en el mundo 3D.
 * El frontend también limpia localStorage para que el próximo niño
 * pueda ingresar desde cero.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST')    { http_response_code(405); echo json_encode(['error'=>'Método no permitido']); exit; }

$input     = json_decode(file_get_contents('php://input'), true);
$usuarioId = (int)($input['usuario_id'] ?? 0);

if (!$usuarioId) {
    // Sin usuario válido igual respondemos éxito (el frontend igual limpia)
    echo json_encode(['exito' => true]);
    exit;
}

require_once __DIR__ . '/../config/globales.php';

try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    // Cerrar sesión activa (fin = NOW())
    $pdo->prepare("
        UPDATE sesiones SET fin = NOW()
        WHERE usuario_id = ? AND fin IS NULL
        ORDER BY inicio DESC LIMIT 1
    ")->execute([$usuarioId]);

    // Actualizar ultima_sesion del usuario
    $pdo->prepare("UPDATE usuarios SET ultima_sesion = NOW() WHERE id = ?")
        ->execute([$usuarioId]);

    echo json_encode(['exito' => true]);

} catch (PDOException $e) {
    error_log('[MK] cerrar-sesion: ' . $e->getMessage());
    echo json_encode(['exito' => true, 'aviso' => 'modo local']);
}
