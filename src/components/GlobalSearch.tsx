"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type Result = { type: string; label: string; sub: string; href: string };

const TYPE_ICONS: Record<string, string> = {
  ingredient: "🥬",
  dish: "🍽️",
  supplier: "🏭",
  batch: "📦",
};

export function GlobalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data.results);
      setLoading(false);
    }, 200);
  }, [query]);

  function go(r: Result) {
    setOpen(false);
    setQuery("");
    router.push(r.href);
  }

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => query.length >= 2 && setOpen(true)}
          placeholder="Search..."
          data-search-input
          className="w-full bg-gray-800 text-gray-200 text-sm rounded-md pl-8 pr-3 py-1.5 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-600 border border-gray-700"
        />
        <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
      </div>

      {open && (query.length >= 2) && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50 max-h-72 overflow-y-auto">
          {loading && results.length === 0 && (
            <p className="text-xs text-gray-500 px-3 py-2">Searching...</p>
          )}
          {!loading && results.length === 0 && (
            <p className="text-xs text-gray-500 px-3 py-2">No results for &quot;{query}&quot;</p>
          )}
          {results.map((r, i) => (
            <button
              key={i}
              onClick={() => go(r)}
              className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-gray-700/50 transition-colors text-sm"
            >
              <span className="text-base w-5 text-center flex-shrink-0">{TYPE_ICONS[r.type] || "🔍"}</span>
              <div className="min-w-0">
                <p className="text-gray-200 truncate">{r.label}</p>
                <p className="text-xs text-gray-500 truncate">{r.sub}</p>
              </div>
              <span className="ml-auto text-[10px] text-gray-600 uppercase flex-shrink-0">{r.type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
