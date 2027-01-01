"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type BatchItem = { id: string; ingredientId: string; name: string; quantity: number; unit: string };
type DayData = { date: string; label: string; items: BatchItem[] };

function BatchChip({ item, isOverdue }: { item: BatchItem; isOverdue: boolean }) {
  const router = useRouter();
  const [acting, setActing] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) return null;

  async function wasteIt() {
    setActing("waste");
    await fetch("/api/waste", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredientId: item.ingredientId, quantity: item.quantity, unit: item.unit, category: "expired" }),
    });
    await fetch("/api/inventory/quarantine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId: item.id }),
    });
    setDone(true);
    router.refresh();
  }

  async function quarantine() {
    setActing("quarantine");
    await fetch("/api/inventory/quarantine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId: item.id }),
    });
    setDone(true);
    router.refresh();
  }

  return (
    <div className={`rounded-lg px-3 py-2 text-sm flex items-center gap-2 ${isOverdue ? "bg-red-50 dark:bg-red-950/30" : "bg-gray-50 dark:bg-gray-800/50"}`}>
      <div className="flex-1 min-w-0">
        <span className="font-medium text-gray-900 dark:text-white">{item.name}</span>
        <span className="text-gray-500 ml-1">{item.quantity.toFixed(1)} {item.unit}</span>
      </div>
      {isOverdue ? (
        <button
          onClick={wasteIt}
          disabled={acting !== null}
          className="text-xs px-2 py-1 rounded bg-red-600 text-white hover:bg-red-700 active:scale-95 transition-all disabled:opacity-50 shrink-0"
        >
          {acting ? "..." : "Waste it"}
        </button>
      ) : (
        <button
          onClick={quarantine}
          disabled={acting !== null}
          className="text-xs px-2 py-1 rounded bg-orange-500 text-white hover:bg-orange-600 active:scale-95 transition-all disabled:opacity-50 shrink-0"
        >
          {acting ? "..." : "Use / Pull"}
        </button>
      )}
    </div>
  );
}

export function CalendarActions({ overdue, days }: { overdue: BatchItem[]; days: DayData[] }) {
  const [view, setView] = useState<"calendar" | "timeline">("calendar");

  const allItems = days.flatMap((day) =>
    day.items.map((item) => ({ ...item, dayLabel: day.label, date: day.date }))
  );

  return (
    <>
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={() => setView("calendar")}
          className={`text-xs px-3 py-1.5 rounded-md font-medium transition-all ${view === "calendar" ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
        >
          Calendar View
        </button>
        <button
          onClick={() => setView("timeline")}
          className={`text-xs px-3 py-1.5 rounded-md font-medium transition-all ${view === "timeline" ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
        >
          Timeline View
        </button>
        <span className="text-xs text-gray-400 ml-2">
          {overdue.length + allItems.length} total items
        </span>
      </div>

      {overdue.length > 0 && (
        <div className="card border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 mb-6">
          <h3 className="font-semibold text-red-800 dark:text-red-400 mb-3">Already Expired ({overdue.length})</h3>
          <div className="space-y-2">
            {overdue.map((b) => (
              <BatchChip key={b.id} item={b} isOverdue />
            ))}
          </div>
        </div>
      )}

      {view === "calendar" ? (
        <div className="space-y-3">
          {days.map((day) => (
            <div key={day.label} className={`card p-4 ${day.items.length > 0 ? "" : "opacity-60"}`}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900 dark:text-white">{day.label}</h3>
                {day.items.length > 0 && (
                  <span className={`badge ${day.label === "Today" || day.label === "Tomorrow" ? "badge-urgent" : "badge-watch"}`}>
                    {day.items.length} item{day.items.length !== 1 ? "s" : ""}
                  </span>
                )}
              </div>
              {day.items.length === 0 ? (
                <p className="text-xs text-gray-400">Nothing expires</p>
              ) : (
                <div className="space-y-2">
                  {day.items.map((b) => (
                    <BatchChip key={b.id} item={b} isOverdue={false} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">Expires</th>
                <th className="table-header">Ingredient</th>
                <th className="table-header">Quantity</th>
                <th className="table-header">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {allItems.length === 0 ? (
                <tr><td colSpan={4} className="table-cell text-center text-gray-400 py-8">Nothing expiring in the next 14 days</td></tr>
              ) : (
                allItems.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                    <td className="table-cell">
                      <span className={`text-sm font-medium ${item.dayLabel === "Today" || item.dayLabel === "Tomorrow" ? "text-orange-600" : "text-gray-900 dark:text-white"}`}>
                        {item.dayLabel}
                      </span>
                    </td>
                    <td className="table-cell font-medium text-gray-900 dark:text-white">{item.name}</td>
                    <td className="table-cell">{item.quantity.toFixed(1)} {item.unit}</td>
                    <td className="table-cell">
                      <TimelineAction item={item} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function TimelineAction({ item }: { item: BatchItem }) {
  const router = useRouter();
  const [acting, setActing] = useState(false);
  const [done, setDone] = useState(false);

  if (done) return <span className="text-xs text-green-600 font-medium">Done</span>;

  async function pull() {
    setActing(true);
    await fetch("/api/inventory/quarantine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId: item.id }),
    });
    setDone(true);
    router.refresh();
  }

  return (
    <button
      onClick={pull}
      disabled={acting}
      className="text-xs px-2 py-1 rounded bg-orange-500 text-white hover:bg-orange-600 active:scale-95 transition-all disabled:opacity-50"
    >
      {acting ? "..." : "Use / Pull"}
    </button>
  );
}
