<?php
declare(strict_types=1);

const PRODUCT_SELECT = "SELECT p.id, p.name, p.description, p.price, p.compare_at_price, p.image_url, p.specs, p.status,
    p.store_id, s.name AS store_name, p.category_id, c.name AS category_name,
    COALESCE(i.quantity,0) AS stock,
    (SELECT ROUND(AVG(r.rating),1) FROM reviews r WHERE r.product_id=p.id) AS rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.product_id=p.id) AS review_count
  FROM products p
  JOIN stores s ON s.id=p.store_id
  JOIN categories c ON c.id=p.category_id
  LEFT JOIN inventory i ON i.product_id=p.id";

function shape_product(array $p): array
{
    $p['specs'] = $p['specs'] ? (json_decode($p['specs'], true) ?: new stdClass()) : new stdClass();
    return $p;
}

function categories_list(): void
{
    respond(['categories' => rows("SELECT c.id,c.name,c.slug,
        (SELECT COUNT(*) FROM products p JOIN stores s ON s.id=p.store_id AND s.status='approved'
          WHERE p.category_id=c.id AND p.status='published') AS product_count
        FROM categories c ORDER BY c.name")]);
}

function products_list(): void
{
    $where = ["p.status='published'", "s.status='approved'"];
    $args = [];
    if ($s = trim((string) qs('search', ''))) {
        $where[] = '(p.name LIKE ? OR p.description LIKE ? OR s.name LIKE ?)';
        array_push($args, "%$s%", "%$s%", "%$s%");
    }
    if ($c = qs('category')) { $where[] = 'p.category_id=?'; $args[] = (int) $c; }
    if ($st = qs('store')) { $where[] = 'p.store_id=?'; $args[] = (int) $st; }
    if (qs('min') !== null && qs('min') !== '') { $where[] = 'p.price>=?'; $args[] = (float) qs('min'); }
    if (qs('max') !== null && qs('max') !== '') { $where[] = 'p.price<=?'; $args[] = (float) qs('max'); }
    if (qs('in_stock')) $where[] = 'COALESCE(i.quantity,0)>0';

    $order = match (qs('sort', 'newest')) {
        'price_asc' => 'p.price ASC',
        'price_desc' => 'p.price DESC',
        'rating' => 'rating DESC, review_count DESC',
        default => 'p.created_at DESC, p.id DESC',
    };
    $per = min(48, max(1, (int) qs('per_page', 12)));
    $page = max(1, (int) qs('page', 1));
    $offset = ($page - 1) * $per;
    $w = implode(' AND ', $where);

    $total = (int) val("SELECT COUNT(*) FROM products p JOIN stores s ON s.id=p.store_id
        LEFT JOIN inventory i ON i.product_id=p.id WHERE $w", $args);
    $items = rows(PRODUCT_SELECT . " WHERE $w ORDER BY $order LIMIT $per OFFSET $offset", $args);
    respond(['products' => array_map('shape_product', $items), 'total' => $total, 'page' => $page, 'pages' => (int) ceil($total / $per)]);
}

function product_visible(array $p): bool
{
    if ($p['status'] === 'published' && val('SELECT status FROM stores WHERE id=?', [$p['store_id']]) === 'approved') return true;
    $u = auth(null, false);
    if (!$u) return false;
    if ($u['role'] === 'admin') return true;
    return $u['role'] === 'seller' && (int) val('SELECT seller_id FROM stores WHERE id=?', [$p['store_id']]) === (int) $u['id'];
}

function product_show(int $id): void
{
    $p = row(PRODUCT_SELECT . ' WHERE p.id=?', [$id]);
    if (!$p || !product_visible($p)) fail('Product not found', 404);
    $p = shape_product($p);
    $p['reviews'] = rows('SELECT r.id,r.rating,r.comment,r.created_at,u.name AS customer_name
        FROM reviews r JOIN users u ON u.id=r.customer_id WHERE r.product_id=? ORDER BY r.created_at DESC', [$id]);
    $p['store'] = row('SELECT id,name,description,logo_url FROM stores WHERE id=?', [$p['store_id']]);
    $p['related'] = array_map('shape_product', rows(PRODUCT_SELECT . " WHERE p.category_id=? AND p.id<>? AND p.status='published' AND s.status='approved'
        ORDER BY RAND() LIMIT 4", [$p['category_id'], $id]));
    $u = auth(null, false);
    if ($u && $u['role'] === 'customer') {
        $p['in_wishlist'] = (bool) val('SELECT 1 FROM wishlists WHERE customer_id=? AND product_id=?', [$u['id'], $id]);
        $p['can_review'] = (bool) val("SELECT 1 FROM order_items oi JOIN seller_orders so ON so.id=oi.seller_order_id
            JOIN orders o ON o.id=so.order_id WHERE o.customer_id=? AND oi.product_id=? AND so.status='delivered' LIMIT 1", [$u['id'], $id])
            && !val('SELECT 1 FROM reviews WHERE customer_id=? AND product_id=?', [$u['id'], $id]);
    }
    respond(['product' => $p]);
}

function products_compare(): void
{
    $ids = array_values(array_unique(array_filter(array_map('intval', explode(',', (string) qs('ids', ''))))));
    if (count($ids) < 2) fail('Choose at least two products to compare', 422);
    if (count($ids) > 4) $ids = array_slice($ids, 0, 4);
    $in = implode(',', array_fill(0, count($ids), '?'));
    $items = array_map('shape_product', rows(PRODUCT_SELECT . " WHERE p.id IN ($in) AND p.status='published' AND s.status='approved'", $ids));
    $keys = [];
    foreach ($items as $p) foreach (array_keys((array) $p['specs']) as $k) $keys[$k] = true;
    respond(['products' => $items, 'spec_keys' => array_keys($keys)]);
}

function product_report(int $id): void
{
    $u = auth(['customer']);
    $b = body();
    need($b, ['reason']);
    if (!val('SELECT id FROM products WHERE id=?', [$id])) fail('Product not found', 404);
    insert('INSERT INTO product_reports (product_id,reporter_id,reason) VALUES (?,?,?)', [$id, $u['id'], clean(substr($b['reason'], 0, 500))]);
    foreach (rows("SELECT id FROM users WHERE role='admin'") as $a)
        notify((int) $a['id'], 'report', 'A product was reported (#' . $id . ')', '/admin/products');
    respond(['ok' => true], 201);
}

function store_show(int $id): void
{
    $s = row("SELECT id,name,description,logo_url,created_at FROM stores WHERE id=? AND status='approved'", [$id]);
    if (!$s) fail('Store not found', 404);
    $s['product_count'] = (int) val("SELECT COUNT(*) FROM products WHERE store_id=? AND status='published'", [$id]);
    $s['rating'] = val('SELECT ROUND(AVG(r.rating),1) FROM reviews r JOIN products p ON p.id=r.product_id WHERE p.store_id=?', [$id]);
    respond(['store' => $s]);
}
