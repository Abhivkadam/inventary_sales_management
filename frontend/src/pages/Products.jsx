import { useState } from "react";
import { api, money } from "../api.js";
import { useData } from "../components/useData.js";
import { Empty, Icon, Modal, PageHeader, StockBadge } from "../components/ui.jsx";
import ProductForm from "../components/ProductForm.jsx";

export default function Products({ version, refresh, notify }) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | product
  const [deleting, setDeleting] = useState(null);
  const { data: products, loading, error } = useData(() => api.products(search), [search, version], []);

  async function save(form) {
    if (editing === "new") {
      await api.addProduct(form);
      notify("Product added.");
    } else {
      await api.updateProduct(editing.product_id, form);
      notify("Product updated.");
    }
    setEditing(null);
    refresh();
  }

  async function confirmDelete() {
    try {
      await api.deleteProduct(deleting.product_id);
      notify("Product deleted.");
      refresh();
    } catch (e) {
      notify(e.message, "error");
    }
    setDeleting(null);
  }

  return (
    <>
      <PageHeader title="Products" subtitle="Add, edit and remove the items you sell.">
        <button className="btn-primary" onClick={() => setEditing("new")}>
          <Icon name="plus" className="h-4 w-4" /> Add product
        </button>
      </PageHeader>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 p-4">
          <div className="relative max-w-sm">
            <Icon name="search" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input className="input pl-9" placeholder="Search by name or category…"
                   value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        {error && <div className="bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">ID</th><th className="th">Product</th><th className="th">Category</th>
                <th className="th text-right">Price</th><th className="th text-center">Stock</th>
                <th className="th text-center">Limit</th><th className="th">Status</th><th className="th" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.product_id} className="hover:bg-slate-50">
                  <td className="td text-slate-400">{p.product_id}</td>
                  <td className="td font-medium">{p.name}</td>
                  <td className="td text-slate-600">{p.category || "—"}</td>
                  <td className="td text-right tabular-nums">{money(p.price)}</td>
                  <td className="td text-center tabular-nums">{p.quantity}</td>
                  <td className="td text-center tabular-nums text-slate-500">{p.low_stock_threshold}</td>
                  <td className="td"><StockBadge quantity={p.quantity} threshold={p.low_stock_threshold} /></td>
                  <td className="td">
                    <div className="flex justify-end gap-1">
                      <button className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                              onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
                        <Icon name="edit" className="h-4 w-4" />
                      </button>
                      <button className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}>
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && products.length === 0 && (
            <Empty>{search ? "No products match your search." : "No products yet. Add your first one."}</Empty>
          )}
        </div>
      </div>

      {editing && (
        <Modal title={editing === "new" ? "Add product" : "Edit product"} onClose={() => setEditing(null)}>
          <ProductForm product={editing === "new" ? null : editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete product?" onClose={() => setDeleting(null)}>
          <p className="text-sm text-slate-600">
            <span className="font-medium">{deleting.name}</span> will be removed permanently. Products that already
            have sales history cannot be deleted.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-secondary" onClick={() => setDeleting(null)}>Cancel</button>
            <button className="btn-danger" onClick={confirmDelete}>Delete</button>
          </div>
        </Modal>
      )}
    </>
  );
}
