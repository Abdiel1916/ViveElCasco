# Vive el Casco

Plataforma web para la difusión y gestión de eventos culturales,
históricos, musicales, gastronómicos y artísticos del Casco Antiguo
de la Ciudad de Panamá.

## Información académica

- Universidad Tecnológica de Panamá
- Facultad de Ingeniería de Sistemas Computacionales
- Licenciatura en Ingeniería de Software
- Asignatura: Ingeniería Web
- Estudiante: Alexander Alvarado
- Grupo: 1SF-133
- Profesora: Dra. Elba Valderrama Bahamóndez
- Año: 2026

## Tecnologías utilizadas

- HTML5
- CSS3
- JavaScript
- PHP
- MariaDB
- PDO
- Fetch API
- JSON
- Git y GitHub
- XAMPP

## Funcionalidades principales

- Consulta y búsqueda de eventos.
- Filtrado por categorías.
- Calendario y mapa de eventos.
- Consulta de noticias.
- Registro e inicio de sesión.
- Gestión de perfiles de usuario.
- Almacenamiento de eventos favoritos.
- Creación y gestión de eventos por organizadores.
- Moderación de eventos por administradores.
- Notificaciones sobre el estado de los eventos.
- Validación de formularios.
- Diseño adaptable y elementos de accesibilidad.

## Requisitos de instalación

- XAMPP con MariaDB.
- PHP 8.2 o superior con la extensión pdo_mysql habilitada.
- Navegador web.
- Git (opcional).

## Instalación y ejecución en Windows

### 1. Clonar el repositorio

```bash
git clone https://github.com/Abdiel1916/ViveElCasco.git
cd ViveElCasco
```

### 2. Iniciar la base de datos

Abrir el panel de control de XAMPP e iniciar MySQL.

### 3. Importar la base de datos

Importar el archivo database/vive_el_casco.sql
mediante phpMyAdmin o MariaDB.

Este archivo contiene la estructura de las tablas y los datos
de demostración necesarios para ejecutar la aplicación.

### 4. Iniciar el servidor PHP

Desde PowerShell, ubicado en la carpeta raíz del proyecto:

```powershell
& "C:\xampp\php\php.exe" -S localhost:8000 -t src
```

### 5. Acceder a la aplicación

Abrir en el navegador:

http://localhost:8000

## Cuentas de demostración

| Rol | Correo electrónico | Contraseña |
|---|---|---|
| Usuario | usuario@demo.test | Demo123! |
| Organizador | organizador@demo.test | Demo123! |
| Administrador | admin@demo.test | Demo123! |

Estas cuentas son exclusivamente para pruebas académicas.

## Arquitectura

La aplicación utiliza una arquitectura cliente-servidor.

El frontend realiza solicitudes HTTP mediante Fetch API.
El backend desarrollado en PHP procesa las solicitudes,
valida los datos y realiza operaciones sobre MariaDB mediante PDO.

Las respuestas se intercambian utilizando el formato JSON.

## Seguridad

- Almacenamiento de contraseñas mediante hash.
- Consultas preparadas mediante PDO.
- Manejo de sesiones en el servidor.
- Control de acceso según el rol del usuario.
- Validación de datos.

## Alcance y limitaciones

Vive el Casco es un proyecto académico desarrollado con
datos de demostración.

La recuperación de contraseña es simulada y no realiza
envíos reales de correo electrónico.

El servidor integrado de PHP y las credenciales de demostración
están destinados únicamente a un entorno de desarrollo local.

## Fases del proyecto

1. Definición, requisitos y modelado web.
2. Diseño y construcción del prototipo.
3. Implementación del frontend.
4. Implementación del backend e integración con la base de datos.

## Autor

Alexander Alvarado - Universidad Tecnológica de Panamá, 2026.