import { api, money } from "../api.js";
import { useData } from "../components/useData.js";
import { Empty, PageHeader, StatCard } from "../components/ui.jsx";

export default function Dashboard({ version, go }) {
  const { data: stats } = useData(api.stats, [version], null);
  const { data: low } = useData(api.lowStock, [version], []);
  const { data: sales } = useData(api.sales, [version], []);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A quick look at your stock and sales." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products" value={stats?.products ?? "–"} icon="box" tone="indigo" />
        <StatCard label="Units in stock" value={stats?.stock_units ?? "–"} icon="stack" tone="sky" />
        <StatCard label="Low stock items" value={stats?.low_stock ?? "–"} icon="alert" tone="amber" />
        <StatCard label="Total revenue" value={stats ? money(stats.revenue) : "–"} icon="rupee" tone="emerald" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="font-semibold">Needs restocking</h2>
            <button className="text-sm font-medium text-indigo-600 hover:underline" onClick={() => go("lowstock")}>View all</button>
          </div>
          {low.length === 0 ? <Empty>Everything is well stocked.</Empty> : (
            <ul className="divide-y divide-slate-100">
              {low.slice(0, 6).map((p) => (
                <li key={p.product_id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-slate-500">{p.category || "Uncategorised"}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                    {p.quantity} left (limit {p.low_stock_threshold})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="font-semibold">Recent sales</h2>
            <button className="text-sm font-medium text-indigo-600 hover:underline" onClick={() => go("sales")}>View all</button>
          </div>
          {sales.length === 0 ? <Empty>No sales recorded yet.</Empty> : (
            <ul className="divide-y divide-slate-100">
              {sales.slice(0, 6).map((s) => (
                <li key={s.sale_id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium">{s.product_name} <span className="text-slate-400">× {s.quantity}</span></p>
                    <p className="text-slate-500">{s.sale_date}</p>
                  </div>
                  <span className="font-semibold">{money(s.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
