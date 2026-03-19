/**
 * SENTINEL-AI — RiskTimeline Chart
 * Recharts LineChart showing 30-day risk score trend.
 */

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

// Mock data — replaced by real API data
const MOCK_DATA = Array.from({ length: 30 }, (_, i) => ({
  day: `Day ${i + 1}`,
  score: Math.random() * 0.5 + 0.1 + (i > 22 ? Math.random() * 0.3 : 0),
}));

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0f172a] border border-[#334155] rounded-lg px-3 py-2 shadow-lg">
      <p className="text-slate-400 text-xs">{label}</p>
      <p className="text-white text-sm font-semibold">
        Risk: {(payload[0].value * 100).toFixed(0)}%
      </p>
    </div>
  );
};

export default function RiskTimeline({ userId = null, data = null }) {
  const chartData = data || MOCK_DATA;

  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis
          dataKey="day"
          tick={{ fill: '#64748b', fontSize: 11 }}
          axisLine={{ stroke: '#334155' }}
          tickLine={false}
        />
        <YAxis
          domain={[0, 1]}
          tick={{ fill: '#64748b', fontSize: 11 }}
          axisLine={{ stroke: '#334155' }}
          tickLine={false}
          tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
        />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine y={0.7} stroke="#ef4444" strokeDasharray="5 5" label="" />
        <ReferenceLine y={0.4} stroke="#f59e0b" strokeDasharray="5 5" label="" />
        <Line
          type="monotone"
          dataKey="score"
          stroke="#6366f1"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: '#6366f1' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
