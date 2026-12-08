<?php

function conectarBD(): PDO
{
    $host = "127.0.0.1";
    $puerto = "3306";
    $baseDatos = "vive_el_casco";
    $usuario = "root";
    $contrasena = "";

    $dsn = "mysql:host=$host;port=$puerto;dbname=$baseDatos;charset=utf8mb4";

    return new PDO($dsn, $usuario, $contrasena, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false
    ]);
}