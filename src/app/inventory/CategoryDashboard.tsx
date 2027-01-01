"use client";

import { useState } from "react";
import Link from "next/link";

type CategoryStat = {
  category: string;
  batchCount: number;
  totalValue: number;
  expiredCount: number;
  urgentCount: number;
  watchCount: number;
  freshCount: number;
  topIngredients: string[];
};

export function CategoryDashboard({ categories }: { categories: CategoryStat[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (categories.length === 0) return null;

  const totalValue = categories.reduce((s, c) => s + c.totalValue, 0);

  return (
    <div className="mb-6">
      <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">By Category</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {categories.map((cat) => {
          const isOpen = expanded === cat.category;
          const pct = totalValue > 0 ? (cat.totalValue / totalValue) * 100 : 0;
          const hasIssues = cat.expiredCount > 0 || cat.urgentCount > 0;

          return (
            <button
              key={cat.category}
              onClick={() => setExpanded(isOpen ? null : cat.category)}
              className={`card p-4 text-left transition-all hover:ring-2 hover:ring-gray-200 dark:hover:ring-gray-700 ${
                isOpen ? "ring-2 ring-blue-500 dark:ring-blue-400" : ""
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold text-gray-900 dark:text-white capitalize">{cat.category}</span>
                <span className="text-xs text-gray-400">{cat.batchCount}</span>
              </div>
              <div className="text-lg font-bold text-gray-900 dark:text-white">₹{cat.totalValue.toFixed(0)}</div>
              <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-blue-500 dark:bg-blue-400 rounded-full" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex gap-2 mt-2">
                {cat.expiredCount > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400">{cat.expiredCount} expired</span>
                )}
                {cat.urgentCount > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-400">{cat.urgentCount} urgent</span>
                )}
                {!hasIssues && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400">All good</span>
                )}
              </div>
              {isOpen && cat.topIngredients.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wide">Top items</span>
                  <div className="mt-1 space-y-0.5">
                    {cat.topIngredients.map((name) => (
                      <p key={name} className="text-xs text-gray-600 dark:text-gray-300">{name}</p>
                    ))}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
