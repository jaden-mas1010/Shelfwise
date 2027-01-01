"use client";

type Insight = {
  icon: string;
  title: string;
  detail: string;
  type: "tip" | "warning" | "success";
};

export function WasteInsights({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) return null;

  const colors = {
    tip: "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800",
    warning: "bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800",
    success: "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800",
  };

  const titleColors = {
    tip: "text-blue-900 dark:text-blue-300",
    warning: "text-orange-900 dark:text-orange-300",
    success: "text-green-900 dark:text-green-300",
  };

  const detailColors = {
    tip: "text-blue-700 dark:text-blue-400",
    warning: "text-orange-700 dark:text-orange-400",
    success: "text-green-700 dark:text-green-400",
  };

  return (
    <div className="card overflow-hidden mt-6">
      <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
        <h2 className="font-semibold text-gray-900 dark:text-white">Waste Insights</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Actionable tips based on your waste data</p>
      </div>
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
        {insights.map((insight, i) => (
          <div key={i} className={`rounded-lg border p-4 ${colors[insight.type]}`}>
            <div className="flex items-start gap-3">
              <span className="text-lg flex-shrink-0">{insight.icon}</span>
              <div>
                <p className={`text-sm font-semibold ${titleColors[insight.type]}`}>{insight.title}</p>
                <p className={`text-xs mt-1 ${detailColors[insight.type]}`}>{insight.detail}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
