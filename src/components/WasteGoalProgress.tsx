"use client";

export function WasteGoalProgress({ spent, budget }: { spent: number; budget: number }) {
  if (budget <= 0) return null;

  const pct = Math.min(Math.round((spent / budget) * 100), 100);
  const over = spent > budget;
  const remaining = Math.max(budget - spent, 0);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-semibold text-gray-900 dark:text-white text-sm">Weekly Waste Goal</h2>
        <span className={`text-xs font-bold ${over ? "text-red-600" : pct > 75 ? "text-orange-600" : "text-green-600"}`}>
          {over ? `₹${(spent - budget).toFixed(0)} over budget` : `₹${remaining.toFixed(0)} remaining`}
        </span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${over ? "bg-red-500" : pct > 75 ? "bg-orange-500" : "bg-green-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between mt-1.5">
        <span className="text-xs text-gray-500 dark:text-gray-400">₹{spent.toFixed(0)} spent</span>
        <span className="text-xs text-gray-500 dark:text-gray-400">₹{budget.toFixed(0)} budget</span>
      </div>
    </div>
  );
}
