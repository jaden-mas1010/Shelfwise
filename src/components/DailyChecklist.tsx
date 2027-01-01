"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type ChecklistItem = {
  id: string;
  label: string;
  href: string;
  priority: "high" | "medium" | "low";
};

function loadChecked(): Set<string> {
  try {
    const stored = localStorage.getItem("shelfwise_checklist");
    if (!stored) return new Set();
    const { ids, date } = JSON.parse(stored);
    if (date !== new Date().toISOString().split("T")[0]) return new Set();
    return new Set(ids);
  } catch { return new Set(); }
}

function saveChecked(ids: Set<string>) {
  try {
    localStorage.setItem("shelfwise_checklist", JSON.stringify({
      ids: [...ids],
      date: new Date().toISOString().split("T")[0],
    }));
  } catch {}
}

export function DailyChecklist({ items }: { items: ChecklistItem[] }) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setChecked(loadChecked());
    setMounted(true);
  }, []);

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveChecked(next);
      return next;
    });
  }

  if (!mounted) return null;

  const done = items.filter((i) => checked.has(i.id)).length;
  const total = items.length;
  const allDone = done === total;

  return (
    <div className="card p-4 md:p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-gray-900 dark:text-white">
          Morning Checklist
        </h2>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
          allDone
            ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
        }`}>
          {done}/{total}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full mb-3 overflow-hidden">
        <div
          className="h-full bg-green-500 rounded-full transition-all duration-300"
          style={{ width: `${total > 0 ? (done / total) * 100 : 0}%` }}
        />
      </div>

      <div className="space-y-1">
        {items.map((item) => {
          const isDone = checked.has(item.id);
          return (
            <div
              key={item.id}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                isDone ? "opacity-50" : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
              }`}
            >
              <button
                onClick={() => toggle(item.id)}
                className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                  isDone
                    ? "bg-green-500 border-green-500 text-white"
                    : item.priority === "high"
                    ? "border-red-300 dark:border-red-700"
                    : item.priority === "medium"
                    ? "border-orange-300 dark:border-orange-700"
                    : "border-gray-300 dark:border-gray-600"
                }`}
              >
                {isDone && (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>
              <Link
                href={item.href}
                className={`text-sm flex-1 ${
                  isDone
                    ? "line-through text-gray-400 dark:text-gray-500"
                    : "text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            </div>
          );
        })}
      </div>

      {allDone && (
        <p className="text-xs text-green-600 dark:text-green-400 mt-3 text-center font-medium">
          All done for today!
        </p>
      )}
    </div>
  );
}
