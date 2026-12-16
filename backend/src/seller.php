<?php
declare(strict_types=1);

function seller_store_show(): void
{
    $u = auth(['seller']);
    respond(['store' => my_store($u)]);
}

function seller_store_update(): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $b = body();
    need($b, ['name']);
    q('UPDATE stores SET name=?, description=?, logo_url=? WHERE id=?',
        [clean($b['name']), clean($b['description'] ?? null), clean($b['logo_url'] ?? null), $s['id']]);
    respond(['store' => my_store($u)]);
}

/* ---------- products ---------- */
function seller_products_list(): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $items = rows(PRODUCT_SELECT . " WHERE p.store_id=? AND p.status<>'removed' ORDER BY p.id DESC", [$s['id']]);
    $items = array_map('shape_product', $items);
    foreach ($items as &$p) $p['low_stock_threshold'] = (int) val('SELECT low_stock_threshold FROM inventory WHERE product_id=?', [$p['id']]);
    respond(['products' => $items]);
}

function validate_product(array $b): array
{
    need($b, ['name', 'price', 'category_id']);
    if (!is_numeric($b['price']) || (float) $b['price'] <= 0) fail('Price must be greater than zero', 422);
    if (!val('SELECT id FROM categories WHERE id=?', [(int) $b['category_id']])) fail('Unknown category', 422);
    $status = $b['status'] ?? 'draft';
    if (!in_array($status, ['draft', 'published', 'archived'], true)) fail('Invalid status', 422);
    $specs = [];
    foreach ((array) ($b['specs'] ?? []) as $k => $v) {
        if (trim((string) $k) !== '' && trim((string) $v) !== '') $specs[clean((string) $k)] = clean((string) $v);
    }
    return [
        'name' => clean($b['name']), 'description' => clean($b['description'] ?? null), 'price' => round((float) $b['price'], 2),
        'compare_at' => !empty($b['compare_at_price']) ? round((float) $b['compare_at_price'], 2) : null,
        'image_url' => clean($b['image_url'] ?? null), 'category_id' => (int) $b['category_id'],
        'specs' => $specs ? json_encode($specs, JSON_UNESCAPED_UNICODE) : null, 'status' => $status,
    ];
}

function seller_product_create(): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $b = body();
    $d = validate_product($b);
    $pdo = db();
    $pdo->beginTransaction();
    $id = insert('INSERT INTO products (store_id,category_id,name,description,price,compare_at_price,image_url,specs,status) VALUES (?,?,?,?,?,?,?,?,?)',
        [$s['id'], $d['category_id'], $d['name'], $d['description'], $d['price'], $d['compare_at'], $d['image_url'], $d['specs'], $d['status']]);
    q('INSERT INTO inventory (product_id,quantity,low_stock_threshold) VALUES (?,?,?)',
        [$id, max(0, (int) ($b['stock'] ?? 0)), max(0, (int) ($b['low_stock_threshold'] ?? 5))]);
    $pdo->commit();
    respond(['id' => $id], 201);
}

function owned_product(array $store, int $id): array
{
    $p = row("SELECT * FROM products WHERE id=? AND store_id=? AND status<>'removed'", [$id, $store['id']]);
    if (!$p) fail('Product not found', 404);
    return $p;
}

function seller_product_update(int $id): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $p = owned_product($s, $id);
    $b = body();
    $d = validate_product($b);
    $status = $d['status'];
    if ($p['status'] === 'removed') fail('This product was removed by an administrator', 403);
    q('UPDATE products SET category_id=?,name=?,description=?,price=?,compare_at_price=?,image_url=?,specs=?,status=? WHERE id=?',
        [$d['category_id'], $d['name'], $d['description'], $d['price'], $d['compare_at'], $d['image_url'], $d['specs'], $status, $id]);
    if (isset($b['stock'])) q('UPDATE inventory SET quantity=?, low_stock_threshold=COALESCE(?,low_stock_threshold) WHERE product_id=?',
        [max(0, (int) $b['stock']), isset($b['low_stock_threshold']) ? max(0, (int) $b['low_stock_threshold']) : null, $id]);
    respond(['ok' => true]);
}

function seller_product_archive(int $id): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    owned_product($s, $id);
    q("UPDATE products SET status='archived' WHERE id=?", [$id]);
    respond(['ok' => true]);
}

/* ---------- inventory ---------- */
function seller_inventory(): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $items = rows("SELECT p.id,p.name,p.image_url,p.status,i.quantity,i.low_stock_threshold,(i.quantity<=i.low_stock_threshold) AS low
        FROM products p JOIN inventory i ON i.product_id=p.id WHERE p.store_id=? AND p.status IN ('draft','published') ORDER BY low DESC, i.quantity ASC", [$s['id']]);
    respond(['inventory' => $items]);
}

