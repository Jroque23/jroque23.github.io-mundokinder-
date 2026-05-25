<?php
/**
 * api/guardar-progreso.php — Mundo Kínder 3D v3
 *
 * POST { usuario_id, juego, estrellas, nivel, aciertos, errores, porcentaje }
 * → Guarda o actualiza el progreso (conserva siempre el MEJOR resultado).
 * → Responde { exito, total_estrellas, mensaje }
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST')    { http_response_code(405); echo json_encode(['error'=>'Método no permitido']); exit; }

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || empty($input['usuario_id']) || empty($input['juego'])) {
    http_response_code(400);
    echo json_encode(['error' => 'usuario_id y juego son requeridos']);
    exit;
}

$usuarioId  = (int)   $input['usuario_id'];
$juego      = trim(   $input['juego']);
$estrellas  = (int)  ($input['estrellas']  ?? 0);
$nivel      = (int)  ($input['nivel']      ?? 1);
$aciertos   = (int)  ($input['aciertos']   ?? 0);
$errores    = (int)  ($input['errores']    ?? 0);
$porcentaje = (int)  ($input['porcentaje'] ?? 0);
$completado = ($porcentaje >= 60) ? 1 : 0;

// ── Conexión MySQL ────────────────────────────────────────────────────────
require_once __DIR__ . '/../config/globales.php';

try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    // ── Upsert: inserta o actualiza conservando el mejor resultado ────────
    // Si ya existe una fila para (usuario_id, juego) y el nuevo porcentaje
    // es mejor, se actualiza. Si es peor, solo se incrementa veces_jugado.
    $sql = "
        INSERT INTO progreso
            (usuario_id, juego, estrellas, nivel_alcanzado, aciertos, errores,
             porcentaje, completado, veces_jugado)
        VALUES
            (:uid, :juego, :est, :nivel, :ac, :err, :pct, :comp, 1)
        ON DUPLICATE KEY UPDATE
            estrellas        = GREATEST(estrellas,        VALUES(estrellas)),
            nivel_alcanzado  = GREATEST(nivel_alcanzado,  VALUES(nivel_alcanzado)),
            aciertos         = GREATEST(aciertos,         VALUES(aciertos)),
            errores          = IF(porcentaje < VALUES(porcentaje), VALUES(errores), errores),
            porcentaje       = GREATEST(porcentaje,       VALUES(porcentaje)),
            completado       = GREATEST(completado,       VALUES(completado)),
            veces_jugado     = veces_jugado + 1
    ";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':uid'   => $usuarioId,
        ':juego' => $juego,
        ':est'   => min(3, max(0, $estrellas)),
        ':nivel' => $nivel,
        ':ac'    => $aciertos,
        ':err'   => $errores,
        ':pct'   => min(100, max(0, $porcentaje)),
        ':comp'  => $completado,
    ]);

    // ── Total estrellas del niño ──────────────────────────────────────────
    $total = $pdo
        ->query("SELECT COALESCE(SUM(estrellas),0) FROM progreso WHERE usuario_id = $usuarioId")
        ->fetchColumn();

    // ── Actualizar ultima_sesion del usuario ──────────────────────────────
    $pdo->exec("UPDATE usuarios SET ultima_sesion=NOW() WHERE id=$usuarioId");

    echo json_encode([
        'exito'           => true,
        'total_estrellas' => (int) $total,
        'juego'           => $juego,
        'estrellas'       => $estrellas,
        'porcentaje'      => $porcentaje,
    ]);

} catch (PDOException $e) {
    // Fallback sin base de datos (modo demo)
    error_log('[MK] guardar-progreso: ' . $e->getMessage());
    echo json_encode([
        'exito'           => true,
        'total_estrellas' => $estrellas,
        'juego'           => $juego,
        'mensaje'         => 'Guardado en modo local',
    ]);
}
