"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTheme } from "./ThemeProvider";
import { GlobalSearch } from "./GlobalSearch";

const NAV = [
  { href: "/", label: "Today", icon: "☀️" },
  { href: "/inventory", label: "Inventory", icon: "📦" },
  { href: "/calendar", label: "Expiry Calendar", icon: "📅" },
  { href: "/menu", label: "Menu & Recipes", icon: "🍽️" },
  { href: "/prep", label: "Prep Planner", icon: "👨‍🍳" },
  { href: "/push", label: "Push List", icon: "🔥" },
  { href: "/waste", label: "Waste Log", icon: "🗑️" },
  { href: "/receiving", label: "Receiving", icon: "🚚" },
  { href: "/shopping", label: "Shopping", icon: "🛒" },
  { href: "/trends", label: "Trends", icon: "📊" },
  { href: "/activity", label: "Activity Log", icon: "📡" },
  { href: "/stock-take", label: "Stock Take", icon: "📋" },
  { href: "/suppliers", label: "Suppliers", icon: "🏭" },
  { href: "/reports", label: "Reports", icon: "📄" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

const BOTTOM_NAV = [
  { href: "/", label: "Today", icon: "☀️" },
  { href: "/push", label: "Push", icon: "🔥" },
  { href: "/waste", label: "Waste", icon: "🗑️" },
  { href: "/inventory", label: "Stock", icon: "📦" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { dark, toggle } = useTheme();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 bg-gray-900 text-gray-300 flex-col flex-shrink-0 h-screen dark:bg-gray-950">
        <div className="p-4 border-b border-gray-800">
          <h1 className="text-lg font-bold text-white tracking-tight">ShelfWise</h1>
          <p className="text-xs text-gray-500 mt-0.5">Waste less. Profit more.</p>
        </div>
        <div className="px-3 pt-3">
          <GlobalSearch />
        </div>
        <nav className="flex-1 py-2 overflow-y-auto">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-gray-800 text-white font-medium"
                    : "hover:bg-gray-800/50 hover:text-white"
                }`}
              >
                <span className="text-base w-5 text-center">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gray-800 flex items-center justify-between">
          <p className="text-xs text-gray-600">ShelfWise v1</p>
          <button onClick={toggle} className="text-gray-400 hover:text-white transition-colors p-1" title={dark ? "Light mode" : "Dark mode"}>
            {dark ? "☀️" : "🌙"}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-50 bg-gray-900 dark:bg-gray-950 text-white px-4 py-3 flex items-center justify-between">
        <h1 className="text-base font-bold tracking-tight">ShelfWise</h1>
        <div className="flex items-center gap-2">
          <button onClick={toggle} className="text-gray-400 hover:text-white p-1">
            {dark ? "☀️" : "🌙"}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="text-gray-400 hover:text-white p-1"
          >
          {mobileOpen ? (
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M6 18L18 6"/></svg>
          ) : (
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          )}
        </button>
        </div>
      </header>

      {/* Mobile full menu overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-gray-900/95 dark:bg-gray-950/95 pt-14">
          <nav className="p-4 space-y-1">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-base transition-colors ${
                    active
                      ? "bg-gray-800 text-white font-medium"
                      : "text-gray-300 hover:bg-gray-800/50 hover:text-white"
                  }`}
                >
                  <span className="text-lg w-6 text-center">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex">
        {BOTTOM_NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors ${
                active ? "text-gray-900 dark:text-white font-medium" : "text-gray-400"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors ${mobileOpen ? "text-gray-900 dark:text-white" : "text-gray-400"}`}
        >
          <span className="text-lg">...</span>
          More
        </button>
      </nav>
    </>
  );
}
