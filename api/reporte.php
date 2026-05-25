<?php
/**
 * api/reporte.php — Mundo Kínder 3D v4
 *
 * GET              → Todos los niños (para el reporte de la maestra)
 * GET ?usuario_id=N → Solo ese niño
 *
 * Usa la VIEW reporte_nino del esquema SQL.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/../config/globales.php';

$usuarioId = isset($_GET['usuario_id']) ? (int)$_GET['usuario_id'] : null;

try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    if ($usuarioId) {
        $stmt = $pdo->prepare('SELECT * FROM reporte_nino WHERE usuario_id = ?');
        $stmt->execute([$usuarioId]);
        $datos = $stmt->fetch(PDO::FETCH_ASSOC);
        echo json_encode(['exito' => true, 'nino' => $datos ?: null]);
    } else {
        $rows = $pdo->query('SELECT * FROM reporte_nino')->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['exito' => true, 'ninos' => $rows]);
    }

} catch (PDOException $e) {
    error_log('[MK] reporte.php: ' . $e->getMessage());
    // Modo demo — muestra un niño de ejemplo para que la UI no quede vacía
    $demo = [[
        'usuario_id' => 1, 'nombre' => 'Demo', 'avatar' => 'conejo',
        'fecha_creacion' => date('Y-m-d H:i:s'), 'ultima_sesion' => date('Y-m-d H:i:s'),
        'vocales_estrellas' => 2, 'vocales_porcentaje' => 70,
        'vocales_aciertos'  => 7, 'vocales_errores' => 3, 'vocales_veces' => 1,
        'numeros_estrellas' => 0, 'numeros_porcentaje' => 0,
        'numeros_aciertos'  => 0, 'numeros_errores' => 0,
        'colores_estrellas' => 0, 'colores_porcentaje' => 0,
        'colores_aciertos'  => 0, 'colores_errores' => 0,
        'total_estrellas'   => 2, 'promedio_general' => 70,
    ]];
    echo json_encode(['exito' => true, 'ninos' => $demo, 'modo' => 'demo']);
}