"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";

type Item = { id: string; name: string; unit: string; category: string; systemQty: number };

export function StockTakeForm({ items }: { items: Item[] }) {
  const router = useRouter();
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"card" | "table">("card");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const categories = [...new Set(items.map((i) => i.category))].sort();
  const filteredItems = catFilter ? items.filter((i) => i.category === catFilter) : items;
  const filledCount = Object.values(counts).filter((v) => v !== "").length;
  const current = filteredItems[currentIndex];

  useEffect(() => {
    if (mode === "card" && inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentIndex, mode]);

  useEffect(() => {
    setCurrentIndex(0);
  }, [catFilter]);

  function setCount(id: string, value: string) {
    setCounts({ ...counts, [id]: value });
  }

  function quickCount(value: number) {
    if (!current) return;
    setCounts({ ...counts, [current.id]: String(value) });
    if (currentIndex < filteredItems.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  }

  function matchSystem() {
    if (!current) return;
    quickCount(current.systemQty);
  }

  function next() {
    if (currentIndex < filteredItems.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  }

  function prev() {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  }

  async function submit() {
    setSaving(true);
    const entries = items
      .filter((i) => counts[i.id] !== undefined && counts[i.id] !== "")
      .map((i) => ({
        ingredientId: i.id,
        systemQty: i.systemQty,
        actualQty: parseFloat(counts[i.id]) || 0,
        unit: i.unit,
      }));

    await fetch("/api/stock-take", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: entries }),
    });
    setCounts({});
    setCurrentIndex(0);
    setSaving(false);
    router.refresh();
  }

  const progress = items.length > 0 ? Math.round((filledCount / items.length) * 100) : 0;

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={() => setMode("card")}
          className={`text-sm px-3 py-1.5 rounded-md transition-all ${mode === "card" ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500"}`}
        >
          Quick Count
        </button>
        <button
          onClick={() => setMode("table")}
          className={`text-sm px-3 py-1.5 rounded-md transition-all ${mode === "table" ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500"}`}
        >
          Table View
        </button>
        <div className="flex-1" />
        <button onClick={submit} disabled={saving || filledCount === 0} className="btn-primary text-sm">
          {saving ? "Saving..." : `Save (${filledCount}/${items.length})`}
        </button>
      </div>

      <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-4 overflow-hidden">
        <div className="bg-green-500 h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      {/* Category filter buttons */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <button
          onClick={() => setCatFilter(null)}
          className={`text-xs px-3 py-1.5 rounded-full transition-all ${!catFilter ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
        >
          All ({items.length})
        </button>
        {categories.map((cat) => {
          const catCount = items.filter((i) => i.category === cat).length;
          const catDone = items.filter((i) => i.category === cat && counts[i.id] !== undefined && counts[i.id] !== "").length;
          return (
            <button
              key={cat}
              onClick={() => setCatFilter(catFilter === cat ? null : cat)}
              className={`text-xs px-3 py-1.5 rounded-full transition-all ${catFilter === cat ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
            >
              {cat} ({catDone}/{catCount})
            </button>
          );
        })}
      </div>

      {mode === "card" && current && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-400">{currentIndex + 1} of {filteredItems.length}{catFilter ? ` in ${catFilter}` : ""}</span>
            <div className="flex gap-2">
              <button onClick={prev} disabled={currentIndex === 0} className="text-sm text-gray-400 hover:text-gray-600 disabled:opacity-30">Prev</button>
              <button onClick={next} disabled={currentIndex >= filteredItems.length - 1} className="text-sm text-gray-400 hover:text-gray-600 disabled:opacity-30">Next</button>
            </div>
          </div>

          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{current.name}</h3>
          <p className="text-xs text-gray-400 mb-1">{current.category}</p>
          <p className="text-sm text-gray-500 mb-6">
            System says: <strong>{current.systemQty} {current.unit}</strong>
          </p>

          <div className="grid grid-cols-4 gap-2 mb-4">
            {[0, Math.round(current.systemQty * 0.5 * 10) / 10, current.systemQty, Math.round(current.systemQty * 1.5 * 10) / 10].map((q) => (
              <button
                key={q}
                onClick={() => quickCount(q)}
                className={`py-4 rounded-lg text-lg font-bold border transition-all active:scale-95 ${
                  counts[current.id] === String(q)
                    ? "bg-green-100 dark:bg-green-950/30 border-green-300 dark:border-green-700 text-green-700 dark:text-green-400"
                    : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                }`}
              >
                {q}
                <span className="block text-xs font-normal text-gray-400 mt-0.5">
                  {q === 0 ? "None" : q === current.systemQty ? "Matches" : `${current.unit}`}
                </span>
              </button>
            ))}
          </div>

          <div className="flex gap-2 mb-4">
            <input
              ref={inputRef}
              type="number"
              step="0.1"
              min="0"
              className="input flex-1 text-center text-lg py-3"
              placeholder={`Actual ${current.unit}`}
              value={counts[current.id] ?? ""}
              onChange={(e) => setCount(current.id, e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") next(); }}
            />
            <button
              onClick={matchSystem}
              className="px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 active:scale-95 transition-all"
            >
              Match
            </button>
          </div>

          {counts[current.id] !== undefined && counts[current.id] !== "" && (
            <div className="text-center">
              {(() => {
                const diff = parseFloat(counts[current.id]) - current.systemQty;
                if (Math.abs(diff) < 0.1) return <span className="text-green-600 font-medium">Matches system</span>;
                return <span className={`font-medium ${diff < 0 ? "text-red-600" : "text-orange-600"}`}>
                  {diff > 0 ? "+" : ""}{diff.toFixed(1)} {current.unit} difference
                </span>;
              })()}
            </div>
          )}
        </div>
      )}

      {mode === "card" && !current && (
        <div className="card p-6 text-center text-gray-400">
          {catFilter ? `No items in ${catFilter}` : "No items to count"}
        </div>
      )}

      {mode === "table" && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">Ingredient</th>
                <th className="table-header">Category</th>
                <th className="table-header">System</th>
                <th className="table-header">Actual</th>
                <th className="table-header">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredItems.map((item) => {
                const actual = counts[item.id] !== undefined && counts[item.id] !== "" ? parseFloat(counts[item.id]) : null;
                const diff = actual !== null ? actual - item.systemQty : null;
                return (
                  <tr key={item.id} className={`hover:bg-gray-50/50 dark:hover:bg-gray-800/50 ${diff !== null && Math.abs(diff) > 1 ? "bg-orange-50/50 dark:bg-orange-950/20" : ""}`}>
                    <td className="table-cell font-medium text-gray-900 dark:text-white">{item.name}</td>
                    <td className="table-cell text-gray-500">{item.category}</td>
                    <td className="table-cell">{item.systemQty} {item.unit}</td>
                    <td className="table-cell">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        className="input w-24"
                        placeholder="—"
                        value={counts[item.id] ?? ""}
                        onChange={(e) => setCount(item.id, e.target.value)}
                      />
                    </td>
                    <td className="table-cell">
                      {diff !== null && (
                        <span className={`font-medium ${Math.abs(diff) < 0.1 ? "text-green-600" : diff < 0 ? "text-red-600" : "text-orange-600"}`}>
                          {diff > 0 ? "+" : ""}{diff.toFixed(1)}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
