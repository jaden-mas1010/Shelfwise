import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function SupplierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supplier = await prisma.supplier.findUnique({ where: { id } });
  if (!supplier) return notFound();

  const deliveries = await prisma.delivery.findMany({
    where: { supplierId: id },
    include: { items: true },
    orderBy: { deliveredAt: "desc" },
  });

  const ingredientIds = [...new Set(deliveries.flatMap((d) => d.items.map((i) => i.ingredientId)))];
  const ingredients = await prisma.ingredient.findMany({
    where: { id: { in: ingredientIds } },
    select: { id: true, name: true },
  });
  const ingredientMap = new Map(ingredients.map((i) => [i.id, i.name]));

  const totalSpend = deliveries.reduce((s, d) => s + d.items.reduce((s2, i) => s2 + i.purchasePrice, 0), 0);
  const totalItems = deliveries.reduce((s, d) => s + d.items.length, 0);
  const avgOrderValue = deliveries.length > 0 ? totalSpend / deliveries.length : 0;

  // Delivery frequency analysis
  const deliveryDates = deliveries.map((d) => d.deliveredAt.getTime()).sort((a, b) => a - b);
  let avgDaysBetween = 0;
  if (deliveryDates.length >= 2) {
    const gaps: number[] = [];
    for (let i = 1; i < deliveryDates.length; i++) {
      gaps.push((deliveryDates[i] - deliveryDates[i - 1]) / (1000 * 60 * 60 * 24));
    }
    avgDaysBetween = Math.round(gaps.reduce((s, g) => s + g, 0) / gaps.length);
  }
  const daysSinceLastOrder = deliveries.length > 0
    ? Math.round((Date.now() - deliveries[0].deliveredAt.getTime()) / (1000 * 60 * 60 * 24))
    : null;
  const orderSoon = avgDaysBetween > 0 && daysSinceLastOrder !== null && daysSinceLastOrder >= avgDaysBetween * 0.8;

  // Monthly spend trend (last 6 months)
  const monthlySpend = new Map<string, number>();
  for (const d of deliveries) {
    const key = `${d.deliveredAt.getFullYear()}-${String(d.deliveredAt.getMonth() + 1).padStart(2, "0")}`;
    monthlySpend.set(key, (monthlySpend.get(key) || 0) + d.items.reduce((s, i) => s + i.purchasePrice, 0));
  }
  const monthlyTrend = [...monthlySpend.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6)
    .map(([month, spend]) => ({ month, spend: Math.round(spend * 100) / 100 }));

  // Most ordered ingredients
  const ingredientTotals = new Map<string, { name: string; count: number; totalQty: number; totalSpend: number; unit: string }>();
  for (const d of deliveries) {
    for (const item of d.items) {
      const name = ingredientMap.get(item.ingredientId) || "Unknown";
      const existing = ingredientTotals.get(item.ingredientId);
      if (existing) {
        existing.count++;
        existing.totalQty += item.quantity;
        existing.totalSpend += item.purchasePrice;
      } else {
        ingredientTotals.set(item.ingredientId, { name, count: 1, totalQty: item.quantity, totalSpend: item.purchasePrice, unit: item.unit });
      }
    }
  }
  const topIngredients = [...ingredientTotals.values()].sort((a, b) => b.totalSpend - a.totalSpend).slice(0, 10);

  return (
    <div>
      <div className="mb-6">
        <Link href="/suppliers" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2 inline-block">← Back to Suppliers</Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{supplier.name}</h1>
        <div className="flex flex-wrap gap-4 mt-2">
          {supplier.phone && (
            <a href={`tel:${supplier.phone}`} className="text-sm text-blue-600 dark:text-blue-400 hover:underline">{supplier.phone}</a>
          )}
          {supplier.email && (
            <a href={`mailto:${supplier.email}`} className="text-sm text-purple-600 dark:text-purple-400 hover:underline">{supplier.email}</a>
          )}
          {supplier.notes && (
            <span className="text-sm text-gray-500 dark:text-gray-400">{supplier.notes}</span>
          )}
        </div>
      </div>

      {orderSoon && (
        <div className="mb-4 p-3 rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/30">
          <div className="flex items-center gap-2">
            <span className="text-orange-600 font-semibold text-sm">🔔 Order Soon</span>
            <span className="text-xs text-orange-600 dark:text-orange-400">
              {daysSinceLastOrder}d since last order — avg is every {avgDaysBetween}d
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Deliveries</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">{deliveries.length}</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total Spend</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{totalSpend.toFixed(0)}</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Avg Order</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">₹{avgOrderValue.toFixed(0)}</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Items Received</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">{totalItems}</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Order Frequency</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">{avgDaysBetween > 0 ? `${avgDaysBetween}d` : "—"}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">avg between orders</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Order</span>
          <span className={`text-2xl font-bold ${orderSoon ? "text-orange-600" : "text-gray-900 dark:text-white"}`}>
            {daysSinceLastOrder !== null ? `${daysSinceLastOrder}d` : "—"}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">ago</span>
        </div>
      </div>

      {monthlyTrend.length >= 2 && (
        <div className="card p-5 mb-6">
          <h2 className="font-semibold text-gray-900 dark:text-white text-sm mb-3">Monthly Spend Trend</h2>
          <div className="flex items-end gap-2 h-24">
            {monthlyTrend.map((m) => {
              const max = Math.max(...monthlyTrend.map((t) => t.spend));
              const pct = max > 0 ? (m.spend / max) * 100 : 0;
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-medium text-gray-900 dark:text-white">₹{m.spend.toFixed(0)}</span>
                  <div className="w-full bg-blue-500 dark:bg-blue-400 rounded-t-sm" style={{ height: `${Math.max(pct, 4)}%` }} />
                  <span className="text-xs text-gray-400">{m.month.split("-")[1]}/{m.month.split("-")[0].slice(2)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most ordered ingredients */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Most Ordered Items</h2>
          </div>
          {topIngredients.length === 0 ? (
            <p className="p-5 text-sm text-gray-400">No deliveries recorded yet.</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {topIngredients.map((ing) => (
                <div key={ing.name} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">{ing.name}</span>
                    <span className="text-xs text-gray-400 ml-2">{ing.count} order{ing.count !== 1 ? "s" : ""} · {ing.totalQty.toFixed(1)} {ing.unit}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">₹{ing.totalSpend.toFixed(0)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Order history */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Order History</h2>
          </div>
          {deliveries.length === 0 ? (
            <p className="p-5 text-sm text-gray-400">No deliveries from this supplier yet.</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {deliveries.map((d) => {
                const orderTotal = d.items.reduce((s, i) => s + i.purchasePrice, 0);
                return (
                  <div key={d.id} className="px-5 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{d.deliveredAt.toLocaleDateString("en-IN")}</span>
                      <span className="text-sm font-bold text-gray-900 dark:text-white">₹{orderTotal.toFixed(0)}</span>
                    </div>
                    <div className="space-y-1">
                      {d.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400">
                            {ingredientMap.get(item.ingredientId) || "Unknown"} — {item.quantity} {item.unit}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400">₹{item.purchasePrice.toFixed(0)}</span>
                        </div>
                      ))}
                    </div>
                    {d.notes && <p className="text-xs text-gray-400 mt-2">{d.notes}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
