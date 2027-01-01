"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Settings = {
  restaurantName: string;
  cuisineType: string;
  aiProvider: string;
  aiApiKey: string;
  aiModel: string;
  weeklyWasteBudget: number;
};

export function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function update(field: keyof Settings, value: string) {
    setForm({ ...form, [field]: value });
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="max-w-xl space-y-6">
      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Restaurant</h2>
        <div className="space-y-3">
          <div>
            <label className="label">Restaurant Name</label>
            <input className="input" value={form.restaurantName} onChange={(e) => update("restaurantName", e.target.value)} />
          </div>
          <div>
            <label className="label">Cuisine Type</label>
            <select className="input" value={form.cuisineType} onChange={(e) => update("cuisineType", e.target.value)}>
              <option value="">Select...</option>
              {["Indian", "Italian", "Chinese", "American", "Mexican", "Mediterranean", "Japanese", "British", "French", "Mixed"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Waste Goals</h2>
        <div className="space-y-3">
          <div>
            <label className="label">Weekly Waste Budget ($)</label>
            <input
              className="input"
              type="number"
              min="0"
              step="5"
              value={form.weeklyWasteBudget || ""}
              onChange={(e) => setForm({ ...form, weeklyWasteBudget: parseFloat(e.target.value) || 0 })}
              placeholder="e.g. 100"
            />
            <p className="text-xs text-gray-400 mt-1">Set a weekly waste target to track progress on the dashboard and trends page. Set to 0 to disable.</p>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">AI Configuration</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Needed for menu photo scanning. Everything else works without AI.</p>
        <div className="space-y-3">
          <div>
            <label className="label">Provider</label>
            <select className="input" value={form.aiProvider} onChange={(e) => update("aiProvider", e.target.value)}>
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
            </select>
          </div>
          <div>
            <label className="label">API Key</label>
            <input className="input" type="password" value={form.aiApiKey} onChange={(e) => update("aiApiKey", e.target.value)} placeholder="sk-..." />
          </div>
          <div>
            <label className="label">Model</label>
            <input className="input" value={form.aiModel} onChange={(e) => update("aiModel", e.target.value)} placeholder="gpt-4o-mini" />
          </div>
        </div>
      </div>

      <button onClick={save} disabled={saving} className="btn-primary">
        {saving ? "Saving..." : saved ? "Saved ✓" : "Save Settings"}
      </button>

      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Data & Export</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">Export Inventory</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Download current stock as CSV</p>
            </div>
            <a href="/api/export?type=inventory" className="btn-secondary text-xs">Download</a>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">Export Waste Log</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Download all waste records as CSV</p>
            </div>
            <a href="/api/export?type=waste" className="btn-secondary text-xs">Download</a>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">Export Menu</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Download dishes and ingredients as CSV</p>
            </div>
            <a href="/api/export?type=menu" className="btn-secondary text-xs">Download</a>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Keyboard Shortcuts</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Press <kbd className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-xs font-mono border border-gray-200 dark:border-gray-700">?</kbd> anywhere to see all shortcuts.</p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[["D", "Dashboard"], ["I", "Inventory"], ["M", "Menu"], ["C", "Calendar"], ["R", "Receiving"], ["S", "Shopping"], ["W", "Waste"], ["T", "Stock Take"]].map(([key, label]) => (
            <div key={key} className="flex items-center justify-between py-1">
              <span className="text-gray-600 dark:text-gray-400">{label}</span>
              <kbd className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-xs font-mono text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">{key}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
