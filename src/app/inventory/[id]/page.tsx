import { prisma } from "@/lib/db";
import { daysUntilExpiry } from "@/lib/recommendations";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ParLevelEditor } from "./ParLevelEditor";
import { PriceHistory } from "./PriceHistory";
import { BatchTransfer } from "./BatchTransfer";
import { IngredientNotes } from "./IngredientNotes";

export const dynamic = "force-dynamic";

export default async function IngredientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const ingredient = await prisma.ingredient.findUnique({
    where: { id },
    include: {
      batches: { orderBy: { expiryDate: "asc" } },
      wasteRecords: { orderBy: { recordedAt: "desc" }, take: 20 },
      recipeItems: { include: { menuItem: true } },
    },
  });

  if (!ingredient) return notFound();

  const activeBatches = ingredient.batches.filter((b) => b.status === "active" && b.quantity > 0);
  const totalUsable = activeBatches.filter((b) => daysUntilExpiry(b.expiryDate) > 0).reduce((s, b) => s + b.quantity, 0);
  const totalExpired = activeBatches.filter((b) => daysUntilExpiry(b.expiryDate) <= 0).reduce((s, b) => s + b.quantity, 0);
  const totalWasted = ingredient.wasteRecords.reduce((s, w) => s + w.costEstimate, 0);
  const usedInDishes = ingredient.recipeItems.length;

  const allBatches = ingredient.batches;
  const totalPurchased = allBatches.reduce((s, b) => s + b.initialQuantity, 0);
  const totalSpent = allBatches.reduce((s, b) => s + b.purchasePrice, 0);
  const avgCostPerUnit = totalPurchased > 0 ? totalSpent / totalPurchased : 0;

  const priceData = allBatches
    .filter((b) => b.initialQuantity > 0)
    .map((b) => ({
      date: b.purchaseDate.toISOString().split("T")[0],
      unitCost: Math.round((b.purchasePrice / b.initialQuantity) * 100) / 100,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Supplier price comparison
  const supplierStats = new Map<string, { orders: number; totalQty: number; totalSpend: number; lastPrice: number; lastDate: Date }>();
  for (const b of allBatches) {
    const supplier = b.supplier || "Unknown";
    if (b.initialQuantity <= 0) continue;
    const existing = supplierStats.get(supplier);
    const unitCost = b.purchasePrice / b.initialQuantity;
    if (existing) {
      existing.orders++;
      existing.totalQty += b.initialQuantity;
      existing.totalSpend += b.purchasePrice;
      if (b.purchaseDate > existing.lastDate) {
        existing.lastPrice = unitCost;
        existing.lastDate = b.purchaseDate;
      }
    } else {
      supplierStats.set(supplier, { orders: 1, totalQty: b.initialQuantity, totalSpend: b.purchasePrice, lastPrice: unitCost, lastDate: b.purchaseDate });
    }
  }
  const supplierComparison = [...supplierStats.entries()]
    .map(([name, s]) => ({
      name,
      orders: s.orders,
      avgUnitCost: Math.round((s.totalSpend / s.totalQty) * 100) / 100,
      lastPrice: Math.round(s.lastPrice * 100) / 100,
      totalSpend: Math.round(s.totalSpend * 100) / 100,
    }))
    .sort((a, b) => a.avgUnitCost - b.avgUnitCost);
  const bestSupplier = supplierComparison.length > 0 ? supplierComparison[0].name : null;

  return (
    <div>
      <div className="mb-6">
        <Link href="/inventory" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2 inline-block">← Back to Inventory</Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{ingredient.name}</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">{ingredient.category} · {ingredient.unit} · Shelf life: {ingredient.typicalShelfDays}d</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">In Stock</span>
          <span className={`text-2xl font-bold ${totalUsable > 0 ? "text-green-600" : "text-red-600"}`}>
            {totalUsable.toFixed(1)}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{ingredient.unit} usable</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Expired</span>
          <span className={`text-2xl font-bold ${totalExpired > 0 ? "text-red-600" : "text-gray-900 dark:text-white"}`}>
            {totalExpired.toFixed(1)}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{ingredient.unit}</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Avg Cost</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{avgCostPerUnit.toFixed(2)}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">per {ingredient.unit}</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total Wasted</span>
          <span className={`text-2xl font-bold ${totalWasted > 0 ? "text-red-600" : "text-green-600"}`}>
            ₹{totalWasted.toFixed(2)}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{ingredient.wasteRecords.length} records</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <ParLevelEditor ingredientId={ingredient.id} parLevel={ingredient.parLevel} shelfDays={ingredient.typicalShelfDays} unit={ingredient.unit} />
        <PriceHistory data={priceData} unit={ingredient.unit} />
        <IngredientNotes ingredientId={ingredient.id} notes={ingredient.notes || ""} tags={ingredient.tags ? ingredient.tags.split(",").filter(Boolean) : []} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active batches */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Active Batches ({activeBatches.length})</h2>
          </div>
          {activeBatches.length === 0 ? (
            <p className="p-5 text-sm text-gray-400">No active batches.</p>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="table-header">Qty</th>
                  <th className="table-header">Expiry</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {activeBatches.map((b) => {
                  const days = daysUntilExpiry(b.expiryDate);
                  return (
                    <tr key={b.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                      <td className="table-cell font-medium text-gray-900 dark:text-white">{b.quantity.toFixed(1)} {b.unit}</td>
                      <td className="table-cell">{b.expiryDate.toLocaleDateString("en-IN")}</td>
                      <td className="table-cell">
                        <span className={days <= 0 ? "badge-danger" : days <= 3 ? "badge-urgent" : days <= 7 ? "badge-watch" : "badge-fresh"}>
                          {days <= 0 ? "Expired" : `${days}d left`}
                        </span>
                      </td>
                      <td className="table-cell">{b.storageLocation || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Used in dishes */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Used in {usedInDishes} Dish{usedInDishes !== 1 ? "es" : ""}</h2>
          </div>
          {ingredient.recipeItems.length === 0 ? (
            <p className="p-5 text-sm text-gray-400">Not used in any recipes yet.</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {ingredient.recipeItems.map((ri) => (
                <Link key={ri.id} href={`/menu/${ri.menuItemId}`} className="px-5 py-3 flex items-center justify-between hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                  <span className="font-medium text-sm text-gray-900 dark:text-white">{ri.menuItem.name}</span>
                  <span className="text-xs text-gray-500">{ri.quantity} {ri.unit} per portion</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Purchase history */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Purchase History</h2>
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">Date</th>
                <th className="table-header">Qty</th>
                <th className="table-header">Price</th>
                <th className="table-header">Supplier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {allBatches.slice(0, 15).map((b) => (
                <tr key={b.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                  <td className="table-cell">{b.purchaseDate.toLocaleDateString("en-IN")}</td>
                  <td className="table-cell">{b.initialQuantity.toFixed(1)} {b.unit}</td>
                  <td className="table-cell font-medium text-gray-900 dark:text-white">₹{b.purchasePrice.toFixed(2)}</td>
                  <td className="table-cell">{b.supplier || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Supplier price comparison */}
        {supplierComparison.length >= 2 && (
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-semibold text-gray-900 dark:text-white">Supplier Price Comparison</h2>
            </div>
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="table-header">Supplier</th>
                  <th className="table-header">Avg /{ingredient.unit}</th>
                  <th className="table-header">Last Price</th>
                  <th className="table-header">Orders</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {supplierComparison.map((s) => (
                  <tr key={s.name} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                    <td className="table-cell font-medium text-gray-900 dark:text-white">
                      {s.name}
                      {s.name === bestSupplier && <span className="ml-1.5 badge-fresh text-xs">Best</span>}
                    </td>
                    <td className="table-cell font-medium text-gray-900 dark:text-white">₹{s.avgUnitCost.toFixed(2)}</td>
                    <td className="table-cell">₹{s.lastPrice.toFixed(2)}</td>
                    <td className="table-cell text-gray-500">{s.orders}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Batch transfer */}
        <BatchTransfer batches={activeBatches.map((b) => ({
          id: b.id,
          quantity: b.quantity,
          unit: b.unit,
          storageLocation: b.storageLocation,
          expiryDate: b.expiryDate.toISOString().split("T")[0],
          days: daysUntilExpiry(b.expiryDate),
        }))} />

        {/* Waste history */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Waste History</h2>
          </div>
          {ingredient.wasteRecords.length === 0 ? (
            <p className="p-5 text-sm text-gray-400">No waste recorded — keep it up!</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {ingredient.wasteRecords.map((w) => (
                <div key={w.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <span className="text-sm text-gray-900 dark:text-white">{w.quantity} {w.unit}</span>
                    <span className="ml-2 badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 capitalize">{w.category.replace("_", " ")}</span>
                    {w.reason && <span className="text-xs text-gray-400 ml-2">{w.reason}</span>}
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-medium text-red-600">-₹{w.costEstimate.toFixed(2)}</span>
                    <p className="text-xs text-gray-400">{w.recordedAt.toLocaleDateString("en-IN")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
