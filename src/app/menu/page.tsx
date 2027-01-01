import { prisma } from "@/lib/db";
import { MenuScan } from "./MenuScan";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const items = await prisma.menuItem.findMany({
    include: {
      recipeItems: {
        include: {
          ingredient: {
            include: {
              batches: {
                where: { status: "active", quantity: { gt: 0 } },
                orderBy: { purchaseDate: "desc" },
                take: 1,
              },
            },
          },
        },
      },
    },
    orderBy: { category: "asc" },
  });

  const categories = [...new Set(items.map((i) => i.category))];

  function getIngredientCostPerUnit(ing: { batches: { purchasePrice: number; initialQuantity: number }[] }) {
    const latest = ing.batches[0];
    if (!latest || latest.initialQuantity <= 0) return 0;
    return latest.purchasePrice / latest.initialQuantity;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Menu & Recipes</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">{items.length} dishes with ingredient mappings</p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/api/export?type=menu" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Export CSV</a>
          <MenuScan />
        </div>
      </div>

      {categories.map((cat) => (
        <div key={cat} className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">{cat}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items
              .filter((i) => i.category === cat)
              .map((item) => {
                const ingredientCosts = item.recipeItems.map((ri) => ({
                  name: ri.ingredient.name,
                  qty: ri.quantity,
                  unit: ri.unit,
                  unitCost: getIngredientCostPerUnit(ri.ingredient),
                  lineCost: ri.quantity * getIngredientCostPerUnit(ri.ingredient),
                }));
                const totalCost = ingredientCosts.reduce((s, ic) => s + ic.lineCost, 0);
                const margin = item.price > 0 ? ((item.price - totalCost) / item.price) * 100 : 0;
                const marginColor = margin >= 70 ? "text-green-600" : margin >= 50 ? "text-yellow-600" : "text-red-600";

                return (
                  <Link key={item.id} href={`/menu/${item.id}`} className="card p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-gray-900 dark:text-white">{item.name}</h3>
                      <span className="font-semibold text-gray-900 dark:text-white">₹{item.price.toFixed(2)}</span>
                    </div>
                    {item.description && (
                      <p className="text-xs text-gray-500 mb-2">{item.description}</p>
                    )}

                    {item.recipeItems.length > 0 && totalCost > 0 && (
                      <div className="mb-2 p-2 rounded-md bg-gray-50 dark:bg-gray-800/50 space-y-0.5">
                        {ingredientCosts.map((ic) => (
                          <div key={ic.name} className="flex items-center justify-between text-xs">
                            <span className="text-gray-600 dark:text-gray-400">{ic.name} ({ic.qty}{ic.unit})</span>
                            <span className="text-gray-900 dark:text-gray-200 font-medium">₹{ic.lineCost.toFixed(2)}</span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-200 dark:border-gray-700 mt-1">
                          <span className="font-medium text-gray-700 dark:text-gray-300">Cost / portion</span>
                          <span className="font-bold text-gray-900 dark:text-white">₹{totalCost.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-gray-700 dark:text-gray-300">Margin</span>
                          <span className={`font-bold ${marginColor}`}>{margin.toFixed(0)}%</span>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1">
                      {item.recipeItems.map((ri) => (
                        <span key={ri.id} className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                          {ri.ingredient.name} {ri.quantity}{ri.unit}
                        </span>
                      ))}
                    </div>
                    {item.recipeItems.length === 0 ? (
                      <p className="text-xs text-amber-600">No recipe mapped yet</p>
                    ) : (
                      <div className="mt-2 flex items-center gap-1.5">
                        <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, item.recipeItems.length * 20)}%` }} />
                        </div>
                        <span className="text-xs text-gray-500">{item.recipeItems.length} items</span>
                      </div>
                    )}
                  </Link>
                );
              })}
          </div>
        </div>
      ))}

      {items.length === 0 && (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">📸</p>
          <p className="text-gray-500 mb-2">No dishes yet. Scan your menu to get started!</p>
        </div>
      )}
    </div>
  );
}
