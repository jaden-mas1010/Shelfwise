import { prisma } from "@/lib/db";
import { daysUntilExpiry } from "@/lib/recommendations";
import { StockTakeForm } from "./StockTakeForm";
import { VarianceReport } from "./VarianceReport";

export const dynamic = "force-dynamic";

export default async function StockTakePage() {
  const ingredients = await prisma.ingredient.findMany({
    include: { batches: { where: { status: "active", quantity: { gt: 0 } } } },
    orderBy: { name: "asc" },
  });

  const items = ingredients.map((ing) => {
    const usable = ing.batches.filter((b) => daysUntilExpiry(b.expiryDate) > 0);
    const systemQty = usable.reduce((s, b) => s + b.quantity, 0);
    return {
      id: ing.id,
      name: ing.name,
      unit: ing.unit,
      category: ing.category,
      systemQty: Math.round(systemQty * 10) / 10,
    };
  });

  const recentTakes = await prisma.stockTake.findMany({
    include: { items: { include: { ingredient: true } } },
    orderBy: { takenAt: "desc" },
    take: 5,
  });

  // Variance analysis across all stock takes
  const allTakes = await prisma.stockTake.findMany({
    include: { items: { include: { ingredient: true } } },
    orderBy: { takenAt: "asc" },
  });

  const ingredientVariances = new Map<string, { name: string; category: string; unit: string; diffs: number[]; dates: string[] }>();
  for (const take of allTakes) {
    for (const item of take.items) {
      let entry = ingredientVariances.get(item.ingredientId);
      if (!entry) {
        entry = { name: item.ingredient.name, category: item.ingredient.category, unit: item.unit, diffs: [], dates: [] };
        ingredientVariances.set(item.ingredientId, entry);
      }
      entry.diffs.push(item.difference);
      entry.dates.push(take.takenAt.toISOString());
    }
  }

  const variances = [...ingredientVariances.values()]
    .filter((v) => v.diffs.some((d) => Math.abs(d) > 0))
    .map((v) => {
      const totalDifference = v.diffs.reduce((s, d) => s + d, 0);
      const avgDifference = Math.round((totalDifference / v.diffs.length) * 10) / 10;
      const lastDifference = v.diffs[v.diffs.length - 1];
      const prevDiff = v.diffs.length >= 2 ? v.diffs[v.diffs.length - 2] : lastDifference;
      const trend: "improving" | "worsening" | "stable" =
        Math.abs(lastDifference) < Math.abs(prevDiff) - 0.5 ? "improving" :
        Math.abs(lastDifference) > Math.abs(prevDiff) + 0.5 ? "worsening" : "stable";
      return {
        ingredientName: v.name,
        category: v.category,
        unit: v.unit,
        takesCount: v.diffs.length,
        avgDifference,
        totalDifference: Math.round(totalDifference * 10) / 10,
        lastDifference: Math.round(lastDifference * 10) / 10,
        lastTakeDate: v.dates[v.dates.length - 1],
        trend,
      };
    });

  const stockTakeDetails = allTakes.slice().reverse().map((st) => ({
    id: st.id,
    date: st.takenAt.toISOString(),
    takenBy: st.takenBy,
    itemCount: st.items.length,
    totalVariance: Math.round(st.items.reduce((s, i) => s + Math.abs(i.difference), 0) * 10) / 10,
    items: st.items.map((i) => ({
      name: i.ingredient.name,
      systemQty: i.systemQty,
      actualQty: i.actualQty,
      difference: Math.round(i.difference * 10) / 10,
      unit: i.unit,
    })),
  }));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Stock Take</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Count what you actually have. Find the gaps.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <StockTakeForm items={items} />
        </div>
        <div>
          <div className="card">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-semibold text-gray-900 dark:text-white">Recent Counts</h2>
            </div>
            <div className="divide-y divide-gray-50 dark:divide-gray-800">
              {recentTakes.map((st) => {
                const totalDiff = st.items.reduce((s, i) => s + Math.abs(i.difference), 0);
                const bigVariances = st.items.filter((i) => Math.abs(i.difference) > 1);
                return (
                  <div key={st.id} className="px-5 py-3">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{st.takenAt.toLocaleDateString("en-IN")}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {st.items.length} items counted · {totalDiff > 0 ? <span className="text-orange-600">{totalDiff.toFixed(1)} units discrepancy</span> : <span className="text-green-600">All matched</span>}
                    </p>
                    {bigVariances.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {bigVariances.slice(0, 3).map((v) => (
                          <span key={v.id} className="text-[10px] px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400">
                            {v.ingredient.name} {v.difference > 0 ? "+" : ""}{v.difference.toFixed(1)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {recentTakes.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-3xl mb-2">📋</p>
                  <p className="font-medium text-gray-900 dark:text-white">No stock takes yet</p>
                  <p className="text-sm text-gray-400 mt-1">Start your first stock take above to compare actual vs system quantities.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <VarianceReport variances={variances} stockTakes={stockTakeDetails} />
    </div>
  );
}
