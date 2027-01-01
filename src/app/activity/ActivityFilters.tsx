"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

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

const typeColors: Record<string, string> = {
  delivery: "border-blue-400 dark:border-blue-600",
  waste: "border-red-400 dark:border-red-600",
  stock_take: "border-purple-400 dark:border-purple-600",
  batch_created: "border-green-400 dark:border-green-600",
};

const typeBadges: Record<string, string> = {
  delivery: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",
  waste: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400",
  stock_take: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-400",
  batch_created: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
};

const typeLabels: Record<string, string> = {
  delivery: "Delivery",
  waste: "Waste",
  stock_take: "Stock Take",
  batch_created: "Received",
};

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

function formatDate(date: Date) {
  return date.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });
}

export function ActivityFilters({ events }: { events: Event[] }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<"all" | "today" | "week" | "month">("all");

  const filtered = useMemo(() => {
    let result = events;

    if (typeFilter) {
      result = result.filter((e) => e.type === typeFilter);
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) => e.title.toLowerCase().includes(q) || e.detail.toLowerCase().includes(q)
      );
    }

    if (dateRange !== "all") {
      const now = new Date();
      let cutoff: Date;
      if (dateRange === "today") {
        cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (dateRange === "week") {
        cutoff = new Date(now);
        cutoff.setDate(cutoff.getDate() - 7);
      } else {
        cutoff = new Date(now);
        cutoff.setMonth(cutoff.getMonth() - 1);
      }
      result = result.filter((e) => new Date(e.time) >= cutoff);
    }

    return result;
  }, [events, typeFilter, search, dateRange]);

  const grouped = useMemo(() => {
    const map = new Map<string, Event[]>();
    for (const e of filtered) {
      const key = formatDate(new Date(e.time));
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    }
    return map;
  }, [filtered]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of events) {
      counts[e.type] = (counts[e.type] || 0) + 1;
    }
    return counts;
  }, [events]);

  const totalCost = useMemo(() => {
    return filtered.reduce((s, e) => s + (e.cost || 0), 0);
  }, [filtered]);

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-gray-300 dark:focus:ring-gray-600 outline-none"
          />
          <span className="absolute left-2.5 top-2.5 text-gray-400 text-sm">🔍</span>
        </div>
        <div className="flex gap-2">
          {(["today", "week", "month", "all"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setDateRange(r)}
              className={`text-xs px-3 py-1.5 rounded-md font-medium transition-all ${
                dateRange === r
                  ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {r === "all" ? "All" : r === "today" ? "Today" : r === "week" ? "7 Days" : "30 Days"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setTypeFilter(null)}
          className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
            typeFilter === null
              ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900"
              : "bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"
          }`}
        >
          All ({events.length})
        </button>
        {(["delivery", "waste", "stock_take", "batch_created"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTypeFilter(typeFilter === t ? null : t)}
            className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
              typeFilter === t
                ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900"
                : "bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            {typeLabels[t]} ({typeCounts[t] || 0})
          </button>
        ))}
        {filtered.length !== events.length && (
          <span className="text-xs text-gray-400 self-center ml-2">
            Showing {filtered.length} of {events.length}
            {totalCost !== 0 && (
              <> · Net: <span className={totalCost < 0 ? "text-red-500" : "text-green-500"}>₹{Math.abs(totalCost).toFixed(2)}</span></>
            )}
          </span>
        )}
      </div>

      {filtered.length === 0 && (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">🔍</p>
          <p className="font-medium text-gray-900 dark:text-white">No matching events</p>
          <p className="text-sm text-gray-400 mt-1">Try adjusting your filters or search term.</p>
        </div>
      )}

      <div className="space-y-8">
        {[...grouped.entries()].map(([date, dayEvents]) => (
          <div key={date}>
            <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 sticky top-0 bg-gray-50 dark:bg-gray-950 py-1 z-10">{date}</h2>
            <div className="space-y-2">
              {dayEvents.map((e) => (
                <Link key={e.id} href={e.href} className={`card p-4 flex items-start gap-3 border-l-4 ${typeColors[e.type]} hover:shadow-md transition-shadow`}>
                  <span className="text-xl flex-shrink-0 mt-0.5">{e.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-medium text-sm text-gray-900 dark:text-white">{e.title}</span>
                      <span className={`badge text-[10px] ${typeBadges[e.type]}`}>{typeLabels[e.type]}</span>
                    </div>
                    {e.detail && <p className="text-xs text-gray-500 dark:text-gray-400">{e.detail}</p>}
                  </div>
                  <div className="text-right flex-shrink-0">
                    {e.cost !== undefined && e.cost !== 0 && (
                      <p className={`text-sm font-medium ${e.cost < 0 ? "text-red-600" : "text-green-600"}`}>
                        {e.cost < 0 ? `-₹${Math.abs(e.cost).toFixed(2)}` : `+₹${e.cost.toFixed(2)}`}
                      </p>
                    )}
                    <p className="text-xs text-gray-400">{timeAgo(new Date(e.time))}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
