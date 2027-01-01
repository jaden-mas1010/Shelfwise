"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { InventoryActions } from "./InventoryActions";

type Row = {
  id: string;
  ingredientId: string;
  ingredientName: string;
  category: string;
  quantity: number;
  unit: string;
  expiryDate: string;
  daysLeft: number;
  status: "fresh" | "watch" | "urgent" | "expired";
  supplier: string;
  storageLocation: string;
  purchasePrice: number;
};

export function InventoryTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [disposing, setDisposing] = useState(false);

  const counts = { fresh: 0, watch: 0, urgent: 0, expired: 0 };
  for (const r of rows) counts[r.status]++;

  const filtered = filter ? rows.filter((r) => r.status === filter) : rows;
  const expiredInView = filtered.filter((r) => r.status === "expired");

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllExpired() {
    if (expiredInView.every((r) => selected.has(r.id))) {
      setSelected((prev) => {
        const next = new Set(prev);
        for (const r of expiredInView) next.delete(r.id);
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        for (const r of expiredInView) next.add(r.id);
        return next;
      });
    }
  }

  async function batchDispose() {
    if (selected.size === 0) return;
    setDisposing(true);
    await fetch("/api/waste/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchIds: [...selected] }),
    });
    setSelected(new Set());
    setDisposing(false);
    router.refresh();
  }

  const badges: { key: string; cls: string; label: string }[] = [
    { key: "fresh", cls: "badge-fresh", label: `${counts.fresh} fresh` },
    { key: "watch", cls: "badge-watch", label: `${counts.watch} watch` },
    { key: "urgent", cls: "badge-urgent", label: `${counts.urgent} urgent` },
    { key: "expired", cls: "badge-danger", label: `${counts.expired} expired` },
  ];

  return (
    <>
      <div className="flex gap-2 mb-6 flex-wrap">
        {badges.map((b) => (
          <button
            key={b.key}
            onClick={() => setFilter(filter === b.key ? null : b.key)}
            className={`${b.cls} text-sm px-3 py-1.5 rounded-full cursor-pointer transition-all ${
              filter === b.key ? "ring-2 ring-offset-1 ring-gray-900 scale-105" : "hover:scale-105"
            } ${filter && filter !== b.key ? "opacity-40" : ""}`}
          >
            {b.label}
          </button>
        ))}
        {filter && (
          <button onClick={() => setFilter(null)} className="text-sm text-gray-500 hover:text-gray-700 ml-1">
            Clear
          </button>
        )}
      </div>

      {/* Batch actions bar */}
      {expiredInView.length > 0 && (
        <div className="flex items-center gap-3 mb-3 px-1">
          <button
            onClick={selectAllExpired}
            className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            {expiredInView.every((r) => selected.has(r.id)) ? "Deselect all expired" : `Select all ${expiredInView.length} expired`}
          </button>
          {selected.size > 0 && (
            <button
              onClick={batchDispose}
              disabled={disposing}
              className="text-xs px-3 py-1.5 rounded-md font-medium bg-red-600 text-white hover:bg-red-700 active:scale-95 transition-all disabled:opacity-50"
            >
              {disposing ? "Disposing..." : `Waste ${selected.size} selected`}
            </button>
          )}
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="table-header">Ingredient</th>
                <th className="table-header">Category</th>
                <th className="table-header">Qty</th>
                <th className="table-header">Expiry</th>
                <th className="table-header">Status</th>
                <th className="table-header">Location</th>
                <th className="table-header">Supplier</th>
                <th className="table-header">Value</th>
                <th className="table-header"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((r) => (
                <tr key={r.id} className={`hover:bg-gray-50/50 dark:hover:bg-gray-800/50 ${selected.has(r.id) ? "bg-red-50/50 dark:bg-red-950/30" : ""}`}>
                  <td className="table-cell font-medium text-gray-900 dark:text-white">
                    <div className="flex items-center gap-2">
                      {r.status === "expired" && (
                        <input
                          type="checkbox"
                          checked={selected.has(r.id)}
                          onChange={() => toggleSelect(r.id)}
                          className="w-4 h-4 rounded border-gray-300 accent-red-600"
                        />
                      )}
                      <Link href={`/inventory/${r.ingredientId}`} className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors">
                        {r.ingredientName}
                      </Link>
                    </div>
                  </td>
                  <td className="table-cell">{r.category}</td>
                  <td className="table-cell">{r.quantity.toFixed(1)} {r.unit}</td>
                  <td className="table-cell">{new Date(r.expiryDate).toLocaleDateString("en-IN")}</td>
                  <td className="table-cell">
                    <span className={r.status === "fresh" ? "badge-fresh" : r.status === "watch" ? "badge-watch" : r.status === "urgent" ? "badge-urgent" : "badge-danger"}>
                      {r.daysLeft <= 0 ? "Expired" : `${r.daysLeft}d left`}
                    </span>
                  </td>
                  <td className="table-cell">{r.storageLocation}</td>
                  <td className="table-cell">{r.supplier}</td>
                  <td className="table-cell">₹{r.purchasePrice.toFixed(2)}</td>
                  <td className="table-cell">
                    <InventoryActions batchId={r.id} ingredientName={r.ingredientName} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <p className="text-3xl mb-2">🔍</p>
                    <p className="font-medium text-gray-900 dark:text-white">No items match this filter</p>
                    <p className="text-sm text-gray-400 mt-1">Try adjusting your search or category filter.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
