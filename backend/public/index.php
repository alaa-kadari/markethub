<?php
declare(strict_types=1);

// Front controller for the MarketHub REST API.
// Dev:   php -S localhost:8000 -t public public/index.php
// Apache: point the document root at /public (see .htaccess)

require_once __DIR__ . '/../src/core.php';

$origin = env('CORS_ORIGIN', '*');
header("Access-Control-Allow-Origin: $origin");
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

set_exception_handler(function (Throwable $e) {
    error_log($e);
    $debug = env('APP_DEBUG', 'false') === 'true';
    respond(['error' => $debug ? $e->getMessage() : 'Server error. Please try again.'], 500);
});

require_once __DIR__ . '/../src/routes.php';

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api#', '', $path);
$path = '/' . trim($path, '/');
dispatch($_SERVER['REQUEST_METHOD'] ?? 'GET', $path);
