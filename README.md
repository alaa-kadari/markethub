<div align="center">

# 🛍️ MarketHub

**One marketplace. Many independent stores.**
A full-stack multi-vendor e-commerce platform — customers shop across sellers in a single cart, sellers run their own dashboards, and admins oversee the whole marketplace.

![React](https://img.shields.io/badge/React-18-149eca?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.1+-777bb3?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479a1?logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

</div>

![MarketHub seller dashboard in dark mode](docs/screenshots/seller-dashboard-dark.png)

## ✨ Highlights

- **One cart, multiple seller orders** — a single checkout is validated, stock-checked and split into one order per seller inside a single database transaction (row-level locking prevents overselling).
- **Three role-based experiences** — customer, seller and administrator, with permissions enforced on the server.
- **Seller Intelligence** — revenue trend, best sellers, low-stock alerts and a performance score.
- **Product comparison** — compare up to four products side by side (price, rating, availability, specifications).
- **Order tracking** — per-seller status timeline with in-app notifications.
- **Modern UI** — violet → fuchsia → coral design system, animated hero with floating product cards, glass surfaces, skeleton loaders and a persistent **light / dark mode** toggle.
- **Marketplace administration** — seller approval, per-seller commission rates, category management, listing moderation and reports.

## 📸 Screenshots

| Login | Seller dashboard (light) |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Seller dashboard](docs/screenshots/seller-dashboard.png) |

| Checkout (one payment, many sellers) | Order tracking |
|---|---|
| ![Checkout](docs/screenshots/checkout.png) | ![Order tracking](docs/screenshots/order-tracking.png) |

| Seller orders | Admin overview |
|---|---|
| ![Seller orders](docs/screenshots/seller-orders.png) | ![Admin overview](docs/screenshots/admin-overview.png) |

<!-- TIP: add your own home / shop / product / compare screenshots (with the real photos) to docs/screenshots and link them here -->

## 👥 User roles

| Customer | Seller | Administrator |
|---|---|---|
| Browse, search, filter, sort | Storefront profile | Approve / suspend sellers |
| Compare products | Product catalogue (create, edit, publish, archive) | Default and per-seller commission |
| Wishlist & one shared cart | Inventory with low-stock alerts | Manage users & categories |
| Promo codes & checkout | Process orders (confirm → ship → deliver / cancel) | Moderate listings & reports |
| Track orders per seller | Promotions & analytics | Marketplace-wide metrics & orders |
| Review delivered purchases | Performance score | |

## 🏗️ Architecture

```
React + Vite + Tailwind 4  ──HTTP/JSON──▶  PHP REST API  ──PDO──▶  MySQL
 (customer · seller · admin UI)         (JWT auth, validation,     (users, stores, products,
                                          business logic)           orders, seller_orders, …)
```

```
markethub/
├── database/schema.sql     MySQL schema
├── backend/                PHP 8 REST API (no framework, no Composer)
│   ├── public/index.php    front controller
│   ├── src/                core · auth · catalog · shop · seller · admin · routes
│   └── setup.php           creates the database + demo data
├── frontend/               React app (Vite, Tailwind 4, Axios, Recharts)
└── docs/screenshots/
```

### How checkout works
1. Validate every cart line (product published, store approved).
2. Lock the inventory rows (`SELECT … FOR UPDATE`) and verify stock.
3. Create the parent `orders` row and a simulated `payments` row.
4. Split items by store into `seller_orders` with `order_items`, discounts, and commission records.
5. Decrement stock, notify sellers (including low-stock alerts), clear the cart — all in **one transaction**; any failure rolls everything back.

## 🚀 Getting started

**Requirements:** PHP 8.1+ with `pdo_mysql`, MySQL 8 / MariaDB 10.4+, Node.js 18+ (XAMPP or Laragon include PHP + MySQL).

```bash
git clone https://github.com/<your-username>/markethub.git
cd markethub
```

