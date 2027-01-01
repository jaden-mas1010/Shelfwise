import { prisma } from "@/lib/db";
import { ActivityFilters } from "./ActivityFilters";

export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  const [deliveries, wasteRecords, stockTakes, batches] = await Promise.all([
    prisma.delivery.findMany({
      include: { items: { include: { delivery: true } } },
      orderBy: { deliveredAt: "desc" },
      take: 50,
    }),
    prisma.wasteRecord.findMany({
      include: { ingredient: true },
      orderBy: { recordedAt: "desc" },
      take: 50,
    }),
    prisma.stockTake.findMany({
      include: { items: true },
      orderBy: { takenAt: "desc" },
      take: 20,
    }),
    prisma.inventoryBatch.findMany({
      include: { ingredient: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  type Event = {
    id: string;
    icon: string;
    type: "delivery" | "waste" | "stock_take" | "batch_created";
    title: string;
    detail: string;
    cost?: number;
    time: string;
    href: string;
  };

  const events: Event[] = [];

  for (const d of deliveries) {
    const totalCost = d.items.reduce((s, i) => s + i.purchasePrice, 0);
    events.push({
      id: `del-${d.id}`,
      icon: "🚚",
      type: "delivery",
      title: `Delivery received — ${d.items.length} item${d.items.length !== 1 ? "s" : ""}`,
      detail: totalCost > 0 ? `₹${totalCost.toFixed(2)} total` : "",
      cost: totalCost,
      time: d.deliveredAt.toISOString(),
      href: "/receiving",
    });
  }

  for (const w of wasteRecords) {
    events.push({
      id: `waste-${w.id}`,
      icon: "🗑️",
      type: "waste",
      title: `${w.ingredient.name} wasted`,
      detail: `${w.quantity} ${w.unit} · ${w.category.replace("_", " ")}${w.reason ? ` — ${w.reason}` : ""}`,
      cost: -w.costEstimate,
      time: w.recordedAt.toISOString(),
      href: "/waste",
    });
  }

  for (const st of stockTakes) {
    const variances = st.items.filter((i) => Math.abs(i.difference) > 0.01);
    events.push({
      id: `st-${st.id}`,
      icon: "📋",
      type: "stock_take",
      title: `Stock take${st.takenBy ? ` by ${st.takenBy}` : ""}`,
      detail: `${st.items.length} items counted${variances.length > 0 ? ` · ${variances.length} variance${variances.length !== 1 ? "s" : ""}` : ""}`,
      time: st.takenAt.toISOString(),
      href: "/stock-take",
    });
  }

  for (const b of batches) {
    events.push({
      id: `batch-${b.id}`,
      icon: "📦",
      type: "batch_created",
      title: `${b.ingredient.name} added to inventory`,
      detail: `${b.initialQuantity} ${b.unit}${b.supplier ? ` from ${b.supplier}` : ""}${b.purchasePrice > 0 ? ` · ₹${b.purchasePrice.toFixed(2)}` : ""}`,
      cost: b.purchasePrice,
      time: b.createdAt.toISOString(),
      href: `/inventory/${b.ingredientId}`,
    });
  }

  events.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Activity Log</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">{events.length} events across all operations</p>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">📡</p>
          <p className="font-medium text-gray-900 dark:text-white">No activity yet</p>
          <p className="text-sm text-gray-400 mt-1">Deliveries, waste logs, stock takes, and inventory additions will appear here.</p>
        </div>
      ) : (
        <ActivityFilters events={events} />
      )}
    </div>
  );
}
