<?php
declare(strict_types=1);

function slugify(string $s): string
{
    $s = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', $s), '-'));
    return $s ?: 'item';
}

function user_payload(array $u): array
{
    $out = ['id' => (int) $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role'], 'phone' => $u['phone'] ?? null];
    if ($u['role'] === 'seller') {
        $s = row('SELECT id,name,status FROM stores WHERE seller_id=?', [$u['id']]);
        $out['store'] = $s;
    }
    return $out;
}

function auth_register(): void
{
    $b = body();
    need($b, ['name', 'email', 'password']);
    $role = $b['role'] ?? 'customer';
    if (!in_array($role, ['customer', 'seller'], true)) fail('Invalid role', 422);
    if (!filter_var($b['email'], FILTER_VALIDATE_EMAIL)) fail('Invalid email address', 422);
    if (strlen($b['password']) < 8) fail('Password must be at least 8 characters', 422);
    if ($role === 'seller') need($b, ['store_name']);
    if (val('SELECT id FROM users WHERE email=?', [strtolower($b['email'])])) fail('That email is already registered', 409);

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $id = insert('INSERT INTO users (name,email,password_hash,role,phone) VALUES (?,?,?,?,?)', [
            clean($b['name']), strtolower(trim($b['email'])), password_hash($b['password'], PASSWORD_DEFAULT), $role, clean($b['phone'] ?? null),
        ]);
        if ($role === 'seller') {
            insert('INSERT INTO stores (seller_id,name,description,status) VALUES (?,?,?,?)',
                [$id, clean($b['store_name']), clean($b['store_description'] ?? null), 'pending']);
            foreach (rows("SELECT id FROM users WHERE role='admin'") as $a)
                notify((int) $a['id'], 'store', 'New seller application: ' . clean($b['store_name']), '/admin/sellers');
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
    $u = row('SELECT * FROM users WHERE id=?', [$id]);
    respond(['token' => token_for($u), 'user' => user_payload($u)], 201);
}

function auth_login(): void
{
    $b = body();
    need($b, ['email', 'password']);
    $u = row('SELECT * FROM users WHERE email=?', [strtolower(trim($b['email']))]);
    if (!$u || !password_verify($b['password'], $u['password_hash'])) fail('Incorrect email or password', 401);
    if ($u['status'] !== 'active') fail('Your account has been suspended', 403);
    respond(['token' => token_for($u), 'user' => user_payload($u)]);
}

function auth_me(): void
{
    $u = auth();
    respond(['user' => user_payload($u)]);
}

function auth_update_profile(): void
{
    $u = auth();
    $b = body();
    q('UPDATE users SET name=COALESCE(?,name), phone=COALESCE(?,phone) WHERE id=?',
        [isset($b['name']) ? clean($b['name']) : null, isset($b['phone']) ? clean($b['phone']) : null, $u['id']]);
    if (!empty($b['new_password'])) {
        need($b, ['current_password']);
        $hash = val('SELECT password_hash FROM users WHERE id=?', [$u['id']]);
        if (!password_verify($b['current_password'], $hash)) fail('Current password is incorrect', 422);
        if (strlen($b['new_password']) < 8) fail('Password must be at least 8 characters', 422);
        q('UPDATE users SET password_hash=? WHERE id=?', [password_hash($b['new_password'], PASSWORD_DEFAULT), $u['id']]);
    }
    respond(['user' => user_payload(row('SELECT * FROM users WHERE id=?', [$u['id']]))]);
}
