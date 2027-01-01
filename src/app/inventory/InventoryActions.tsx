"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function InventoryActions({ batchId, ingredientName }: { batchId: string; ingredientName: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function quarantine() {
    if (!confirm(`Quarantine this batch of ${ingredientName}?`)) return;
    setLoading(true);
    await fetch("/api/inventory/quarantine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId }),
    });
    router.refresh();
  }

  return (
    <button onClick={quarantine} disabled={loading} className="text-xs text-red-600 hover:text-red-800 font-medium">
      {loading ? "..." : "Quarantine"}
    </button>
  );
}
