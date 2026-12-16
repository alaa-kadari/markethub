<?php
declare(strict_types=1);
/**
 * One-command database setup:
 *   php setup.php          create tables (if missing) and load demo data (only if empty)
 *   php setup.php --fresh  DROP the database first, then recreate everything
 */
require_once __DIR__ . '/src/core.php';
require_once __DIR__ . '/src/auth.php';

$fresh = in_array('--fresh', $argv ?? [], true);
$name = env('DB_NAME', 'markethub');

$pdo = new PDO(sprintf('mysql:host=%s;port=%s;charset=utf8mb4', env('DB_HOST', '127.0.0.1'), env('DB_PORT', '3306')),
    env('DB_USER', 'root'), env('DB_PASS', ''), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

if ($fresh) { $pdo->exec("DROP DATABASE IF EXISTS `$name`"); echo "Dropped database $name\n"; }

$sql = file_get_contents(__DIR__ . '/../database/schema.sql');
$sql = str_replace(['markethub'], [$name], $sql);
foreach (array_filter(array_map('trim', preg_split('/;\s*\n/', $sql))) as $stmt) {
    if ($stmt !== '') $pdo->exec($stmt);
}
echo "Schema ready.\n";

if ((int) val('SELECT COUNT(*) FROM users') > 0) { echo "Database already has data - skipping demo data. (Use --fresh to reset.)\n"; exit(0); }

/* ---------------- demo data ---------------- */
$pw = fn(string $p) => password_hash($p, PASSWORD_DEFAULT);
// Real product photos from Unsplash (free licence) - see README for credits
$photos = [
  'laptop14'  => 'photo-1611258623154-c01feea09b1b', 'laptop15' => 'photo-1509966756634-9c23dd6e6815',
  'phone'     => 'photo-1597740985671-2a8a3b80502e', 'earbuds'  => 'photo-1603898037341-52a9292eddd1',
  'powerbank' => 'photo-1604160687800-f7799a525a33', 'sneakers' => 'photo-1560769629-975ec94e6a86',
  'loafers'   => 'photo-1517137931843-463a3930961c', 'hoodie'   => 'photo-1576188973526-0e5d7047b0cf',
  'tote'      => 'photo-1561715276-a2d087060f1d',    'yogamat'  => 'photo-1763004871583-4183d64096b1',
  'dumbbells' => 'photo-1589579234096-25cb6b83e021', 'football' => 'photo-1505391610862-c63dde65ae97',
  'desklamp'  => 'photo-1523380262778-076eb862d38f', 'blanket'  => 'photo-1531877025030-f7696a50770f',
  'coffee'    => 'photo-1521118644733-b6e391688cb9', 'books'    => 'photo-1630852722952-5a87d3ca2d95',
  'cookbook'  => 'photo-1542010589005-d1eacc3918f2', 'journal'  => 'photo-1688158307264-c949b2d68ffe',
];
$img = fn(string $key) => 'https://images.unsplash.com/' . $photos[$key] . '?auto=format&fit=crop&w=800&h=600&q=80';

$admin = insert("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'admin')", ['Admin', 'admin@markethub.test', $pw('Admin123!')]);
$cust  = insert("INSERT INTO users (name,email,password_hash,role,phone) VALUES (?,?,?,'customer',?)", ['Chidi Okafor', 'customer@markethub.test', $pw('Customer123!'), '08012345678']);
$sellers = [];
foreach ([
    ['Amara Tech', 'seller1@markethub.test', 'TechNest', 'Laptops, phones and accessories from trusted brands.'],
    ['Bola Fashion', 'seller2@markethub.test', 'Urban Threads', 'Everyday footwear and clothing.'],
    ['Chioma Home', 'seller3@markethub.test', 'Home & Glow', 'Lighting and homeware that brightens any room.'],
    ['Dayo Reads', 'seller4@markethub.test', 'Page & Pen', 'Books, journals and stationery for curious minds.'],
] as [$n, $e, $store, $desc]) {
    $uid = insert("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'seller')", [$n, $e, $pw('Seller123!')]);
    $sellers[] = insert("INSERT INTO stores (seller_id,name,description,status) VALUES (?,?,?,'approved')", [$uid, $store, $desc]);
}
// a seller waiting for approval, to demo the admin flow
$pend = insert("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'seller')", ['Tola Beauty', 'pending@markethub.test', $pw('Seller123!')]);
insert("INSERT INTO stores (seller_id,name,description,status) VALUES (?,?,?,'pending')", [$pend, 'Glow Naturals', 'Natural skincare and body care.']);

$cats = [];
foreach (['Electronics', 'Fashion', 'Home & Living', 'Sports', 'Books'] as $c)
    $cats[$c] = insert('INSERT INTO categories (name,slug) VALUES (?,?)', [$c, slugify($c)]);

$products = [
  // [store index, category, name, description, price, compare-at, photo key, specs, stock]
  [0, 'Electronics', 'UltraBook 14 Laptop', 'Lightweight 14-inch laptop built for work and study.', 749.00, 899.00, 'laptop14', ['CPU' => 'Intel Core i5', 'RAM' => '16 GB', 'Storage' => '512 GB SSD', 'Screen' => '14" FHD', 'Battery' => '10 hours'], 12],
  [0, 'Electronics', 'ProBook 15 Developer Laptop', 'Powerful 15-inch laptop for developers and creators.', 1099.00, null, 'laptop15', ['CPU' => 'Intel Core i7', 'RAM' => '32 GB', 'Storage' => '1 TB SSD', 'Screen' => '15.6" QHD', 'Battery' => '8 hours'], 6],
  [0, 'Electronics', 'Nova X Smartphone', '6.5-inch AMOLED smartphone with a 50MP camera.', 399.00, 449.00, 'phone', ['RAM' => '8 GB', 'Storage' => '128 GB', 'Screen' => '6.5" AMOLED', 'Battery' => '5000 mAh'], 25],
  [0, 'Electronics', 'AirPulse Wireless Earbuds', 'Noise-cancelling earbuds with a 28-hour charging case.', 59.00, null, 'earbuds', ['Battery' => '28 hours', 'Connectivity' => 'Bluetooth 5.3', 'Water resistance' => 'IPX4'], 3],
  [0, 'Electronics', 'ChargeMax 20,000mAh Power Bank', 'Fast-charging power bank with dual USB-C.', 35.00, null, 'powerbank', ['Capacity' => '20,000 mAh', 'Ports' => '2x USB-C, 1x USB-A', 'Output' => '45W'], 40],

  [1, 'Fashion', 'StrideRun Sneakers', 'Breathable running shoes with a cushioned sole.', 69.00, 85.00, 'sneakers', ['Material' => 'Mesh', 'Sole' => 'EVA foam', 'Sizes' => '40-46'], 30],
  [1, 'Fashion', 'Classic Leather Loafers', 'Handcrafted brown leather shoes for smart occasions.', 95.00, null, 'loafers', ['Material' => 'Genuine leather', 'Sole' => 'Rubber', 'Sizes' => '40-46'], 14],
  [1, 'Fashion', 'Gray Pullover Hoodie', 'Soft cotton-blend pullover hoodie for everyday wear.', 39.00, null, 'hoodie', ['Material' => 'Cotton blend', 'Fit' => 'Regular', 'Sizes' => 'S-XXL'], 50],
  [1, 'Fashion', 'Everyday Tote Bag', 'Roomy tote bag with sturdy handles for work or the market.', 22.00, null, 'tote', ['Material' => 'Canvas', 'Capacity' => '15 L', 'Closure' => 'Open top'], 35],

  [1, 'Sports', 'FlexGrip Yoga Mat', 'Non-slip 6mm yoga mat that rolls up for easy carrying.', 24.00, null, 'yogamat', ['Thickness' => '6 mm', 'Material' => 'TPE', 'Length' => '183 cm'], 4],
  [1, 'Sports', 'IronCore Dumbbell', 'Cast iron dumbbell with a rubber-coated grip.', 28.00, null, 'dumbbells', ['Weight' => '10 kg', 'Material' => 'Rubber-coated iron', 'Grip' => 'Knurled handle'], 22],
  [1, 'Sports', 'ProMatch Football', 'Size 5 match ball with a durable stitched surface.', 26.00, 32.00, 'football', ['Size' => '5', 'Material' => 'Synthetic leather', 'Use' => 'Grass and turf'], 28],

  [2, 'Home & Living', 'Aurora Desk Lamp', 'Adjustable desk lamp with warm, focused light.', 29.00, 39.00, 'desklamp', ['Light' => 'LED, 3 colour modes', 'Power' => '9W', 'Extras' => 'USB charging port'], 20],
  [2, 'Home & Living', 'Cozy Throw Blanket', 'Ultra-soft fringed throw for sofa or bed.', 32.00, null, 'blanket', ['Material' => 'Soft knit', 'Size' => '150 x 200 cm', 'Care' => 'Machine washable'], 18],
  [2, 'Home & Living', 'Pour-Over Coffee Set', 'Glass pour-over dripper set for a perfect slow brew.', 45.00, null, 'coffee', ['Material' => 'Heat-resistant glass', 'Capacity' => '600 ml', 'Pieces' => '4'], 9],

  [3, 'Books', 'Classic Paperback Collection (5 books)', 'A hand-picked stack of five timeless paperbacks.', 34.00, 42.00, 'books', ['Format' => 'Paperback', 'Books' => '5', 'Language' => 'English'], 16],
  [3, 'Books', 'Everyday Kitchen Cookbook', 'Simple, seasonal recipes for busy home cooks.', 21.00, null, 'cookbook', ['Format' => 'Hardcover', 'Recipes' => '120', 'Language' => 'English'], 24],
  [3, 'Books', 'Leather-Bound Journal', 'Refillable leather notebook with 200 cream pages.', 18.00, null, 'journal', ['Cover' => 'Genuine leather', 'Pages' => '200, ruled', 'Size' => 'A5'], 30],
];$pid = [];
foreach ($products as [$si, $cat, $name, $desc, $price, $cmp, $seed, $specs, $stock]) {
    $id = insert("INSERT INTO products (store_id,category_id,name,description,price,compare_at_price,image_url,specs,status) VALUES (?,?,?,?,?,?,?,?, 'published')",
        [$sellers[$si], $cats[$cat], $name, $desc, $price, $cmp, $img($seed), json_encode($specs)]);
    q('INSERT INTO inventory (product_id,quantity,low_stock_threshold) VALUES (?,?,5)', [$id, $stock]);
    $pid[$name] = $id;
}

insert('INSERT INTO promotions (store_id,code,discount_percent,active) VALUES (?,?,?,1)', [$sellers[0], 'TECH10', 10]);
insert('INSERT INTO promotions (store_id,code,discount_percent,active) VALUES (?,?,?,1)', [$sellers[2], 'GLOW15', 15]);

// A delivered historical order so reviews, analytics and tracking have data
$rate = 10.0;
$orderId = insert("INSERT INTO orders (customer_id,subtotal,discount_total,total,status,shipping_name,shipping_address,shipping_phone,created_at)
    VALUES (?,?,?,?,'delivered',?,?,?, DATE_SUB(NOW(), INTERVAL 6 DAY))", [$cust, 818.00, 0, 818.00, 'Chidi Okafor', '12 Allen Avenue, Ikeja, Lagos', '08012345678']);
insert("INSERT INTO payments (order_id,amount,method,status,reference) VALUES (?,?,'card','paid',?)", [$orderId, 818.00, 'SIM-DEMO000001']);
foreach ([[0, 'UltraBook 14 Laptop', 1], [1, 'StrideRun Sneakers', 1]] as [$si, $pn, $qty]) {
    $price = (float) val('SELECT price FROM products WHERE id=?', [$pid[$pn]]);
    $so = insert("INSERT INTO seller_orders (order_id,store_id,subtotal,total,commission_amount,status,created_at) VALUES (?,?,?,?,?,'delivered', DATE_SUB(NOW(), INTERVAL 6 DAY))",
        [$orderId, $sellers[$si], $price * $qty, $price * $qty, round($price * $qty * $rate / 100, 2)]);
    insert('INSERT INTO order_items (seller_order_id,product_id,product_name,image_url,unit_price,quantity) VALUES (?,?,?,?,?,?)', [$so, $pid[$pn], $pn, val('SELECT image_url FROM products WHERE id=?', [$pid[$pn]]), $price, $qty]);
    insert('INSERT INTO commissions (seller_order_id,store_id,rate,amount) VALUES (?,?,?,?)', [$so, $sellers[$si], $rate, round($price * $qty * $rate / 100, 2)]);
    foreach (['pending' => 'Order placed', 'confirmed' => 'Seller confirmed the order', 'shipped' => 'Handed to courier', 'delivered' => 'Delivered'] as $st => $note)
        q('INSERT INTO order_status_history (seller_order_id,status,note) VALUES (?,?,?)', [$so, $st, $note]);
    q('UPDATE inventory SET quantity=quantity-? WHERE product_id=?', [$qty, $pid[$pn]]);
}
insert('INSERT INTO reviews (product_id,customer_id,rating,comment) VALUES (?,?,?,?)', [$pid['UltraBook 14 Laptop'], $cust, 5, 'Fast, light and the battery lasts all day.']);
insert('INSERT INTO reviews (product_id,customer_id,rating,comment) VALUES (?,?,?,?)', [$pid['StrideRun Sneakers'], $cust, 4, 'Comfortable from day one. Runs slightly small.']);

echo "Demo data loaded.\n\nLogins:\n";
echo "  admin     admin@markethub.test     Admin123!\n";
echo "  seller    seller1@markethub.test   Seller123!   (also seller2, seller3, seller4, pending@)\n";
echo "  customer  customer@markethub.test  Customer123!\n";
