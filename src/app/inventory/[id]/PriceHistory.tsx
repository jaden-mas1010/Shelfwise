"use client";

import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

type DataPoint = { date: string; unitCost: number };

export function PriceHistory({ data, unit }: { data: DataPoint[]; unit: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const el = document.documentElement;
    setDark(el.classList.contains("dark"));
    const obs = new MutationObserver(() => setDark(el.classList.contains("dark")));
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  if (data.length < 2) return null;

  const grid = dark ? "#374151" : "#f0f0f0";
  const tick = dark ? "#9ca3af" : "#6b7280";
  const bg = dark ? "#1f2937" : "#fff";
  const border = dark ? "#374151" : "#e5e7eb";

  return (
    <div className="card p-5">
      <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Price History</h2>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke={grid} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: tick }}
            tickFormatter={(v) => {
              const d = new Date(v + "T00:00:00");
              return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
            }}
          />
          <YAxis tick={{ fontSize: 11, fill: tick }} tickFormatter={(v) => `₹${v}`} />
          <Tooltip
            formatter={(v: number) => [`₹${v.toFixed(2)}/${unit}`, "Unit Cost"]}
            labelFormatter={(v) => {
              const d = new Date(v + "T00:00:00");
              return d.toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" });
            }}
            contentStyle={{ backgroundColor: bg, border: `1px solid ${border}`, borderRadius: 8, fontSize: 12 }}
          />
          <Line type="monotone" dataKey="unitCost" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
