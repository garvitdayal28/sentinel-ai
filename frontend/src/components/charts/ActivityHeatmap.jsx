/**
 * SENTINEL-AI — ActivityHeatmap
 * Login frequency heatmap visualization.
 */

import { useMemo } from 'react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

const getHeatColor = (value, max) => {
  if (value === 0) return 'bg-[#1e293b]';
  const intensity = value / max;
  if (intensity > 0.75) return 'bg-indigo-500';
  if (intensity > 0.5) return 'bg-indigo-600/70';
  if (intensity > 0.25) return 'bg-indigo-700/50';
  return 'bg-indigo-900/40';
};

export default function ActivityHeatmap({ data = null }) {
  // Generate mock heatmap data if none provided
  const heatData = useMemo(() => {
    if (data) return data;
    const grid = {};
    DAYS.forEach((day) => {
      HOURS.forEach((hour) => {
        const isWorkHour = hour >= 8 && hour <= 18;
        const isWeekday = !['Sat', 'Sun'].includes(day);
        grid[`${day}-${hour}`] = isWorkHour && isWeekday
          ? Math.floor(Math.random() * 10) + 2
          : Math.floor(Math.random() * 3);
      });
    });
    return grid;
  }, [data]);

  const maxVal = Math.max(...Object.values(heatData), 1);

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[500px]">
        {/* Hour labels */}
        <div className="flex ml-10 mb-1">
          {HOURS.filter((_, i) => i % 3 === 0).map((h) => (
            <span key={h} className="text-[10px] text-slate-500 w-[36px] text-center">
              {h}:00
            </span>
          ))}
        </div>

        {/* Heatmap rows */}
        {DAYS.map((day) => (
          <div key={day} className="flex items-center gap-1 mb-0.5">
            <span className="text-xs text-slate-500 w-8 text-right">{day}</span>
            <div className="flex gap-0.5 ml-1">
              {HOURS.map((hour) => {
                const val = heatData[`${day}-${hour}`] || 0;
                return (
                  <div
                    key={hour}
                    className={`w-3 h-3 rounded-sm ${getHeatColor(val, maxVal)} cursor-pointer`}
                    title={`${day} ${hour}:00 — ${val} events`}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
