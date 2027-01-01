import { prisma } from "@/lib/db";
import { TrendsCharts } from "./TrendsCharts";
import { WasteInsights } from "./WasteInsights";
import { WasteGoalProgress } from "@/components/WasteGoalProgress";

export const dynamic = "force-dynamic";

export default async function TrendsPage() {
  const wasteRecords = await prisma.wasteRecord.findMany({
    include: { ingredient: true },
    orderBy: { recordedAt: "asc" },
  });

  const byIngredient = new Map<string, { name: string; totalQty: number; totalCost: number; count: number }>();
  for (const w of wasteRecords) {
    const existing = byIngredient.get(w.ingredientId);
    if (existing) {
      existing.totalQty += w.quantity;
      existing.totalCost += w.costEstimate;
      existing.count++;
    } else {
      byIngredient.set(w.ingredientId, { name: w.ingredient.name, totalQty: w.quantity, totalCost: w.costEstimate, count: 1 });
    }
  }

  const topWasted = [...byIngredient.values()]
    .sort((a, b) => b.totalCost - a.totalCost)
    .slice(0, 10)
    .map((w) => ({ name: w.name, cost: Math.round(w.totalCost * 100) / 100, quantity: Math.round(w.totalQty * 10) / 10, count: w.count }));

  const byCategory = new Map<string, number>();
  for (const w of wasteRecords) {
    byCategory.set(w.category, (byCategory.get(w.category) || 0) + w.costEstimate);
  }
  const categoryData = [...byCategory.entries()]
    .map(([name, cost]) => ({ name: name.replace("_", " "), cost: Math.round(cost * 100) / 100 }))
    .sort((a, b) => b.cost - a.cost);

  const weeklyData: { week: string; cost: number }[] = [];
  const weekMap = new Map<string, number>();
  for (const w of wasteRecords) {
    const d = new Date(w.recordedAt);
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - d.getDay());
    const key = weekStart.toISOString().split("T")[0];
    weekMap.set(key, (weekMap.get(key) || 0) + w.costEstimate);
  }
  for (const [week, cost] of [...weekMap.entries()].sort()) {
    weeklyData.push({ week, cost: Math.round(cost * 100) / 100 });
  }

  // By reason
  const byReason = new Map<string, number>();
  for (const w of wasteRecords) {
    const reason = w.reason || "No reason given";
    byReason.set(reason, (byReason.get(reason) || 0) + w.costEstimate);
  }
  const reasonData = [...byReason.entries()]
    .map(([name, cost]) => ({ name, cost: Math.round(cost * 100) / 100 }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 8);

  // This week vs last week
  const now = new Date();
  const thisWeekStart = new Date(now);
  thisWeekStart.setDate(now.getDate() - now.getDay());
  thisWeekStart.setHours(0, 0, 0, 0);
  const lastWeekStart = new Date(thisWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);

  let thisWeekCost = 0;
  let lastWeekCost = 0;
  let thisWeekCount = 0;
  let lastWeekCount = 0;
  for (const w of wasteRecords) {
    const d = new Date(w.recordedAt);
    if (d >= thisWeekStart) { thisWeekCost += w.costEstimate; thisWeekCount++; }
    else if (d >= lastWeekStart) { lastWeekCost += w.costEstimate; lastWeekCount++; }
  }

  const totalCost = wasteRecords.reduce((s, w) => s + w.costEstimate, 0);
  const totalRecords = wasteRecords.length;

  // Repeat offenders (wasted 3+ times)
  const repeaters = [...byIngredient.values()].filter((i) => i.count >= 3).sort((a, b) => b.totalCost - a.totalCost);

  // Waste goal
  const appSettings = await prisma.appSettings.findUnique({ where: { id: "singleton" } });
  const wasteBudget = appSettings?.weeklyWasteBudget || 0;

  // Build insights
  const insights: { icon: string; title: string; detail: string; type: "tip" | "warning" | "success" }[] = [];

  // Top waste reduction opportunity
  if (topWasted.length > 0) {
    const top = topWasted[0];
    insights.push({
      icon: "🎯",
      title: `#1 Opportunity: ${top.name}`,
      detail: `₹${top.cost.toFixed(2)} wasted across ${top.count} events. Focus FIFO rotation and smaller batch ordering here for the biggest savings.`,
      type: "tip",
    });
  }

  // Category insight
  if (categoryData.length > 0) {
    const topCat = categoryData[0];
    const pct = totalCost > 0 ? Math.round((topCat.cost / totalCost) * 100) : 0;
    insights.push({
      icon: "📊",
      title: `"${topCat.name}" is ${pct}% of waste`,
      detail: topCat.name === "expired" ? "Consider ordering smaller quantities or adjusting par levels for fast-expiring items."
        : topCat.name === "spoiled" ? "Check storage temperatures and handling procedures to reduce spoilage."
        : topCat.name === "over produced" ? "Review portion sizes and prep forecasts to match actual demand."
        : `₹${topCat.cost.toFixed(2)} total. Review your processes for this category.`,
      type: "warning",
    });
  }

  // Week-over-week trend
  if (lastWeekCost > 0 && thisWeekCost <= lastWeekCost) {
    const reduction = Math.round(((lastWeekCost - thisWeekCost) / lastWeekCost) * 100);
    insights.push({
      icon: "📉",
      title: `Waste down ${reduction}% this week`,
      detail: `You saved ₹${(lastWeekCost - thisWeekCost).toFixed(2)} compared to last week. Keep up the momentum!`,
      type: "success",
    });
  } else if (lastWeekCost > 0 && thisWeekCost > lastWeekCost) {
    insights.push({
      icon: "📈",
      title: "Waste is trending up",
      detail: `₹${(thisWeekCost - lastWeekCost).toFixed(2)} more than last week. Check if there's a new spoilage pattern or over-ordering.`,
      type: "warning",
    });
  }

  // Day of week pattern
  const dayTotals = [0, 0, 0, 0, 0, 0, 0];
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  for (const w of wasteRecords) {
    dayTotals[new Date(w.recordedAt).getDay()] += w.costEstimate;
  }
  const peakDay = dayTotals.indexOf(Math.max(...dayTotals));
  if (Math.max(...dayTotals) > 0) {
    insights.push({
      icon: "📅",
      title: `${dayNames[peakDay]}s have the most waste`,
      detail: `₹${dayTotals[peakDay].toFixed(2)} total on ${dayNames[peakDay]}s. Consider adjusting prep schedules or deliveries around this day.`,
      type: "tip",
    });
  }

  // Repeat offenders alert
  if (repeaters.length >= 3) {
    const topThree = repeaters.slice(0, 3).map((r) => r.name).join(", ");
    insights.push({
      icon: "🔄",
      title: `${repeaters.length} ingredients wasted repeatedly`,
      detail: `${topThree} keep showing up. Consider reducing order quantities or finding recipes to use them before they expire.`,
      type: "warning",
    });
  }

  // No waste celebration
  if (totalRecords === 0) {
    insights.push({
      icon: "🌟",
      title: "No waste recorded yet",
      detail: "Start logging waste to unlock insights and track your savings over time.",
      type: "success",
    });
  }

  // Day of week × category heatmap data
  const heatmapDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const categories = [...new Set(wasteRecords.map((w) => w.category))].sort();
  const heatmapData: { day: string; category: string; cost: number }[] = [];
  for (const day of heatmapDays) {
    for (const cat of categories) {
      const cost = wasteRecords
        .filter((w) => heatmapDays[new Date(w.recordedAt).getDay()] === day && w.category === cat)
        .reduce((s, w) => s + w.costEstimate, 0);
      heatmapData.push({ day, category: cat.replace("_", " "), cost: Math.round(cost * 100) / 100 });
    }
  }
  const heatmapMax = Math.max(...heatmapData.map((d) => d.cost), 1);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Trends</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            ₹{totalCost.toFixed(2)} total waste recorded across {totalRecords} entries
          </p>
        </div>
        <a href="/api/export?type=trends" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Export CSV</a>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">This Week</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{thisWeekCost.toFixed(0)}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{thisWeekCount} entries</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Week</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{lastWeekCost.toFixed(0)}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{lastWeekCount} entries</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Change</span>
          <span className={`text-2xl font-bold ${thisWeekCost <= lastWeekCost ? "text-green-600" : "text-red-600"}`}>
            {lastWeekCost > 0 ? `${thisWeekCost <= lastWeekCost ? "↓" : "↑"} ${Math.abs(Math.round(((thisWeekCost - lastWeekCost) / lastWeekCost) * 100))}%` : "—"}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">vs last week</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Repeat Offenders</span>
          <span className={`text-2xl font-bold ${repeaters.length > 0 ? "text-orange-600" : "text-green-600"}`}>{repeaters.length}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">wasted 3+ times</span>
        </div>
      </div>

      <div className="mb-6">
        <WasteGoalProgress spent={thisWeekCost} budget={wasteBudget} />
      </div>

      <TrendsCharts weeklyData={weeklyData} topWasted={topWasted} categoryData={categoryData} reasonData={reasonData} />

      {categories.length > 0 && (
        <div className="card p-5 mb-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Waste Heatmap — Day × Category</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="text-xs text-gray-500 dark:text-gray-400 font-medium text-left pb-2 pr-2">Category</th>
                  {heatmapDays.map((d) => (
                    <th key={d} className="text-xs text-gray-500 dark:text-gray-400 font-medium text-center pb-2 px-1">{d}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat}>
                    <td className="text-xs text-gray-700 dark:text-gray-300 py-1 pr-2 capitalize whitespace-nowrap">{cat.replace("_", " ")}</td>
                    {heatmapDays.map((day) => {
                      const cell = heatmapData.find((h) => h.day === day && h.category === cat.replace("_", " "));
                      const cost = cell?.cost || 0;
                      const intensity = heatmapMax > 0 ? cost / heatmapMax : 0;
                      return (
                        <td key={day} className="py-1 px-1">
                          <div
                            className="rounded-sm h-8 flex items-center justify-center text-xs font-medium transition-colors"
                            style={{
                              backgroundColor: intensity > 0
                                ? `rgba(220, 38, 38, ${Math.max(intensity * 0.8, 0.1)})`
                                : "rgba(0,0,0,0.03)",
                              color: intensity > 0.4 ? "white" : intensity > 0 ? "#dc2626" : "#9ca3af",
                            }}
                            title={`${day} ${cat}: ₹${cost.toFixed(2)}`}
                          >
                            {cost > 0 ? `₹${cost.toFixed(0)}` : ""}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <WasteInsights insights={insights} />

      {/* Repeat offenders */}
      {repeaters.length > 0 && (
        <div className="card overflow-hidden mt-6">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-orange-800 dark:text-orange-400">Repeat Offenders — wasted 3+ times</h2>
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">Ingredient</th>
                <th className="table-header">Times</th>
                <th className="table-header">Total Qty</th>
                <th className="table-header">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {repeaters.map((r) => (
                <tr key={r.name} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                  <td className="table-cell font-medium text-gray-900 dark:text-white">{r.name}</td>
                  <td className="table-cell"><span className="badge-urgent">{r.count}x</span></td>
                  <td className="table-cell">{r.totalQty.toFixed(1)}</td>
                  <td className="table-cell text-red-600 font-medium">₹{r.totalCost.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
