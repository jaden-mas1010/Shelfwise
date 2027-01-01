import { prisma } from "@/lib/db";
import { getRecommendations, getDashboardStats, getExpiryStatus, daysUntilExpiry } from "@/lib/recommendations";
import Link from "next/link";
import { UrgentItemRow, PushDishRow } from "./DashboardActions";
import { DailyChecklist } from "@/components/DailyChecklist";
import { Sparkline } from "@/components/Sparkline";
import { WasteGoalProgress } from "@/components/WasteGoalProgress";

export const dynamic = "force-dynamic";

function timeAgo(date: Date) {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

export default async function TodayPage() {
  const stats = await getDashboardStats();
  const recommendations = await getRecommendations();
  const topRecs = recommendations.slice(0, 3);

  const expiringBatches = await prisma.inventoryBatch.findMany({
    where: { status: "active", quantity: { gt: 0 } },
    include: { ingredient: true },
    orderBy: { expiryDate: "asc" },
  });

  const allUrgent = expiringBatches.filter((b) => {
    const s = getExpiryStatus(b.expiryDate);
    return s === "urgent" || s === "expired";
  });
  const urgentItems = allUrgent.slice(0, 8);

  const recentWaste = await prisma.wasteRecord.findMany({
    include: { ingredient: true },
    orderBy: { recordedAt: "desc" },
    take: 5,
  });

  // Low-stock alerts
  const allIngredients = await prisma.ingredient.findMany({
    include: {
      batches: { where: { status: "active", quantity: { gt: 0 } } },
      recipeItems: true,
    },
  });
  const lowStockAlerts: { name: string; usable: number; unit: string; status: "out" | "critical" }[] = [];
  for (const ing of allIngredients) {
    if (ing.recipeItems.length === 0) continue;
    const usableBatches = ing.batches.filter((b) => daysUntilExpiry(b.expiryDate) > 0);
    const usableQty = usableBatches.reduce((s, b) => s + b.quantity, 0);
    if (usableQty === 0) {
      lowStockAlerts.push({ name: ing.name, usable: 0, unit: ing.unit, status: "out" });
    } else if (ing.parLevel > 0 && usableQty < ing.parLevel * 0.5) {
      lowStockAlerts.push({ name: ing.name, usable: Math.round(usableQty * 10) / 10, unit: ing.unit, status: "critical" });
    }
  }

  // Menu margin alerts
  const menuItems = await prisma.menuItem.findMany({
    include: {
      recipeItems: {
        include: {
          ingredient: {
            include: {
              batches: { where: { status: "active", quantity: { gt: 0 } }, orderBy: { purchaseDate: "desc" }, take: 1 },
            },
          },
        },
      },
    },
  });
  const marginAlerts: { id: string; name: string; price: number; cost: number; margin: number }[] = [];
  for (const mi of menuItems) {
    if (mi.recipeItems.length === 0 || mi.price <= 0) continue;
    const cost = mi.recipeItems.reduce((s, ri) => {
      const batch = ri.ingredient.batches[0];
      const uc = batch && batch.initialQuantity > 0 ? batch.purchasePrice / batch.initialQuantity : 0;
      return s + ri.quantity * uc;
    }, 0);
    const margin = ((mi.price - cost) / mi.price) * 100;
    if (margin < 50 && cost > 0) {
      marginAlerts.push({ id: mi.id, name: mi.name, price: mi.price, cost: Math.round(cost * 100) / 100, margin: Math.round(margin) });
    }
  }
  marginAlerts.sort((a, b) => a.margin - b.margin);

  // Activity feed — recent events across the system
  const [recentDeliveries, recentStockTakes, recentWasteAll] = await Promise.all([
    prisma.delivery.findMany({ orderBy: { deliveredAt: "desc" }, take: 3, include: { items: true } }),
    prisma.stockTake.findMany({ orderBy: { takenAt: "desc" }, take: 3 }),
    prisma.wasteRecord.findMany({ include: { ingredient: true }, orderBy: { recordedAt: "desc" }, take: 3 }),
  ]);

  type Activity = { icon: string; text: string; time: Date; href: string };
  const activities: Activity[] = [];
  for (const d of recentDeliveries) {
    activities.push({ icon: "🚚", text: `Delivery received — ${d.items.length} item${d.items.length !== 1 ? "s" : ""}`, time: d.deliveredAt, href: "/receiving" });
  }
  for (const st of recentStockTakes) {
    activities.push({ icon: "📋", text: `Stock take completed${st.takenBy ? ` by ${st.takenBy}` : ""}`, time: st.takenAt, href: "/stock-take" });
  }
  for (const w of recentWasteAll) {
    activities.push({ icon: "🗑️", text: `${w.ingredient.name} — ${w.quantity} ${w.unit} wasted (₹${w.costEstimate.toFixed(2)})`, time: w.recordedAt, href: "/waste" });
  }
  activities.sort((a, b) => b.time.getTime() - a.time.getTime());
  const recentActivities = activities.slice(0, 8);

  // Week-over-week operational stats
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7); weekAgo.setHours(0, 0, 0, 0);
  const twoWeeksAgo = new Date(weekAgo); twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 7);

  const [deliveriesThisWeek, deliveriesLastWeek, takesThisWeek, takesLastWeek, batchesThisWeek, batchesLastWeek, wasteThisWeek, wasteLastWeek] = await Promise.all([
    prisma.delivery.count({ where: { deliveredAt: { gte: weekAgo } } }),
    prisma.delivery.count({ where: { deliveredAt: { gte: twoWeeksAgo, lt: weekAgo } } }),
    prisma.stockTake.count({ where: { takenAt: { gte: weekAgo } } }),
    prisma.stockTake.count({ where: { takenAt: { gte: twoWeeksAgo, lt: weekAgo } } }),
    prisma.inventoryBatch.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.inventoryBatch.count({ where: { createdAt: { gte: twoWeeksAgo, lt: weekAgo } } }),
    prisma.wasteRecord.count({ where: { recordedAt: { gte: weekAgo } } }),
    prisma.wasteRecord.count({ where: { recordedAt: { gte: twoWeeksAgo, lt: weekAgo } } }),
  ]);

  function wowDelta(current: number, previous: number) {
    if (previous === 0 && current === 0) return { pct: 0, direction: "flat" as const };
    if (previous === 0) return { pct: 100, direction: "up" as const };
    const pct = Math.round(((current - previous) / previous) * 100);
    return { pct: Math.abs(pct), direction: pct > 0 ? "up" as const : pct < 0 ? "down" as const : "flat" as const };
  }

  const wowStats = [
    { label: "Deliveries", value: deliveriesThisWeek, prev: deliveriesLastWeek, ...wowDelta(deliveriesThisWeek, deliveriesLastWeek), goodDirection: "up" as const },
    { label: "Stock Takes", value: takesThisWeek, prev: takesLastWeek, ...wowDelta(takesThisWeek, takesLastWeek), goodDirection: "up" as const },
    { label: "Batches Added", value: batchesThisWeek, prev: batchesLastWeek, ...wowDelta(batchesThisWeek, batchesLastWeek), goodDirection: "up" as const },
    { label: "Waste Entries", value: wasteThisWeek, prev: wasteLastWeek, ...wowDelta(wasteThisWeek, wasteLastWeek), goodDirection: "down" as const },
  ];

  // App settings
  const appSettings = await prisma.appSettings.findUnique({ where: { id: "singleton" } });
  const wasteBudget = appSettings?.weeklyWasteBudget || 0;
  const restaurantName = appSettings?.restaurantName || "";

  // Sparkline data: daily waste costs for last 7 days
  const sparkDays = 7;
  const wasteSparkData: number[] = [];
  const expirySparkData: number[] = [];
  for (let d = sparkDays - 1; d >= 0; d--) {
    const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0); dayStart.setDate(dayStart.getDate() - d);
    const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);
    const dayWaste = recentWaste.filter((r) => r.recordedAt >= dayStart && r.recordedAt < dayEnd);
    wasteSparkData.push(dayWaste.reduce((s, r) => s + r.costEstimate, 0));
    const dayExpiring = expiringBatches.filter((b) => {
      const dl = daysUntilExpiry(b.expiryDate);
      const target = sparkDays - 1 - d;
      return dl >= target && dl < target + 1;
    });
    expirySparkData.push(dayExpiring.length);
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {(() => {
            const h = new Date().getHours();
            const greeting = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
            return restaurantName ? `${greeting}, ${restaurantName}` : greeting;
          })()}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Here&apos;s what needs your attention today.</p>
      </div>

      {lowStockAlerts.length > 0 && (
        <Link href="/shopping" className="block mb-6 p-3 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-red-600 font-semibold text-sm">Low Stock Alert</span>
            <span className="badge-danger text-xs">{lowStockAlerts.length}</span>
          </div>
          <p className="text-xs text-red-700 dark:text-red-400">
            {lowStockAlerts.filter((a) => a.status === "out").length > 0 && (
              <span className="font-medium">Out: {lowStockAlerts.filter((a) => a.status === "out").map((a) => a.name).join(", ")}. </span>
            )}
            {lowStockAlerts.filter((a) => a.status === "critical").length > 0 && (
              <span>Critical: {lowStockAlerts.filter((a) => a.status === "critical").map((a) => `${a.name} (${a.usable}${a.unit})`).join(", ")}. </span>
            )}
            <span className="text-red-500 dark:text-red-500">Tap to order →</span>
          </p>
        </Link>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Link href="/inventory" className="stat-card hover:ring-2 hover:ring-gray-200 dark:hover:ring-gray-700 transition-all">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Expiring Soon</span>
          <div className="flex items-end justify-between">
            <span className={`text-3xl font-bold ${stats.expiringCount > 0 ? "text-orange-600" : "text-gray-900 dark:text-white"}`}>
              {stats.expiringCount}
            </span>
            <Sparkline data={expirySparkData} color={stats.expiringCount > 0 ? "#ea580c" : "#9ca3af"} />
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400">items within 5 days</span>
        </Link>
        <Link href="/trends" className="stat-card hover:ring-2 hover:ring-gray-200 dark:hover:ring-gray-700 transition-all">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Waste This Week</span>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">₹{stats.wasteCostThisWeek}</span>
            <Sparkline data={wasteSparkData} color={stats.wasteChangePercent > 0 ? "#dc2626" : "#16a34a"} />
          </div>
          <span className={`text-xs ${stats.wasteChangePercent > 0 ? "text-red-600" : "text-green-600"}`}>
            {stats.wasteChangePercent > 0 ? "↑" : "↓"} {Math.abs(stats.wasteChangePercent)}% vs last week
          </span>
          {stats.topWasteReasons.length > 0 && (
            <span className="text-xs text-gray-400 mt-0.5 block">Mostly {stats.topWasteReasons[0]}</span>
          )}
        </Link>
        <Link href="/shopping" className="stat-card hover:ring-2 hover:ring-gray-200 dark:hover:ring-gray-700 transition-all">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Stock Value</span>
          <span className="text-3xl font-bold text-gray-900 dark:text-white">₹{stats.totalStockValue}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{stats.totalIngredients} ingredients tracked</span>
        </Link>
        <div className="stat-card">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Expired</span>
          <span className={`text-3xl font-bold ${stats.expiredCount > 0 ? "text-red-600" : "text-green-600"}`}>
            {stats.expiredCount}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">need disposal</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {wowStats.map((s) => {
          const isGood = (s.direction === s.goodDirection) || s.direction === "flat";
          return (
            <div key={s.label} className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3">
              <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">{s.label}</span>
              <div className="flex items-end justify-between mt-1">
                <span className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</span>
                <div className="text-right">
                  {s.direction !== "flat" ? (
                    <span className={`text-xs font-medium ${isGood ? "text-green-600" : "text-red-600"}`}>
                      {s.direction === "up" ? "↑" : "↓"} {s.pct}%
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                  <p className="text-[10px] text-gray-400">vs {s.prev} last wk</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mb-6">
        <WasteGoalProgress spent={Number(stats.wasteCostThisWeek)} budget={wasteBudget} />
      </div>

      <DailyChecklist items={[
        ...(stats.expiredCount > 0 ? [{ id: "expired", label: `Dispose ${stats.expiredCount} expired item${stats.expiredCount !== 1 ? "s" : ""}`, href: "/inventory", priority: "high" as const }] : []),
        ...(stats.expiringCount > 0 ? [{ id: "expiring", label: `Check ${stats.expiringCount} expiring item${stats.expiringCount !== 1 ? "s" : ""} — use or push`, href: "/calendar", priority: "high" as const }] : []),
        ...(topRecs.length > 0 ? [{ id: "push", label: `Set today's specials (${topRecs.length} dish${topRecs.length !== 1 ? "es" : ""} recommended)`, href: "/push", priority: "medium" as const }] : []),
        { id: "walk-in", label: "Walk-in check — temps OK, nothing leaking", href: "/stock-take", priority: "medium" as const },
        { id: "deliveries", label: "Log any deliveries received", href: "/receiving", priority: "low" as const },
        { id: "waste", label: "Log prep waste and trimmings", href: "/waste", priority: "low" as const },
      ]} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Expiring Now{allUrgent.length > 0 && <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">{urgentItems.length} of {allUrgent.length}</span>}
            </h2>
            <Link href="/inventory" className="text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white">View all →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {urgentItems.length === 0 && (
              <p className="p-5 text-sm text-gray-400">Nothing urgent — nice work!</p>
            )}
            {urgentItems.map((b) => (
              <UrgentItemRow
                key={b.id}
                item={{
                  id: b.id,
                  ingredientId: b.ingredientId,
                  ingredientName: b.ingredient.name,
                  quantity: b.quantity,
                  unit: b.unit,
                  days: daysUntilExpiry(b.expiryDate),
                  status: getExpiryStatus(b.expiryDate) === "expired" ? "expired" : "urgent",
                }}
              />
            ))}
          </div>
        </div>

        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">Push These Dishes</h2>
            <Link href="/push" className="text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white">View all →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {topRecs.length === 0 && (
              <p className="p-5 text-sm text-gray-400">No recommendations right now.</p>
            )}
            {topRecs.map((rec) => (
              <PushDishRow
                key={rec.menuItem.id}
                dish={{
                  id: rec.menuItem.id,
                  name: rec.menuItem.name,
                  margin: rec.margin,
                  ingredients: rec.expiringIngredients.map((e) => `${e.name} (${e.daysLeft}d)`).join(", "),
                  portions: rec.portionsPossible,
                  sellTarget: rec.sellTarget,
                  wasteAtRisk: rec.wasteAtRisk,
                  expiringCount: rec.expiringCount,
                }}
              />
            ))}
          </div>
        </div>

        {marginAlerts.length > 0 && (
          <div className="card lg:col-span-2">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="font-semibold text-orange-800 dark:text-orange-400">Margin Alerts — dishes below 50%</h2>
              <Link href="/menu" className="text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white">View menu →</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-5">
              {marginAlerts.slice(0, 6).map((d) => (
                <Link key={d.id} href={`/menu/${d.id}`} className="rounded-lg border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/30 p-3 hover:bg-orange-100 dark:hover:bg-orange-950/50 transition-colors">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{d.name}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">₹{d.price.toFixed(2)} price · ₹{d.cost.toFixed(2)} cost</span>
                    <span className={`text-xs font-bold ${d.margin < 30 ? "text-red-600" : "text-orange-600"}`}>{d.margin}%</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="card lg:col-span-2">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">Activity Feed</h2>
            <Link href="/waste" className="text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white">Log waste →</Link>
          </div>
          <div className="divide-y divide-gray-50 dark:divide-gray-800">
            {recentActivities.length === 0 && (
              <div className="p-8 text-center">
                <p className="text-3xl mb-2">📡</p>
                <p className="font-medium text-gray-900 dark:text-white">No recent activity</p>
                <p className="text-sm text-gray-400 mt-1">Deliveries, waste logs, and stock takes will appear here.</p>
              </div>
            )}
            {recentActivities.map((a, i) => (
              <Link key={i} href={a.href} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                <span className="text-lg flex-shrink-0">{a.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 dark:text-white truncate">{a.text}</p>
                  <p className="text-xs text-gray-400">{timeAgo(a.time)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { href: "/receiving", icon: "🚚", label: "Check In Delivery" },
            { href: "/waste", icon: "🗑️", label: "Log Waste" },
            { href: "/stock-take", icon: "📋", label: "Start Stock Take" },
            { href: "/shopping", icon: "🛒", label: "Shopping List" },
            { href: "/prep", icon: "👨‍🍳", label: "Prep Planner" },
            { href: "/calendar", icon: "📅", label: "Expiry Calendar" },
            { href: "/trends", icon: "📊", label: "View Trends" },
            { href: "/suppliers", icon: "🏭", label: "Suppliers" },
          ].map((a) => (
            <Link key={a.href} href={a.href} className="card p-4 flex items-center gap-3 hover:ring-2 hover:ring-gray-200 dark:hover:ring-gray-700 transition-all">
              <span className="text-xl">{a.icon}</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{a.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
