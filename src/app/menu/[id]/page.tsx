import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { RecipeEditor } from "./RecipeEditor";
import { PortionScaler } from "./PortionScaler";
import { CostBreakdownChart } from "./CostBreakdownChart";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function MenuItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await prisma.menuItem.findUnique({
    where: { id },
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
  });
  if (!item) notFound();

  const allIngredients = await prisma.ingredient.findMany({ orderBy: { name: "asc" } });

  const ingredientCosts = item.recipeItems.map((ri) => {
    const latest = ri.ingredient.batches[0];
    const unitCost = latest && latest.initialQuantity > 0 ? latest.purchasePrice / latest.initialQuantity : 0;
    return {
      name: ri.ingredient.name,
      qty: ri.quantity,
      unit: ri.unit,
      unitCost,
      lineCost: ri.quantity * unitCost,
    };
  });
  const totalCost = ingredientCosts.reduce((s, ic) => s + ic.lineCost, 0);
  const margin = item.price > 0 ? ((item.price - totalCost) / item.price) * 100 : 0;
  const profit = item.price - totalCost;

  return (
    <div>
      <div className="mb-6">
        <Link href="/menu" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2 inline-block">← Back to Menu</Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{item.name}</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">{item.category} · ₹{item.price.toFixed(2)}</p>
      </div>

      {item.recipeItems.length > 0 && totalCost > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Menu Price</span>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{item.price.toFixed(2)}</span>
          </div>
          <div className="stat-card">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Food Cost</span>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{totalCost.toFixed(2)}</span>
          </div>
          <div className="stat-card">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Profit</span>
            <span className={`text-2xl font-bold ${profit >= 0 ? "text-green-600" : "text-red-600"}`}>₹{profit.toFixed(2)}</span>
          </div>
          <div className="stat-card">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Margin</span>
            <span className={`text-2xl font-bold ${margin >= 70 ? "text-green-600" : margin >= 50 ? "text-yellow-600" : "text-red-600"}`}>{margin.toFixed(0)}%</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Recipe & Cost Breakdown</h2>
          {item.recipeItems.length === 0 ? (
            <p className="text-sm text-gray-400">No recipe ingredients mapped yet.</p>
          ) : (
            <div className="space-y-2">
              {ingredientCosts.map((ic) => (
                <div key={ic.name} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-800">
                  <div>
                    <span className="text-sm text-gray-900 dark:text-white">{ic.name}</span>
                    <span className="text-xs text-gray-400 ml-2">{ic.qty} {ic.unit}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">₹{ic.lineCost.toFixed(2)}</span>
                    {ic.unitCost > 0 && (
                      <span className="text-xs text-gray-400 ml-2">(₹{ic.unitCost.toFixed(2)}/{ic.unit})</span>
                    )}
                  </div>
                </div>
              ))}
              {totalCost > 0 && (
                <div className="flex items-center justify-between pt-2">
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Total cost per portion</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white">₹{totalCost.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <CostBreakdownChart
            items={ingredientCosts.map((ic) => ({ name: ic.name, lineCost: ic.lineCost }))}
            totalCost={totalCost}
            menuPrice={item.price}
          />
          <PortionScaler ingredients={ingredientCosts} totalCost={totalCost} menuPrice={item.price} />
          <RecipeEditor
          menuItemId={item.id}
          dishName={item.name}
          existing={item.recipeItems.map((ri) => ({
            ingredientId: ri.ingredientId,
            name: ri.ingredient.name,
            quantity: ri.quantity,
            unit: ri.unit,
          }))}
          allIngredients={allIngredients.map((i) => ({ id: i.id, name: i.name, unit: i.unit }))}
        />
        </div>
      </div>
    </div>
  );
}
