/**
 * SENTINEL-AI — ShapChart
 * Recharts BarChart showing SHAP feature contributions for an alert.
 */

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const FEATURE_LABELS = {
  if_score: 'Isolation Forest',
  ocsvm_score: 'SVM Score',
  ae_reconstruction_error: 'Behavioral Drift',
  dbscan_cluster_flag: 'Peer Outlier',
  impossible_travel_flag: 'Impossible Travel',
  clearance_mismatch_flag: 'Clearance Mismatch',
  bulk_download_flag: 'Bulk Download',
  off_hours_flag: 'Off-Hours Access',
  new_device_flag: 'New Device',
  resignation_flag: 'Resignation Status',
  events_deviation: 'Activity Spike',
  data_volume_deviation: 'Data Volume Spike',
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { feature, shap_value } = payload[0].payload;
  return (
    <div className="bg-[#0f172a] border border-[#334155] rounded-lg px-3 py-2 shadow-lg">
      <p className="text-white text-sm font-medium">{FEATURE_LABELS[feature] || feature}</p>
      <p className={`text-sm font-semibold ${shap_value > 0 ? 'text-red-400' : 'text-green-400'}`}>
        {shap_value > 0 ? '+' : ''}{shap_value.toFixed(3)}
      </p>
    </div>
  );
};

export default function ShapChart({ evidence = [] }) {
  const data = evidence.map((e) => ({
    ...e,
    label: FEATURE_LABELS[e.feature] || e.feature,
    absValue: Math.abs(e.shap_value),
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 5, right: 20, left: 100, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
        <XAxis
          type="number"
          tick={{ fill: '#64748b', fontSize: 11 }}
          axisLine={{ stroke: '#334155' }}
        />
        <YAxis
          type="category"
          dataKey="label"
          tick={{ fill: '#94a3b8', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={90}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="shap_value" radius={[0, 4, 4, 0]} barSize={18}>
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={entry.shap_value > 0 ? '#ef4444' : '#22c55e'}
              fillOpacity={0.8}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
