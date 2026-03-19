/**
 * SENTINEL-AI — BaselineCard
 * User's normal behavior stats summary card.
 */

import { useState, useEffect } from 'react';
import { Clock, HardDrive, Monitor, TrendingUp } from 'lucide-react';

export default function BaselineCard({ userId }) {
  const [baseline, setBaseline] = useState(null);

  useEffect(() => {
    // TODO: Fetch from API
    setBaseline({
      avg_login_hour: '09:15 AM',
      avg_daily_events: 42,
      avg_daily_data_volume: '2.3 MB',
      typical_systems: ['File Server A', 'Dev Portal', 'Email'],
      baseline_days: 30,
    });
  }, [userId]);

  if (!baseline) return null;

  const stats = [
    { label: 'Avg Login Time', value: baseline.avg_login_hour, icon: Clock },
    { label: 'Avg Daily Events', value: baseline.avg_daily_events, icon: TrendingUp },
    { label: 'Avg Data Volume', value: baseline.avg_daily_data_volume, icon: HardDrive },
    { label: 'Typical Systems', value: baseline.typical_systems?.length || 0, icon: Monitor },
  ];

  return (
    <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Behavioral Baseline</h3>
        <span className="text-xs text-slate-500">{baseline.baseline_days}-day profile</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-[#0f172a] rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <stat.icon className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-xs text-slate-400">{stat.label}</span>
            </div>
            <p className="text-white text-sm font-medium">{stat.value}</p>
          </div>
        ))}
      </div>

      {baseline.typical_systems && (
        <div className="mt-3">
          <p className="text-xs text-slate-400 mb-1.5">Typical Systems</p>
          <div className="flex flex-wrap gap-1.5">
            {baseline.typical_systems.map((sys) => (
              <span
                key={sys}
                className="px-2 py-0.5 bg-[#0f172a] rounded text-xs text-slate-300"
              >
                {sys}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
