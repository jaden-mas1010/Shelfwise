"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type IngredientOption = { id: string; name: string; unit: string };
type RecipeRow = { ingredientId: string; name: string; quantity: number; unit: string };

export function RecipeEditor({
  menuItemId,
  dishName,
  existing,
  allIngredients,
}: {
  menuItemId: string;
  dishName: string;
  existing: RecipeRow[];
  allIngredients: IngredientOption[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<RecipeRow[]>(existing);
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  function addRow(ing: IngredientOption) {
    if (rows.find((r) => r.ingredientId === ing.id)) return;
    setRows([...rows, { ingredientId: ing.id, name: ing.name, quantity: 0, unit: ing.unit }]);
  }

  function updateQty(index: number, qty: number) {
    const updated = [...rows];
    updated[index] = { ...updated[index], quantity: qty };
    setRows(updated);
  }

  function removeRow(index: number) {
    setRows(rows.filter((_, i) => i !== index));
  }

  async function suggestRecipe() {
    setSuggesting(true);
    const res = await fetch("/api/menu/suggest-recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dishName }),
    });
    const data = await res.json();
    if (data.ingredients) {
      setRows(data.ingredients);
    }
    setSuggesting(false);
  }

  async function save() {
    setSaving(true);
    await fetch(`/api/menu/${menuItemId}/recipe`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: rows }),
    });
    setSaving(false);
    router.refresh();
  }

  const unused = allIngredients.filter((i) => !rows.find((r) => r.ingredientId === i.id));

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-900 dark:text-white">Edit Recipe</h2>
        <button onClick={suggestRecipe} disabled={suggesting} className="btn-secondary text-xs">
          {suggesting ? "Thinking..." : "✨ Auto-suggest"}
        </button>
      </div>

      <div className="space-y-2 mb-4">
        {rows.map((row, i) => (
          <div key={row.ingredientId} className="flex items-center gap-2">
            <span className="text-sm text-gray-900 dark:text-white flex-1">{row.name}</span>
            <input
              type="number"
              step="0.1"
              min="0"
              className="input w-24"
              value={row.quantity}
              onChange={(e) => updateQty(i, parseFloat(e.target.value) || 0)}
            />
            <span className="text-xs text-gray-500 w-8">{row.unit}</span>
            <button onClick={() => removeRow(i)} className="text-gray-400 hover:text-red-500">×</button>
          </div>
        ))}
      </div>

      {unused.length > 0 && (
        <div className="mb-4">
          <p className="text-xs text-gray-500 mb-2">Add ingredient:</p>
          <div className="flex flex-wrap gap-1">
            {unused.slice(0, 12).map((i) => (
              <button key={i.id} onClick={() => addRow(i)} className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer">
                + {i.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <button onClick={save} disabled={saving} className="btn-primary w-full">
        {saving ? "Saving..." : "Save Recipe"}
      </button>
    </div>
  );
}
