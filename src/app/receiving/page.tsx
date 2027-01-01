import { prisma } from "@/lib/db";
import { ReceivingForm } from "./ReceivingForm";

export const dynamic = "force-dynamic";

export default async function ReceivingPage() {
  const ingredients = await prisma.ingredient.findMany({ orderBy: { name: "asc" } });
  const suppliers = await prisma.supplier.findMany({ orderBy: { name: "asc" } });

  const latestBatches = await prisma.inventoryBatch.findMany({
    orderBy: { purchaseDate: "desc" },
  });
  const lastPriceMap = new Map<string, number>();
  for (const b of latestBatches) {
    if (!lastPriceMap.has(b.ingredientId) && b.purchasePrice > 0) {
      lastPriceMap.set(b.ingredientId, b.purchasePrice);
    }
  }

  const recent = await prisma.delivery.findMany({
    include: { items: true },
    orderBy: { deliveredAt: "desc" },
    take: 10,
  });

  const ingredientMap = new Map(ingredients.map((i) => [i.id, i.name]));

  const lastDelivery = recent[0]
    ? {
        supplierId: recent[0].supplierId || "",
        items: recent[0].items.map((di) => ({
          ingredientId: di.ingredientId,
          name: ingredientMap.get(di.ingredientId) || "Unknown",
          quantity: String(di.quantity),
          unit: di.unit,
          price: String(di.purchasePrice),
        })),
      }
    : null;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Receiving</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Check in deliveries. Each item becomes an inventory batch.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReceivingForm
            ingredients={ingredients.map((i) => ({
              id: i.id,
              name: i.name,
              unit: i.unit,
              category: i.category,
              typicalShelfDays: i.typicalShelfDays,
              lastPrice: lastPriceMap.get(i.id) || 0,
            }))}
            suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))}
            lastDelivery={lastDelivery}
          />
        </div>
        <div>
          <div className="card">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-semibold text-gray-900 dark:text-white">Recent Deliveries</h2>
            </div>
            <div className="divide-y divide-gray-50 dark:divide-gray-800">
              {recent.map((d) => {
                const supplierName = d.supplierId ? suppliers.find((s) => s.id === d.supplierId)?.name : null;
                const totalCost = d.items.reduce((s, i) => s + i.purchasePrice, 0);
                return (
                  <div key={d.id} className="px-5 py-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{d.deliveredAt.toLocaleDateString("en-IN")}</p>
                      {supplierName && <span className="text-xs text-gray-500 dark:text-gray-400">{supplierName}</span>}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {d.items.length} items · ₹{totalCost.toFixed(2)}{d.notes ? ` · ${d.notes}` : ""}
                    </p>
                  </div>
                );
              })}
              {recent.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-3xl mb-2">🚚</p>
                  <p className="font-medium text-gray-900 dark:text-white">No deliveries checked in</p>
                  <p className="text-sm text-gray-400 mt-1">Use the form above to log your next incoming delivery.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
