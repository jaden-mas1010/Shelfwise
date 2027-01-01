"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function IngredientNotes({ ingredientId, notes, tags }: { ingredientId: string; notes: string; tags: string[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [currentNotes, setCurrentNotes] = useState(notes);
  const [currentTags, setCurrentTags] = useState(tags.join(", "));
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    await fetch("/api/inventory/notes", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredientId, notes: currentNotes, tags: currentTags }),
    });
    setSaving(false);
    setEditing(false);
    router.refresh();
  }

  if (!editing) {
    return (
      <div className="card p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-gray-900 dark:text-white text-sm">Notes & Tags</h2>
          <button onClick={() => setEditing(true)} className="text-xs text-gray-500 hover:text-gray-900 dark:hover:text-white">Edit</button>
        </div>
        {notes ? (
          <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{notes}</p>
        ) : (
          <p className="text-sm text-gray-400 italic">No notes yet.</p>
        )}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {tags.map((t) => (
              <span key={t} className="badge bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400">{t}</span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="card p-5">
      <h2 className="font-semibold text-gray-900 dark:text-white text-sm mb-3">Notes & Tags</h2>
      <textarea
        className="input mb-3 h-20 resize-none"
        value={currentNotes}
        onChange={(e) => setCurrentNotes(e.target.value)}
        placeholder="Storage tips, allergen info, supplier preferences..."
      />
      <label className="label">Tags (comma-separated)</label>
      <input
        className="input mb-3"
        value={currentTags}
        onChange={(e) => setCurrentTags(e.target.value)}
        placeholder="organic, local, allergen, seasonal..."
      />
      <div className="flex gap-2">
        <button onClick={save} disabled={saving} className="btn-primary text-sm">{saving ? "Saving..." : "Save"}</button>
        <button onClick={() => { setEditing(false); setCurrentNotes(notes); setCurrentTags(tags.join(", ")); }} className="btn-secondary text-sm">Cancel</button>
      </div>
    </div>
  );
}
