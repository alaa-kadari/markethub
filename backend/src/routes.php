<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/catalog.php';
require_once __DIR__ . '/shop.php';
require_once __DIR__ . '/seller.php';
require_once __DIR__ . '/admin.php';

// ---- public ----
route('GET', '/health', fn() => respond(['status' => 'ok']));
route('POST', '/auth/register', 'auth_register');
route('POST', '/auth/login', 'auth_login');
route('GET', '/auth/me', 'auth_me');
route('PUT', '/auth/me', 'auth_update_profile');
route('GET', '/categories', 'categories_list');
route('GET', '/products', 'products_list');
route('GET', '/products/compare', 'products_compare');
route('GET', '/products/(\d+)', 'product_show');
route('POST', '/products/(\d+)/report', 'product_report');
route('GET', '/stores/(\d+)', 'store_show');

// ---- customer ----
route('GET', '/cart', 'cart_show');
route('POST', '/cart', 'cart_add');
route('DELETE', '/cart', 'cart_clear');
route('PUT', '/cart/items/(\d+)', 'cart_update');
route('DELETE', '/cart/items/(\d+)', 'cart_remove');
route('POST', '/promo/check', 'promo_check');
route('POST', '/checkout', 'checkout');
route('GET', '/orders', 'orders_list');
route('GET', '/orders/(\d+)', 'order_show');
route('POST', '/reviews', 'review_create');
route('GET', '/wishlist', 'wishlist_list');
route('POST', '/wishlist/(\d+)', 'wishlist_add');
route('DELETE', '/wishlist/(\d+)', 'wishlist_remove');
route('GET', '/notifications', 'notifications_list');
route('POST', '/notifications/read', 'notifications_read');

// ---- seller ----
route('GET', '/seller/store', 'seller_store_show');
route('PUT', '/seller/store', 'seller_store_update');
route('GET', '/seller/products', 'seller_products_list');
route('POST', '/seller/products', 'seller_product_create');
route('PUT', '/seller/products/(\d+)', 'seller_product_update');
route('DELETE', '/seller/products/(\d+)', 'seller_product_archive');
route('GET', '/seller/inventory', 'seller_inventory');
route('PUT', '/seller/inventory/(\d+)', 'seller_stock_update');
route('GET', '/seller/orders', 'seller_orders_list');
route('PUT', '/seller/orders/(\d+)/status', 'seller_order_status');
route('GET', '/seller/promotions', 'seller_promos_list');
route('POST', '/seller/promotions', 'seller_promo_create');
route('PUT', '/seller/promotions/(\d+)/toggle', 'seller_promo_toggle');
route('DELETE', '/seller/promotions/(\d+)', 'seller_promo_delete');
route('GET', '/seller/analytics', 'seller_analytics');

// ---- admin ----
route('GET', '/admin/stats', 'admin_stats');
route('GET', '/admin/stores', 'admin_stores');
route('PUT', '/admin/stores/(\d+)', 'admin_store_update');
route('GET', '/admin/users', 'admin_users');
route('PUT', '/admin/users/(\d+)', 'admin_user_update');
route('POST', '/admin/categories', fn() => admin_category_save());
route('PUT', '/admin/categories/(\d+)', 'admin_category_save');
route('DELETE', '/admin/categories/(\d+)', 'admin_category_delete');
route('GET', '/admin/products', 'admin_products');
route('PUT', '/admin/products/(\d+)/status', 'admin_product_status');
route('GET', '/admin/reports', 'admin_reports');
route('PUT', '/admin/reports/(\d+)/resolve', 'admin_report_resolve');
route('GET', '/admin/orders', 'admin_orders');
route('GET', '/admin/settings', 'admin_settings_show');
route('PUT', '/admin/settings', 'admin_settings_update');
