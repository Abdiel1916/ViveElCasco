<?php

require_once __DIR__ . "/config/database.php";

header("Content-Type: application/json; charset=UTF-8");

try {
    $conexion = conectarBD();

    $sql = "
        SELECT
            e.id,
            e.titulo AS title,
            c.nombre AS category,
            e.fecha_inicio AS date,
            e.fecha_fin AS endDate,
            e.hora_inicio AS time,
            e.hora_fin AS endTime,
            u.nombre AS place,
            e.precio AS price,
            e.organizador AS organizer,
            e.contacto AS contact,
            e.descripcion AS `desc`,
            e.modalidad AS access,
            e.estado AS status,
            e.visitas AS views,
            COALESCE(
                (
                    SELECT i.ruta
                    FROM imagenes_evento i
                    WHERE i.evento_id = e.id
                    ORDER BY i.principal DESC, i.id ASC
                    LIMIT 1
                ),
                'assets/evento-1.svg'
            ) AS image
        FROM eventos e
        INNER JOIN categorias c ON e.categoria_id = c.id
        INNER JOIN ubicaciones u ON e.ubicacion_id = u.id
        WHERE e.estado = 'activo'
          AND e.fecha_fin >= CURDATE()
        ORDER BY e.fecha_inicio ASC
    ";

    $consulta = $conexion->query($sql);
    $eventos = $consulta->fetchAll();

    echo json_encode(
        $eventos,
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
    );

} catch (PDOException $e) {
    http_response_code(500);

    echo json_encode([
        "error" => "No se pudieron obtener los eventos."
    ]);
}