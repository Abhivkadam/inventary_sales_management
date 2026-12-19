"""
Bridge between the Node/Express backend and the original Python logic.

database.py (project root) is used exactly as it was written for the Tkinter app.
Express starts this script, sends ONE JSON command on stdin and reads ONE JSON
reply from stdout:

    in : {"action": "add_product", "args": {...}}
    out: {"ok": true, "data": ...}
         {"ok": false, "error": "message", "kind": "validation" | "not_found" | "server"}

The form validation below is a direct port of InventoryApp.validate_form() from app.py.
"""
import json
import sys
from pathlib import Path

# Make the project root (where database.py lives) importable.
ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))

import database as db  # noqa: E402  (unchanged original module)


def rows(result):
    return [dict(r) for r in result]


def validate_product(a):
    """Same rules as validate_form() in app.py."""
    name = str(a.get("name", "")).strip()
    category = str(a.get("category", "")).strip()
    if not name:
        raise ValueError("Product name is required.")
    try:
        price = float(str(a.get("price", "")))
        quantity = int(str(a.get("quantity", "")))
        threshold = int(str(a.get("low_stock_threshold", "")))
    except ValueError:
        raise ValueError("Price must be numeric; quantity and low-stock limit must be whole numbers.")
    if price < 0 or quantity < 0 or threshold < 0:
        raise ValueError("Values cannot be negative.")
    return name, category, price, quantity, threshold


def to_int(value, label):
    try:
        return int(str(value))
    except ValueError:
        raise ValueError(f"{label} must be a whole number.")


def action_list_products(a):
    return rows(db.get_products(str(a.get("search", ""))))


def action_add_product(a):
    db.add_product(*validate_product(a))
    return {"message": "Product added."}


def action_update_product(a):
    product_id = to_int(a.get("product_id"), "Product id")
    db.update_product(product_id, *validate_product(a))
    return {"message": "Product updated."}


def action_delete_product(a):
    db.delete_product(to_int(a.get("product_id"), "Product id"))
    return {"message": "Product deleted."}


def action_record_sale(a):
    product_id = to_int(a.get("product_id"), "Product")
    quantity = to_int(a.get("quantity"), "Quantity")
    name, total = db.record_sale(product_id, quantity)
    return {"product_name": name, "quantity": quantity, "total": total}


def action_list_sales(_a):
    return rows(db.get_sales())


def action_stats(_a):
    products, stock_units, low_stock, revenue = db.get_dashboard_stats()
    return {
        "products": products,
        "stock_units": stock_units,
        "low_stock": low_stock,
        "revenue": revenue,
    }


def action_low_stock(_a):
    return rows(db.get_low_stock_products())


ACTIONS = {
    "list_products": action_list_products,
    "add_product": action_add_product,
    "update_product": action_update_product,
    "delete_product": action_delete_product,
    "record_sale": action_record_sale,
    "list_sales": action_list_sales,
    "stats": action_stats,
    "low_stock": action_low_stock,
}


def main():
    try:
        command = json.loads(sys.stdin.read() or "{}")
        action = ACTIONS.get(command.get("action"))
        if action is None:
            raise KeyError(f"Unknown action: {command.get('action')}")
        db.initialize_database()
        data = action(command.get("args") or {})
        print(json.dumps({"ok": True, "data": data}))
    except ValueError as error:
        message = str(error)
        kind = "not_found" if message == "Product not found." else "validation"
        print(json.dumps({"ok": False, "error": message, "kind": kind}))
    except Exception as error:  # unexpected (e.g. sqlite errors)
        print(json.dumps({"ok": False, "error": f"{type(error).__name__}: {error}", "kind": "server"}))


if __name__ == "__main__":
    main()
