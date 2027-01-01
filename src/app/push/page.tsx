import { getRecommendations } from "@/lib/recommendations";
import { PushActions } from "./PushActions";

export const dynamic = "force-dynamic";

export default async function PushListPage() {
  const recommendations = await getRecommendations();

  const totalWasteAtRisk = recommendations.reduce((s, r) => s + r.wasteAtRisk, 0);

  const dishes = recommendations.map((rec, i) => ({
    id: rec.menuItem.id,
    name: rec.menuItem.name,
    category: rec.menuItem.category,
    price: rec.menuItem.price,
    margin: rec.margin,
    foodCostPercent: rec.foodCostPercent,
    ingredientCost: rec.ingredientCost,
    portionsPossible: rec.portionsPossible,
    isTopPick: i === 0,
    sellTarget: rec.sellTarget,
    wasteAtRisk: rec.wasteAtRisk,
    savingsIfSold: rec.savingsIfSold,
    expiringCount: rec.expiringCount,
    expiringIngredients: rec.expiringIngredients.map((ing) => ({
      name: ing.name,
      requiredQty: ing.requiredQty,
      unit: ing.unit,
      daysLeft: ing.daysLeft,
      status: ing.status,
      wasteRisk: ing.wasteRisk,
    })),
  }));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Push List</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Dishes that use expiring ingredients. Push them to sell more, waste less.</p>
        {totalWasteAtRisk > 0 && (
          <div className="mt-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3">
            <span className="text-sm text-red-800 dark:text-red-300">
              <strong>₹{totalWasteAtRisk.toFixed(2)}</strong> at risk of waste — push these dishes to save it
            </span>
          </div>
        )}
      </div>

      {dishes.length === 0 && (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">✨</p>
          <p className="text-gray-500">No expiring ingredients need attention. Nice work!</p>
        </div>
      )}

      <PushActions dishes={dishes} />
    </div>
  );
}
