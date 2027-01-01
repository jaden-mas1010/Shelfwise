"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";

type Ingredient = { id: string; name: string; unit: string; typicalShelfDays: number; lastPrice: number; category: string };
type Supplier = { id: string; name: string };
type DeliveryRow = { ingredientId: string; name: string; quantity: string; unit: string; expiryDate: string; price: string };
type LastDelivery = { supplierId: string; items: { ingredientId: string; name: string; quantity: string; unit: string; price: string }[] } | null;

function defaultExpiry(days: number) {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().split("T")[0];
}

export function ReceivingForm({ ingredients, suppliers, lastDelivery }: { ingredients: Ingredient[]; suppliers: Supplier[]; lastDelivery: LastDelivery }) {
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState<DeliveryRow[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"search" | "checklist">("search");
  const [checklistCategory, setChecklistCategory] = useState("");

  const filtered = ingredients.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));
  const addedIds = new Set(rows.map((r) => r.ingredientId));
  const categories = [...new Set(ingredients.map((i) => i.category))].sort();

  const checklistItems = checklistCategory
    ? ingredients.filter((i) => i.category === checklistCategory)
    : ingredients;

  function addItem(ing: Ingredient) {
    if (addedIds.has(ing.id)) return;
    setRows([...rows, {
      ingredientId: ing.id,
      name: ing.name,
      quantity: "",
      unit: ing.unit,
      expiryDate: defaultExpiry(ing.typicalShelfDays),
      price: ing.lastPrice > 0 ? String(ing.lastPrice) : "",
    }]);
    setSearch("");
  }

  function addBulk(ings: Ingredient[]) {
    const newRows = ings
      .filter((i) => !addedIds.has(i.id))
      .map((ing) => ({
        ingredientId: ing.id,
        name: ing.name,
        quantity: "",
        unit: ing.unit,
        expiryDate: defaultExpiry(ing.typicalShelfDays),
        price: ing.lastPrice > 0 ? String(ing.lastPrice) : "",
      }));
    setRows([...rows, ...newRows]);
  }

  function repeatLast() {
    if (!lastDelivery) return;
    setSupplierId(lastDelivery.supplierId);
    setRows(lastDelivery.items.map((item) => {
      const ing = ingredients.find((i) => i.id === item.ingredientId);
      return {
        ingredientId: item.ingredientId,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        expiryDate: defaultExpiry(ing?.typicalShelfDays || 7),
        price: item.price,
      };
    }));
  }

  function updateRow(i: number, field: keyof DeliveryRow, value: string) {
    const updated = [...rows];
    updated[i] = { ...updated[i], [field]: value };
    setRows(updated);
  }

  async function submit() {
    if (rows.length === 0) return;
    setSaving(true);
    await fetch("/api/receiving", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierId: supplierId || undefined,
        items: rows.map((r) => ({
          ingredientId: r.ingredientId,
          quantity: parseFloat(r.quantity) || 0,
          unit: r.unit,
          expiryDate: r.expiryDate,
          purchasePrice: parseFloat(r.price) || 0,
        })),
      }),
    });
    toast(`Checked in ${rows.length} item${rows.length !== 1 ? "s" : ""}`);
    setRows([]);
    setSaving(false);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-900 dark:text-white">New Delivery</h2>
        {lastDelivery && rows.length === 0 && (
          <button
            onClick={repeatLast}
            className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
          >
            Repeat last
          </button>
        )}
      </div>

      <div className="mb-4">
        <label className="label">Supplier</label>
        <select className="input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
          <option value="">Select supplier...</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <label className="label mb-0">Add items</label>
          <div className="flex gap-1">
            <button
              onClick={() => setMode("search")}
              className={`text-xs px-2.5 py-1 rounded-md transition-all ${mode === "search" ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500"}`}
            >
              Search
            </button>
            <button
              onClick={() => setMode("checklist")}
              className={`text-xs px-2.5 py-1 rounded-md transition-all ${mode === "checklist" ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500"}`}
            >
              Checklist
            </button>
          </div>
        </div>

        {mode === "search" && (
          <>
            <input className="input" placeholder="Search ingredients..." value={search} onChange={(e) => setSearch(e.target.value)} />
            {search && (
              <div className="border dark:border-gray-700 rounded-lg mt-1 max-h-32 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700 relative z-10 bg-white dark:bg-gray-800 shadow-lg">
                {filtered.filter((i) => !addedIds.has(i.id)).slice(0, 8).map((i) => (
                  <button key={i.id} className="w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-200" onClick={() => addItem(i)}>
                    {i.name} <span className="text-gray-400">({i.unit})</span>
                    {i.lastPrice > 0 && <span className="text-xs text-gray-400 ml-2">₹{i.lastPrice.toFixed(2)}</span>}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {mode === "checklist" && (
          <>
            <div className="flex gap-1.5 mb-2 flex-wrap">
              <button
                onClick={() => setChecklistCategory("")}
                className={`text-xs px-2 py-1 rounded-md ${!checklistCategory ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500"}`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setChecklistCategory(c)}
                  className={`text-xs px-2 py-1 rounded-md capitalize ${checklistCategory === c ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500"}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="border dark:border-gray-700 rounded-lg max-h-48 overflow-y-auto">
              {checklistItems.length === 0 && (
                <p className="p-3 text-xs text-gray-400">All items already added</p>
              )}
              <div className="grid grid-cols-2 gap-px bg-gray-100 dark:bg-gray-700">
                {checklistItems.map((i) => {
                  const isAdded = addedIds.has(i.id);
                  return (
                    <button
                      key={i.id}
                      onClick={() => !isAdded && addItem(i)}
                      disabled={isAdded}
                      className={`px-3 py-2.5 text-sm text-left transition-all ${
                        isAdded ? "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400" : "bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 active:bg-gray-100"
                      }`}
                    >
                      <span className={isAdded ? "text-green-700 dark:text-green-400" : "text-gray-900 dark:text-white"}>
                        {isAdded && "✓ "}{i.name}
                      </span>
                      {i.lastPrice > 0 && <span className="text-xs text-gray-400 block">₹{i.lastPrice.toFixed(2)}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
            {checklistItems.filter((i) => !addedIds.has(i.id)).length > 0 && (
              <button
                onClick={() => addBulk(checklistItems.filter((i) => !addedIds.has(i.id)).slice(0, 20))}
                className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mt-2 w-full text-center py-1.5 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg"
              >
                Add remaining {checklistCategory || "visible"} ({Math.min(checklistItems.filter((i) => !addedIds.has(i.id)).length, 20)})
              </button>
            )}
          </>
        )}
      </div>

      {rows.length > 0 && (
        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
              {rows.length} items · ₹{rows.reduce((s, r) => s + (parseFloat(r.price) || 0), 0).toFixed(2)} total
            </span>
            <button onClick={() => setRows([])} className="text-xs text-gray-400 hover:text-red-500">Clear all</button>
          </div>
          {rows.map((row, i) => (
            <div key={row.ingredientId} className="border border-gray-200 dark:border-gray-700 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm text-gray-900 dark:text-white">{row.name}</span>
                <button onClick={() => setRows(rows.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-500 text-lg leading-none">×</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs text-gray-500">Qty ({row.unit})</label>
                  <input className="input" type="number" step="0.1" value={row.quantity} onChange={(e) => updateRow(i, "quantity", e.target.value)} placeholder="0" />
                </div>
                <div>
                  <label className="text-xs text-gray-500">Expires</label>
                  <input className="input" type="date" value={row.expiryDate} onChange={(e) => updateRow(i, "expiryDate", e.target.value)} />
                </div>
                <div>
                  <label className="text-xs text-gray-500">Price (₹)</label>
                  <input className="input" type="number" step="0.01" value={row.price} onChange={(e) => updateRow(i, "price", e.target.value)} placeholder="0.00" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button onClick={submit} disabled={saving || rows.length === 0} className="btn-primary w-full py-3">
        {saving ? "Saving..." : `Check in ${rows.length} item${rows.length !== 1 ? "s" : ""}`}
      </button>
    </div>
  );
}
