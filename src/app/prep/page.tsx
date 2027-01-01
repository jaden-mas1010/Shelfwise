import { prisma } from "@/lib/db";
import { daysUntilExpiry, getExpiryStatus } from "@/lib/recommendations";
import { PrepActions } from "./PrepActions";

export const dynamic = "force-dynamic";

export default async function PrepPage() {
  const menuItems = await prisma.menuItem.findMany({
    where: { isAvailable: true },
    include: { recipeItems: { include: { ingredient: true } } },
    orderBy: { name: "asc" },
  });

  const batches = await prisma.inventoryBatch.findMany({
    where: { status: "active", quantity: { gt: 0 } },
  });

  const stockMap = new Map<string, number>();
  const expiringMap = new Map<string, { qty: number; minDays: number }>();

  for (const b of batches) {
    const days = daysUntilExpiry(b.expiryDate);
    if (days <= 0) continue;
    stockMap.set(b.ingredientId, (stockMap.get(b.ingredientId) || 0) + b.quantity);
    if (days <= 5) {
      const existing = expiringMap.get(b.ingredientId);
      expiringMap.set(b.ingredientId, {
        qty: (existing?.qty || 0) + b.quantity,
        minDays: Math.min(existing?.minDays ?? 999, days),
      });
    }
  }

  const prepData = menuItems.map((item) => {
    let maxPortions = Infinity;
    const ingredients: {
      name: string;
      available: number;
      perPortion: number;
      unit: string;
      limiting: boolean;
      expiringQty: number;
      daysLeft: number | null;
      status: string;
    }[] = [];

    let expiringCount = 0;
    let urgencyScore = 0;

    for (const ri of item.recipeItems) {
      const available = stockMap.get(ri.ingredientId) || 0;
      const portions = ri.quantity > 0 ? Math.floor(available / ri.quantity) : Infinity;
      if (portions < maxPortions) maxPortions = portions;

      const expiring = expiringMap.get(ri.ingredientId);
      const expiringQty = expiring?.qty || 0;
      const minDays = expiring?.minDays ?? null;

      if (expiringQty > 0) {
        expiringCount++;
        urgencyScore += (6 - (minDays ?? 6));
      }

      ingredients.push({
        name: ri.ingredient.name,
        available: Math.round(available * 10) / 10,
        perPortion: ri.quantity,
        unit: ri.unit,
        limiting: false,
        expiringQty: Math.round(expiringQty * 10) / 10,
        daysLeft: minDays,
        status: minDays !== null ? (minDays < 2 ? "urgent" : "watch") : "fresh",
      });
    }

    if (maxPortions === Infinity) maxPortions = 0;

    for (const ing of ingredients) {
      if (ing.perPortion > 0 && Math.floor(ing.available / ing.perPortion) === maxPortions) {
        ing.limiting = true;
      }
    }

    const recommended = maxPortions > 0 ? Math.max(1, Math.round(maxPortions * 0.6)) : 0;

    return {
      id: item.id,
      name: item.name,
      category: item.category,
      price: item.price,
      prepTime: item.prepTime,
      maxPortions,
      recommended,
      expiringCount,
      urgencyScore,
      ingredients,
    };
  });

  // Sort: dishes with expiring ingredients first (by urgency), then by max portions
  prepData.sort((a, b) => {
    if (a.expiringCount > 0 && b.expiringCount === 0) return -1;
    if (b.expiringCount > 0 && a.expiringCount === 0) return 1;
    if (a.expiringCount > 0 && b.expiringCount > 0) return b.urgencyScore - a.urgencyScore;
    return a.maxPortions - b.maxPortions;
  });

  const urgentPrep = prepData.filter((d) => d.expiringCount > 0 && d.maxPortions > 0);
  const canPrep = prepData.filter((d) => d.expiringCount === 0 && d.maxPortions > 0);
  const cantPrep = prepData.filter((d) => d.maxPortions === 0);

  const totalPrepTime = [...urgentPrep, ...canPrep]
    .filter((d) => d.prepTime)
    .reduce((s, d) => s + (d.prepTime || 0), 0);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Prep Planner</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Prep expiring-ingredient dishes first. Recommendation is ~60% of max to reduce waste risk.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Urgent Prep</span>
          <span className="text-2xl font-bold text-orange-600">{urgentPrep.length}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">dishes with expiring stock</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Ready to Prep</span>
          <span className="text-2xl font-bold text-green-600">{canPrep.length}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">dishes available</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Missing Stock</span>
          <span className={`text-2xl font-bold ${cantPrep.length > 0 ? "text-red-600" : "text-gray-900 dark:text-white"}`}>{cantPrep.length}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">can&apos;t prep</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Est. Prep Time</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">
            {totalPrepTime > 0 ? (totalPrepTime >= 60 ? `${Math.floor(totalPrepTime / 60)}h ${totalPrepTime % 60}m` : `${totalPrepTime}m`) : "—"}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">for all dishes</span>
        </div>
      </div>

      {urgentPrep.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-orange-800 dark:text-orange-400 mb-3">
            Prep First — Uses Expiring Stock ({urgentPrep.length})
          </h2>
          <PrepActions dishes={urgentPrep} variant="urgent" />
        </div>
      )}

      {canPrep.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-3">
            Can Prep ({canPrep.length})
          </h2>
          <PrepActions dishes={canPrep} variant="normal" />
        </div>
      )}

      {cantPrep.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-red-800 dark:text-red-400 mb-3">
            Missing Ingredients ({cantPrep.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cantPrep.map((dish) => (
              <div key={dish.id} className="card p-4 border-red-200 bg-red-50/50 dark:bg-red-950/30 dark:border-red-800">
                <h3 className="font-medium text-gray-900 dark:text-white">{dish.name}</h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">{dish.category} · ₹{dish.price}</span>
                <div className="bg-red-50 dark:bg-red-950 rounded-md px-3 py-1.5 mt-2">
                  <span className="text-xs text-red-700 dark:text-red-400">Cannot prep — missing ingredients</span>
                </div>
                <div className="space-y-1 mt-2">
                  {dish.ingredients.map((ing) => (
                    <div key={ing.name} className={`flex items-center justify-between text-xs ${ing.available === 0 ? "text-red-600 font-medium" : "text-gray-500 dark:text-gray-400"}`}>
                      <span>{ing.name} {ing.available === 0 && "✗"}</span>
                      <span>{ing.available} {ing.unit}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
