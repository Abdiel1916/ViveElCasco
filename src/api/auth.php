<?php

require_once __DIR__ . "/config/database.php";

header("Content-Type: application/json; charset=UTF-8");
header("Cache-Control: no-store");

session_save_path("C:/xampp/tmp");

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
]);

session_start();

function responder($datos, $codigo = 200)
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $conexion = conectarBD();

    // Consultar la sesión actual
    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        $usuario = null;

        if (isset($_SESSION["usuario_id"])) {
            $consulta = $conexion->prepare(
                "SELECT id, nombre AS name, correo AS email, rol AS role
                 FROM usuarios
                 WHERE id = ? AND suspendido = 0"
            );

            $consulta->execute([$_SESSION["usuario_id"]]);
            $usuario = $consulta->fetch() ?: null;

            if (!$usuario) {
                $_SESSION = [];
                session_destroy();
            }
        }

        responder(["user" => $usuario]);
    }

    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        responder(["error" => "Método no permitido."], 405);
    }

    if (strtolower(trim(explode(";", $_SERVER["CONTENT_TYPE"] ?? "")[0])) !== "application/json") {
        responder(["error" => "Formato no permitido."], 415);
    }

    $datos = json_decode(file_get_contents("php://input"), true);
    $accion = $datos["action"] ?? "";

    // Cerrar sesión
    if ($accion === "logout") {
        $_SESSION = [];
        session_destroy();

        responder(["message" => "Sesión cerrada correctamente."]);
    }

    $correo = strtolower(trim($datos["email"] ?? ""));
    $contrasena = $datos["password"] ?? "";

    if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
        responder(["error" => "Correo electrónico inválido."], 400);
    }

    // Iniciar sesión
    if ($accion === "login") {
        $consulta = $conexion->prepare(
            "SELECT * FROM usuarios WHERE correo = ?"
        );

        $consulta->execute([$correo]);

        $usuario = $consulta->fetch();

        if (!$usuario || !password_verify(
            $contrasena,
            $usuario["contrasena_hash"]
        )) {
            responder([
                "error" => "Correo electrónico o contraseña incorrectos."
            ], 401);
        }

        if ($usuario["suspendido"]) {
            responder(["error" => "La cuenta está suspendida."], 403);
        }

        session_regenerate_id(true);
        $_SESSION["usuario_id"] = $usuario["id"];

        responder([
            "message" => "Inicio de sesión exitoso.",
            "user" => [
                "id" => (int) $usuario["id"],
                "name" => $usuario["nombre"],
                "email" => $usuario["correo"],
                "role" => $usuario["rol"]
            ]
        ]);
    }

    // Registrar usuario
    if ($accion === "register") {
        $nombre = trim($datos["name"] ?? "");
        $rolSolicitado = $datos["role"] ?? "usuario";

        if ($nombre === "" || strlen($nombre) > 120) {
            responder(["error" => "Introduce un nombre válido."], 400);
        }

        if (strlen($contrasena) < 8 || strlen($contrasena) > 72) {
            responder([
                "error" => "La contraseña debe tener entre 8 y 72 caracteres."
            ], 400);
        }

        $consulta = $conexion->prepare(
            "SELECT id FROM usuarios WHERE correo = ?"
        );

        $consulta->execute([$correo]);

        if ($consulta->fetch()) {
            responder([
                "error" => "Este correo electrónico ya está registrado."
            ], 409);
        }

        $hash = password_hash($contrasena, PASSWORD_DEFAULT);

        $conexion->beginTransaction();

        $consulta = $conexion->prepare(
            "INSERT INTO usuarios
             (nombre, correo, contrasena_hash, rol)
             VALUES (?, ?, ?, 'usuario')"
        );

        $consulta->execute([$nombre, $correo, $hash]);

        $id = (int) $conexion->lastInsertId();

        if ($rolSolicitado === "organizador") {
            $consulta = $conexion->prepare(
                "INSERT INTO solicitudes_organizador
                 (usuario_id, estado)
                 VALUES (?, 'pendiente')"
            );

            $consulta->execute([$id]);
        }

        $conexion->commit();

        session_regenerate_id(true);
        $_SESSION["usuario_id"] = $id;

        responder([
            "message" => "Cuenta registrada correctamente.",
            "user" => [
                "id" => $id,
                "name" => $nombre,
                "email" => $correo,
                "role" => "usuario"
            ]
        ], 201);
    }

    responder(["error" => "Acción no reconocida."], 400);

} catch (PDOException $e) {
    if (isset($conexion) && $conexion->inTransaction()) {
        $conexion->rollBack();
    }

    responder(["error" => "Error interno del servidor."], 500);
}