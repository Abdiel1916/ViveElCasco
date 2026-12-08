<?php
require_once __DIR__ . '/config/database.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
session_save_path('C:/xampp/tmp');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>false,'httponly'=>true,'samesite'=>'Lax']);
session_start();
function responder($data,$status=200) {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
try {
    $pdo=conectarBD();
    $method=$_SERVER['REQUEST_METHOD'];
    if ($method==='GET' && isset($_GET['publico'])) {
        responder([
            'categories'=>$pdo->query('SELECT id,nombre AS name FROM categorias ORDER BY nombre')->fetchAll(),
            'places'=>$pdo->query('SELECT id,nombre AS name FROM ubicaciones ORDER BY nombre')->fetchAll(),
            'news'=>$pdo->query('SELECT id,titulo AS title,contenido AS text FROM noticias ORDER BY id DESC')->fetchAll()
        ]);
    }
    $uid=$_SESSION['usuario_id']??null;
    if (!$uid) responder(['error'=>'Inicia sesión'],401);
    $q=$pdo->prepare("SELECT id FROM usuarios WHERE id=? AND rol='admin' AND suspendido=0");
    $q->execute([$uid]);
    if (!$q->fetchColumn()) responder(['error'=>'Acceso restringido a administradores'],403);
    if ($method==='GET') {
        responder([
            'users'=>$pdo->query('SELECT id,nombre AS name,correo AS email,rol AS role,suspendido AS suspended FROM usuarios ORDER BY id')->fetchAll(),
            'requests'=>$pdo->query('SELECT s.id,u.nombre AS name,u.correo AS email,s.estado AS status FROM solicitudes_organizador s JOIN usuarios u ON u.id=s.usuario_id ORDER BY s.id DESC')->fetchAll(),
            'reports'=>[
                'users'=>(int)$pdo->query('SELECT COUNT(*) FROM usuarios')->fetchColumn(),
                'events'=>(int)$pdo->query('SELECT COUNT(*) FROM eventos')->fetchColumn(),
                'active'=>(int)$pdo->query("SELECT COUNT(*) FROM eventos WHERE estado='activo'")->fetchColumn(),
                'favorites'=>(int)$pdo->query('SELECT COUNT(*) FROM favoritos')->fetchColumn()
            ]
        ]);
    }
    if ($method!=='POST') responder(['error'=>'Método no permitido'],405);
    $d=json_decode(file_get_contents('php://input'),true);
    if (!is_array($d)) responder(['error'=>'JSON inválido'],400);
    $action=$d['action']??'';
    $id=filter_var($d['id']??0,FILTER_VALIDATE_INT);
    if ($action==='request') {
        $status=$d['status']??'';
        if (!$id || !in_array($status,['aprobado','rechazado'],true)) responder(['error'=>'Solicitud inválida'],400);
        $pdo->beginTransaction();
        $q=$pdo->prepare("SELECT usuario_id FROM solicitudes_organizador WHERE id=? AND estado='pendiente' FOR UPDATE");
        $q->execute([$id]);
        $target=$q->fetchColumn();
        if (!$target) { $pdo->rollBack(); responder(['error'=>'Solicitud no disponible'],409); }
        $q=$pdo->prepare('UPDATE solicitudes_organizador SET estado=? WHERE id=?');
        $q->execute([$status,$id]);
        if ($status==='aprobado') {
            $q=$pdo->prepare("UPDATE usuarios SET rol='organizador' WHERE id=? AND rol='usuario'");
            $q->execute([$target]);
        }
        $pdo->commit();
    } elseif ($action==='role' || $action==='suspend') {
        if (!$id || (int)$id===(int)$uid) responder(['error'=>'No puedes cambiar tu propia cuenta'],400);
        if ($action==='role') {
            $role=$d['role']??'';
            if (!in_array($role,['usuario','organizador','admin'],true)) responder(['error'=>'Rol inválido'],400);
            $q=$pdo->prepare('UPDATE usuarios SET rol=? WHERE id=?');
            $q->execute([$role,$id]);
        } else {
            $q=$pdo->prepare('UPDATE usuarios SET suspendido=NOT suspendido WHERE id=?');
            $q->execute([$id]);
        }
    } elseif (in_array($action,['catalog_add','catalog_edit','catalog_delete'],true)) {
        $tables=['categories'=>['categorias',100,'categoria_id'],'places'=>['ubicaciones',150,'ubicacion_id']];
        $key=$d['key']??'';
        if (!isset($tables[$key])) responder(['error'=>'Catálogo inválido'],400);
        [$table,$max,$fk]=$tables[$key];
        if ($action==='catalog_delete') {
            if (!$id) responder(['error'=>'Identificador inválido'],400);
            $q=$pdo->prepare("SELECT COUNT(*) FROM eventos WHERE $fk=?");
            $q->execute([$id]);
            if ($q->fetchColumn()) responder(['error'=>'No se puede eliminar: existen eventos asociados'],409);
            $q=$pdo->prepare("DELETE FROM $table WHERE id=?");
            $q->execute([$id]);
        } else {
            $name=trim((string)($d['name']??''));
            if ($name==='' || mb_strlen($name)>$max) responder(['error'=>'Nombre inválido'],400);
            if ($action==='catalog_add') {
                $q=$pdo->prepare("INSERT INTO $table (nombre) VALUES (?)");
                $q->execute([$name]);
            } else {
                if (!$id) responder(['error'=>'Identificador inválido'],400);
                $q=$pdo->prepare("UPDATE $table SET nombre=? WHERE id=?");
                $q->execute([$name,$id]);
            }
        }
    } elseif ($action==='news_add') {
        $title=trim((string)($d['title']??''));
        $text=trim((string)($d['text']??''));
        if ($title==='' || mb_strlen($title)>180 || $text==='' || mb_strlen($text)>10000) responder(['error'=>'Título o contenido inválido'],400);
        $q=$pdo->prepare('INSERT INTO noticias (titulo,contenido) VALUES (?,?)');
        $q->execute([$title,$text]);
    } elseif ($action==='news_delete') {
        if (!$id) responder(['error'=>'Identificador inválido'],400);
        $q=$pdo->prepare('DELETE FROM noticias WHERE id=?');
        $q->execute([$id]);
    } else responder(['error'=>'Acción inválida'],400);
    responder(['ok'=>true]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    if ($e instanceof PDOException && $e->getCode()==='23000') responder(['error'=>'Registro duplicado o asociado a otros registros'],409);
    error_log($e->getMessage());
    responder(['error'=>'Error en el servidor'],500);
}
