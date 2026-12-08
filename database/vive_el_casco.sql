-- Vive el Casco: esquema inicial compatible con MariaDB 10.4.
-- Ejecutar sobre la base de datos nueva; no elimina tablas ni registros.
CREATE DATABASE IF NOT EXISTS vive_el_casco CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE vive_el_casco;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS usuarios (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 nombre VARCHAR(120) NOT NULL,
 correo VARCHAR(254) NOT NULL UNIQUE,
 contrasena_hash VARCHAR(255) NOT NULL,
 rol ENUM('usuario','organizador','admin') NOT NULL DEFAULT 'usuario',
 suspendido BOOLEAN NOT NULL DEFAULT FALSE,
 biografia TEXT,
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS categorias (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 nombre VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS ubicaciones (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 nombre VARCHAR(150) NOT NULL UNIQUE,
 latitud DECIMAL(10,7),
 longitud DECIMAL(10,7),
 CHECK (latitud BETWEEN -90 AND 90),
 CHECK (longitud BETWEEN -180 AND 180)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS eventos (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 usuario_id INT UNSIGNED NOT NULL,
 categoria_id INT UNSIGNED NOT NULL,
 ubicacion_id INT UNSIGNED NOT NULL,
 titulo VARCHAR(180) NOT NULL,
 descripcion TEXT NOT NULL,
 organizador VARCHAR(150) NOT NULL,
 contacto VARCHAR(254) NOT NULL,
 fecha_inicio DATE NOT NULL,
 fecha_fin DATE NOT NULL,
 hora_inicio TIME,
 hora_fin TIME,
 modalidad ENUM('libre','pagado','inscripcion') NOT NULL DEFAULT 'libre',
 precio DECIMAL(10,2) NOT NULL DEFAULT 0,
 latitud DECIMAL(10,7),
 longitud DECIMAL(10,7),
 estado ENUM('pendiente','activo','rechazado','cancelado','finalizado') NOT NULL DEFAULT 'pendiente',
 visitas INT UNSIGNED NOT NULL DEFAULT 0,
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
 FOREIGN KEY (categoria_id) REFERENCES categorias(id),
 FOREIGN KEY (ubicacion_id) REFERENCES ubicaciones(id),
 CHECK (precio >= 0),
 CHECK (fecha_fin >= fecha_inicio),
 CHECK (latitud BETWEEN -90 AND 90),
 CHECK (longitud BETWEEN -180 AND 180),
 INDEX idx_eventos_publicos (estado,fecha_inicio)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS imagenes_evento (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 evento_id INT UNSIGNED NOT NULL,
 ruta VARCHAR(255) NOT NULL,
 principal BOOLEAN NOT NULL DEFAULT FALSE,
 UNIQUE(evento_id,ruta),
 FOREIGN KEY (evento_id) REFERENCES eventos(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS favoritos (
 usuario_id INT UNSIGNED NOT NULL,
 evento_id INT UNSIGNED NOT NULL,
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(usuario_id,evento_id),
 FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
 FOREIGN KEY (evento_id) REFERENCES eventos(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS notificaciones (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 usuario_id INT UNSIGNED NOT NULL,
 evento_id INT UNSIGNED,
 titulo VARCHAR(180) NOT NULL,
 estado VARCHAR(30) NOT NULL,
 mensaje TEXT NOT NULL,
 leida BOOLEAN DEFAULT FALSE,
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
 FOREIGN KEY (evento_id) REFERENCES eventos(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS solicitudes_organizador (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 usuario_id INT UNSIGNED NOT NULL,
 estado ENUM('pendiente','aprobado','rechazado') DEFAULT 'pendiente',
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
 UNIQUE(usuario_id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS noticias (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 titulo VARCHAR(180) NOT NULL,
 contenido TEXT NOT NULL,
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Datos ficticios para una instalación académica local.
START TRANSACTION;
INSERT INTO usuarios (id,nombre,correo,contrasena_hash,rol) VALUES (1,'Usuario de prueba','usuario@demo.test','$2y$12$6p5iaC7Tcj0srJ99mVtcUuVXBl2UbhsLDuZfD9dhBnyBu5yPHC3T6','usuario') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO usuarios (id,nombre,correo,contrasena_hash,rol) VALUES (2,'Organizador de prueba','organizador@demo.test','$2y$12$t4PMnFosC6e6IkLJ8uiutuOeWIIZX6QyTtttxYCec.vzU/9a9Ft9y','organizador') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO usuarios (id,nombre,correo,contrasena_hash,rol) VALUES (3,'Administrador','admin@demo.test','$2y$12$kUPcs81SiFaY.lSTj.kHnuK/Fs8gcdIOHYKDymVEmyXeacv0UGwiq','admin') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO usuarios (id,nombre,correo,contrasena_hash,rol) VALUES (4,'Comercio de ejemplo','comercio@demo.test','$2y$12$ukZxk11Y5vmK/G9OqkjuDeWAmKaHRrVymPKD2BVZIVr0HV7llkX6u','usuario') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO categorias (id,nombre) VALUES (1,'Cultural') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO categorias (id,nombre) VALUES (2,'Gastronómico') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO categorias (id,nombre) VALUES (3,'Histórico') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO categorias (id,nombre) VALUES (4,'Musical') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO categorias (id,nombre) VALUES (5,'Artístico') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO categorias (id,nombre) VALUES (6,'Religioso') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO categorias (id,nombre) VALUES (7,'Turístico') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO ubicaciones (id,nombre) VALUES (1,'Plaza de la Independencia') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO ubicaciones (id,nombre) VALUES (2,'Plaza de Francia') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO ubicaciones (id,nombre) VALUES (3,'Plaza Herrera') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO ubicaciones (id,nombre) VALUES (4,'Plaza Bolívar') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO ubicaciones (id,nombre) VALUES (5,'Casa Góngora') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO eventos (id,usuario_id,categoria_id,ubicacion_id,titulo,descripcion,organizador,contacto,fecha_inicio,fecha_fin,hora_inicio,hora_fin,modalidad,precio,estado) VALUES (1,2,1,1,'Festival Cultural del Casco','Música, talleres y exposiciones para celebrar el patrimonio cultural del Casco Antiguo.','Colectivo Casco Vivo','cultura@ejemplo.test',DATE_ADD(CURDATE(), INTERVAL 2 DAY),DATE_ADD(CURDATE(), INTERVAL 2 DAY),'17:00','23:00','libre',0,'activo') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO imagenes_evento (evento_id,ruta,principal) VALUES (1,'assets/festival.jpg',TRUE) ON DUPLICATE KEY UPDATE id=id;
INSERT INTO eventos (id,usuario_id,categoria_id,ubicacion_id,titulo,descripcion,organizador,contacto,fecha_inicio,fecha_fin,hora_inicio,hora_fin,modalidad,precio,estado) VALUES (2,2,3,2,'Ruta histórica por San Felipe','Recorrido guiado por calles, plazas y edificios históricos de San Felipe.','Guías del Casco','guias@ejemplo.test',DATE_ADD(CURDATE(), INTERVAL 3 DAY),DATE_ADD(CURDATE(), INTERVAL 3 DAY),'09:00','23:00','pagado',10,'activo') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO imagenes_evento (evento_id,ruta,principal) VALUES (2,'assets/ruta.jpeg',TRUE) ON DUPLICATE KEY UPDATE id=id;
INSERT INTO eventos (id,usuario_id,categoria_id,ubicacion_id,titulo,descripcion,organizador,contacto,fecha_inicio,fecha_fin,hora_inicio,hora_fin,modalidad,precio,estado) VALUES (3,2,4,3,'Jazz bajo las estrellas','Noche de jazz en vivo con artistas locales en el corazón del Casco.','Comercio A','jazz@ejemplo.test',DATE_ADD(CURDATE(), INTERVAL 4 DAY),DATE_ADD(CURDATE(), INTERVAL 4 DAY),'19:30','23:00','pagado',15,'activo') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO imagenes_evento (evento_id,ruta,principal) VALUES (3,'assets/jazz.jpg',TRUE) ON DUPLICATE KEY UPDATE id=id;
INSERT INTO eventos (id,usuario_id,categoria_id,ubicacion_id,titulo,descripcion,organizador,contacto,fecha_inicio,fecha_fin,hora_inicio,hora_fin,modalidad,precio,estado) VALUES (4,2,2,4,'Feria gastronómica del Casco','Sabores panameños, emprendimientos locales y experiencias culinarias.','Grupo B','feria@ejemplo.test',DATE_ADD(CURDATE(), INTERVAL 5 DAY),DATE_ADD(CURDATE(), INTERVAL 5 DAY),'12:00','23:00','libre',0,'activo') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO imagenes_evento (evento_id,ruta,principal) VALUES (4,'assets/gastronomia.webp',TRUE) ON DUPLICATE KEY UPDATE id=id;
INSERT INTO eventos (id,usuario_id,categoria_id,ubicacion_id,titulo,descripcion,organizador,contacto,fecha_inicio,fecha_fin,hora_inicio,hora_fin,modalidad,precio,estado) VALUES (5,2,5,5,'Exposición de arte contemporáneo','Exposición de pintura, fotografía y artes visuales.','Galería Urbana','arte@ejemplo.test',DATE_ADD(CURDATE(), INTERVAL 6 DAY),DATE_ADD(CURDATE(), INTERVAL 6 DAY),'11:00','23:00','libre',0,'activo') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO imagenes_evento (evento_id,ruta,principal) VALUES (5,'assets/arte.jpeg',TRUE) ON DUPLICATE KEY UPDATE id=id;
INSERT INTO eventos (id,usuario_id,categoria_id,ubicacion_id,titulo,descripcion,organizador,contacto,fecha_inicio,fecha_fin,hora_inicio,hora_fin,modalidad,precio,estado) VALUES (6,2,4,3,'Concierto por aprobar','Propuesta de concierto pendiente de aprobación.','Comercio A','demo@ejemplo.test',DATE_ADD(CURDATE(), INTERVAL 7 DAY),DATE_ADD(CURDATE(), INTERVAL 7 DAY),'18:00','23:00','libre',0,'pendiente') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO imagenes_evento (evento_id,ruta,principal) VALUES (6,'assets/concierto.jpeg',TRUE) ON DUPLICATE KEY UPDATE id=id;
INSERT INTO eventos (id,usuario_id,categoria_id,ubicacion_id,titulo,descripcion,organizador,contacto,fecha_inicio,fecha_fin,hora_inicio,hora_fin,modalidad,precio,estado) VALUES (7,2,1,4,'Feria cultural por aprobar','Solicitud de feria cultural pendiente de revisión.','Grupo B','demo@ejemplo.test',DATE_ADD(CURDATE(), INTERVAL 8 DAY),DATE_ADD(CURDATE(), INTERVAL 8 DAY),'10:00','23:00','libre',0,'pendiente') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO imagenes_evento (evento_id,ruta,principal) VALUES (7,'assets/feria.webp',TRUE) ON DUPLICATE KEY UPDATE id=id;
INSERT INTO solicitudes_organizador (usuario_id,estado) VALUES (4,'pendiente') ON DUPLICATE KEY UPDATE id=id;
INSERT INTO noticias (id,titulo,contenido) VALUES (1,'Bienvenidos a Vive el Casco','Explora las actividades culturales de la zona histórica. Información ilustrativa para el proyecto.') ON DUPLICATE KEY UPDATE id=id;
COMMIT;
