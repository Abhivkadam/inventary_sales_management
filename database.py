import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).with_name("inventory.db")

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

def initialize_database():
    with get_connection() as conn:
        conn.executescript("""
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
        """)
        conn.commit()

def get_products(search=""):
    with get_connection() as conn:
        if search.strip():
            term = f"%{search.strip()}%"
            return conn.execute(
                "SELECT * FROM products WHERE name LIKE ? OR category LIKE ? ORDER BY name",
                (term, term)
            ).fetchall()
        return conn.execute("SELECT * FROM products ORDER BY name").fetchall()

def add_product(name, category, price, quantity, threshold):
    with get_connection() as conn:
        conn.execute(
            """INSERT INTO products(name, category, price, quantity, low_stock_threshold)
               VALUES (?, ?, ?, ?, ?)""",
            (name, category, price, quantity, threshold)
        )

def update_product(product_id, name, category, price, quantity, threshold):
    with get_connection() as conn:
        conn.execute(
            """UPDATE products SET name=?, category=?, price=?, quantity=?,
               low_stock_threshold=? WHERE product_id=?""",
            (name, category, price, quantity, threshold, product_id)
        )

def delete_product(product_id):
    with get_connection() as conn:
        # Keep sale history intact: block deleting products that have sales.
        count = conn.execute("SELECT COUNT(*) FROM sales WHERE product_id=?", (product_id,)).fetchone()[0]
        if count:
            raise ValueError("This product has sales history and cannot be deleted.")
        conn.execute("DELETE FROM products WHERE product_id=?", (product_id,))

def record_sale(product_id, quantity):
    with get_connection() as conn:
        product = conn.execute("SELECT * FROM products WHERE product_id=?", (product_id,)).fetchone()
        if product is None:
            raise ValueError("Product not found.")
        if quantity <= 0:
            raise ValueError("Quantity must be greater than zero.")
        if product["quantity"] < quantity:
            raise ValueError(f"Not enough stock. Available: {product['quantity']}")
        total = product["price"] * quantity
        conn.execute("UPDATE products SET quantity=quantity-? WHERE product_id=?", (quantity, product_id))
        conn.execute(
            """INSERT INTO sales(product_id, product_name, quantity, unit_price, total)
               VALUES (?, ?, ?, ?, ?)""",
            (product_id, product["name"], quantity, product["price"], total)
        )
        return product["name"], total

def get_sales():
    with get_connection() as conn:
        return conn.execute("SELECT * FROM sales ORDER BY sale_date DESC, sale_id DESC").fetchall()

def get_dashboard_stats():
    with get_connection() as conn:
        products = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        stock_units = conn.execute("SELECT COALESCE(SUM(quantity),0) FROM products").fetchone()[0]
        low_stock = conn.execute(
            "SELECT COUNT(*) FROM products WHERE quantity <= low_stock_threshold"
        ).fetchone()[0]
        revenue = conn.execute("SELECT COALESCE(SUM(total),0) FROM sales").fetchone()[0]
        return products, stock_units, low_stock, revenue

def get_low_stock_products():
    with get_connection() as conn:
        return conn.execute(
            "SELECT * FROM products WHERE quantity <= low_stock_threshold ORDER BY quantity ASC"
        ).fetchall()
