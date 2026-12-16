<?php
declare(strict_types=1);

function admin_stats(): void
{
    auth(['admin']);
    $users = rows('SELECT role, COUNT(*) AS count FROM users GROUP BY role');
    $stores = rows('SELECT status, COUNT(*) AS count FROM stores GROUP BY status');
    $o = row("SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS gmv FROM orders WHERE status<>'cancelled'");
    $comm = (float) val("SELECT COALESCE(SUM(commission_amount),0) FROM seller_orders WHERE status<>'cancelled'");
    respond([
        'users' => $users, 'stores' => $stores,
        'orders' => (int) $o['orders'], 'gmv' => (float) $o['gmv'], 'commission' => $comm,
        'products' => (int) val("SELECT COUNT(*) FROM products WHERE status='published'"),
        'pending_stores' => (int) val("SELECT COUNT(*) FROM stores WHERE status='pending'"),
        'open_reports' => (int) val("SELECT COUNT(*) FROM product_reports WHERE status='open'"),
        'trend' => rows("SELECT DATE(created_at) AS day, SUM(total) AS revenue, COUNT(*) AS orders FROM orders
            WHERE status<>'cancelled' AND created_at>=DATE_SUB(CURDATE(), INTERVAL 30 DAY) GROUP BY DATE(created_at) ORDER BY day"),
        'top_stores' => rows("SELECT s.id, s.name, SUM(so.total) AS revenue, COUNT(*) AS orders FROM seller_orders so JOIN stores s ON s.id=so.store_id
            WHERE so.status<>'cancelled' GROUP BY s.id, s.name ORDER BY revenue DESC LIMIT 5"),
        'recent_orders' => rows('SELECT o.id,o.total,o.status,o.created_at,u.name AS customer FROM orders o JOIN users u ON u.id=o.customer_id ORDER BY o.id DESC LIMIT 8'),
    ]);
}

/* ---------- sellers / stores ---------- */
function admin_stores(): void
{
    auth(['admin']);
    $w = ''; $args = [];
    if ($st = qs('status')) { $w = 'WHERE s.status=?'; $args[] = $st; }
    respond(['stores' => rows("SELECT s.id,s.name,s.description,s.status,s.commission_rate,s.created_at,u.name AS seller_name,u.email AS seller_email,
        (SELECT COUNT(*) FROM products p WHERE p.store_id=s.id AND p.status='published') AS products
        FROM stores s JOIN users u ON u.id=s.seller_id $w ORDER BY FIELD(s.status,'pending','approved','suspended'), s.id DESC", $args),
        'default_commission' => (float) setting('default_commission', 10)]);
}

function admin_store_update(int $id): void
{
    auth(['admin']);
    $b = body();
    $s = row('SELECT * FROM stores WHERE id=?', [$id]);
    if (!$s) fail('Store not found', 404);
    if (isset($b['status'])) {
        if (!in_array($b['status'], ['pending', 'approved', 'suspended'], true)) fail('Invalid status', 422);
        q('UPDATE stores SET status=? WHERE id=?', [$b['status'], $id]);
        $msg = match ($b['status']) {
            'approved' => 'Your store "' . $s['name'] . '" has been approved. You can now sell on MarketHub!',
            'suspended' => 'Your store "' . $s['name'] . '" has been suspended. Contact support.',
            default => 'Your store status changed to pending.',
        };
        notify((int) $s['seller_id'], 'store', $msg, '/seller');
    }
    if (array_key_exists('commission_rate', $b)) {
        $r = $b['commission_rate'];
        if ($r !== null && $r !== '' && ((float) $r < 0 || (float) $r > 50)) fail('Commission must be between 0 and 50', 422);
        q('UPDATE stores SET commission_rate=? WHERE id=?', [($r === null || $r === '') ? null : (float) $r, $id]);
    }
    respond(['ok' => true]);
}

/* ---------- users ---------- */
function admin_users(): void
{
    auth(['admin']);
    $w = []; $args = [];
    if ($r = qs('role')) { $w[] = 'role=?'; $args[] = $r; }
    if ($s = trim((string) qs('search', ''))) { $w[] = '(name LIKE ? OR email LIKE ?)'; array_push($args, "%$s%", "%$s%"); }
    $sql = 'SELECT id,name,email,role,status,created_at FROM users' . ($w ? ' WHERE ' . implode(' AND ', $w) : '') . ' ORDER BY id DESC LIMIT 200';
    respond(['users' => rows($sql, $args)]);
}

function admin_user_update(int $id): void
{
    $me = auth(['admin']);
    $b = body();
    need($b, ['status']);
    if (!in_array($b['status'], ['active', 'suspended'], true)) fail('Invalid status', 422);
    if ($id === (int) $me['id']) fail('You cannot suspend your own account', 422);
    q('UPDATE users SET status=? WHERE id=?', [$b['status'], $id]);
    respond(['ok' => true]);
}

/* ---------- categories ---------- */
function admin_category_save(?int $id = null): void
{
    auth(['admin']);
    $b = body();
    need($b, ['name']);
    $name = clean($b['name']);
    $slug = slugify($name);
    try {
        if ($id) q('UPDATE categories SET name=?, slug=? WHERE id=?', [$name, $slug, $id]);
        else $id = insert('INSERT INTO categories (name,slug) VALUES (?,?)', [$name, $slug]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') fail('A category with that name already exists', 409);
        throw $e;
    }
    respond(['id' => $id], $id ? 200 : 201);
}

function admin_category_delete(int $id): void
{
    auth(['admin']);
    if (val('SELECT 1 FROM products WHERE category_id=? LIMIT 1', [$id])) fail('This category still has products', 409);
    q('DELETE FROM categories WHERE id=?', [$id]);
    respond(['ok' => true]);
}

/* ---------- product moderation ---------- */
function admin_products(): void
{
    auth(['admin']);
    $w = ["p.status<>'draft'"]; $args = [];
    if ($s = qs('status')) { $w = ['p.status=?']; $args[] = $s; }
    if ($sr = trim((string) qs('search', ''))) { $w[] = 'p.name LIKE ?'; $args[] = "%$sr%"; }
    $items = rows("SELECT p.id,p.name,p.price,p.status,p.image_url,s.name AS store_name,c.name AS category_name,
        (SELECT COUNT(*) FROM product_reports r WHERE r.product_id=p.id AND r.status='open') AS open_reports
        FROM products p JOIN stores s ON s.id=p.store_id JOIN categories c ON c.id=p.category_id
        WHERE " . implode(' AND ', $w) . ' ORDER BY open_reports DESC, p.id DESC LIMIT 200', $args);
    respond(['products' => $items]);
}

function admin_product_status(int $id): void
{
    auth(['admin']);
    $b = body();
    need($b, ['status']);
    if (!in_array($b['status'], ['published', 'removed', 'archived'], true)) fail('Invalid status', 422);
    $p = row('SELECT p.name, s.seller_id FROM products p JOIN stores s ON s.id=p.store_id WHERE p.id=?', [$id]);
    if (!$p) fail('Product not found', 404);
    q('UPDATE products SET status=? WHERE id=?', [$b['status'], $id]);
    if ($b['status'] === 'removed') {
        q("UPDATE product_reports SET status='resolved' WHERE product_id=?", [$id]);
        notify((int) $p['seller_id'], 'product', "Your listing \"{$p['name']}\" was removed by a moderator", '/seller/products');
    }
    respond(['ok' => true]);
}

function admin_reports(): void
{
    auth(['admin']);
    respond(['reports' => rows("SELECT r.id,r.product_id,r.reason,r.status,r.created_at,p.name AS product_name,u.name AS reporter
        FROM product_reports r JOIN products p ON p.id=r.product_id JOIN users u ON u.id=r.reporter_id ORDER BY r.status, r.id DESC LIMIT 100")]);
}

function admin_report_resolve(int $id): void
{
    auth(['admin']);
    q("UPDATE product_reports SET status='resolved' WHERE id=?", [$id]);
    respond(['ok' => true]);
}

/* ---------- orders & settings ---------- */
function admin_orders(): void
{
    auth(['admin']);
    respond(['orders' => rows("SELECT o.id,o.total,o.status,o.created_at,u.name AS customer,
        (SELECT COUNT(*) FROM seller_orders WHERE order_id=o.id) AS seller_count,
        (SELECT COALESCE(SUM(commission_amount),0) FROM seller_orders WHERE order_id=o.id) AS commission
        FROM orders o JOIN users u ON u.id=o.customer_id ORDER BY o.id DESC LIMIT 200")]);
}

function admin_settings_show(): void
{
    auth(['admin']);
    respond(['default_commission' => (float) setting('default_commission', 10)]);
}

function admin_settings_update(): void
{
    auth(['admin']);
    $b = body();
    need($b, ['default_commission']);
    $r = (float) $b['default_commission'];
    if ($r < 0 || $r > 50) fail('Commission must be between 0 and 50', 422);
    q('INSERT INTO settings (`key`,`value`) VALUES (?,?) ON DUPLICATE KEY UPDATE `value`=VALUES(`value`)', ['default_commission', (string) $r]);
    respond(['ok' => true]);
}
