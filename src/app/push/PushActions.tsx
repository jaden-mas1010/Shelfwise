"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type PushDish = {
  id: string;
  name: string;
  category: string;
  price: number;
  margin: number;
  foodCostPercent: number;
  ingredientCost: number;
  portionsPossible: number;
  isTopPick: boolean;
  sellTarget: number;
  wasteAtRisk: number;
  savingsIfSold: number;
  expiringCount: number;
  expiringIngredients: { name: string; requiredQty: number; unit: string; daysLeft: number; status: string; wasteRisk: number }[];
};

function loadSpecials(): Set<string> {
  try {
    const stored = localStorage.getItem("shelfwise_specials");
    if (!stored) return new Set();
    const { ids, date } = JSON.parse(stored);
    if (date !== new Date().toISOString().split("T")[0]) return new Set();
    return new Set(ids);
  } catch { return new Set(); }
}

function saveSpecials(ids: Set<string>) {
  try {
    localStorage.setItem("shelfwise_specials", JSON.stringify({
      ids: [...ids],
      date: new Date().toISOString().split("T")[0],
    }));
  } catch {}
}

function DiscountCalc({ price, ingredientCost, wasteAtRisk }: { price: number; ingredientCost: number; wasteAtRisk: number }) {
  const [discount, setDiscount] = useState(15);
  const discountedPrice = price * (1 - discount / 100);
  const discountedMargin = discountedPrice - ingredientCost;
  const lossPerPlate = price * (discount / 100);

  return (
    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 mt-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Discount calculator</span>
        <span className="text-sm font-bold text-gray-900 dark:text-white">{discount}% off</span>
      </div>
      <input
        type="range"
        min="5"
        max="50"
        step="5"
        value={discount}
        onChange={(e) => setDiscount(parseInt(e.target.value))}
        className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
      />
      <div className="grid grid-cols-3 gap-2 mt-2 text-center">
        <div>
          <p className="text-xs text-gray-400">New price</p>
          <p className="text-sm font-bold text-gray-900 dark:text-white">₹{discountedPrice.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">You lose/plate</p>
          <p className="text-sm font-bold text-red-600">-₹{lossPerPlate.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Still profit</p>
          <p className={`text-sm font-bold ${discountedMargin > 0 ? "text-green-600" : "text-red-600"}`}>
            ₹{discountedMargin.toFixed(2)}
          </p>
        </div>
      </div>
      {discountedMargin > 0 && (
        <p className="text-xs text-green-700 dark:text-green-400 mt-2 text-center">
          Worth it — you still profit ₹{discountedMargin.toFixed(2)}/plate and save ₹{wasteAtRisk.toFixed(2)} in waste
        </p>
      )}
      {discountedMargin <= 0 && (
        <p className="text-xs text-red-600 mt-2 text-center">
          Too deep — you&apos;d lose money per plate. Try a smaller discount.
        </p>
      )}
    </div>
  );
}

export function PushActions({ dishes }: { dishes: PushDish[] }) {
  const [specials, setSpecials] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState(false);
  const [showCalc, setShowCalc] = useState<string | null>(null);
  const [soldFeedback, setSoldFeedback] = useState<Record<string, string>>({});
  const [deducting, setDeducting] = useState<string | null>(null);

  useEffect(() => {
    setSpecials(loadSpecials());
    setMounted(true);
  }, []);

  async function deductPrep(dishId: string, portions: number) {
    setDeducting(dishId);
    try {
      const res = await fetch("/api/prep/deduct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menuItemId: dishId, portions }),
      });
      const data = await res.json();
      if (data.ok) {
        const summary = data.deductions.map((d: { ingredient: string; deducted: number; unit: string }) =>
          `${d.ingredient}: -${d.deducted}${d.unit}`
        ).join(", ");
        setSoldFeedback((prev) => ({ ...prev, [dishId]: `Sold ${portions}! Deducted: ${summary}` }));
        setTimeout(() => setSoldFeedback((prev) => { const n = { ...prev }; delete n[dishId]; return n; }), 5000);
      }
    } catch {}
    setDeducting(null);
  }

  function toggleSpecial(id: string) {
    setSpecials((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveSpecials(next);
      return next;
    });
  }

  const specialCount = specials.size;

  return (
    <>
      {specialCount > 0 && (
        <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg px-4 py-3 mb-4 flex items-center justify-between">
          <span className="text-sm text-green-800 dark:text-green-300">
            <strong>{specialCount}</strong> dish{specialCount !== 1 ? "es" : ""} marked as today&apos;s specials
          </span>
          <button
            onClick={() => { const empty = new Set<string>(); setSpecials(empty); saveSpecials(empty); }}
            className="text-xs text-green-600 hover:text-green-800"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {dishes.map((dish) => {
          const isSpecial = specials.has(dish.id);
          return (
            <div
              key={dish.id}
              className={`card p-4 md:p-5 transition-all ${
                isSpecial
                  ? "border-green-300 bg-green-50/50 dark:bg-green-950/50 ring-1 ring-green-200"
                  : dish.isTopPick
                  ? "border-green-200 bg-green-50/30 dark:bg-green-950/30 ring-1 ring-green-200"
                  : ""
              }`}
            >
              {/* Top badges */}
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {dish.isTopPick && !isSpecial && (
                  <span className="text-xs font-medium text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900 px-2 py-0.5 rounded-full">Top Pick</span>
                )}
                {isSpecial && (
                  <span className="text-xs font-medium text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900 px-2 py-0.5 rounded-full">On Special Today</span>
                )}
                {dish.expiringCount > 1 && (
                  <span className="text-xs font-medium text-purple-700 dark:text-purple-400 bg-purple-100 dark:bg-purple-900 px-2 py-0.5 rounded-full">
                    {dish.expiringCount}x Save — uses {dish.expiringCount} expiring items
                  </span>
                )}
              </div>

              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white text-lg">{dish.name}</h3>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{dish.category}</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-gray-900 dark:text-white">₹{dish.price}</span>
                  <div className={`text-xs font-medium mt-0.5 ${dish.foodCostPercent > 35 ? "text-red-600" : dish.foodCostPercent > 30 ? "text-orange-600" : "text-green-600"}`}>
                    {dish.foodCostPercent}% food cost
                  </div>
                </div>
              </div>

              {/* Sell target */}
              <div className="bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-lg px-3 py-2 mb-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-orange-800 dark:text-orange-300">
                    Sell <strong>{dish.sellTarget}</strong> to save stock
                  </span>
                  <span className="text-xs text-orange-600 dark:text-orange-400">
                    ₹{dish.wasteAtRisk} at risk
                  </span>
                </div>
              </div>

              {/* Expiring ingredients */}
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 mb-3">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-2">Uses expiring stock</p>
                {dish.expiringIngredients.map((ing) => (
                  <div key={ing.name} className="flex items-center justify-between py-1">
                    <span className="text-sm text-gray-700 dark:text-gray-300">{ing.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 dark:text-gray-400">{ing.requiredQty}{ing.unit}/portion</span>
                      <span className={ing.status === "urgent" ? "badge-urgent" : "badge-watch"}>
                        {ing.daysLeft}d
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Discount calculator toggle */}
              {showCalc === dish.id && (
                <DiscountCalc price={dish.price} ingredientCost={dish.ingredientCost} wasteAtRisk={dish.wasteAtRisk} />
              )}

              {/* Sold feedback */}
              {soldFeedback[dish.id] && (
                <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2 mt-3">
                  <p className="text-xs text-green-700 dark:text-green-300">{soldFeedback[dish.id]}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    ₹{dish.ingredientCost} cost · <strong>{dish.portionsPossible}</strong> possible
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => deductPrep(dish.id, 1)}
                    disabled={deducting === dish.id}
                    className="text-xs px-2.5 py-1.5 rounded-md font-medium bg-blue-600 text-white hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50"
                  >
                    {deducting === dish.id ? "..." : "Sold 1"}
                  </button>
                  <button
                    onClick={() => setShowCalc(showCalc === dish.id ? null : dish.id)}
                    className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  >
                    {showCalc === dish.id ? "Hide calc" : "Discount?"}
                  </button>
                  <Link href={`/menu/${dish.id}`} className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                    Recipe
                  </Link>
                  <button
                    onClick={() => toggleSpecial(dish.id)}
                    className={`text-xs px-3 py-1.5 rounded-md font-medium transition-all active:scale-95 ${
                      isSpecial
                        ? "bg-green-600 text-white hover:bg-green-700"
                        : "bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100"
                    }`}
                  >
                    {isSpecial ? "On special" : "Push it"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
