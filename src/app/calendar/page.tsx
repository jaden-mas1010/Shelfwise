import { prisma } from "@/lib/db";
import { daysUntilExpiry } from "@/lib/recommendations";
import { CalendarActions } from "./CalendarActions";
import { CalendarHeatmap } from "./CalendarHeatmap";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const batches = await prisma.inventoryBatch.findMany({
    where: { status: "active", quantity: { gt: 0 } },
    include: { ingredient: true },
    orderBy: { expiryDate: "asc" },
  });

  const today = new Date();
  const days: { date: string; label: string; items: { id: string; ingredientId: string; name: string; quantity: number; unit: string }[] }[] = [];

  for (let i = 0; i < 14; i++) {
    const d = new Date(today.getTime() + i * 86400000);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayEnd = new Date(dayStart.getTime() + 86400000);
    const dayBatches = batches.filter((b) => b.expiryDate >= dayStart && b.expiryDate < dayEnd);
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });
    days.push({
      date: dayStart.toISOString(),
      label,
      items: dayBatches.map((b) => ({ id: b.id, ingredientId: b.ingredientId, name: b.ingredient.name, quantity: b.quantity, unit: b.unit })),
    });
  }

  const overdue = batches
    .filter((b) => daysUntilExpiry(b.expiryDate) < 0)
    .map((b) => ({ id: b.id, ingredientId: b.ingredientId, name: b.ingredient.name, quantity: b.quantity, unit: b.unit }));

  // Build 30-day heatmap data
  const heatmapDays: { date: string; dayNum: number; count: number; names: string[] }[] = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(today.getTime() + i * 86400000);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayEnd = new Date(dayStart.getTime() + 86400000);
    const dayBatches = batches.filter((b) => b.expiryDate >= dayStart && b.expiryDate < dayEnd);
    heatmapDays.push({
      date: dayStart.toISOString().split("T")[0],
      dayNum: d.getDate(),
      count: dayBatches.length,
      names: dayBatches.slice(0, 5).map((b) => b.ingredient.name),
    });
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Expiry Calendar</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Plan your week around what expires when.</p>
      </div>

      <CalendarHeatmap days={heatmapDays} overdueCount={overdue.length} />

      <CalendarActions overdue={overdue} days={days} />
    </div>
  );
}
