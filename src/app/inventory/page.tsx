import { prisma } from "@/lib/db";
import { getExpiryStatus, daysUntilExpiry } from "@/lib/recommendations";
import { InventoryTable } from "./InventoryTable";
import { QuickAdd } from "./QuickAdd";
import { BulkDispose } from "./BulkDispose";
import { CategoryDashboard } from "./CategoryDashboard";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const batches = await prisma.inventoryBatch.findMany({
    where: { status: "active", quantity: { gt: 0 } },
    include: { ingredient: true },
    orderBy: { expiryDate: "asc" },
  });

  const rows = batches.map((b) => ({
    id: b.id,
    ingredientId: b.ingredientId,
    ingredientName: b.ingredient.name,
    category: b.ingredient.category,
    quantity: b.quantity,
    unit: b.unit,
    expiryDate: b.expiryDate.toISOString(),
    daysLeft: daysUntilExpiry(b.expiryDate),
    status: getExpiryStatus(b.expiryDate) as "fresh" | "watch" | "urgent" | "expired",
    supplier: b.supplier || "—",
    storageLocation: b.storageLocation || "—",
    purchasePrice: b.purchasePrice,
  }));

  const ingredients = await prisma.ingredient.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, unit: true, typicalShelfDays: true },
  });

  // Category dashboard stats
  const catMap = new Map<string, { batchCount: number; totalValue: number; expiredCount: number; urgentCount: number; watchCount: number; freshCount: number; ingredients: Map<string, number> }>();
  for (const r of rows) {
    let cat = catMap.get(r.category);
    if (!cat) {
      cat = { batchCount: 0, totalValue: 0, expiredCount: 0, urgentCount: 0, watchCount: 0, freshCount: 0, ingredients: new Map() };
      catMap.set(r.category, cat);
    }
    cat.batchCount++;
    cat.totalValue += r.purchasePrice;
    if (r.status === "expired") cat.expiredCount++;
    else if (r.status === "urgent") cat.urgentCount++;
    else if (r.status === "watch") cat.watchCount++;
    else cat.freshCount++;
    cat.ingredients.set(r.ingredientName, (cat.ingredients.get(r.ingredientName) || 0) + r.purchasePrice);
  }
  const categoryStats = [...catMap.entries()]
    .sort((a, b) => b[1].totalValue - a[1].totalValue)
    .map(([category, stat]) => ({
      category,
      ...stat,
      topIngredients: [...stat.ingredients.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name]) => name),
    }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Inventory</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">{rows.length} active batches</p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/api/export?type=inventory" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Export CSV</a>
          <QuickAdd ingredients={ingredients} />
        </div>
      </div>

      <CategoryDashboard categories={categoryStats} />

      <BulkDispose expiredCount={rows.filter((r) => r.status === "expired").length} />

      <InventoryTable rows={rows} />
    </div>
  );
}
