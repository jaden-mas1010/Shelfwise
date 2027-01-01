"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type PrepDish = {
  id: string;
  name: string;
  category: string;
  price: number;
  prepTime: number | null;
  maxPortions: number;
  recommended: number;
  expiringCount: number;
  ingredients: {
    name: string;
    available: number;
    perPortion: number;
    unit: string;
    limiting: boolean;
    expiringQty: number;
    daysLeft: number | null;
    status: string;
  }[];
};

export function PrepActions({ dishes, variant }: { dishes: PrepDish[]; variant: "urgent" | "normal" }) {
  const router = useRouter();
  const [prepping, setPrepping] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  async function prep(dishId: string, portions: number) {
    setPrepping(dishId);
    try {
      const res = await fetch("/api/prep/deduct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menuItemId: dishId, portions }),
      });
      const data = await res.json();
      if (data.ok) {
        setFeedback((prev) => ({ ...prev, [dishId]: `Prepped ${portions}! Stock deducted.` }));
        setTimeout(() => {
          setFeedback((prev) => { const n = { ...prev }; delete n[dishId]; return n; });
          router.refresh();
        }, 2000);
      }
    } catch {}
    setPrepping(null);
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {dishes.map((dish) => (
        <div
          key={dish.id}
          className={`card p-4 ${
            variant === "urgent"
              ? "border-orange-200 bg-orange-50/30 dark:bg-orange-950/20 dark:border-orange-800"
              : ""
          }`}
        >
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white">{dish.name}</h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {dish.category} · ₹{dish.price}
                {dish.prepTime ? ` · ${dish.prepTime}min` : ""}
              </span>
            </div>
            <div className="text-right">
              <span className={`text-2xl font-bold ${
                dish.maxPortions < 5 ? "text-orange-500" : "text-green-600"
              }`}>
                {dish.maxPortions}
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400">max</p>
            </div>
          </div>

          {dish.expiringCount > 0 && (
            <div className="bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-md px-3 py-1.5 mb-3">
              <span className="text-xs text-orange-700 dark:text-orange-300">
                Uses {dish.expiringCount} expiring ingredient{dish.expiringCount !== 1 ? "s" : ""} — prep first
              </span>
            </div>
          )}

          <div className="bg-green-50 dark:bg-green-950 rounded-md px-3 py-1.5 mb-3 flex items-center justify-between">
            <span className="text-xs text-green-700 dark:text-green-300">Recommended</span>
            <span className="text-sm font-bold text-green-800 dark:text-green-200">{dish.recommended} portions</span>
          </div>

          <div className="space-y-1 mb-3">
            {dish.ingredients.map((ing) => (
              <div key={ing.name} className="flex items-center justify-between text-xs">
                <span className={
                  ing.expiringQty > 0
                    ? "text-orange-700 dark:text-orange-400 font-medium"
                    : ing.limiting
                    ? "text-red-600 font-medium"
                    : "text-gray-500 dark:text-gray-400"
                }>
                  {ing.name}
                  {ing.expiringQty > 0 && ing.daysLeft !== null && ` (${ing.daysLeft}d)`}
                  {ing.limiting && " ⚠"}
                </span>
                <span className="text-gray-400 dark:text-gray-500">
                  {ing.available}{ing.unit} / {ing.perPortion}{ing.unit} per
                </span>
              </div>
            ))}
          </div>

          {feedback[dish.id] && (
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2 mb-2">
              <p className="text-xs text-green-700 dark:text-green-300">{feedback[dish.id]}</p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={() => prep(dish.id, dish.recommended)}
              disabled={prepping === dish.id}
              className="text-xs px-3 py-1.5 rounded-md font-medium bg-green-600 text-white hover:bg-green-700 active:scale-95 transition-all disabled:opacity-50"
            >
              {prepping === dish.id ? "..." : `Prep ${dish.recommended}`}
            </button>
            <button
              onClick={() => prep(dish.id, 1)}
              disabled={prepping === dish.id}
              className="text-xs px-2.5 py-1.5 rounded-md font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 active:scale-95 transition-all disabled:opacity-50"
            >
              Prep 1
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
