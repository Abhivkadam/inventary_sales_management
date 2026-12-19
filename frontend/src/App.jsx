import { useCallback, useState } from "react";
import { api } from "./api.js";
import { useData } from "./components/useData.js";
import { Icon, Toast } from "./components/ui.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Products from "./pages/Products.jsx";
import Sales from "./pages/Sales.jsx";
import LowStock from "./pages/LowStock.jsx";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "products", label: "Products", icon: "box" },
  { id: "sales", label: "Sales", icon: "cart" },
  { id: "lowstock", label: "Low stock", icon: "alert" },
];

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [version, setVersion] = useState(0); // bump after any change so every page reloads
  const [toast, setToast] = useState(null);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const notify = useCallback((message, type = "success") => setToast({ message, type, id: Date.now() }), []);
  const clearToast = useCallback(() => setToast(null), []);
  const { data: stats } = useData(api.stats, [version], null);

  const props = { version, refresh, notify, go: setPage };
  const Page = { dashboard: Dashboard, products: Products, sales: Sales, lowstock: LowStock }[page];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:w-60 md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 px-5 py-4 md:py-6">
          <div className="rounded-lg bg-indigo-600 p-2 text-white"><Icon name="stack" className="h-5 w-5" /></div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Inventory &amp; Sales</p>
            <p className="text-xs text-slate-500">Management System</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {NAV.map((item) => (
            <button key={item.id} onClick={() => setPage(item.id)}
                    className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
                      page === item.id ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon name={item.icon} className="h-5 w-5" />
              {item.label}
              {item.id === "lowstock" && stats?.low_stock > 0 && (
                <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">{stats.low_stock}</span>
              )}
            </button>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-6xl">
          <Page {...props} />
        </div>
      </main>

      <Toast toast={toast} onDone={clearToast} />
    </div>
  );
}
