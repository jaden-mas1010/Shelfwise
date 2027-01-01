import { prisma } from "@/lib/db";
import { WasteLogger } from "./WasteLogger";

export const dynamic = "force-dynamic";

export default async function WastePage() {
  const weekAgo = new Date(Date.now() - 7 * 86400000);

  const wasteCounts = await prisma.wasteRecord.groupBy({
    by: ["ingredientId"],
    _count: { id: true },
    _sum: { costEstimate: true },
    orderBy: { _sum: { costEstimate: "desc" } },
  });

  const wasteCountMap = new Map(wasteCounts.map((w) => [w.ingredientId, w._count.id]));

  const ingredients = await prisma.ingredient.findMany({ orderBy: { name: "asc" } });
  const sorted = [...ingredients].sort((a, b) => (wasteCountMap.get(b.id) || 0) - (wasteCountMap.get(a.id) || 0));

  const records = await prisma.wasteRecord.findMany({
    include: { ingredient: true },
    orderBy: { recordedAt: "desc" },
    take: 50,
  });

  const totalThisWeek = records
    .filter((r) => r.recordedAt >= weekAgo)
    .reduce((s, r) => s + r.costEstimate, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Waste Log</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            ₹{totalThisWeek.toFixed(2)} wasted this week
          </p>
        </div>
        <a href="/api/export?type=waste" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Export CSV</a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <WasteLogger ingredients={sorted.map((i) => ({ id: i.id, name: i.name, unit: i.unit, wasteCount: wasteCountMap.get(i.id) || 0 }))} />
        </div>
        <div className="lg:col-span-2">
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-semibold text-gray-900 dark:text-white">Recent Entries</h2>
            </div>
            <div className="divide-y divide-gray-50 dark:divide-gray-800">
              {records.map((r) => (
                <div key={r.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <span className="font-medium text-sm text-gray-900 dark:text-white">{r.ingredient.name}</span>
                    <span className="text-xs text-gray-500 ml-2">{r.quantity} {r.unit}</span>
                    <span className="ml-2 badge bg-gray-100 text-gray-600 capitalize">{r.category.replace("_", " ")}</span>
                    {r.reason && <span className="text-xs text-gray-400 ml-2">{r.reason}</span>}
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-medium text-red-600">-₹{r.costEstimate.toFixed(2)}</span>
                    <p className="text-xs text-gray-400">{r.recordedAt.toLocaleDateString("en-IN")}</p>
                  </div>
                </div>
              ))}
              {records.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-3xl mb-2">🌿</p>
                  <p className="font-medium text-gray-900 dark:text-white">No waste recorded</p>
                  <p className="text-sm text-gray-400 mt-1">That&apos;s great news! Log waste above when it happens to track costs over time.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
