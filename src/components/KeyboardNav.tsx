"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

const shortcuts: { key: string; path: string; label: string }[] = [
  { key: "d", path: "/", label: "Dashboard" },
  { key: "i", path: "/inventory", label: "Inventory" },
  { key: "m", path: "/menu", label: "Menu" },
  { key: "c", path: "/calendar", label: "Calendar" },
  { key: "r", path: "/receiving", label: "Receiving" },
  { key: "s", path: "/shopping", label: "Shopping" },
  { key: "w", path: "/waste", label: "Waste" },
  { key: "t", path: "/stock-take", label: "Stock Take" },
  { key: "p", path: "/prep", label: "Prep Planner" },
  { key: "a", path: "/activity", label: "Activity Log" },
  { key: "g", path: "/trends", label: "Trends" },
];

export function KeyboardNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "?") {
        e.preventDefault();
        setShowHelp((h) => !h);
        return;
      }

      if (e.key === "Escape") {
        setShowHelp(false);
        return;
      }

      if (e.key === "/") {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>('[data-search-input]');
        if (searchInput) searchInput.focus();
        return;
      }

      const match = shortcuts.find((s) => s.key === e.key.toLowerCase());
      if (match && match.path !== pathname) {
        e.preventDefault();
        router.push(match.path);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router, pathname]);

  if (!showHelp) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setShowHelp(false)}>
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Keyboard Shortcuts</h3>
        <div className="space-y-2">
          {shortcuts.map((s) => (
            <div key={s.key} className="flex items-center justify-between py-1.5">
              <span className="text-sm text-gray-700 dark:text-gray-300">{s.label}</span>
              <kbd className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs font-mono font-medium text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">{s.key.toUpperCase()}</kbd>
            </div>
          ))}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between py-1.5">
              <span className="text-sm text-gray-700 dark:text-gray-300">Search</span>
              <kbd className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs font-mono font-medium text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">/</kbd>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-sm text-gray-700 dark:text-gray-300">Toggle this help</span>
              <kbd className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs font-mono font-medium text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">?</kbd>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
