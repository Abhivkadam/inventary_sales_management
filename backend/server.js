const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const { callPython } = require("./pythonBridge");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// ---- Dashboard ---------------------------------------------------------
app.get("/api/stats", wrap(async (_req, res) => res.json(await callPython("stats"))));
app.get("/api/low-stock", wrap(async (_req, res) => res.json(await callPython("low_stock"))));

// ---- Products ----------------------------------------------------------
app.get("/api/products", wrap(async (req, res) => {
  res.json(await callPython("list_products", { search: String(req.query.search || "") }));
}));

app.post("/api/products", wrap(async (req, res) => {
  res.status(201).json(await callPython("add_product", req.body));
}));

app.put("/api/products/:id", wrap(async (req, res) => {
  res.json(await callPython("update_product", { ...req.body, product_id: req.params.id }));
}));

app.delete("/api/products/:id", wrap(async (req, res) => {
  res.json(await callPython("delete_product", { product_id: req.params.id }));
}));

// ---- Sales -------------------------------------------------------------
app.get("/api/sales", wrap(async (_req, res) => res.json(await callPython("list_sales"))));

app.post("/api/sales", wrap(async (req, res) => {
  res.status(201).json(await callPython("record_sale", req.body));
}));

// Same columns / UTF-8 BOM as the original "Export Sales CSV" button.
app.get("/api/sales/export", wrap(async (_req, res) => {
  const sales = await callPython("list_sales");
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [["Sale ID", "Product", "Quantity", "Unit Price", "Total", "Sale Date"].join(",")];
  for (const s of sales) {
    lines.push([s.sale_id, s.product_name, s.quantity, s.unit_price, s.total, s.sale_date].map(esc).join(","));
  }
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  res.set({
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="sales_report_${stamp}.csv"`,
  });
  res.send("\uFEFF" + lines.join("\r\n") + "\r\n");
}));

// ---- Serve the built React app (after `npm run build`) -----------------
const dist = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

app.listen(PORT, () => console.log(`Inventory API running on http://localhost:${PORT}`));
