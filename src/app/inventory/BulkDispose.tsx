"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";

export function BulkDispose({ expiredCount }: { expiredCount: number }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<number | null>(null);

  if (expiredCount === 0 && result === null) return null;

  async function dispose() {
    if (!confirm(`Dispose all ${expiredCount} expired batch${expiredCount !== 1 ? "es" : ""}? This will log them as waste and remove them from inventory.`)) return;
    setLoading(true);
    const res = await fetch("/api/inventory/bulk-dispose", { method: "POST" });
    const data = await res.json();
    setResult(data.disposed);
    setLoading(false);
    toast(`Disposed ${data.disposed} expired batch${data.disposed !== 1 ? "es" : ""}`);
    router.refresh();
  }

  if (result !== null) {
    return (
      <div className="mb-4 p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 text-sm text-green-700 dark:text-green-400">
        Disposed {result} expired batch{result !== 1 ? "es" : ""} and logged as waste.
      </div>
    );
  }

  return (
    <button
      onClick={dispose}
      disabled={loading}
      className="mb-4 w-full p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors text-left"
    >
      {loading ? "Disposing..." : `🗑️ Dispose all ${expiredCount} expired batch${expiredCount !== 1 ? "es" : ""} — log as waste and clear`}
    </button>
  );
}
