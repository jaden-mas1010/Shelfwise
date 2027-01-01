"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

type ScannedIngredient = { name: string; quantity: number; unit: string; category: string };
type ScannedDish = { name: string; price: number; category: string; description: string; ingredients: ScannedIngredient[] };

export function MenuScan() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [results, setResults] = useState<ScannedDish[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setError("");
    setResults(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(",")[1];
        const mimeType = file.type;

        const res = await fetch("/api/menu/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64, mimeType }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Scan failed");
        setResults(data.dishes);
        setExpanded(new Set([0]));
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Scan failed");
      } finally {
        setScanning(false);
      }
    };
    reader.readAsDataURL(file);
  }

  function updateDish(index: number, field: keyof ScannedDish, value: string | number) {
    if (!results) return;
    const updated = [...results];
    updated[index] = { ...updated[index], [field]: value };
    setResults(updated);
  }

  function updateIngredient(dishIdx: number, ingIdx: number, field: keyof ScannedIngredient, value: string | number) {
    if (!results) return;
    const updated = [...results];
    const ings = [...updated[dishIdx].ingredients];
    ings[ingIdx] = { ...ings[ingIdx], [field]: value };
    updated[dishIdx] = { ...updated[dishIdx], ingredients: ings };
    setResults(updated);
  }

  function removeIngredient(dishIdx: number, ingIdx: number) {
    if (!results) return;
    const updated = [...results];
    updated[dishIdx] = {
      ...updated[dishIdx],
      ingredients: updated[dishIdx].ingredients.filter((_, i) => i !== ingIdx),
    };
    setResults(updated);
  }

  function removeDish(index: number) {
    if (!results) return;
    setResults(results.filter((_, i) => i !== index));
  }

  function toggleExpand(index: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  async function saveAll() {
    if (!results || results.length === 0) return;
    setSaving(true);
    await fetch("/api/menu/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dishes: results }),
    });
    setResults(null);
    setSaving(false);
    router.refresh();
  }

  const totalIngredients = results?.reduce((s, d) => s + d.ingredients.length, 0) || 0;

  return (
    <>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
      <button onClick={() => fileRef.current?.click()} disabled={scanning} className="btn-primary">
        {scanning ? "Scanning..." : "📸 Scan Menu"}
      </button>

      {error && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-md w-full">
            <h3 className="font-semibold text-red-600 mb-2">Scan Error</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button onClick={() => setError("")} className="btn-secondary">Close</button>
          </div>
        </div>
      )}

      {results && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Scanned {results.length} Dishes</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">{totalIngredients} ingredients detected · tap dish to see details</p>
              </div>
              <button onClick={() => setResults(null)} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">Cancel</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {results.map((dish, i) => (
                <div key={i} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                  {/* Dish header — always visible */}
                  <div className="p-3 flex items-center gap-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50" onClick={() => toggleExpand(i)}>
                    <span className="text-gray-400 text-xs mt-0.5">{expanded.has(i) ? "▼" : "▶"}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-gray-900 dark:text-white truncate">{dish.name || "Unnamed"}</span>
                        <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">₹{dish.price}</span>
                        <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 shrink-0">{dish.category}</span>
                      </div>
                      {dish.description && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{dish.description}</p>
                      )}
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-xs text-green-600 dark:text-green-400">{dish.ingredients.length} ingredients</span>
                        {dish.ingredients.length > 0 && (
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            · {dish.ingredients.slice(0, 3).map((ig) => ig.name).join(", ")}{dish.ingredients.length > 3 ? "..." : ""}
                          </span>
                        )}
                      </div>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); removeDish(i); }} className="text-gray-400 hover:text-red-500 text-lg shrink-0">×</button>
                  </div>

                  {/* Expanded details */}
                  {expanded.has(i) && (
                    <div className="border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 p-3 space-y-3">
                      {/* Editable dish fields */}
                      <div className="space-y-2">
                        <input
                          className="input text-sm font-medium"
                          value={dish.name}
                          onChange={(e) => updateDish(i, "name", e.target.value)}
                          placeholder="Dish name"
                        />
                        <div className="flex gap-2">
                          <div className="relative w-28">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₹</span>
                            <input
                              className="input text-sm pl-6"
                              type="number"
                              step="1"
                              value={dish.price}
                              onChange={(e) => updateDish(i, "price", parseFloat(e.target.value) || 0)}
                            />
                          </div>
                          <select
                            className="input text-sm flex-1"
                            value={dish.category}
                            onChange={(e) => updateDish(i, "category", e.target.value)}
                          >
                            {["Starters", "Mains", "Sides", "Desserts", "Drinks", "Other"].map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Ingredients list */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wide">Ingredients</span>
                        </div>
                        {dish.ingredients.length === 0 ? (
                          <p className="text-xs text-gray-400 italic">No ingredients detected</p>
                        ) : (
                          <div className="space-y-1">
                            {dish.ingredients.map((ing, j) => (
                              <div key={j} className="flex items-center gap-1.5 group">
                                <input
                                  className="input text-xs py-1 flex-1 min-w-0"
                                  value={ing.name}
                                  onChange={(e) => updateIngredient(i, j, "name", e.target.value)}
                                  placeholder="Ingredient"
                                />
                                <input
                                  className="input text-xs py-1 w-16 text-center"
                                  type="number"
                                  value={ing.quantity}
                                  onChange={(e) => updateIngredient(i, j, "quantity", parseFloat(e.target.value) || 0)}
                                />
                                <select
                                  className="input text-xs py-1 w-14"
                                  value={ing.unit}
                                  onChange={(e) => updateIngredient(i, j, "unit", e.target.value)}
                                >
                                  <option value="g">g</option>
                                  <option value="ml">ml</option>
                                  <option value="units">pcs</option>
                                </select>
                                <span className="text-[10px] text-gray-400 dark:text-gray-500 w-16 truncate" title={ing.category}>{ing.category}</span>
                                <button
                                  onClick={() => removeIngredient(i, j)}
                                  className="text-gray-300 hover:text-red-500 dark:text-gray-600 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity text-sm shrink-0"
                                >×</button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex gap-3">
              <button onClick={() => setResults(null)} className="btn-secondary flex-1 text-sm">Cancel</button>
              <button onClick={saveAll} disabled={saving} className="btn-primary flex-1 text-sm">
                {saving ? "Saving..." : `Save ${results.length} Dishes + ${totalIngredients} Ingredients`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