function seller_stock_update(int $id): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    owned_product($s, $id);
    $b = body();
    need($b, ['quantity']);
    if ((int) $b['quantity'] < 0) fail('Quantity cannot be negative', 422);
    q('UPDATE inventory SET quantity=?, low_stock_threshold=COALESCE(?,low_stock_threshold) WHERE product_id=?',
        [(int) $b['quantity'], isset($b['low_stock_threshold']) ? max(0, (int) $b['low_stock_threshold']) : null, $id]);
    respond(['ok' => true]);
}

/* ---------- orders ---------- */
const NEXT_STATUS = [
    'pending' => ['confirmed', 'cancelled'],
    'confirmed' => ['shipped', 'cancelled'],
    'shipped' => ['delivered'],
    'delivered' => [],
    'cancelled' => [],
];

function seller_orders_list(): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $args = [$s['id']];
    $w = 'so.store_id=?';
    if ($st = qs('status')) { $w .= ' AND so.status=?'; $args[] = $st; }
    $list = rows("SELECT so.id,so.order_id,so.subtotal,so.discount,so.total,so.commission_amount,so.status,so.created_at,
            o.shipping_name,o.shipping_address,o.shipping_phone,
            (SELECT status FROM payments WHERE order_id=o.id LIMIT 1) AS payment_status
        FROM seller_orders so JOIN orders o ON o.id=so.order_id WHERE $w ORDER BY so.id DESC", $args);
    foreach ($list as &$so) {
        $so['items'] = rows('SELECT product_id,product_name,image_url,unit_price,quantity FROM order_items WHERE seller_order_id=?', [$so['id']]);
        $so['allowed_next'] = NEXT_STATUS[$so['status']];
    }
    respond(['orders' => $list]);
}

function seller_order_status(int $id): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $b = body();
    need($b, ['status']);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $so = row('SELECT * FROM seller_orders WHERE id=? AND store_id=? FOR UPDATE', [$id, $s['id']]);
        if (!$so) { $pdo->rollBack(); fail('Order not found', 404); }
        if (!in_array($b['status'], NEXT_STATUS[$so['status']], true)) {
            $pdo->rollBack();
            fail("Cannot change an order from {$so['status']} to {$b['status']}", 422);
        }
        q('UPDATE seller_orders SET status=? WHERE id=?', [$b['status'], $id]);
        q('INSERT INTO order_status_history (seller_order_id,status,note) VALUES (?,?,?)', [$id, $b['status'], clean($b['note'] ?? null)]);

        if ($b['status'] === 'cancelled') {
            foreach (rows('SELECT product_id,quantity FROM order_items WHERE seller_order_id=?', [$id]) as $it)
                q('UPDATE inventory SET quantity=quantity+? WHERE product_id=?', [$it['quantity'], $it['product_id']]);
            q('DELETE FROM commissions WHERE seller_order_id=?', [$id]);
            q('UPDATE seller_orders SET commission_amount=0 WHERE id=?', [$id]);
        }
        $parent = parent_status((int) $so['order_id']);
        q('UPDATE orders SET status=? WHERE id=?', [$parent, $so['order_id']]);
        // mark COD payment as paid on delivery
        if ($b['status'] === 'delivered') q("UPDATE payments SET status='paid' WHERE order_id=? AND method='cash_on_delivery' AND ?=(SELECT COUNT(*) FROM seller_orders WHERE order_id=? AND status IN ('delivered','cancelled'))",
            [$so['order_id'], (int) val('SELECT COUNT(*) FROM seller_orders WHERE order_id=?', [$so['order_id']]), $so['order_id']]);
        $cust = (int) val('SELECT customer_id FROM orders WHERE id=?', [$so['order_id']]);
        notify($cust, 'order', "{$s['name']}: your order #{$so['order_id']} is now {$b['status']}", "/orders/{$so['order_id']}");
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['ok' => true, 'status' => $b['status']]);
}

/* ---------- promotions ---------- */
function seller_promos_list(): void
{
    $u = auth(['seller']);
    respond(['promotions' => rows('SELECT * FROM promotions WHERE store_id=? ORDER BY id DESC', [my_store($u)['id']])]);
}

