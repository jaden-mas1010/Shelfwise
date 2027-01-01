"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const CATEGORIES = [
  { value: "expired", label: "Expired", emoji: "🗓" },
  { value: "spoiled", label: "Spoiled", emoji: "🤢" },
  { value: "over_prepped", label: "Over-prepped", emoji: "🍳" },
  { value: "other", label: "Other", emoji: "📦" },
];

const QUICK_QTYS = [0.5, 1, 2, 5];

type Ingredient = { id: string; name: string; unit: string; wasteCount: number };

export function WasteLogger({ ingredients }: { ingredients: Ingredient[] }) {
  const router = useRouter();
  const [selectedIngredient, setSelectedIngredient] = useState("");
  const [quantity, setQuantity] = useState("");
  const [category, setCategory] = useState("expired");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [justLogged, setJustLogged] = useState("");
  const [lastRecordId, setLastRecordId] = useState<string | null>(null);
  const [undoing, setUndoing] = useState(false);

  const frequentlyWasted = ingredients.filter((i) => i.wasteCount > 0).slice(0, 6);
  const filtered = ingredients.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase())
  );
  const selected = ingredients.find((i) => i.id === selectedIngredient);

  function pickIngredient(id: string) {
    setSelectedIngredient(id);
    setShowSearch(false);
    setSearch("");
    setJustLogged("");
  }

  async function quickLog(qty: number) {
    if (!selectedIngredient) return;
    setSaving(true);
    const res = await fetch("/api/waste", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ingredientId: selectedIngredient,
        quantity: qty,
        unit: selected?.unit || "kg",
        category,
      }),
    });
    const record = await res.json();
    setLastRecordId(record.id || null);
    setJustLogged(`${qty} ${selected?.unit} of ${selected?.name} logged`);
    setSelectedIngredient("");
    setQuantity("");
    setCategory("expired");
    setSaving(false);
    router.refresh();
  }

  async function undoLast() {
    if (!lastRecordId) return;
    setUndoing(true);
    await fetch("/api/waste", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: lastRecordId }),
    });
    setLastRecordId(null);
    setJustLogged("");
    setUndoing(false);
    router.refresh();
  }

  async function handleSubmit() {
    if (!selectedIngredient || !quantity) return;
    await quickLog(parseFloat(quantity));
  }

  return (
    <div className="card p-5">
      <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Log Waste</h2>

      {justLogged && (
        <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2 mb-4 text-sm text-green-700 dark:text-green-400 flex items-center justify-between">
          <span>Done — {justLogged}</span>
          {lastRecordId && (
            <button
              onClick={undoLast}
              disabled={undoing}
              className="text-xs font-medium text-orange-600 hover:text-orange-800 underline ml-3 disabled:opacity-50"
            >
              {undoing ? "Undoing..." : "Undo"}
            </button>
          )}
        </div>
      )}

      {!selectedIngredient && (
        <div className="mb-4">
          <label className="label">Tap what was wasted</label>

          {frequentlyWasted.length > 0 && !showSearch && (
            <>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {frequentlyWasted.map((i) => (
                  <button
                    key={i.id}
                    onClick={() => pickIngredient(i.id)}
                    className="px-3 py-3.5 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-left transition-all active:scale-95 active:bg-gray-100"
                  >
                    <span className="text-gray-900 dark:text-white block">{i.name}</span>
                    <span className="text-xs text-gray-400">wasted {i.wasteCount}x</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowSearch(true)}
                className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 w-full text-center py-2 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg"
              >
                Search all ingredients...
              </button>
            </>
          )}

          {(showSearch || frequentlyWasted.length === 0) && (
            <>
              <input
                className="input mb-2"
                placeholder="Search ingredients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
              <div className="max-h-48 overflow-y-auto border dark:border-gray-700 rounded-lg divide-y divide-gray-100 dark:divide-gray-700">
                {filtered.slice(0, 15).map((i) => (
                  <button
                    key={i.id}
                    className="w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 active:bg-gray-100 text-gray-900 dark:text-gray-200"
                    onClick={() => pickIngredient(i.id)}
                  >
                    {i.name} <span className="text-gray-400">({i.unit})</span>
                    {i.wasteCount > 0 && <span className="text-xs text-orange-500 ml-2">wasted {i.wasteCount}x</span>}
                  </button>
                ))}
              </div>
              {frequentlyWasted.length > 0 && (
                <button onClick={() => setShowSearch(false)} className="text-xs text-gray-400 hover:text-gray-600 mt-2">
                  Back to quick picks
                </button>
              )}
            </>
          )}
        </div>
      )}

      {selected && (
        <>
          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="font-medium text-gray-900 dark:text-white">{selected.name}</span>
                <span className="text-xs text-gray-400 ml-2">({selected.unit})</span>
              </div>
              <button className="text-xs text-gray-400 hover:text-gray-600" onClick={() => setSelectedIngredient("")}>
                Change
              </button>
            </div>

            <label className="label">Why?</label>
            <div className="grid grid-cols-4 gap-1.5 mb-4">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setCategory(c.value)}
                  className={`py-2 rounded-lg text-xs font-medium border transition-all active:scale-95 text-center ${
                    category === c.value
                      ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-gray-900 dark:border-white"
                      : "bg-white dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700"
                  }`}
                >
                  <span className="block text-base mb-0.5">{c.emoji}</span>
                  {c.label}
                </button>
              ))}
            </div>

            <label className="label">How much? Tap or type</label>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {QUICK_QTYS.map((q) => (
                <button
                  key={q}
                  onClick={() => quickLog(q)}
                  disabled={saving}
                  className="py-3 rounded-lg text-sm font-bold border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-950/30 hover:border-red-200 hover:text-red-700 dark:hover:text-red-400 active:scale-95 transition-all disabled:opacity-50"
                >
                  {q} {selected.unit}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                className="input flex-1 text-center"
                type="number"
                step="0.1"
                min="0"
                placeholder="Custom qty"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
              <button
                onClick={handleSubmit}
                disabled={saving || !quantity}
                className="btn-primary px-4 disabled:opacity-50"
              >
                {saving ? "..." : "Log"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
