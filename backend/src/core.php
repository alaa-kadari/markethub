<?php
declare(strict_types=1);

/* ---------- config ---------- */
function env(string $key, $default = null)
{
    static $file = null;
    if ($file === null) {
        $file = [];
        $path = __DIR__ . '/../.env';
        if (is_file($path)) {
            foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
                $line = trim($line);
                if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) continue;
                [$k, $v] = explode('=', $line, 2);
                $file[trim($k)] = trim($v, " \t\"'");
            }
        }
    }
    $val = getenv($key);
    if ($val !== false && $val !== '') return $val;
    return $file[$key] ?? $default;
}

/* ---------- database ---------- */
function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            env('DB_HOST', '127.0.0.1'), env('DB_PORT', '3306'), env('DB_NAME', 'markethub'));
        $pdo = new PDO($dsn, env('DB_USER', 'root'), env('DB_PASS', ''), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}

function q(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}
function rows(string $sql, array $params = []): array { return q($sql, $params)->fetchAll(); }
function row(string $sql, array $params = []): ?array { $r = q($sql, $params)->fetch(); return $r ?: null; }
function val(string $sql, array $params = []) { $r = q($sql, $params)->fetchColumn(); return $r === false ? null : $r; }
function insert(string $sql, array $params = []): int { q($sql, $params); return (int) db()->lastInsertId(); }

/* ---------- http helpers ---------- */
function respond($data, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $code = 400, $errors = null): never
{
    $out = ['error' => $message];
    if ($errors) $out['errors'] = $errors;
    respond($out, $code);
}

function body(): array
{
    static $b = null;
    if ($b === null) {
        $raw = file_get_contents('php://input');
        $b = $raw ? (json_decode($raw, true) ?: []) : [];
    }
    return $b;
}

function need(array $data, array $fields): void
{
    $missing = [];
    foreach ($fields as $f) {
        if (!isset($data[$f]) || (is_string($data[$f]) && trim($data[$f]) === '')) $missing[] = $f;
    }
    if ($missing) fail('Missing required fields: ' . implode(', ', $missing), 422, $missing);
}

function qs(string $key, $default = null) { return $_GET[$key] ?? $default; }
function clean(?string $s): ?string { return $s === null ? null : trim(strip_tags($s)); }

/* ---------- JWT (HS256) ---------- */
function b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function b64d(string $s): string { return base64_decode(strtr($s, '-_', '+/')); }

function jwt_secret(): string { return (string) env('JWT_SECRET', 'change-me-in-production'); }

function jwt_make(array $payload): string
{
    $h = b64u(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $p = b64u(json_encode($payload));
    return "$h.$p." . b64u(hash_hmac('sha256', "$h.$p", jwt_secret(), true));
}

function jwt_read(string $token): ?array
{
    $parts = explode('.', $token);
    if (count($parts) !== 3) return null;
    [$h, $p, $s] = $parts;
    if (!hash_equals(b64u(hash_hmac('sha256', "$h.$p", jwt_secret(), true)), $s)) return null;
    $data = json_decode(b64d($p), true);
    if (!$data || ($data['exp'] ?? 0) < time()) return null;
    return $data;
}

function token_for(array $user): string
{
    return jwt_make(['sub' => (int) $user['id'], 'role' => $user['role'], 'exp' => time() + 7 * 86400]);
}

/* ---------- auth guards ---------- */
function bearer(): ?string
{
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$h && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) if (strtolower($k) === 'authorization') $h = $v;
    }
    return preg_match('/^Bearer\s+(.+)$/i', $h, $m) ? $m[1] : null;
}

/** Returns the logged-in user (or null if $required is false and nobody is logged in). */
function auth(?array $roles = null, bool $required = true): ?array
{
    static $cache = null;
    if ($cache === null) {
        $tok = bearer();
        $claims = $tok ? jwt_read($tok) : null;
        $cache = $claims ? row('SELECT id,name,email,role,phone,status FROM users WHERE id=?', [$claims['sub']]) : false;
    }
    $u = $cache ?: null;
    if (!$u) {
        if ($required) fail('Authentication required', 401);
        return null;
    }
    if ($u['status'] !== 'active') fail('Your account has been suspended', 403);
    if ($roles && !in_array($u['role'], $roles, true)) fail('You do not have permission to do that', 403);
    return $u;
}

function my_store(array $user): array
{
    $s = row('SELECT * FROM stores WHERE seller_id=?', [$user['id']]);
    if (!$s) fail('No store found for this seller', 404);
    return $s;
}

function notify(int $userId, string $type, string $message, ?string $link = null): void
{
    q('INSERT INTO notifications (user_id,type,message,link) VALUES (?,?,?,?)', [$userId, $type, $message, $link]);
}

function setting(string $key, $default = null)
{
    $v = val('SELECT `value` FROM settings WHERE `key`=?', [$key]);
    return $v ?? $default;
}

/* ---------- tiny router ---------- */
$GLOBALS['routes'] = [];
function route(string $method, string $pattern, callable $fn): void
{
    $GLOBALS['routes'][] = [$method, '#^' . $pattern . '$#', $fn];
}

function dispatch(string $method, string $path): void
{
    $allowedHere = [];
    foreach ($GLOBALS['routes'] as [$m, $re, $fn]) {
        if (preg_match($re, $path, $match)) {
            if ($m !== $method) { $allowedHere[] = $m; continue; }
            array_shift($match);
            $fn(...array_map(fn($x) => ctype_digit($x) ? (int) $x : $x, $match));
            return;
        }
    }
    if ($allowedHere) fail('Method not allowed', 405);
    fail('Endpoint not found', 404);
}
