"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ACTIONS = [
  { label: "Log Waste", icon: "🗑️", href: "/waste" },
  { label: "Check In Delivery", icon: "🚚", href: "/receiving" },
  { label: "Quick Add Stock", icon: "📦", href: "/inventory" },
  { label: "Start Stock Take", icon: "📋", href: "/stock-take" },
];

export function MobileFAB() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <div className="md:hidden fixed bottom-20 right-4 z-50">
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-14 right-0 z-50 flex flex-col gap-2 items-end animate-slide-up">
            {ACTIONS.map((a) => (
              <button
                key={a.label}
                onClick={() => go(a.href)}
                className="flex items-center gap-2 bg-white dark:bg-gray-800 shadow-lg rounded-full pl-4 pr-3 py-2.5 text-sm font-medium text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors whitespace-nowrap"
              >
                {a.label}
                <span className="text-base">{a.icon}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <button
        onClick={() => setOpen(!open)}
        className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-white text-2xl transition-all ${
          open
            ? "bg-gray-700 dark:bg-gray-600 rotate-45"
            : "bg-gray-900 dark:bg-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-200"
        }`}
      >
        +
      </button>
    </div>
  );
}
