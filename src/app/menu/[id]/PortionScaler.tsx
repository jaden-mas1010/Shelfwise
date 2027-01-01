"use client";

import { useState } from "react";

type IngredientCost = { name: string; qty: number; unit: string; unitCost: number; lineCost: number };

export function PortionScaler({ ingredients, totalCost, menuPrice }: { ingredients: IngredientCost[]; totalCost: number; menuPrice: number }) {
  const [portions, setPortions] = useState(1);

  if (ingredients.length === 0 || totalCost === 0) return null;

  const scaledTotal = totalCost * portions;
  const revenue = menuPrice * portions;
  const profit = revenue - scaledTotal;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-900 dark:text-white">Portion Scaler</h2>
        <div className="flex items-center gap-2">
          {[1, 5, 10, 25, 50].map((n) => (
            <button
              key={n}
              onClick={() => setPortions(n)}
              className={`text-xs px-2.5 py-1 rounded-md transition-all ${portions === n ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
            >
              {n}x
            </button>
          ))}
          <input
            type="number"
            min="1"
            max="999"
            className="input w-16 text-center text-sm py-1"
            value={portions}
            onChange={(e) => setPortions(Math.max(1, parseInt(e.target.value) || 1))}
          />
        </div>
      </div>

      <div className="space-y-1.5 mb-4">
        {ingredients.map((ic) => (
          <div key={ic.name} className="flex items-center justify-between text-sm">
            <span className="text-gray-700 dark:text-gray-300">{ic.name}</span>
            <span className="text-gray-900 dark:text-white font-medium">
              {(ic.qty * portions).toFixed(1)} {ic.unit}
              <span className="text-gray-400 ml-2">₹{(ic.lineCost * portions).toFixed(2)}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-100 dark:border-gray-800 pt-3 space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400">Total ingredient cost</span>
          <span className="font-bold text-gray-900 dark:text-white">₹{scaledTotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400">Revenue ({portions} x ₹{menuPrice.toFixed(2)})</span>
          <span className="font-medium text-gray-900 dark:text-white">₹{revenue.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400">Profit</span>
          <span className={`font-bold ${profit >= 0 ? "text-green-600" : "text-red-600"}`}>₹{profit.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
