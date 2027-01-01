"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type UrgentItem = {
  id: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
  days: number;
  status: "expired" | "urgent";
};

export function UrgentItemRow({ item }: { item: UrgentItem }) {
  const router = useRouter();
  const [acting, setActing] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) return null;

  async function logWaste() {
    setActing("waste");
    await fetch("/api/waste", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ingredientId: item.ingredientId,
        quantity: item.quantity,
        unit: item.unit,
        category: "expired",
      }),
    });
    await fetch("/api/inventory/quarantine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId: item.id }),
    });
    setDone(true);
    router.refresh();
  }

  async function quarantine() {
    setActing("quarantine");
    await fetch("/api/inventory/quarantine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId: item.id }),
    });
    setDone(true);
    router.refresh();
  }

  return (
    <div className="px-5 py-3 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <span className="font-medium text-sm text-gray-900">{item.ingredientName}</span>
        <span className="text-xs text-gray-500 ml-2">
          {item.quantity.toFixed(1)} {item.unit}
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className={item.status === "expired" ? "badge-danger" : "badge-urgent"}>
          {item.days <= 0 ? "Expired" : `${item.days}d`}
        </span>
        {item.status === "expired" ? (
          <button
            onClick={logWaste}
            disabled={acting !== null}
            className="text-xs px-2.5 py-1 rounded-md bg-red-600 text-white hover:bg-red-700 active:scale-95 transition-all disabled:opacity-50"
          >
            {acting === "waste" ? "..." : "Waste it"}
          </button>
        ) : (
          <button
            onClick={quarantine}
            disabled={acting !== null}
            className="text-xs px-2.5 py-1 rounded-md bg-orange-500 text-white hover:bg-orange-600 active:scale-95 transition-all disabled:opacity-50"
          >
            {acting === "quarantine" ? "..." : "Quarantine"}
          </button>
        )}
      </div>
    </div>
  );
}

export function PushDishRow({ dish }: { dish: { name: string; margin: number; ingredients: string; portions: number; id: string; sellTarget: number; wasteAtRisk: number; expiringCount: number } }) {
  const [marked, setMarked] = useState(false);

  return (
    <div className="px-4 md:px-5 py-3">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <span className="font-medium text-sm text-gray-900 dark:text-white">{dish.name}</span>
          {dish.expiringCount > 1 && (
            <span className="ml-1.5 text-[10px] font-medium text-purple-700 dark:text-purple-400 bg-purple-100 dark:bg-purple-900 px-1.5 py-0.5 rounded-full">
              {dish.expiringCount}x
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="badge-fresh">{dish.margin}%</span>
          <button
            onClick={() => setMarked(!marked)}
            className={`text-xs px-2.5 py-1 rounded-md transition-all active:scale-95 ${
              marked
                ? "bg-green-100 text-green-700 border border-green-200"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {marked ? "On special" : "Push it"}
          </button>
        </div>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
        Sell {dish.sellTarget} to save ₹{dish.wasteAtRisk} · {dish.ingredients}
      </p>
    </div>
  );
}
