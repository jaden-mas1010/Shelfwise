"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Ingredient = { id: string; name: string; unit: string; typicalShelfDays: number };

export function QuickAdd({ ingredients }: { ingredients: Ingredient[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [ingredientId, setIngredientId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [expiryDays, setExpiryDays] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  const selected = ingredients.find((i) => i.id === ingredientId);

  async function submit() {
    if (!ingredientId || !quantity) return;
    setSaving(true);
    const res = await fetch("/api/inventory/quick-add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ingredientId,
        quantity: parseFloat(quantity),
        expiryDays: expiryDays ? parseInt(expiryDays) : undefined,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (data.ok) {
      setSuccess(`Added ${quantity} ${selected?.unit || ""} of ${selected?.name}`);
      setIngredientId("");
      setQuantity("");
      setExpiryDays("");
      router.refresh();
      setTimeout(() => setSuccess(""), 3000);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary text-sm">
        + Quick Add
      </button>
    );
  }

  return (
    <div className="card p-4 w-80">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Quick Add Stock</h3>
        <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-lg">&times;</button>
      </div>

      {success && (
        <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2 mb-3">
          <p className="text-xs text-green-700 dark:text-green-300">{success}</p>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="label">Ingredient</label>
          <select className="input" value={ingredientId} onChange={(e) => {
            setIngredientId(e.target.value);
            const ing = ingredients.find((i) => i.id === e.target.value);
            if (ing) setExpiryDays(String(ing.typicalShelfDays));
          }}>
            <option value="">Select...</option>
            {ingredients.map((i) => (
              <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">Quantity {selected && `(${selected.unit})`}</label>
            <input className="input" type="number" step="0.1" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="5" />
          </div>
          <div>
            <label className="label">Expires in (days)</label>
            <input className="input" type="number" min="1" value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} placeholder="7" />
          </div>
        </div>
        <button onClick={submit} disabled={saving || !ingredientId || !quantity} className="btn-primary w-full">
          {saving ? "Adding..." : "Add Stock"}
        </button>
      </div>
    </div>
  );
}
