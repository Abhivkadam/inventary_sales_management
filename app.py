import tkinter as tk
from tkinter import ttk, messagebox, filedialog
import csv
from datetime import datetime

import database as db

class InventoryApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Inventory & Sales Management System")
        self.root.geometry("1120x720")
        self.root.minsize(950, 620)
        self.selected_product_id = None

        self.setup_style()
        db.initialize_database()
        self.build_ui()
        self.refresh_all()

    def setup_style(self):
        style = ttk.Style()
        try:
            style.theme_use("clam")
        except tk.TclError:
            pass
        style.configure("Treeview", rowheight=27, font=("Segoe UI", 10))
        style.configure("Treeview.Heading", font=("Segoe UI", 10, "bold"))
        style.configure("TButton", padding=6)
        style.configure("Title.TLabel", font=("Segoe UI", 18, "bold"))
        style.configure("Stat.TLabel", font=("Segoe UI", 12, "bold"))

    def build_ui(self):
        header = ttk.Frame(self.root, padding=(14, 12))
        header.pack(fill="x")
        ttk.Label(header, text="Inventory & Sales Management System", style="Title.TLabel").pack(side="left")
        ttk.Button(header, text="Refresh", command=self.refresh_all).pack(side="right")

        self.stats_frame = ttk.Frame(self.root, padding=(14, 0, 14, 10))
        self.stats_frame.pack(fill="x")
        self.stat_labels = []
        for label in ["Products", "Units in Stock", "Low Stock Items", "Total Revenue"]:
            card = ttk.LabelFrame(self.stats_frame, text=label, padding=10)
            card.pack(side="left", fill="x", expand=True, padx=4)
            value = ttk.Label(card, text="0", style="Stat.TLabel")
            value.pack()
            self.stat_labels.append(value)

        tabs = ttk.Notebook(self.root)
        tabs.pack(fill="both", expand=True, padx=14, pady=8)

        self.products_tab = ttk.Frame(tabs, padding=10)
        self.sales_tab = ttk.Frame(tabs, padding=10)
        self.lowstock_tab = ttk.Frame(tabs, padding=10)
        tabs.add(self.products_tab, text="Products")
        tabs.add(self.sales_tab, text="Sales")
        tabs.add(self.lowstock_tab, text="Low Stock")

        self.build_products_tab()
        self.build_sales_tab()
        self.build_lowstock_tab()

        footer = ttk.Label(self.root, text="Python + Tkinter + SQLite | Local database file: inventory.db", anchor="center")
        footer.pack(fill="x", pady=(0, 8))

    def build_products_tab(self):
        form = ttk.LabelFrame(self.products_tab, text="Product Details", padding=10)
        form.pack(fill="x", pady=(0, 10))

        self.name_var = tk.StringVar()
        self.category_var = tk.StringVar()
        self.price_var = tk.StringVar()
        self.qty_var = tk.StringVar()
        self.threshold_var = tk.StringVar(value="5")

        fields = [
            ("Product Name", self.name_var),
            ("Category", self.category_var),
            ("Price", self.price_var),
            ("Quantity", self.qty_var),
            ("Low-stock limit", self.threshold_var),
        ]
        for i, (label, var) in enumerate(fields):
            ttk.Label(form, text=label).grid(row=0, column=i, sticky="w", padx=4, pady=3)
            ttk.Entry(form, textvariable=var, width=18).grid(row=1, column=i, padx=4, pady=3, sticky="ew")
            form.columnconfigure(i, weight=1)

        buttons = ttk.Frame(form)
        buttons.grid(row=2, column=0, columnspan=5, sticky="w", pady=6)
        ttk.Button(buttons, text="Add Product", command=self.add_product).pack(side="left", padx=3)
        ttk.Button(buttons, text="Update Selected", command=self.update_product).pack(side="left", padx=3)
        ttk.Button(buttons, text="Delete Selected", command=self.delete_product).pack(side="left", padx=3)
        ttk.Button(buttons, text="Clear Form", command=self.clear_form).pack(side="left", padx=3)

        searchbar = ttk.Frame(self.products_tab)
        searchbar.pack(fill="x", pady=(0, 6))
        ttk.Label(searchbar, text="Search:").pack(side="left")
        self.search_var = tk.StringVar()
        search_entry = ttk.Entry(searchbar, textvariable=self.search_var, width=30)
        search_entry.pack(side="left", padx=5)
        search_entry.bind("<KeyRelease>", lambda _event: self.refresh_products())
        ttk.Button(searchbar, text="Export Sales CSV", command=self.export_sales).pack(side="right")

        columns = ("id", "name", "category", "price", "quantity", "threshold")
        self.products_tree = ttk.Treeview(self.products_tab, columns=columns, show="headings")
        headings = [("id", "ID"), ("name", "Product"), ("category", "Category"),
                    ("price", "Price"), ("quantity", "Stock"), ("threshold", "Low-stock Limit")]
        for col, title in headings:
            self.products_tree.heading(col, text=title)
        self.products_tree.column("id", width=55, anchor="center")
        self.products_tree.column("name", width=230)
        self.products_tree.column("category", width=150)
        self.products_tree.column("price", width=100, anchor="e")
        self.products_tree.column("quantity", width=90, anchor="center")
        self.products_tree.column("threshold", width=120, anchor="center")
        self.products_tree.pack(fill="both", expand=True)
        self.products_tree.bind("<<TreeviewSelect>>", self.on_product_select)

    def build_sales_tab(self):
        sale_form = ttk.LabelFrame(self.sales_tab, text="Record a Sale", padding=10)
        sale_form.pack(fill="x", pady=(0, 10))
        ttk.Label(sale_form, text="Select product:").grid(row=0, column=0, padx=5, sticky="w")
        self.sale_product_var = tk.StringVar()
        self.sale_combo = ttk.Combobox(sale_form, textvariable=self.sale_product_var, state="readonly", width=45)
        self.sale_combo.grid(row=0, column=1, padx=5, sticky="w")
        ttk.Label(sale_form, text="Quantity:").grid(row=0, column=2, padx=5, sticky="w")
        self.sale_qty_var = tk.StringVar(value="1")
        ttk.Entry(sale_form, textvariable=self.sale_qty_var, width=10).grid(row=0, column=3, padx=5)
        ttk.Button(sale_form, text="Complete Sale", command=self.complete_sale).grid(row=0, column=4, padx=8)
        ttk.Label(sale_form, text="Stock is deducted automatically; each sale is saved in the database.").grid(
            row=1, column=0, columnspan=5, sticky="w", padx=5, pady=5
        )

        ttk.Label(self.sales_tab, text="Sales History", font=("Segoe UI", 12, "bold")).pack(anchor="w")
        columns = ("sale_id", "product", "quantity", "unit_price", "total", "date")
        self.sales_tree = ttk.Treeview(self.sales_tab, columns=columns, show="headings")
        for col, title in [("sale_id", "Sale ID"), ("product", "Product"), ("quantity", "Qty"),
                            ("unit_price", "Unit Price"), ("total", "Total"), ("date", "Date")]:
            self.sales_tree.heading(col, text=title)
        self.sales_tree.column("sale_id", width=70, anchor="center")
        self.sales_tree.column("product", width=240)
        self.sales_tree.column("quantity", width=80, anchor="center")
        self.sales_tree.column("unit_price", width=110, anchor="e")
        self.sales_tree.column("total", width=110, anchor="e")
        self.sales_tree.column("date", width=200)
        self.sales_tree.pack(fill="both", expand=True)

    def build_lowstock_tab(self):
        ttk.Label(self.lowstock_tab, text="Products at or below their low-stock limit",
                  font=("Segoe UI", 12, "bold")).pack(anchor="w", pady=(0, 8))
        columns = ("id", "name", "category", "quantity", "threshold")
        self.low_tree = ttk.Treeview(self.lowstock_tab, columns=columns, show="headings")
        for col, title in [("id", "ID"), ("name", "Product"), ("category", "Category"),
                            ("quantity", "Current Stock"), ("threshold", "Alert Limit")]:
            self.low_tree.heading(col, text=title)
        self.low_tree.column("id", width=60, anchor="center")
        self.low_tree.column("name", width=250)
        self.low_tree.column("category", width=160)
        self.low_tree.column("quantity", width=120, anchor="center")
        self.low_tree.column("threshold", width=120, anchor="center")
        self.low_tree.pack(fill="both", expand=True)

    def validate_form(self):
        name = self.name_var.get().strip()
        category = self.category_var.get().strip()
        if not name:
            raise ValueError("Product name is required.")
        try:
            price = float(self.price_var.get())
            quantity = int(self.qty_var.get())
            threshold = int(self.threshold_var.get())
        except ValueError:
            raise ValueError("Price must be numeric; quantity and low-stock limit must be whole numbers.")
        if price < 0 or quantity < 0 or threshold < 0:
            raise ValueError("Values cannot be negative.")
        return name, category, price, quantity, threshold

    def add_product(self):
        try:
            values = self.validate_form()
            db.add_product(*values)
            messagebox.showinfo("Success", "Product added.")
            self.clear_form()
            self.refresh_all()
        except Exception as error:
            messagebox.showerror("Error", str(error))

    def update_product(self):
        if not self.selected_product_id:
            messagebox.showwarning("Select Product", "Select a product from the table first.")
            return
        try:
            values = self.validate_form()
            db.update_product(self.selected_product_id, *values)
            messagebox.showinfo("Success", "Product updated.")
            self.clear_form()
            self.refresh_all()
        except Exception as error:
            messagebox.showerror("Error", str(error))

    def delete_product(self):
        if not self.selected_product_id:
            messagebox.showwarning("Select Product", "Select a product from the table first.")
            return
        if not messagebox.askyesno("Confirm Delete", "Delete this product?"):
            return
        try:
            db.delete_product(self.selected_product_id)
            messagebox.showinfo("Success", "Product deleted.")
            self.clear_form()
            self.refresh_all()
        except Exception as error:
            messagebox.showerror("Cannot Delete", str(error))

    def clear_form(self):
        self.selected_product_id = None
        self.name_var.set("")
        self.category_var.set("")
        self.price_var.set("")
        self.qty_var.set("")
        self.threshold_var.set("5")
        for item in self.products_tree.selection():
            self.products_tree.selection_remove(item)

    def on_product_select(self, _event=None):
        selection = self.products_tree.selection()
        if not selection:
            return
        row = self.products_tree.item(selection[0], "values")
        self.selected_product_id = int(row[0])
        self.name_var.set(row[1])
        self.category_var.set(row[2])
        self.price_var.set(row[3])
        self.qty_var.set(row[4])
        self.threshold_var.set(row[5])

    def complete_sale(self):
        selected = self.sale_combo.get()
        if not selected:
            messagebox.showwarning("Select Product", "Choose a product.")
            return
        try:
            quantity = int(self.sale_qty_var.get())
            product_id = int(selected.split(" | ", 1)[0])
            name, total = db.record_sale(product_id, quantity)
            messagebox.showinfo("Sale Complete", f"{name}\nQuantity: {quantity}\nTotal: ₹{total:.2f}")
            self.sale_qty_var.set("1")
            self.refresh_all()
        except Exception as error:
            messagebox.showerror("Sale Error", str(error))

    def export_sales(self):
        sales = db.get_sales()
        if not sales:
            messagebox.showinfo("Export", "No sales records to export.")
            return
        path = filedialog.asksaveasfilename(
            defaultextension=".csv",
            filetypes=[("CSV files", "*.csv")],
            initialfile=f"sales_report_{datetime.now():%Y%m%d}.csv"
        )
        if not path:
            return
        try:
            with open(path, "w", newline="", encoding="utf-8-sig") as file:
                writer = csv.writer(file)
                writer.writerow(["Sale ID", "Product", "Quantity", "Unit Price", "Total", "Sale Date"])
                for sale in sales:
                    writer.writerow([sale["sale_id"], sale["product_name"], sale["quantity"],
                                    sale["unit_price"], sale["total"], sale["sale_date"]])
            messagebox.showinfo("Export Complete", f"Sales report saved:\n{path}")
        except Exception as error:
            messagebox.showerror("Export Error", str(error))

    def refresh_products(self):
        for item in self.products_tree.get_children():
            self.products_tree.delete(item)
        for row in db.get_products(self.search_var.get()):
            self.products_tree.insert("", "end", values=(
                row["product_id"], row["name"], row["category"], f'{row["price"]:.2f}',
                row["quantity"], row["low_stock_threshold"]
            ))

    def refresh_sales(self):
        for item in self.sales_tree.get_children():
            self.sales_tree.delete(item)
        for row in db.get_sales():
            self.sales_tree.insert("", "end", values=(
                row["sale_id"], row["product_name"], row["quantity"], f'{row["unit_price"]:.2f}',
                f'{row["total"]:.2f}', row["sale_date"]
            ))

    def refresh_lowstock(self):
        for item in self.low_tree.get_children():
            self.low_tree.delete(item)
        for row in db.get_low_stock_products():
            self.low_tree.insert("", "end", values=(
                row["product_id"], row["name"], row["category"], row["quantity"],
                row["low_stock_threshold"]
            ))

    def refresh_stats(self):
        products, stock_units, low_stock, revenue = db.get_dashboard_stats()
        values = [products, stock_units, low_stock, f"₹{revenue:,.2f}"]
        for label, value in zip(self.stat_labels, values):
            label.config(text=str(value))

    def refresh_sale_combo(self):
        products = db.get_products()
        choices = [f'{p["product_id"]} | {p["name"]} | Stock: {p["quantity"]} | ₹{p["price"]:.2f}'
                   for p in products if p["quantity"] > 0]
        self.sale_combo["values"] = choices
        if self.sale_combo.get() not in choices:
            self.sale_combo.set("")

    def refresh_all(self):
        self.refresh_products()
        self.refresh_sales()
        self.refresh_lowstock()
        self.refresh_stats()
        self.refresh_sale_combo()

if __name__ == "__main__":
    root = tk.Tk()
    app = InventoryApp(root)
    root.mainloop()