**1. Backend**
```bash
cd backend
cp .env.example .env          # Windows: copy .env.example .env  (edit DB_USER / DB_PASS if needed)
php setup.php                 # creates the "markethub" database, tables and demo data
php -S localhost:8000 -t public public/index.php
```
> Windows without PHP on your PATH? Use the full path, e.g. `& "C:\xampp\php\php.exe" setup.php`.

**2. Frontend** (second terminal)
```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173  (proxies /api → :8000)
```

**3. Demo accounts**

| Role | Email | Password |
|---|---|---|
| Admin | `admin@markethub.test` | `Admin123!` |
| Seller | `seller1@markethub.test` | `Seller123!` |
| Seller (awaiting approval) | `pending@markethub.test` | `Seller123!` |
| Customer | `customer@markethub.test` | `Customer123!` |

Reset the database at any time with `php setup.php --fresh`.

**Try this flow:** as the customer, add products from different stores and check out with code `GLOW15` → open the order to see it split per seller → log in as `seller1` and move its order through confirm → ship → deliver → back as the customer, review the delivered product → as admin, approve `pending@markethub.test`.

## 🔌 API overview

All routes are prefixed with `/api`. Protected routes expect `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Catalogue | `GET /categories`, `/products`, `/products/{id}`, `/products/compare?ids=1,2`, `/stores/{id}` |
| Customer | `/cart`, `/promo/check`, `/checkout`, `/orders`, `/reviews`, `/wishlist`, `/notifications` |
| Seller | `/seller/store`, `/seller/products`, `/seller/inventory`, `/seller/orders`, `/seller/promotions`, `/seller/analytics` |
| Admin | `/admin/stats`, `/admin/stores`, `/admin/users`, `/admin/categories`, `/admin/products`, `/admin/reports`, `/admin/orders`, `/admin/settings` |

## ⚙️ Configuration

`backend/.env`

| Variable | Purpose | Default |
|---|---|---|
| `DB_HOST` `DB_PORT` `DB_NAME` `DB_USER` `DB_PASS` | MySQL connection | `127.0.0.1` `3306` `markethub` `root` *(empty)* |
| `JWT_SECRET` | Token signing key — **change in production** | `change-me-in-production` |
| `CORS_ORIGIN` | Allowed frontend origin | `*` |
| `APP_DEBUG` | Show error details | `false` |

For production: `npm run build`, serve `frontend/dist`, point your web server at `backend/public` (an `.htaccess` is included), and set `VITE_API_URL` if the API lives on another domain.

## 🧭 Scope & roadmap

This is a portfolio MVP. **Payments are simulated** (no real charges) and product images are URLs rather than uploads. Natural next steps:

- [ ] Real payment gateway (Paystack / Stripe)
- [ ] Image upload for products and stores
- [ ] Password reset & email verification
- [ ] Automated tests for the checkout and order-status rules
- [ ] Seller payouts based on commission records

## 📷 Photo credits

Demo product photos are from [Unsplash](https://unsplash.com) and used under the [Unsplash License](https://unsplash.com/license).

| Product | Photographer |
|---|---|
| UltraBook 14 Laptop | Pragyan Goswami |
| ProBook 15 Developer Laptop | AltumCode |
| Nova X Smartphone | Walling |
| AirPulse Wireless Earbuds | Miguel Tomás |
| ChargeMax Power Bank | Martin Sanchez |
| StrideRun Sneakers | Irene Kredenets |
| Classic Leather Loafers | Erik-Jan Leusink |
| Gray Pullover Hoodie | Tamas Pap |
| Everyday Tote Bag | Lucrezia Carnelos |
| FlexGrip Yoga Mat | Tuaans |
| IronCore Dumbbell | Nathan Dumlao |
| ProMatch Football | Andy Hall |
| Aurora Desk Lamp | Beth Stevenson |
| Cozy Throw Blanket | DESIGNECOLOGIST |
| Pour-Over Coffee Set | Goran Ivos |
| Classic Paperback Collection | Karl Solano |
| Everyday Kitchen Cookbook | S O C I A L . C U T |
| Leather-Bound Journal | Amr Taha™ |

## 📄 License

[MIT](LICENSE)
