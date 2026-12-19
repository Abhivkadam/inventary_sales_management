import { api } from "../api.js";
import { useData } from "../components/useData.js";
import { Empty, PageHeader, StockBadge } from "../components/ui.jsx";

export default function LowStock({ version }) {
  const { data: products, loading } = useData(api.lowStock, [version], []);
  return (
    <>
      <PageHeader title="Low stock" subtitle="Products at or below their low-stock limit." />
      <div className="card overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">ID</th><th className="th">Product</th><th className="th">Category</th>
              <th className="th text-center">Current stock</th><th className="th text-center">Alert limit</th><th className="th">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.product_id} className="hover:bg-slate-50">
                <td className="td text-slate-400">{p.product_id}</td>
                <td className="td font-medium">{p.name}</td>
                <td className="td text-slate-600">{p.category || "—"}</td>
                <td className="td text-center tabular-nums">{p.quantity}</td>
                <td className="td text-center tabular-nums text-slate-500">{p.low_stock_threshold}</td>
                <td className="td"><StockBadge quantity={p.quantity} threshold={p.low_stock_threshold} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && products.length === 0 && <Empty>No products are running low. 🎉</Empty>}
      </div>
    </>
  );
}
