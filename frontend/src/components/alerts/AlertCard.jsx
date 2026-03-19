/**
 * SENTINEL-AI — AlertCard
 * Single alert row for feed + overview.
 */

import { Link } from 'react-router-dom';
import { Clock, ChevronRight } from 'lucide-react';
import SeverityBadge from './SeverityBadge';
import { formatTimestamp } from '../../utils/formatters';

export default function AlertCard({ alert, compact = false }) {
  const topFeature = alert.evidence?.[0];

  return (
    <Link
      to={`/alerts/${alert.alert_id}`}
      className="block bg-[#0f172a] border border-[#334155]/50 rounded-lg p-4 hover:border-indigo-500/50 transition-colors duration-150 group"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <SeverityBadge severity={alert.severity} />
          <div className="min-w-0">
            <p className="text-white text-sm font-medium truncate">
              {alert.user_id}
              {!compact && alert.threat_persona && (
                <span className="text-slate-500 font-normal ml-2">· {alert.threat_persona}</span>
              )}
            </p>
            {topFeature && (
              <p className="text-slate-500 text-xs mt-0.5 truncate">
                Top signal: {topFeature.feature} (+{topFeature.shap_value?.toFixed(2)})
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 ml-3">
          {!compact && (
            <div className="text-right">
              <p className="text-white text-sm font-semibold">
                {(alert.risk_score * 100).toFixed(0)}
              </p>
              <p className="text-slate-500 text-xs">risk</p>
            </div>
          )}
          <div className="flex items-center gap-1 text-slate-500 text-xs">
            <Clock className="w-3 h-3" />
            {formatTimestamp(alert.timestamp)}
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 transition" />
        </div>
      </div>
    </Link>
  );
}
