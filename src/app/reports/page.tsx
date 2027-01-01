import { prisma } from "@/lib/db";
import { daysUntilExpiry } from "@/lib/recommendations";
import { getUpcomingFestivals, getMonthlyImpactFactors } from "@/lib/festivals";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const nextMonthName = new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleString("en-IN", { month: "long", year: "numeric" });

  const appSettings = await prisma.appSettings.findUnique({ where: { id: "singleton" } });

  // Current inventory valuation by category
  const batches = await prisma.inventoryBatch.findMany({
    where: { status: "active", quantity: { gt: 0 } },
    include: { ingredient: true },
  });

  const categoryValue = new Map<string, { value: number; items: number; expired: number }>();
  let totalValue = 0;
  let totalExpiredValue = 0;
  for (const b of batches) {
    const unitCost = b.initialQuantity > 0 ? b.purchasePrice / b.initialQuantity : 0;
    const value = b.quantity * unitCost;
    totalValue += value;
    const isExpired = daysUntilExpiry(b.expiryDate) <= 0;
    if (isExpired) totalExpiredValue += value;

    const cat = b.ingredient.category;
    const existing = categoryValue.get(cat) || { value: 0, items: 0, expired: 0 };
    existing.value += value;
    existing.items++;
    if (isExpired) existing.expired++;
    categoryValue.set(cat, existing);
  }
  const categoryBreakdown = [...categoryValue.entries()]
    .map(([name, data]) => ({ name, ...data, pct: totalValue > 0 ? Math.round((data.value / totalValue) * 100) : 0 }))
    .sort((a, b) => b.value - a.value);

  // Waste this month vs last month
  const wasteThisMonth = await prisma.wasteRecord.findMany({
    where: { recordedAt: { gte: monthStart } },
    include: { ingredient: true },
  });
  const wasteLastMonth = await prisma.wasteRecord.findMany({
    where: { recordedAt: { gte: lastMonthStart, lt: monthStart } },
    include: { ingredient: true },
  });
  const wasteThisMonthCost = wasteThisMonth.reduce((s, w) => s + w.costEstimate, 0);
  const wasteLastMonthCost = wasteLastMonth.reduce((s, w) => s + w.costEstimate, 0);
  const wasteChange = wasteLastMonthCost > 0 ? Math.round(((wasteThisMonthCost - wasteLastMonthCost) / wasteLastMonthCost) * 100) : 0;

  // Top wasted items this month
  const wasteByItem = new Map<string, { name: string; cost: number; qty: number; unit: string }>();
  for (const w of wasteThisMonth) {
    const existing = wasteByItem.get(w.ingredientId);
    if (existing) {
      existing.cost += w.costEstimate;
      existing.qty += w.quantity;
    } else {
      wasteByItem.set(w.ingredientId, { name: w.ingredient.name, cost: w.costEstimate, qty: w.quantity, unit: w.unit });
    }
  }
  const topWasted = [...wasteByItem.values()].sort((a, b) => b.cost - a.cost).slice(0, 10);

  // Deliveries this month
  const deliveriesThisMonth = await prisma.delivery.findMany({
    where: { deliveredAt: { gte: monthStart } },
    include: { items: true },
  });
  const deliverySpend = deliveriesThisMonth.reduce((s, d) => s + d.items.reduce((s2, i) => s2 + i.purchasePrice, 0), 0);
  const deliveryCount = deliveriesThisMonth.length;

  // Stock takes this month
  const stockTakesThisMonth = await prisma.stockTake.count({
    where: { takenAt: { gte: monthStart } },
  });

  // Waste by category this month
  const wasteByCat = new Map<string, number>();
  for (const w of wasteThisMonth) {
    wasteByCat.set(w.category, (wasteByCat.get(w.category) || 0) + w.costEstimate);
  }
  const wasteCatBreakdown = [...wasteByCat.entries()]
    .map(([name, cost]) => ({ name: name.replace("_", " "), cost }))
    .sort((a, b) => b.cost - a.cost);

  // Waste forecast — pull 3 months of data per ingredient
  const wastePast3Months = await prisma.wasteRecord.findMany({
    where: { recordedAt: { gte: threeMonthsAgo } },
    include: { ingredient: true },
  });

  const forecastByItem = new Map<string, { name: string; category: string; months: [number, number, number]; unit: string }>();
  for (const w of wastePast3Months) {
    const existing = forecastByItem.get(w.ingredientId) || { name: w.ingredient.name, category: w.ingredient.category, months: [0, 0, 0] as [number, number, number], unit: w.unit };
    const recordDate = new Date(w.recordedAt);
    if (recordDate >= monthStart) {
      existing.months[0] += w.costEstimate;
    } else if (recordDate >= lastMonthStart) {
      existing.months[1] += w.costEstimate;
    } else if (recordDate >= twoMonthsAgo) {
      existing.months[2] += w.costEstimate;
    }
    forecastByItem.set(w.ingredientId, existing);
  }

  const daysIntoMonth = Math.max(1, now.getDate());
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthProjectionFactor = daysInMonth / daysIntoMonth;

  const earlyInMonth = daysIntoMonth <= 5;

  const forecasts = [...forecastByItem.values()]
    .map((item) => {
      const thisMonthProjected = item.months[0] * monthProjectionFactor;
      const hasThisMonth = item.months[0] > 0;
      const hasLastMonth = item.months[1] > 0;
      const hasTwoMonthsAgo = item.months[2] > 0;

      if (!hasThisMonth && !hasLastMonth && !hasTwoMonthsAgo) return null;

      let forecast: number;
      if (earlyInMonth || !hasThisMonth) {
        // Early in month or no data yet — rely on historical
        if (hasLastMonth && hasTwoMonthsAgo) {
          forecast = item.months[1] * 0.6 + item.months[2] * 0.4;
        } else if (hasLastMonth) {
          forecast = item.months[1];
        } else if (hasTwoMonthsAgo) {
          forecast = item.months[2];
        } else {
          forecast = thisMonthProjected;
        }
      } else if (hasLastMonth && hasTwoMonthsAgo) {
        forecast = thisMonthProjected * 0.5 + item.months[1] * 0.3 + item.months[2] * 0.2;
      } else if (hasLastMonth) {
        forecast = thisMonthProjected * 0.6 + item.months[1] * 0.4;
      } else {
        forecast = thisMonthProjected;
      }

      const trend = hasLastMonth && hasTwoMonthsAgo
        ? Math.round(((item.months[1] - item.months[2]) / item.months[2]) * 100)
        : 0;

      return { name: item.name, category: item.category, forecast: Math.round(forecast), trend, thisMonth: Math.round(thisMonthProjected), lastMonth: Math.round(item.months[1]), festivalNote: "" as string };
    })
    .filter(Boolean) as { name: string; category: string; forecast: number; trend: number; thisMonth: number; lastMonth: number; festivalNote: string }[];

  // Apply festival impact to forecasts
  const nextMonth = now.getMonth() + 2 > 12 ? 1 : now.getMonth() + 2;
  const festivalImpacts = getMonthlyImpactFactors(nextMonth);
  const upcomingFestivals = getUpcomingFestivals(45);

  for (const item of forecasts) {
    const impact = festivalImpacts.get(item.category);
    if (impact) {
      item.forecast = Math.round(item.forecast * impact.factor);
      item.festivalNote = impact.festivals.join(", ");
    }
  }

  forecasts.sort((a, b) => b.forecast - a.forecast);
  const totalForecast = forecasts.reduce((s, f) => s + f.forecast, 0);

  const monthName = now.toLocaleString("default", { month: "long", year: "numeric" });

  return (
    <div>
      <div className="flex items-center justify-between mb-6 print:mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Monthly Report</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">{appSettings?.restaurantName || "ShelfWise"} — {monthName}</p>
        </div>
        <button className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all print:hidden" id="print-btn">
          Print Report
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Stock Value</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{totalValue.toFixed(2)}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{batches.length} active batches</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Waste This Month</span>
          <span className={`text-2xl font-bold ${wasteThisMonthCost > 0 ? "text-red-600" : "text-green-600"}`}>₹{wasteThisMonthCost.toFixed(2)}</span>
          <span className={`text-xs ${wasteChange <= 0 ? "text-green-600" : "text-red-600"}`}>
            {wasteLastMonthCost > 0 ? `${wasteChange <= 0 ? "↓" : "↑"} ${Math.abs(wasteChange)}% vs last month` : `${wasteThisMonth.length} entries`}
          </span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Purchasing</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{deliverySpend.toFixed(2)}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{deliveryCount} deliveries</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Stock Takes</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">{stockTakesThisMonth}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">this month</span>
        </div>
      </div>

      {totalExpiredValue > 0 && (
        <div className="mb-6 p-3 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30">
          <span className="text-sm font-medium text-red-700 dark:text-red-400">
            ⚠️ ₹{totalExpiredValue.toFixed(2)} in expired stock still on hand — dispose to avoid health risks
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Inventory Value by Category */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Inventory Value by Category</h2>
          </div>
          <div className="p-5">
            {categoryBreakdown.map((cat) => (
              <div key={cat.name} className="mb-3 last:mb-0">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-gray-700 dark:text-gray-300 capitalize">{cat.name}</span>
                  <span className="font-medium text-gray-900 dark:text-white">₹{cat.value.toFixed(2)} <span className="text-xs text-gray-400">({cat.pct}%)</span></span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                  <div className="bg-blue-500 dark:bg-blue-400 h-2 rounded-full" style={{ width: `${cat.pct}%` }} />
                </div>
                {cat.expired > 0 && (
                  <span className="text-xs text-red-500 mt-0.5 block">{cat.expired} expired batch{cat.expired !== 1 ? "es" : ""}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Waste by Category this Month */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Waste by Category — {monthName}</h2>
          </div>
          {wasteCatBreakdown.length === 0 ? (
            <p className="p-5 text-sm text-gray-400">No waste recorded this month.</p>
          ) : (
            <div className="p-5">
              {wasteCatBreakdown.map((cat) => {
                const pct = wasteThisMonthCost > 0 ? Math.round((cat.cost / wasteThisMonthCost) * 100) : 0;
                return (
                  <div key={cat.name} className="mb-3 last:mb-0">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-700 dark:text-gray-300 capitalize">{cat.name}</span>
                      <span className="font-medium text-red-600">₹{cat.cost.toFixed(2)} <span className="text-xs text-gray-400">({pct}%)</span></span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                      <div className="bg-red-500 h-2 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top Wasted Items */}
      {topWasted.length > 0 && (
        <div className="card overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Top Wasted Items — {monthName}</h2>
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">#</th>
                <th className="table-header">Ingredient</th>
                <th className="table-header">Quantity</th>
                <th className="table-header">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {topWasted.map((item, i) => (
                <tr key={item.name} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                  <td className="table-cell text-gray-400">{i + 1}</td>
                  <td className="table-cell font-medium text-gray-900 dark:text-white">{item.name}</td>
                  <td className="table-cell">{item.qty.toFixed(1)} {item.unit}</td>
                  <td className="table-cell font-medium text-red-600">₹{item.cost.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Next Month Waste Forecast */}
      {forecasts.length > 0 && (
        <div className="card overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">Waste Forecast — {nextMonthName}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Based on last 3 months + festival adjustments</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-orange-600">₹{totalForecast.toLocaleString("en-IN")}</span>
                <p className="text-xs text-gray-500 dark:text-gray-400">estimated waste</p>
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
              <div className="rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 p-3">
                <span className="text-xs font-medium text-orange-700 dark:text-orange-400 uppercase">Predicted Total</span>
                <p className="text-lg font-bold text-orange-700 dark:text-orange-400">₹{totalForecast.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">This Month (proj.)</span>
                <p className="text-lg font-bold text-gray-900 dark:text-white">₹{Math.round(wasteThisMonthCost * monthProjectionFactor).toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Top Risk Item</span>
                <p className="text-lg font-bold text-gray-900 dark:text-white">{forecasts[0]?.name || "—"}</p>
                <p className="text-xs text-red-500">₹{forecasts[0]?.forecast.toLocaleString("en-IN") || 0}</p>
              </div>
            </div>

            {upcomingFestivals.length > 0 && (
              <div className="mb-4 space-y-2">
                {upcomingFestivals.slice(0, 3).map((fest) => (
                  <div key={fest.name} className="flex items-start gap-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-3 py-2.5">
                    <span className="text-lg mt-0.5">🪔</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-amber-900 dark:text-amber-200">{fest.name}</span>
                        <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200">
                          {fest.daysAway === 0 ? "Now" : `in ${fest.daysAway}d`}
                        </span>
                      </div>
                      <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">{fest.note}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {fest.impacts.map((imp) => (
                          <span key={imp.category} className={`text-xs px-1.5 py-0.5 rounded ${imp.factor > 1 ? "bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-400" : "bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400"}`}>
                            {imp.category} {imp.factor > 1 ? `↑${Math.round((imp.factor - 1) * 100)}%` : `↓${Math.round((1 - imp.factor) * 100)}%`}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {forecasts.slice(0, 8).map((item) => {
                const maxForecast = forecasts[0]?.forecast || 1;
                const pct = Math.round((item.forecast / maxForecast) * 100);
                return (
                  <div key={item.name} className="flex items-center gap-3">
                    <span className="text-sm text-gray-700 dark:text-gray-300 w-36 truncate">{item.name}</span>
                    <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full h-2.5">
                      <div className="bg-orange-500 dark:bg-orange-400 h-2.5 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white w-16 text-right">₹{item.forecast}</span>
                    {item.festivalNote ? (
                      <span className="text-xs w-14 text-right text-amber-600 dark:text-amber-400" title={item.festivalNote}>🪔</span>
                    ) : item.trend !== 0 ? (
                      <span className={`text-xs w-14 text-right ${item.trend > 0 ? "text-red-500" : "text-green-500"}`}>
                        {item.trend > 0 ? "↑" : "↓"} {Math.abs(item.trend)}%
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {appSettings?.weeklyWasteBudget && appSettings.weeklyWasteBudget > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Monthly budget (4 weeks)</span>
                  <span className="font-medium text-gray-900 dark:text-white">₹{(appSettings.weeklyWasteBudget * 4).toLocaleString("en-IN")}</span>
                </div>
                <div className="flex items-center justify-between text-sm mt-1">
                  <span className="text-gray-500 dark:text-gray-400">Forecast vs budget</span>
                  <span className={`font-bold ${totalForecast > appSettings.weeklyWasteBudget * 4 ? "text-red-600" : "text-green-600"}`}>
                    {totalForecast > appSettings.weeklyWasteBudget * 4
                      ? `₹${(totalForecast - appSettings.weeklyWasteBudget * 4).toLocaleString("en-IN")} over budget`
                      : `₹${(appSettings.weeklyWasteBudget * 4 - totalForecast).toLocaleString("en-IN")} under budget`}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Print script */}
      <script dangerouslySetInnerHTML={{ __html: `document.getElementById('print-btn')?.addEventListener('click', () => window.print())` }} />
    </div>
  );
}
