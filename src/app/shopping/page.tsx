import { prisma } from "@/lib/db";
import { daysUntilExpiry } from "@/lib/recommendations";
import { ShoppingList } from "./ShoppingList";

export const dynamic = "force-dynamic";

export default async function ShoppingPage() {
  const ingredients = await prisma.ingredient.findMany({
    include: {
      batches: { where: { status: "active", quantity: { gt: 0 } } },
      recipeItems: { include: { menuItem: true } },
    },
    orderBy: { name: "asc" },
  });

  const suggestions = ingredients
    .filter((ing) => ing.recipeItems.length > 0)
    .map((ing) => {
      const usableBatches = ing.batches.filter((b) => daysUntilExpiry(b.expiryDate) > 0);
      const expiredBatches = ing.batches.filter((b) => daysUntilExpiry(b.expiryDate) <= 0);
      const usableQty = usableBatches.reduce((s, b) => s + b.quantity, 0);
      const expiredQty = expiredBatches.reduce((s, b) => s + b.quantity, 0);
      const expiringQty = usableBatches.filter((b) => daysUntilExpiry(b.expiryDate) <= 3).reduce((s, b) => s + b.quantity, 0);

      const dishesUsing = ing.recipeItems.length;
      const totalUsagePerPortion = ing.recipeItems.reduce((s, ri) => s + ri.quantity, 0);
      const estimatedDailyUsage = totalUsagePerPortion * 3;

      const lastBatch = [...ing.batches].sort((a, b) => b.purchaseDate.getTime() - a.purchaseDate.getTime())[0];
      const lastPrice = lastBatch?.purchasePrice || 0;
      const lastPricePerUnit = lastBatch && lastBatch.initialQuantity > 0
        ? lastBatch.purchasePrice / lastBatch.initialQuantity : 0;
      const lastSupplier = lastBatch?.supplier || null;

      const daysOfStock = estimatedDailyUsage > 0 ? Math.floor(usableQty / estimatedDailyUsage) : 999;

      const parLevel = ing.parLevel || 0;
      const belowPar = parLevel > 0 && usableQty < parLevel;

      let status: "ok" | "low" | "out" | "overstocked" | "expiring_only" | "below_par" = "ok";
      if (usableQty === 0 && expiredQty > 0) status = "out";
      else if (usableQty === 0) status = "out";
      else if (daysOfStock <= 2) status = "low";
      else if (belowPar) status = "below_par";
      else if (expiringQty > usableQty * 0.5 && usableQty > 0) status = "expiring_only";
      else if (daysOfStock > 14 && usableQty > estimatedDailyUsage * 14) status = "overstocked";

      const orderSuggestion = parLevel > 0
        ? Math.max(0, Math.round((parLevel - usableQty) * 10) / 10)
        : estimatedDailyUsage > 0
        ? Math.max(1, Math.round((estimatedDailyUsage * 7 - usableQty) * 10) / 10)
        : 0;

      return {
        id: ing.id,
        name: ing.name,
        category: ing.category,
        unit: ing.unit,
        usableQty: Math.round(usableQty * 10) / 10,
        expiredQty: Math.round(expiredQty * 10) / 10,
        expiringQty: Math.round(expiringQty * 10) / 10,
        daysOfStock,
        dishesUsing,
        lastPrice,
        lastPricePerUnit: Math.round(lastPricePerUnit * 100) / 100,
        parLevel,
        orderSuggestion,
        lastSupplier,
        status,
      };
    });

  const suppliers = await prisma.supplier.findMany();
  const supplierMap = new Map(suppliers.map((s) => [s.name, s]));

  const needsRestock = suggestions.filter((s) => s.status === "out" || s.status === "low" || s.status === "below_par");
  const expiringWarnings = suggestions.filter((s) => s.status === "expiring_only");
  const overstocked = suggestions.filter((s) => s.status === "overstocked");
  const ok = suggestions.filter((s) => s.status === "ok");

  // Estimated restock cost & supplier breakdown
  const estOrderCost = needsRestock.reduce((s, item) => {
    if (item.lastPricePerUnit > 0 && item.orderSuggestion > 0) {
      return s + item.lastPricePerUnit * item.orderSuggestion;
    }
    return s + item.lastPrice;
  }, 0);
  const supplierBreakdown = new Map<string, { items: number; cost: number }>();
  for (const item of needsRestock) {
    const sup = item.lastSupplier || "Unknown";
    const entry = supplierBreakdown.get(sup) || { items: 0, cost: 0 };
    entry.items++;
    entry.cost += item.lastPricePerUnit > 0 && item.orderSuggestion > 0
      ? item.lastPricePerUnit * item.orderSuggestion
      : item.lastPrice;
    supplierBreakdown.set(sup, entry);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Shopping</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Smart purchase suggestions. Only ingredients used in your dishes.</p>
        </div>
        <ShoppingList items={needsRestock.map((s) => ({
          name: s.name,
          unit: s.unit,
          orderQty: s.orderSuggestion || 1,
          lastPrice: s.lastPrice,
          status: s.status,
          supplier: s.lastSupplier,
        }))} />
      </div>

      {needsRestock.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Items to Order</span>
            <span className="text-2xl font-bold text-red-600">{needsRestock.length}</span>
          </div>
          <div className="stat-card">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Est. Order Cost</span>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{estOrderCost.toFixed(0)}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">based on last prices</span>
          </div>
          <div className="stat-card">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Suppliers</span>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">{supplierBreakdown.size}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">to order from</span>
          </div>
          <div className="stat-card">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Overstocked</span>
            <span className="text-2xl font-bold text-blue-600">{overstocked.length}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">skip this week</span>
          </div>
        </div>
      )}

      {supplierBreakdown.size > 1 && (
        <div className="card p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Order by Supplier</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {[...supplierBreakdown.entries()]
              .sort((a, b) => b[1].cost - a[1].cost)
              .map(([name, data]) => (
                <div key={name} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">{name}</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">{data.items} item{data.items !== 1 ? "s" : ""}</span>
                    <span className="text-sm font-bold text-gray-900 dark:text-white">₹{data.cost.toFixed(0)}</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {needsRestock.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-red-800 dark:text-red-400 mb-3">Order Now ({needsRestock.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {needsRestock.map((s) => (
              <div key={s.id} className={`card p-4 ${s.status === "out" ? "border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800" : s.status === "below_par" ? "border-yellow-200 bg-yellow-50 dark:bg-yellow-950/30 dark:border-yellow-800" : "border-orange-200 bg-orange-50 dark:bg-orange-950/30 dark:border-orange-800"}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-gray-900 dark:text-white">{s.name}</span>
                  <span className={s.status === "out" ? "badge-danger" : s.status === "below_par" ? "badge-watch" : "badge-urgent"}>
                    {s.status === "out" ? "Out of stock" : s.status === "below_par" ? "Below par" : `${s.daysOfStock}d left`}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {s.usableQty} {s.unit} usable · Used in {s.dishesUsing} dish{s.dishesUsing !== 1 ? "es" : ""}
                </p>
                {s.expiredQty > 0 && (
                  <p className="text-xs text-red-600 mt-1">
                    {s.expiredQty} {s.unit} expired — dispose before restock
                  </p>
                )}
                {s.lastPrice > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Last order: ₹{s.lastPrice.toFixed(2)}</p>
                )}
                {s.lastSupplier && (() => {
                  const sup = supplierMap.get(s.lastSupplier);
                  return (
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                      <span className="text-xs text-gray-500 dark:text-gray-400">{s.lastSupplier}</span>
                      {sup?.phone && (
                        <a href={`tel:${sup.phone}`} className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 font-medium">
                          Call
                        </a>
                      )}
                      {sup?.phone && (
                        <a href={`sms:${sup.phone}?body=Hi, need to order ${s.name} (${s.orderSuggestion} ${s.unit})`} className="text-xs text-green-600 hover:text-green-800 dark:text-green-400 font-medium">
                          Text
                        </a>
                      )}
                      {sup?.email && (
                        <a href={`mailto:${sup.email}?subject=Order: ${s.name}&body=Hi, we need to order ${s.orderSuggestion} ${s.unit} of ${s.name}.`} className="text-xs text-purple-600 hover:text-purple-800 dark:text-purple-400 font-medium">
                          Email
                        </a>
                      )}
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>
        </div>
      )}

      {expiringWarnings.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-orange-800 dark:text-orange-400 mb-3">Use Before Reordering ({expiringWarnings.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {expiringWarnings.map((s) => (
              <div key={s.id} className="card p-4 border-orange-200 bg-orange-50 dark:bg-orange-950/30 dark:border-orange-800">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-gray-900 dark:text-white">{s.name}</span>
                  <span className="badge-watch">Expiring stock</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {s.usableQty} {s.unit} usable but {s.expiringQty} {s.unit} expires within 3 days
                </p>
                <p className="text-xs text-orange-700 dark:text-orange-400 mt-1">Use existing stock first — check the Push List</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {overstocked.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-blue-800 dark:text-blue-400 mb-3">Skip This Week ({overstocked.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {overstocked.map((s) => (
              <div key={s.id} className="card p-4 border-blue-100 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-gray-900 dark:text-white">{s.name}</span>
                  <span className="badge bg-blue-100 text-blue-700">{s.daysOfStock}+ days</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{s.usableQty} {s.unit} in stock</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="font-semibold text-gray-900 dark:text-white mb-3">All Ingredients</h2>
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">Ingredient</th>
                <th className="table-header">Usable</th>
                <th className="table-header">Days of Stock</th>
                <th className="table-header">Expiring</th>
                <th className="table-header">Dishes</th>
                <th className="table-header">Last Price</th>
                <th className="table-header">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {[...needsRestock, ...expiringWarnings, ...ok, ...overstocked].map((s) => (
                <tr key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                  <td className="table-cell font-medium text-gray-900 dark:text-white">{s.name}</td>
                  <td className="table-cell">{s.usableQty} {s.unit}</td>
                  <td className="table-cell">{s.daysOfStock >= 999 ? "—" : `${s.daysOfStock}d`}</td>
                  <td className="table-cell">{s.expiringQty > 0 ? <span className="text-orange-600">{s.expiringQty} {s.unit}</span> : "—"}</td>
                  <td className="table-cell">{s.dishesUsing}</td>
                  <td className="table-cell">{s.lastPrice > 0 ? `₹${s.lastPrice.toFixed(2)}` : "—"}</td>
                  <td className="table-cell">
                    <span className={
                      s.status === "out" ? "badge-danger" :
                      s.status === "low" ? "badge-urgent" :
                      s.status === "below_par" ? "badge-watch" :
                      s.status === "expiring_only" ? "badge-watch" :
                      s.status === "overstocked" ? "badge bg-blue-100 text-blue-700" :
                      "badge-fresh"
                    }>
                      {s.status === "ok" ? "OK" : s.status === "expiring_only" ? "Use first" : s.status === "below_par" ? "Below par" : s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
