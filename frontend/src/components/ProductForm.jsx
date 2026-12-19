import { useState } from "react";

const empty = { name: "", category: "", price: "", quantity: "", low_stock_threshold: "5" };

export default function ProductForm({ product, onSubmit, onCancel }) {
  const [form, setForm] = useState(product ? {
    name: product.name,
    category: product.category,
    price: String(product.price),
    quantity: String(product.quantity),
    low_stock_threshold: String(product.low_stock_threshold),
  } : empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
      <div>
        <label className="label" htmlFor="name">Product name</label>
        <input id="name" className="input" value={form.name} onChange={set("name")} autoFocus required />
      </div>
      <div>
        <label className="label" htmlFor="category">Category</label>
        <input id="category" className="input" value={form.category} onChange={set("category")} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label" htmlFor="price">Price (₹)</label>
          <input id="price" className="input" type="number" min="0" step="0.01"
                 value={form.price} onChange={set("price")} required />
        </div>
        <div>
          <label className="label" htmlFor="quantity">Quantity</label>
          <input id="quantity" className="input" type="number" min="0" step="1"
                 value={form.quantity} onChange={set("quantity")} required />
        </div>
        <div>
          <label className="label" htmlFor="threshold">Low-stock limit</label>
          <input id="threshold" className="input" type="number" min="0" step="1"
                 value={form.low_stock_threshold} onChange={set("low_stock_threshold")} required />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={busy}>
          {product ? "Update product" : "Add product"}
        </button>
      </div>
    </form>
  );
}
