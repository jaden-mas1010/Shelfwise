"use client";

import { useState } from "react";

type Variance = {
  ingredientName: string;
  category: string;
  takesCount: number;
  avgDifference: number;
  totalDifference: number;
  lastDifference: number;
  lastTakeDate: string;
  unit: string;
  trend: "improving" | "worsening" | "stable";
};

type StockTakeDetail = {
  id: string;
  date: string;
  takenBy: string | null;
  itemCount: number;
  totalVariance: number;
  items: { name: string; systemQty: number; actualQty: number; difference: number; unit: string }[];
};

export function VarianceReport({
  variances,
  stockTakes,
}: {
  variances: Variance[];
  stockTakes: StockTakeDetail[];
}) {
  const [expandedTake, setExpandedTake] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"total" | "avg" | "recent">("total");

  if (variances.length === 0 && stockTakes.length === 0) return null;

  const sorted = [...variances].sort((a, b) => {
    if (sortBy === "total") return Math.abs(b.totalDifference) - Math.abs(a.totalDifference);
    if (sortBy === "avg") return Math.abs(b.avgDifference) - Math.abs(a.avgDifference);
    return Math.abs(b.lastDifference) - Math.abs(a.lastDifference);
  });

  const totalShrink = variances.filter((v) => v.totalDifference < 0).reduce((s, v) => s + v.totalDifference, 0);
  const totalOver = variances.filter((v) => v.totalDifference > 0).reduce((s, v) => s + v.totalDifference, 0);
  const worstOffenders = sorted.filter((v) => Math.abs(v.totalDifference) > 1).slice(0, 5);

  return (
    <div className="mt-8">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Variance Analysis</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Stock Takes</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">{stockTakes.length}</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Items Tracked</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">{variances.length}</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total Shrinkage</span>
          <span className={`text-2xl font-bold ${totalShrink < 0 ? "text-red-600" : "text-green-600"}`}>
            {totalShrink < 0 ? `${totalShrink.toFixed(1)}` : "0"}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">units missing</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Over-Count</span>
          <span className={`text-2xl font-bold ${totalOver > 0 ? "text-orange-600" : "text-green-600"}`}>
            {totalOver > 0 ? `+${totalOver.toFixed(1)}` : "0"}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">units over system</span>
        </div>
      </div>

      {/* Worst offenders */}
      {worstOffenders.length > 0 && (
        <div className="card overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 dark:text-white">Biggest Discrepancies</h3>
            <div className="flex gap-1">
              {(["total", "avg", "recent"] as const).map((key) => (
                <button
                  key={key}
                  onClick={() => setSortBy(key)}
                  className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
                    sortBy === key
                      ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  {key === "total" ? "Total" : key === "avg" ? "Average" : "Recent"}
                </button>
              ))}
            </div>
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">Ingredient</th>
                <th className="table-header">Category</th>
                <th className="table-header">Counts</th>
                <th className="table-header">Avg Diff</th>
                <th className="table-header">Total Diff</th>
                <th className="table-header">Last Diff</th>
                <th className="table-header">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {worstOffenders.map((v) => (
                <tr key={v.ingredientName} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                  <td className="table-cell font-medium text-gray-900 dark:text-white">{v.ingredientName}</td>
                  <td className="table-cell capitalize">{v.category}</td>
                  <td className="table-cell">{v.takesCount}</td>
                  <td className="table-cell">
                    <span className={v.avgDifference < 0 ? "text-red-600" : v.avgDifference > 0 ? "text-orange-600" : ""}>
                      {v.avgDifference > 0 ? "+" : ""}{v.avgDifference.toFixed(1)} {v.unit}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className={`font-medium ${v.totalDifference < 0 ? "text-red-600" : v.totalDifference > 0 ? "text-orange-600" : ""}`}>
                      {v.totalDifference > 0 ? "+" : ""}{v.totalDifference.toFixed(1)} {v.unit}
                    </span>
                  </td>
                  <td className="table-cell">
                    {v.lastDifference > 0 ? "+" : ""}{v.lastDifference.toFixed(1)} {v.unit}
                  </td>
                  <td className="table-cell">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      v.trend === "improving" ? "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400" :
                      v.trend === "worsening" ? "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400" :
                      "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                    }`}>
                      {v.trend === "improving" ? "↓ Improving" : v.trend === "worsening" ? "↑ Worsening" : "— Stable"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Stock take history with expandable details */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-white">Stock Take History</h3>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {stockTakes.map((st) => (
            <div key={st.id}>
              <button
                onClick={() => setExpandedTake(expandedTake === st.id ? null : st.id)}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors"
              >
                <div className="text-left">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {new Date(st.date).toLocaleDateString("en-IN")}
                  </span>
                  {st.takenBy && <span className="text-xs text-gray-400 ml-2">by {st.takenBy}</span>}
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {st.itemCount} items counted
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium ${st.totalVariance > 1 ? "text-orange-600" : st.totalVariance > 0 ? "text-gray-600 dark:text-gray-400" : "text-green-600"}`}>
                    {st.totalVariance > 0 ? `${st.totalVariance.toFixed(1)} units off` : "All matched"}
                  </span>
                  <span className="text-gray-400 text-xs">{expandedTake === st.id ? "▲" : "▼"}</span>
                </div>
              </button>
              {expandedTake === st.id && (
                <div className="px-5 pb-4">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="text-xs text-gray-500 dark:text-gray-400 font-medium text-left pb-2">Item</th>
                        <th className="text-xs text-gray-500 dark:text-gray-400 font-medium text-right pb-2">System</th>
                        <th className="text-xs text-gray-500 dark:text-gray-400 font-medium text-right pb-2">Actual</th>
                        <th className="text-xs text-gray-500 dark:text-gray-400 font-medium text-right pb-2">Diff</th>
                      </tr>
                    </thead>
                    <tbody>
                      {st.items.map((item, idx) => (
                        <tr key={idx} className={Math.abs(item.difference) > 1 ? "text-orange-600 dark:text-orange-400" : ""}>
                          <td className="text-xs py-1">{item.name}</td>
                          <td className="text-xs py-1 text-right">{item.systemQty.toFixed(1)} {item.unit}</td>
                          <td className="text-xs py-1 text-right">{item.actualQty.toFixed(1)} {item.unit}</td>
                          <td className="text-xs py-1 text-right font-medium">
                            {item.difference !== 0 && (item.difference > 0 ? "+" : "")}{item.difference.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
