"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

export function TrendsCharts({
  weeklyData,
  topWasted,
  categoryData,
  reasonData,
}: {
  weeklyData: { week: string; cost: number }[];
  topWasted: { name: string; cost: number; quantity: number; count: number }[];
  categoryData: { name: string; cost: number }[];
  reasonData: { name: string; cost: number }[];
}) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const check = () => setDark(document.documentElement.classList.contains("dark"));
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  const grid = dark ? "#374151" : "#f0f0f0";
  const tickColor = dark ? "#9ca3af" : "#6b7280";
  const tooltipBg = dark ? "#1f2937" : "#fff";
  const tooltipBorder = dark ? "#374151" : "#e5e7eb";

  return (
    <div className="space-y-6">
      {/* Weekly trend */}
      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Weekly Waste Cost</h2>
        {weeklyData.length === 0 ? (
          <div className="py-12 text-center"><p className="text-3xl mb-2">📈</p><p className="text-sm text-gray-400">Start logging waste to see weekly trends here.</p></div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke={grid} />
              <XAxis dataKey="week" tick={{ fontSize: 12, fill: tickColor }} tickFormatter={(v) => { const d = new Date(v + "T00:00:00"); return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" }); }} />
              <YAxis tick={{ fontSize: 12, fill: tickColor }} tickFormatter={(v) => `₹${v}`} />
              <Tooltip formatter={(v: number) => [`₹${v}`, "Cost"]} contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8 }} />
              <Line type="monotone" dataKey="cost" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most wasted */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Most Wasted Ingredients</h2>
          {topWasted.length === 0 ? (
            <div className="py-12 text-center"><p className="text-3xl mb-2">📊</p><p className="text-sm text-gray-400">No waste data to rank yet.</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topWasted} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                <XAxis type="number" tick={{ fontSize: 12, fill: tickColor }} tickFormatter={(v) => `₹${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: tickColor }} width={100} />
                <Tooltip formatter={(v: number) => [`₹${v}`, "Cost"]} contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8 }} />
                <Bar dataKey="cost" fill="#f97316" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* By category */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Waste by Category</h2>
          {categoryData.length === 0 ? (
            <div className="py-12 text-center"><p className="text-3xl mb-2">🏷️</p><p className="text-sm text-gray-400">Category breakdown will appear as waste is logged.</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: tickColor }} />
                <YAxis tick={{ fontSize: 12, fill: tickColor }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip formatter={(v: number) => [`₹${v}`, "Cost"]} contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8 }} />
                <Bar dataKey="cost" fill="#eab308" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* By reason */}
      {reasonData.length > 0 && (
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Waste by Reason</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={reasonData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke={grid} />
              <XAxis type="number" tick={{ fontSize: 12, fill: tickColor }} tickFormatter={(v) => `₹${v}`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: tickColor }} width={120} />
              <Tooltip formatter={(v: number) => [`₹${v}`, "Cost"]} contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8 }} />
              <Bar dataKey="cost" fill="#ef4444" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table breakdown */}
      {topWasted.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Detailed Breakdown</h2>
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">Ingredient</th>
                <th className="table-header">Times Wasted</th>
                <th className="table-header">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {topWasted.map((w) => (
                <tr key={w.name} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                  <td className="table-cell font-medium text-gray-900 dark:text-white">{w.name}</td>
                  <td className="table-cell">{w.count} entries</td>
                  <td className="table-cell text-red-600 font-medium">₹{w.cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
