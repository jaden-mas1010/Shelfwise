"use client";

type CostItem = {
  name: string;
  lineCost: number;
};

const COLORS = [
  "#3b82f6", "#ef4444", "#f59e0b", "#10b981", "#8b5cf6",
  "#ec4899", "#06b6d4", "#f97316", "#6366f1", "#14b8a6",
];

export function CostBreakdownChart({
  items,
  totalCost,
  menuPrice,
}: {
  items: CostItem[];
  totalCost: number;
  menuPrice: number;
}) {
  if (items.length === 0 || totalCost <= 0) return null;

  const sorted = [...items].filter((i) => i.lineCost > 0).sort((a, b) => b.lineCost - a.lineCost);
  const profit = menuPrice - totalCost;

  const size = 120;
  const cx = size / 2;
  const cy = size / 2;
  const r = 44;
  const strokeWidth = 24;

  let cumAngle = -90;
  const arcs = sorted.map((item, i) => {
    const pct = item.lineCost / totalCost;
    const angle = pct * 360;
    const startAngle = cumAngle;
    cumAngle += angle;
    const endAngle = cumAngle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);
    const largeArc = angle > 180 ? 1 : 0;

    return {
      ...item,
      color: COLORS[i % COLORS.length],
      pct: Math.round(pct * 100),
      d: `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`,
    };
  });

  return (
    <div className="card p-5">
      <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Cost Breakdown</h2>
      <div className="flex items-center gap-6">
        <div className="flex-shrink-0">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {arcs.map((arc, i) => (
              <path
                key={i}
                d={arc.d}
                fill="none"
                stroke={arc.color}
                strokeWidth={strokeWidth}
                strokeLinecap="butt"
              />
            ))}
            <text x={cx} y={cy - 4} textAnchor="middle" className="fill-gray-900 dark:fill-white text-xs font-bold">
              ₹{totalCost.toFixed(2)}
            </text>
            <text x={cx} y={cy + 10} textAnchor="middle" className="fill-gray-400 text-[9px]">
              food cost
            </text>
          </svg>
        </div>
        <div className="flex-1 space-y-1.5">
          {arcs.map((arc, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: arc.color }}
              />
              <span className="flex-1 text-gray-700 dark:text-gray-300 truncate">{arc.name}</span>
              <span className="text-gray-500 dark:text-gray-400">{arc.pct}%</span>
              <span className="font-medium text-gray-900 dark:text-white w-14 text-right">₹{arc.lineCost.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
      {menuPrice > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500 dark:text-gray-400">Revenue breakdown</span>
          </div>
          <div className="mt-2 h-4 rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
            <div
              className="bg-red-400 dark:bg-red-500 h-full transition-all"
              style={{ width: `${Math.min((totalCost / menuPrice) * 100, 100)}%` }}
              title={`Food cost: ₹${totalCost.toFixed(2)}`}
            />
            <div
              className="bg-green-400 dark:bg-green-500 h-full transition-all"
              style={{ width: `${Math.max(((menuPrice - totalCost) / menuPrice) * 100, 0)}%` }}
              title={`Profit: ₹${profit.toFixed(2)}`}
            />
          </div>
          <div className="flex justify-between mt-1 text-xs">
            <span className="text-red-600">Cost {Math.round((totalCost / menuPrice) * 100)}%</span>
            <span className="text-green-600">Profit {Math.round(Math.max(((menuPrice - totalCost) / menuPrice) * 100, 0))}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
