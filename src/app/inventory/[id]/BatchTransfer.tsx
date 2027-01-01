"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";

type Batch = { id: string; quantity: number; unit: string; storageLocation: string | null; expiryDate: string; days: number };

const LOCATIONS = ["Walk-in Fridge", "Walk-in Freezer", "Dry Store", "Prep Station", "Line Fridge"];

export function BatchTransfer({ batches }: { batches: Batch[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [transferring, setTransferring] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);

  async function transfer(batchId: string) {
    setSaving(true);
    await fetch("/api/inventory/transfer", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId, location }),
    });
    setSaving(false);
    setTransferring(null);
    setLocation("");
    toast(`Moved to ${location || "unassigned"}`);
    router.refresh();
  }

  if (batches.length === 0) return null;

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
        <h2 className="font-semibold text-gray-900 dark:text-white">Transfer Batches</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Move batches between storage locations</p>
      </div>
      <div className="divide-y divide-gray-100 dark:divide-gray-800">
        {batches.map((b) => (
          <div key={b.id} className="px-5 py-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">{b.quantity.toFixed(1)} {b.unit}</span>
                <span className={`ml-2 text-xs ${b.days <= 0 ? "text-red-500" : b.days <= 3 ? "text-orange-500" : "text-gray-400"}`}>
                  {b.days <= 0 ? "Expired" : `${b.days}d left`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">{b.storageLocation || "Unassigned"}</span>
                <button
                  onClick={() => { setTransferring(b.id); setLocation(b.storageLocation || ""); }}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Move
                </button>
              </div>
            </div>
            {transferring === b.id && (
              <div className="mt-2 flex items-center gap-2">
                <select
                  className="input text-sm py-1.5 flex-1"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                >
                  <option value="">— Unassigned —</option>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
                <button
                  onClick={() => transfer(b.id)}
                  disabled={saving}
                  className="btn-primary text-xs py-1.5"
                >
                  {saving ? "..." : "Save"}
                </button>
                <button
                  onClick={() => { setTransferring(null); setLocation(""); }}
                  className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
