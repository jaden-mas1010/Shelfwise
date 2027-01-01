"use client";

import { useState } from "react";

type DayCell = { date: string; dayNum: number; count: number; names: string[] };

export function CalendarHeatmap({ days, overdueCount }: { days: DayCell[]; overdueCount: number }) {
  const [hoveredDay, setHoveredDay] = useState<DayCell | null>(null);

  function cellColor(count: number) {
    if (count === 0) return "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800";
    if (count <= 2) return "bg-yellow-50 dark:bg-yellow-950/30 border-yellow-300 dark:border-yellow-700";
    if (count <= 5) return "bg-orange-50 dark:bg-orange-950/30 border-orange-300 dark:border-orange-700";
    return "bg-red-100 dark:bg-red-950/40 border-red-300 dark:border-red-700";
  }

  function textColor(count: number) {
    if (count === 0) return "text-green-600 dark:text-green-400";
    if (count <= 2) return "text-yellow-700 dark:text-yellow-400";
    if (count <= 5) return "text-orange-700 dark:text-orange-400";
    return "text-red-700 dark:text-red-400";
  }

  const totalExpiring = days.reduce((s, d) => s + d.count, 0);
  const peakDay = days.reduce((max, d) => (d.count > max.count ? d : max), days[0]);

  return (
    <div className="card p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-900 dark:text-white">30-Day Expiry Heatmap</h2>
        <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
          {overdueCount > 0 && (
            <span className="text-red-600 font-medium">{overdueCount} overdue</span>
          )}
          <span>{totalExpiring} expiring</span>
        </div>
      </div>

      <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5 mb-3">
        {days.map((day) => (
          <div
            key={day.date}
            onMouseEnter={() => setHoveredDay(day)}
            onMouseLeave={() => setHoveredDay(null)}
            className={`relative border rounded-lg p-1.5 text-center cursor-default transition-all hover:scale-105 ${cellColor(day.count)}`}
          >
            <p className="text-[10px] text-gray-400 dark:text-gray-500 leading-none mb-0.5">
              {new Date(day.date + "T12:00:00").toLocaleDateString("en-IN", { weekday: "narrow" })}
            </p>
            <p className={`text-sm font-bold leading-tight ${textColor(day.count)}`}>{day.dayNum}</p>
            {day.count > 0 && (
              <p className={`text-[10px] font-medium leading-none mt-0.5 ${textColor(day.count)}`}>
                {day.count}
              </p>
            )}
          </div>
        ))}
      </div>

      {hoveredDay && hoveredDay.count > 0 && (
        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2 text-sm">
          <span className="font-medium text-gray-900 dark:text-white">
            {new Date(hoveredDay.date + "T12:00:00").toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" })}
          </span>
          <span className="text-gray-500 dark:text-gray-400"> — {hoveredDay.count} item{hoveredDay.count !== 1 ? "s" : ""} expiring: </span>
          <span className="text-gray-700 dark:text-gray-300">
            {hoveredDay.names.join(", ")}{hoveredDay.count > 5 ? `, +${hoveredDay.count - 5} more` : ""}
          </span>
        </div>
      )}

      {!hoveredDay && peakDay && peakDay.count > 0 && (
        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800" /> Clear
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-300 dark:border-yellow-700" /> 1-2
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-orange-50 dark:bg-orange-950/30 border border-orange-300 dark:border-orange-700" /> 3-5
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-red-100 dark:bg-red-950/40 border border-red-300 dark:border-red-700" /> 6+
          </div>
          <span className="ml-auto">Peak: {new Date(peakDay.date + "T12:00:00").toLocaleDateString("en-IN", { month: "short", day: "numeric" })} ({peakDay.count} items)</span>
        </div>
      )}
    </div>
  );
}
