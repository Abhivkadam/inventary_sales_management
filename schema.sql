
-- Inventory & Sales Management System schema (SQLite)
CREATE TABLE IF NOT EXISTS products (
    product_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT '',
    price REAL NOT NULL CHECK(price >= 0),
    quantity INTEGER NOT NULL DEFAULT 0 CHECK(quantity >= 0),
    low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK(low_stock_threshold >= 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales (
    sale_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    unit_price REAL NOT NULL CHECK(unit_price >= 0),
    total REAL NOT NULL CHECK(total >= 0),
    sale_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(product_id) REFERENCES products(product_id)
);

-- Example queries:
-- 1. Current inventory
SELECT * FROM products ORDER BY name;

-- 2. Low-stock products
SELECT * FROM products WHERE quantity <= low_stock_threshold;

-- 3. Total revenue
SELECT SUM(total) AS total_revenue FROM sales;

-- 4. Product-wise sales
SELECT product_name, SUM(quantity) AS units_sold, SUM(total) AS revenue
FROM sales GROUP BY product_name ORDER BY revenue DESC;

-- 5. Daily sales
SELECT DATE(sale_date) AS sale_day, SUM(total) AS daily_revenue
FROM sales GROUP BY DATE(sale_date) ORDER BY sale_day DESC;
