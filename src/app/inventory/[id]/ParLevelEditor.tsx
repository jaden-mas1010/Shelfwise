"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";

export function ParLevelEditor({ ingredientId, parLevel, shelfDays, unit }: { ingredientId: string; parLevel: number; shelfDays: number; unit: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [par, setPar] = useState(String(parLevel));
  const [days, setDays] = useState(String(shelfDays));
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    await fetch("/api/ingredients/update", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ingredientId, parLevel: parseFloat(par) || 0, typicalShelfDays: parseInt(days) || 7 }),
    });
    setSaving(false);
    setEditing(false);
    toast("Settings updated");
    router.refresh();
  }

  if (!editing) {
    return (
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900 dark:text-white">Settings</h2>
          <button onClick={() => setEditing(true)} className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Edit</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase block">Par Level</span>
            <span className="text-lg font-bold text-gray-900 dark:text-white">{parLevel > 0 ? `${parLevel} ${unit}` : "Not set"}</span>
          </div>
          <div>
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase block">Shelf Life</span>
            <span className="text-lg font-bold text-gray-900 dark:text-white">{shelfDays} days</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Settings</h2>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="label">Par Level ({unit})</label>
          <input className="input" type="number" step="0.1" min="0" value={par} onChange={(e) => setPar(e.target.value)} placeholder="Min stock level" />
          <p className="text-xs text-gray-400 mt-1">Alerts when stock drops below this</p>
        </div>
        <div>
          <label className="label">Typical Shelf Life (days)</label>
          <input className="input" type="number" min="1" value={days} onChange={(e) => setDays(e.target.value)} />
          <p className="text-xs text-gray-400 mt-1">Default expiry for new batches</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={save} disabled={saving} className="btn-primary text-sm">{saving ? "Saving..." : "Save"}</button>
        <button onClick={() => setEditing(false)} className="btn-secondary text-sm">Cancel</button>
      </div>
    </div>
  );
}
