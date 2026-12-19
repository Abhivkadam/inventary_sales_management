import { useState } from "react";
import { api, money } from "../api.js";
import { useData } from "../components/useData.js";
import { Empty, Icon, PageHeader } from "../components/ui.jsx";

export default function Sales({ version, refresh, notify }) {
  const { data: products } = useData(() => api.products(""), [version], []);
  const { data: sales, loading } = useData(api.sales, [version], []);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [busy, setBusy] = useState(false);

  const available = products.filter((p) => p.quantity > 0);
  const selected = available.find((p) => String(p.product_id) === productId);
  const total = selected ? selected.price * (parseInt(quantity, 10) || 0) : 0;

  async function submit(e) {
    e.preventDefault();
    if (!selected) return notify("Choose a product.", "error");
    setBusy(true);
    try {
      const r = await api.recordSale({ product_id: selected.product_id, quantity });
      notify(`Sold ${r.quantity} × ${r.product_name} for ${money(r.total)}`);
      setQuantity("1");
      setProductId("");
      refresh();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Sales" subtitle="Record a sale — stock is deducted automatically.">
        <a href={api.exportUrl} className="btn-secondary" download>
          <Icon name="download" className="h-4 w-4" /> Export CSV
        </a>
      </PageHeader>

      <form onSubmit={submit} className="card mb-6 grid items-end gap-4 p-5 md:grid-cols-[1fr_140px_auto]">
        <div>
          <label className="label" htmlFor="sale-product">Product</label>
          <select id="sale-product" className="input" value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">Select a product…</option>
            {available.map((p) => (
              <option key={p.product_id} value={p.product_id}>
                {p.name} — stock {p.quantity} — {money(p.price)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="sale-qty">Quantity</label>
          <input id="sale-qty" className="input" type="number" min="1" max={selected?.quantity}
                 value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </div>
        <button className="btn-primary" disabled={busy || !selected}>
          Complete sale{selected ? ` · ${money(total)}` : ""}
        </button>
      </form>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 font-semibold">Sales history</div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Sale</th><th className="th">Product</th><th className="th text-center">Qty</th>
                <th className="th text-right">Unit price</th><th className="th text-right">Total</th><th className="th">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((s) => (
                <tr key={s.sale_id} className="hover:bg-slate-50">
                  <td className="td text-slate-400">#{s.sale_id}</td>
                  <td className="td font-medium">{s.product_name}</td>
                  <td className="td text-center tabular-nums">{s.quantity}</td>
                  <td className="td text-right tabular-nums">{money(s.unit_price)}</td>
                  <td className="td text-right font-medium tabular-nums">{money(s.total)}</td>
                  <td className="td text-slate-500">{s.sale_date}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && sales.length === 0 && <Empty>No sales recorded yet.</Empty>}
        </div>
      </section>
    </>
  );
}
