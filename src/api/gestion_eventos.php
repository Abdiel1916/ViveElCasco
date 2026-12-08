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

    // Verificar que existe una sesión.
    if (!isset($_SESSION["usuario_id"])) {
        responder(["error" => "Debes iniciar sesión."], 401);
    }

    $consulta = $conexion->prepare(
        "SELECT id, rol FROM usuarios
         WHERE id = ? AND suspendido = 0"
    );

    $consulta->execute([$_SESSION["usuario_id"]]);
    $usuario = $consulta->fetch();

    if (!$usuario || !in_array($usuario["rol"], ["admin", "organizador"])) {
        responder(["error" => "No tienes permisos."], 403);
    }

    // Consultar los eventos.
    if ($_SERVER["REQUEST_METHOD"] === "GET") {

        $sql = "
            SELECT
                e.id,
                e.titulo AS title,
                e.descripcion AS `desc`,
                c.nombre AS category,
                u.nombre AS place,
                e.organizador AS organizer,
                e.contacto AS contact,
                e.fecha_inicio AS date,
                e.fecha_fin AS endDate,
                TIME_FORMAT(e.hora_inicio, '%H:%i') AS time,
                TIME_FORMAT(e.hora_fin, '%H:%i') AS endTime,
                e.modalidad AS access,
                e.precio AS price,
                e.estado AS status,
                e.visitas AS views,
                e.latitud AS lat,
                e.longitud AS lng,
                usr.correo AS owner,
                COALESCE(
                    (
                        SELECT ruta FROM imagenes_evento
                        WHERE evento_id = e.id
                        ORDER BY principal DESC, id ASC
                        LIMIT 1
                    ),
                    'assets/evento-1.svg'
                ) AS image
            FROM eventos e
            INNER JOIN categorias c ON e.categoria_id = c.id
            INNER JOIN ubicaciones u ON e.ubicacion_id = u.id
            INNER JOIN usuarios usr ON e.usuario_id = usr.id
        ";

        if ($usuario["rol"] === "organizador") {
            $sql .= " WHERE e.usuario_id = ?";

            $consulta = $conexion->prepare($sql);
            $consulta->execute([$usuario["id"]]);
        } else {
            $consulta = $conexion->query($sql);
        }

        responder($consulta->fetchAll());
    }

    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        responder(["error" => "Método no permitido."], 405);
    }

    if (strtolower(trim(explode(";", $_SERVER["CONTENT_TYPE"] ?? "")[0])) !== "application/json") {
        responder(["error" => "Formato no permitido."], 415);
    }

    $datos = json_decode(file_get_contents("php://input"), true);

    if (!is_array($datos)) {
        responder(["error" => "Datos inválidos."], 400);
    }

    $accion = $datos["action"] ?? "";
    $id = (int) ($datos["id"] ?? 0);

    // Aprobar o rechazar eventos.
    if ($accion === "moderate") {

        if ($usuario["rol"] !== "admin") {
            responder(["error" => "Acceso denegado."], 403);
        }

        $estado = $datos["status"] ?? "";

        if (!in_array($estado, ["activo", "rechazado"])) {
            responder(["error" => "Estado inválido."], 400);
        }

        $conexion->beginTransaction();

        $consulta = $conexion->prepare(
            "SELECT titulo, usuario_id, estado
             FROM eventos WHERE id = ? FOR UPDATE"
        );

        $consulta->execute([$id]);
        $evento = $consulta->fetch();

        if (!$evento) {
            $conexion->rollBack();
            responder(["error" => "Evento no encontrado."], 404);
        }

        if (
            ($estado === "activo" && $evento["estado"] !== "pendiente") ||
            ($estado === "rechazado" && !in_array($evento["estado"], ["pendiente", "activo"]))
        ) {
            $conexion->rollBack();
            responder(["error" => "Cambio de estado no permitido."], 409);
        }

        $consulta = $conexion->prepare(
            "UPDATE eventos SET estado = ? WHERE id = ?"
        );

        $consulta->execute([$estado, $id]);

        // Registrar una notificación para el organizador.
        $consulta = $conexion->prepare(
            "INSERT INTO notificaciones
             (usuario_id, evento_id, titulo, estado, mensaje)
             VALUES (?, ?, ?, ?, ?)"
        );

        $consulta->execute([
            $evento["usuario_id"],
            $id,
            $evento["titulo"],
            $estado,
            "El estado de tu evento ha cambiado a: " . $estado
        ]);

        $conexion->commit();

        responder(["message" => "Estado actualizado correctamente."]);
    }

    // Cancelar un evento propio.
    if ($accion === "cancel") {

        if ($usuario["rol"] !== "organizador") {
            responder(["error" => "Acceso denegado."], 403);
        }

        $consulta = $conexion->prepare(
            "UPDATE eventos SET estado = 'cancelado'
             WHERE id = ? AND usuario_id = ?
             AND estado IN ('activo', 'pendiente', 'rechazado')"
        );

        $consulta->execute([$id, $usuario["id"]]);

        if ($consulta->rowCount() === 0) {
            responder(["error" => "No se pudo cancelar el evento."], 404);
        }

        responder(["message" => "Evento cancelado correctamente."]);
    }

    // Crear o editar eventos.
    if ($accion === "save") {

        if ($usuario["rol"] !== "organizador") {
            responder(["error" => "Acceso denegado."], 403);
        }

        $titulo = trim($datos["title"] ?? "");
        $descripcion = trim($datos["desc"] ?? "");
        $organizador = trim($datos["organizer"] ?? "");
        $contacto = trim($datos["contact"] ?? "");
        $fechaInicio = $datos["date"] ?? "";
        $fechaFin = $datos["endDate"] ?? "";
        $horaInicio = ($datos["time"] ?? "") ?: null;
        $horaFin = ($datos["endTime"] ?? "") ?: null;
        $modalidad = $datos["access"] ?? "libre";
        $precio = $datos["price"] ?? 0;
        $latitud = ($datos["lat"] ?? "") === "" ? null : $datos["lat"];
        $longitud = ($datos["lng"] ?? "") === "" ? null : $datos["lng"];
        $imagen = $datos["image"] ?? "assets/evento-1.svg";

        // Validaciones del servidor.
        if ($titulo === "" || $descripcion === "" || $organizador === "") {
            responder(["error" => "Completa los campos obligatorios."], 400);
        }

        if (strlen($titulo) > 180 || strlen($organizador) > 150) {
            responder(["error" => "Los campos superan la longitud permitida."], 400);
        }

        foreach ([$fechaInicio, $fechaFin] as $fecha) {
            $fechaValida = DateTime::createFromFormat("!Y-m-d", $fecha);

            if (!$fechaValida || $fechaValida->format("Y-m-d") !== $fecha) {
                responder(["error" => "Introduce fechas válidas."], 400);
            }
        }

        if ($fechaFin < $fechaInicio) {
            responder(["error" => "Verifica las fechas."], 400);
        }

        if ($fechaInicio === $fechaFin && $horaInicio && $horaFin && $horaFin < $horaInicio) {
            responder(["error" => "Verifica los horarios."], 400);
        }

        if (!is_numeric($precio) || $precio < 0 || $precio > 99999999.99) {
            responder(["error" => "Precio inválido."], 400);
        }

        if (!filter_var($contacto, FILTER_VALIDATE_EMAIL)) {
            responder(["error" => "Correo inválido."], 400);
        }

        if (!in_array($modalidad, ["libre", "pagado", "inscripcion"])) {
            responder(["error" => "Modalidad inválida."], 400);
        }

        if ($latitud !== null && (!is_numeric($latitud) || $latitud < -90 || $latitud > 90)) {
            responder(["error" => "Latitud inválida."], 400);
        }

        if ($longitud !== null && (!is_numeric($longitud) || $longitud < -180 || $longitud > 180)) {
            responder(["error" => "Longitud inválida."], 400);
        }

        if (!preg_match('/^assets\\/evento-[1-7]\\.svg$/', $imagen)) {
            responder(["error" => "Imagen inválida."], 400);
        }

        // Obtener el identificador de la categoría.
        $consulta = $conexion->prepare(
            "SELECT id FROM categorias WHERE nombre = ?"
        );

        $consulta->execute([$datos["category"] ?? ""]);
        $categoria = $consulta->fetchColumn();

        // Obtener el identificador de la ubicación.
        $consulta = $conexion->prepare(
            "SELECT id FROM ubicaciones WHERE nombre = ?"
        );

        $consulta->execute([$datos["place"] ?? ""]);
        $ubicacion = $consulta->fetchColumn();

        if (!$categoria || !$ubicacion) {
            responder(["error" => "Categoría o ubicación inválida."], 400);
        }

        $conexion->beginTransaction();

        $parametros = [
            $categoria,
            $ubicacion,
            $titulo,
            $descripcion,
            $organizador,
            $contacto,
            $fechaInicio,
            $fechaFin,
            $horaInicio,
            $horaFin,
            $modalidad,
            $precio,
            $latitud,
            $longitud
        ];

        if ($id > 0) {

            $consulta = $conexion->prepare(
                "SELECT id FROM eventos
                 WHERE id = ? AND usuario_id = ?
                 FOR UPDATE"
            );

            $consulta->execute([$id, $usuario["id"]]);

            if (!$consulta->fetch()) {
                $conexion->rollBack();
                responder(["error" => "Evento no encontrado."], 404);
            }

            // Actualizar evento.
            $consulta = $conexion->prepare(
                "UPDATE eventos SET
                    categoria_id = ?,
                    ubicacion_id = ?,
                    titulo = ?,
                    descripcion = ?,
                    organizador = ?,
                    contacto = ?,
                    fecha_inicio = ?,
                    fecha_fin = ?,
                    hora_inicio = ?,
                    hora_fin = ?,
                    modalidad = ?,
                    precio = ?,
                    latitud = ?,
                    longitud = ?,
                    estado = 'pendiente'
                 WHERE id = ? AND usuario_id = ?"
            );

            $consulta->execute(array_merge(
                $parametros,
                [$id, $usuario["id"]]
            ));

        } else {

            // Insertar evento.
            $consulta = $conexion->prepare(
                "INSERT INTO eventos (
                    categoria_id, ubicacion_id, titulo,
                    descripcion, organizador, contacto,
                    fecha_inicio, fecha_fin, hora_inicio,
                    hora_fin, modalidad, precio,
                    latitud, longitud, usuario_id, estado
                ) VALUES (
                    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                    'pendiente'
                )"
            );

            $consulta->execute(array_merge(
                $parametros,
                [$usuario["id"]]
            ));

            $id = (int) $conexion->lastInsertId();
        }

        $consulta = $conexion->prepare(
            "UPDATE imagenes_evento
             SET principal = 0 WHERE evento_id = ?"
        );

        $consulta->execute([$id]);

        $consulta = $conexion->prepare(
            "INSERT INTO imagenes_evento
             (evento_id, ruta, principal)
             VALUES (?, ?, 1)
             ON DUPLICATE KEY UPDATE principal = 1"
        );

        $consulta->execute([$id, $imagen]);

        $conexion->commit();

        responder([
            "message" => "Evento enviado a revisión.",
            "id" => $id
        ]);
    }

    responder(["error" => "Acción no reconocida."], 400);

} catch (PDOException $e) {

    if (isset($conexion) && $conexion->inTransaction()) {
        $conexion->rollBack();
    }

    responder(["error" => "Error interno del servidor."], 500);
}