function seller_promo_create(): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $b = body();
    need($b, ['code', 'discount_percent']);
    $pct = (float) $b['discount_percent'];
    if ($pct <= 0 || $pct > 90) fail('Discount must be between 1 and 90 percent', 422);
    $code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $b['code']));
    if (strlen($code) < 3) fail('Code must be at least 3 letters or digits', 422);
    if (val('SELECT 1 FROM promotions WHERE store_id=? AND code=?', [$s['id'], $code])) fail('You already have that code', 409);
    $id = insert('INSERT INTO promotions (store_id,code,discount_percent,starts_at,ends_at,active) VALUES (?,?,?,?,?,1)',
        [$s['id'], $code, $pct, $b['starts_at'] ?: null, $b['ends_at'] ?: null]);
    respond(['id' => $id], 201);
}

function seller_promo_toggle(int $id): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    q('UPDATE promotions SET active=1-active WHERE id=? AND store_id=?', [$id, $s['id']]);
    respond(['ok' => true]);
}

function seller_promo_delete(int $id): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    q('DELETE FROM promotions WHERE id=? AND store_id=?', [$id, $s['id']]);
    respond(['ok' => true]);
}

/* ---------- analytics (Seller Intelligence) ---------- */
function seller_analytics(): void
{
    $u = auth(['seller']);
    $s = my_store($u);
    $sid = $s['id'];
    $days = min(90, max(7, (int) qs('days', 30)));

    $tot = row("SELECT COALESCE(SUM(total),0) AS revenue, COUNT(*) AS orders, COALESCE(SUM(commission_amount),0) AS commission
        FROM seller_orders WHERE store_id=? AND status<>'cancelled'", [$sid]);
    $units = (int) val("SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN seller_orders so ON so.id=oi.seller_order_id
        WHERE so.store_id=? AND so.status<>'cancelled'", [$sid]);

    $trend = rows("SELECT DATE(created_at) AS day, SUM(total) AS revenue, COUNT(*) AS orders FROM seller_orders
        WHERE store_id=? AND status<>'cancelled' AND created_at>=DATE_SUB(CURDATE(), INTERVAL ? DAY) GROUP BY DATE(created_at) ORDER BY day", [$sid, $days]);

    $best = rows("SELECT oi.product_id AS id, oi.product_name AS name, SUM(oi.quantity) AS units, SUM(oi.quantity*oi.unit_price) AS revenue
        FROM order_items oi JOIN seller_orders so ON so.id=oi.seller_order_id WHERE so.store_id=? AND so.status<>'cancelled'
        GROUP BY oi.product_id, oi.product_name ORDER BY units DESC LIMIT 5", [$sid]);

    $low = rows("SELECT p.id,p.name,i.quantity,i.low_stock_threshold FROM products p JOIN inventory i ON i.product_id=p.id
        WHERE p.store_id=? AND p.status='published' AND i.quantity<=i.low_stock_threshold ORDER BY i.quantity", [$sid]);

    $byStatus = rows('SELECT status, COUNT(*) AS count FROM seller_orders WHERE store_id=? GROUP BY status', [$sid]);

    $rate = row("SELECT ROUND(AVG(r.rating),2) AS avg_rating, COUNT(r.id) AS reviews FROM reviews r JOIN products p ON p.id=r.product_id WHERE p.store_id=?", [$sid]);
    $delivered = (int) val("SELECT COUNT(*) FROM seller_orders WHERE store_id=? AND status='delivered'", [$sid]);
    $cancelled = (int) val("SELECT COUNT(*) FROM seller_orders WHERE store_id=? AND status='cancelled'", [$sid]);
    $closed = $delivered + $cancelled;
    $fulfilment = $closed ? $delivered / $closed : null;
    // optional extension: performance score = 60% customer rating + 40% fulfilment rate
    $score = null;
    if ($rate['avg_rating'] !== null || $fulfilment !== null) {
        $rs = $rate['avg_rating'] !== null ? ((float) $rate['avg_rating'] / 5) : 0.8;
        $score = (int) round(($rs * 0.6 + ($fulfilment ?? 1) * 0.4) * 100);
    }

    respond([
        'totals' => ['revenue' => (float) $tot['revenue'], 'orders' => (int) $tot['orders'], 'units' => $units,
            'commission' => (float) $tot['commission'], 'net' => round((float) $tot['revenue'] - (float) $tot['commission'], 2),
            'avg_order' => $tot['orders'] ? round($tot['revenue'] / $tot['orders'], 2) : 0],
        'trend' => $trend, 'best_sellers' => $best, 'low_stock' => $low, 'by_status' => $byStatus,
        'performance' => ['score' => $score, 'avg_rating' => $rate['avg_rating'], 'reviews' => (int) $rate['reviews'],
            'fulfilment_rate' => $fulfilment === null ? null : round($fulfilment * 100)],
    ]);
}
