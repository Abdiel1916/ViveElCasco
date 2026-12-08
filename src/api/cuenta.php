<?php
require_once __DIR__ . '/config/database.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
session_save_path('C:/xampp/tmp');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>false,'httponly'=>true,'samesite'=>'Lax']);
session_start();

function responder($datos, $codigo = 200) {
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}
try {
    $pdo = conectarBD();
    $metodo = $_SERVER['REQUEST_METHOD'];
    if (!in_array($metodo, ['GET','POST'], true)) responder(['error'=>'Método no permitido'],405);
    $d = $metodo === 'POST' ? json_decode(file_get_contents('php://input'), true) : [];
    if (!is_array($d)) responder(['error'=>'JSON inválido'],400);
    $accion = $d['action'] ?? '';
    // Contabilizar consultas públicas de eventos activos.
    if ($metodo === 'POST' && $accion === 'view') {
        $id = filter_var($d['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) responder(['error'=>'Evento inválido'],400);
        $q = $pdo->prepare("UPDATE eventos SET visitas=visitas+1 WHERE id=? AND estado='activo' AND fecha_inicio>=CURDATE()");
        $q->execute([$id]);
        responder(['ok'=>true]);
    }
    $uid = $_SESSION['usuario_id'] ?? null;
    if (!$uid) responder(['error'=>'Inicia sesión'],401);
    $q = $pdo->prepare('SELECT id,nombre AS name,correo AS email,rol AS role,biografia AS bio FROM usuarios WHERE id=? AND suspendido=0');
    $q->execute([$uid]);
    $user = $q->fetch();
    if (!$user) responder(['error'=>'Cuenta no disponible'],403);
    if ($metodo === 'GET') {
        $q = $pdo->prepare('SELECT evento_id FROM favoritos WHERE usuario_id=?');
        $q->execute([$uid]);
        $favoritos = array_map('intval', $q->fetchAll(PDO::FETCH_COLUMN));
        $q = $pdo->prepare('SELECT id,titulo,estado,mensaje,creado_en FROM notificaciones WHERE usuario_id=? ORDER BY id DESC');
        $q->execute([$uid]);
        $avisos = $q->fetchAll();
        $estadisticas = [];
        if ($user['role'] === 'organizador') {
            $q = $pdo->prepare('SELECT e.id,e.visitas,(SELECT COUNT(*) FROM favoritos f WHERE f.evento_id=e.id) AS favoritos FROM eventos e WHERE e.usuario_id=?');
            $q->execute([$uid]);
            $estadisticas = $q->fetchAll();
        }
        responder(['user'=>$user,'favorites'=>$favoritos,'notifications'=>$avisos,'stats'=>$estadisticas]);
    }
    if ($accion === 'profile') {
        $nombre = trim((string)($d['name'] ?? ''));
        if ($nombre === '' || mb_strlen($nombre)>120) responder(['error'=>'El nombre debe tener entre 1 y 120 caracteres'],400);
        if (array_key_exists('bio',$d)) {
            $bio = trim((string)$d['bio']);
            if (mb_strlen($bio)>2000) responder(['error'=>'La descripción no puede superar 2000 caracteres'],400);
            $q=$pdo->prepare('UPDATE usuarios SET nombre=?,biografia=? WHERE id=?');
            $q->execute([$nombre,$bio,$uid]);
        } else {
            $q=$pdo->prepare('UPDATE usuarios SET nombre=? WHERE id=?');
            $q->execute([$nombre,$uid]);
        }
        responder(['ok'=>true]);
    }
    if (in_array($accion,['favorite_add','favorite_remove'],true)) {
        $id=filter_var($d['id'] ?? null,FILTER_VALIDATE_INT);
        if (!$id || $id<1) responder(['error'=>'Evento inválido'],400);
        if ($accion==='favorite_add') {
            $q=$pdo->prepare("SELECT id FROM eventos WHERE id=? AND estado='activo' AND fecha_inicio>=CURDATE()");
            $q->execute([$id]);
            if (!$q->fetchColumn()) responder(['error'=>'Evento no disponible'],404);
            $q=$pdo->prepare('INSERT INTO favoritos (usuario_id,evento_id) VALUES (?,?) ON DUPLICATE KEY UPDATE evento_id=VALUES(evento_id)');
        } else {
            $q=$pdo->prepare('DELETE FROM favoritos WHERE usuario_id=? AND evento_id=?');
        }
        $q->execute([$uid,$id]);
        responder(['ok'=>true]);
    }
    responder(['error'=>'Acción inválida'],400);
} catch (Throwable $e) {
    error_log($e->getMessage());
    responder(['error'=>'Error en el servidor'],500);
}
