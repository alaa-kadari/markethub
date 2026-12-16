<?php
declare(strict_types=1);

/* ================= CART ================= */
function cart_id(int $customerId): int
{
    $id = val('SELECT id FROM carts WHERE customer_id=?', [$customerId]);
    return $id ? (int) $id : insert('INSERT INTO carts (customer_id) VALUES (?)', [$customerId]);
}

function cart_payload(int $customerId): array
{
    $items = rows("SELECT ci.product_id, ci.quantity, p.name, p.price, p.image_url, p.status, p.store_id,
            s.name AS store_name, s.status AS store_status, COALESCE(i.quantity,0) AS stock
        FROM cart_items ci
        JOIN carts c ON c.id=ci.cart_id
        JOIN products p ON p.id=ci.product_id
        JOIN stores s ON s.id=p.store_id
        LEFT JOIN inventory i ON i.product_id=p.id
        WHERE c.customer_id=? ORDER BY ci.id", [$customerId]);
    $subtotal = 0.0;
    foreach ($items as &$it) {
        $it['available'] = $it['status'] === 'published' && $it['store_status'] === 'approved' && $it['stock'] > 0;
        $it['line_total'] = round((float) $it['price'] * (int) $it['quantity'], 2);
        $subtotal += $it['line_total'];
    }
    return ['items' => $items, 'subtotal' => round($subtotal, 2), 'count' => array_sum(array_column($items, 'quantity'))];
}

function cart_show(): void
{
    $u = auth(['customer']);
    respond(cart_payload((int) $u['id']));
}

function cart_add(): void
{
    $u = auth(['customer']);
    $b = body();
    need($b, ['product_id']);
    $qty = max(1, (int) ($b['quantity'] ?? 1));
    $p = row("SELECT p.id, COALESCE(i.quantity,0) AS stock FROM products p JOIN stores s ON s.id=p.store_id AND s.status='approved'
        LEFT JOIN inventory i ON i.product_id=p.id WHERE p.id=? AND p.status='published'", [(int) $b['product_id']]);
    if (!$p) fail('This product is not available', 404);
    $cid = cart_id((int) $u['id']);
    $existing = (int) val('SELECT quantity FROM cart_items WHERE cart_id=? AND product_id=?', [$cid, $p['id']]);
    $new = $existing + $qty;
    if ($new > $p['stock']) fail("Only {$p['stock']} in stock", 422);
    q('INSERT INTO cart_items (cart_id,product_id,quantity) VALUES (?,?,?) ON DUPLICATE KEY UPDATE quantity=VALUES(quantity)', [$cid, $p['id'], $new]);
    respond(cart_payload((int) $u['id']), 201);
}

function cart_update(int $productId): void
{
    $u = auth(['customer']);
    $qty = (int) (body()['quantity'] ?? 0);
    $cid = cart_id((int) $u['id']);
    if ($qty <= 0) {
        q('DELETE FROM cart_items WHERE cart_id=? AND product_id=?', [$cid, $productId]);
    } else {
        $stock = (int) val('SELECT COALESCE(quantity,0) FROM inventory WHERE product_id=?', [$productId]);
        if ($qty > $stock) fail("Only $stock in stock", 422);
        q('UPDATE cart_items SET quantity=? WHERE cart_id=? AND product_id=?', [$qty, $cid, $productId]);
    }
    respond(cart_payload((int) $u['id']));
}

function cart_remove(int $productId): void
{
    $u = auth(['customer']);
    q('DELETE FROM cart_items WHERE cart_id=? AND product_id=?', [cart_id((int) $u['id']), $productId]);
    respond(cart_payload((int) $u['id']));
}

function cart_clear(): void
{
    $u = auth(['customer']);
    q('DELETE FROM cart_items WHERE cart_id=?', [cart_id((int) $u['id'])]);
    respond(cart_payload((int) $u['id']));
}

/* ================= PROMO PREVIEW ================= */
function find_promo(int $storeId, string $code): ?array
{
    return row('SELECT * FROM promotions WHERE store_id=? AND code=? AND active=1
        AND (starts_at IS NULL OR starts_at<=CURDATE()) AND (ends_at IS NULL OR ends_at>=CURDATE())', [$storeId, strtoupper($code)]);
}

function promo_check(): void
{
    $u = auth(['customer']);
    $code = strtoupper(trim((string) (body()['code'] ?? '')));
    if ($code === '') fail('Enter a promo code', 422);
    $cart = cart_payload((int) $u['id']);
    $stores = array_unique(array_column($cart['items'], 'store_id'));
    foreach ($stores as $sid) {
        if ($p = find_promo((int) $sid, $code)) {
            $sub = array_sum(array_map(fn($i) => $i['store_id'] == $sid ? $i['line_total'] : 0, $cart['items']));
            respond(['valid' => true, 'store_id' => (int) $sid, 'discount_percent' => (float) $p['discount_percent'],
                'discount' => round($sub * $p['discount_percent'] / 100, 2)]);
        }
    }
    fail('That code is not valid for the items in your cart', 404);
}

/* ================= CHECKOUT (one cart -> parent order -> seller orders) ================= */
function checkout(): void
{
    $u = auth(['customer']);
    $b = body();
    need($b, ['shipping_name', 'shipping_address', 'shipping_phone']);
    $method = $b['payment_method'] ?? 'card';
    if (!in_array($method, ['card', 'cash_on_delivery'], true)) fail('Invalid payment method', 422);
    $codes = array_values(array_filter(array_map(fn($c) => strtoupper(trim((string) $c)), (array) ($b['promo_codes'] ?? []))));

    $pdo = db();
    $pdo->beginTransaction();
    try {
        // 1. validate cart
        $cart = rows("SELECT ci.product_id, ci.quantity, p.name, p.price, p.image_url, p.status, p.store_id, s.status AS store_status, s.commission_rate
            FROM cart_items ci JOIN carts c ON c.id=ci.cart_id JOIN products p ON p.id=ci.product_id JOIN stores s ON s.id=p.store_id
            WHERE c.customer_id=? ORDER BY p.id", [$u['id']]);
        if (!$cart) fail('Your cart is empty', 422);

        // 2. lock inventory rows (ordered by id to avoid deadlocks) and check stock
        $problems = [];
        foreach ($cart as &$it) {
            $stock = (int) val('SELECT quantity FROM inventory WHERE product_id=? FOR UPDATE', [$it['product_id']]);
            $it['stock'] = $stock;
            if ($it['status'] !== 'published' || $it['store_status'] !== 'approved') $problems[] = "{$it['name']} is no longer available";
            elseif ($stock < $it['quantity']) $problems[] = "{$it['name']}: only $stock left in stock";
        }
        unset($it);
        if ($problems) { $pdo->rollBack(); fail('Some items need your attention', 422, $problems); }

        // 3. totals, grouped by seller
        $defaultRate = (float) setting('default_commission', 10);
        $groups = [];
        foreach ($cart as $it) $groups[$it['store_id']][] = $it;

        $plan = [];
        $subtotal = 0.0; $discountTotal = 0.0;
        foreach ($groups as $storeId => $items) {
            $sub = 0.0;
            foreach ($items as $it) $sub += (float) $it['price'] * (int) $it['quantity'];
            $sub = round($sub, 2);
            $discount = 0.0;
            foreach ($codes as $c) {
                if ($p = find_promo((int) $storeId, $c)) { $discount = round($sub * (float) $p['discount_percent'] / 100, 2); break; }
            }
            $rate = $items[0]['commission_rate'] !== null ? (float) $items[0]['commission_rate'] : $defaultRate;
            $net = round($sub - $discount, 2);
            $plan[$storeId] = ['items' => $items, 'subtotal' => $sub, 'discount' => $discount, 'total' => $net, 'rate' => $rate,
                'commission' => round($net * $rate / 100, 2)];
            $subtotal += $sub; $discountTotal += $discount;
        }
        $total = round($subtotal - $discountTotal, 2);

        // 4. create parent order + payment
        $orderId = insert('INSERT INTO orders (customer_id,subtotal,discount_total,total,status,shipping_name,shipping_address,shipping_phone)
            VALUES (?,?,?,?,?,?,?,?)', [$u['id'], round($subtotal, 2), round($discountTotal, 2), $total, 'placed',
            clean($b['shipping_name']), clean($b['shipping_address']), clean($b['shipping_phone'])]);
        insert('INSERT INTO payments (order_id,amount,method,status,reference) VALUES (?,?,?,?,?)',
            [$orderId, $total, $method, $method === 'card' ? 'paid' : 'pending', 'SIM-' . strtoupper(bin2hex(random_bytes(5)))]);

        // 5. split by seller
        foreach ($plan as $storeId => $g) {
            $soId = insert('INSERT INTO seller_orders (order_id,store_id,subtotal,discount,total,commission_amount,status) VALUES (?,?,?,?,?,?,?)',
                [$orderId, $storeId, $g['subtotal'], $g['discount'], $g['total'], $g['commission'], 'pending']);
            insert('INSERT INTO commissions (seller_order_id,store_id,rate,amount) VALUES (?,?,?,?)', [$soId, $storeId, $g['rate'], $g['commission']]);
            q('INSERT INTO order_status_history (seller_order_id,status,note) VALUES (?,?,?)', [$soId, 'pending', 'Order placed']);

            foreach ($g['items'] as $it) {
                q('INSERT INTO order_items (seller_order_id,product_id,product_name,image_url,unit_price,quantity) VALUES (?,?,?,?,?,?)',
                    [$soId, $it['product_id'], $it['name'], $it['image_url'], $it['price'], $it['quantity']]);
                q('UPDATE inventory SET quantity=quantity-? WHERE product_id=?', [$it['quantity'], $it['product_id']]);
                $left = $it['stock'] - $it['quantity'];
                $thr = (int) val('SELECT low_stock_threshold FROM inventory WHERE product_id=?', [$it['product_id']]);
                $sellerId = (int) val('SELECT seller_id FROM stores WHERE id=?', [$storeId]);
                if ($left <= $thr) notify($sellerId, 'stock', "Low stock: {$it['name']} has $left left", '/seller/inventory');
            }
            $sellerId = (int) val('SELECT seller_id FROM stores WHERE id=?', [$storeId]);
            notify($sellerId, 'order', "New order #$soId (" . number_format($g['total'], 2) . ')', '/seller/orders');
        }

        q('DELETE FROM cart_items WHERE cart_id=?', [cart_id((int) $u['id'])]);
        notify((int) $u['id'], 'order', "Order #$orderId placed successfully", "/orders/$orderId");
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    respond(['order_id' => $orderId, 'total' => $total, 'seller_orders' => count($plan)], 201);
}

/* ================= ORDERS ================= */
function parent_status(int $orderId): string
{
    $s = array_column(rows('SELECT status FROM seller_orders WHERE order_id=?', [$orderId]), 'status');
    if (!$s) return 'placed';
    if (count(array_unique($s)) === 1 && $s[0] === 'cancelled') return 'cancelled';
    $live = array_filter($s, fn($x) => $x !== 'cancelled');
    if (!array_diff($live, ['delivered'])) return 'delivered';
    if (array_intersect($live, ['shipped', 'delivered'])) return 'shipped';
    if (in_array('confirmed', $live, true)) return 'processing';
    return 'placed';
}

function order_detail(int $orderId): array
{
    $o = row('SELECT o.*, (SELECT method FROM payments WHERE order_id=o.id LIMIT 1) AS payment_method,
        (SELECT status FROM payments WHERE order_id=o.id LIMIT 1) AS payment_status FROM orders o WHERE o.id=?', [$orderId]);
    $o['seller_orders'] = rows('SELECT so.*, s.name AS store_name FROM seller_orders so JOIN stores s ON s.id=so.store_id WHERE so.order_id=? ORDER BY so.id', [$orderId]);
    foreach ($o['seller_orders'] as &$so) {
        $so['items'] = rows('SELECT product_id,product_name,image_url,unit_price,quantity FROM order_items WHERE seller_order_id=?', [$so['id']]);
        $so['timeline'] = rows('SELECT status,note,created_at FROM order_status_history WHERE seller_order_id=? ORDER BY id', [$so['id']]);
    }
    return $o;
}

function orders_list(): void
{
    $u = auth(['customer']);
    $orders = rows('SELECT o.id,o.total,o.status,o.created_at,
        (SELECT COUNT(*) FROM seller_orders WHERE order_id=o.id) AS seller_count,
        (SELECT SUM(oi.quantity) FROM order_items oi JOIN seller_orders so ON so.id=oi.seller_order_id WHERE so.order_id=o.id) AS item_count
        FROM orders o WHERE o.customer_id=? ORDER BY o.id DESC', [$u['id']]);
    respond(['orders' => $orders]);
}

function order_show(int $id): void
{
    $u = auth(['customer']);
    if (!val('SELECT id FROM orders WHERE id=? AND customer_id=?', [$id, $u['id']])) fail('Order not found', 404);
    respond(['order' => order_detail($id)]);
}

/* ================= REVIEWS ================= */
function review_create(): void
{
    $u = auth(['customer']);
    $b = body();
    need($b, ['product_id', 'rating']);
    $rating = (int) $b['rating'];
    if ($rating < 1 || $rating > 5) fail('Rating must be between 1 and 5', 422);
    $bought = val("SELECT 1 FROM order_items oi JOIN seller_orders so ON so.id=oi.seller_order_id JOIN orders o ON o.id=so.order_id
        WHERE o.customer_id=? AND oi.product_id=? AND so.status='delivered' LIMIT 1", [$u['id'], (int) $b['product_id']]);
    if (!$bought) fail('You can review a product once your order has been delivered', 403);
    if (val('SELECT 1 FROM reviews WHERE customer_id=? AND product_id=?', [$u['id'], (int) $b['product_id']])) fail('You already reviewed this product', 409);
    insert('INSERT INTO reviews (product_id,customer_id,rating,comment) VALUES (?,?,?,?)',
        [(int) $b['product_id'], $u['id'], $rating, clean($b['comment'] ?? null)]);
    respond(['ok' => true], 201);
}

/* ================= WISHLIST ================= */
function wishlist_list(): void
{
    $u = auth(['customer']);
    $items = rows(PRODUCT_SELECT . " JOIN wishlists w ON w.product_id=p.id WHERE w.customer_id=? ORDER BY w.created_at DESC", [$u['id']]);
    respond(['products' => array_map('shape_product', $items)]);
}
function wishlist_add(int $pid): void
{
    $u = auth(['customer']);
    if (!val('SELECT id FROM products WHERE id=?', [$pid])) fail('Product not found', 404);
    q('INSERT IGNORE INTO wishlists (customer_id,product_id) VALUES (?,?)', [$u['id'], $pid]);
    respond(['ok' => true], 201);
}
function wishlist_remove(int $pid): void
{
    $u = auth(['customer']);
    q('DELETE FROM wishlists WHERE customer_id=? AND product_id=?', [$u['id'], $pid]);
    respond(['ok' => true]);
}

/* ================= NOTIFICATIONS (all roles) ================= */
function notifications_list(): void
{
    $u = auth();
    respond([
        'notifications' => rows('SELECT id,type,message,link,is_read,created_at FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 50', [$u['id']]),
        'unread' => (int) val('SELECT COUNT(*) FROM notifications WHERE user_id=? AND is_read=0', [$u['id']]),
    ]);
}
function notifications_read(): void
{
    $u = auth();
    q('UPDATE notifications SET is_read=1 WHERE user_id=?', [$u['id']]);
    respond(['ok' => true]);
}
