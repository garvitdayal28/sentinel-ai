/**
 * INDRA — AlertCard
 * Single alert row for feed + overview.
 */

import { Link } from 'react-router-dom';
import { Clock, ChevronRight, User } from 'lucide-react';
import SeverityBadge from './SeverityBadge';
import { formatTimestamp } from '../../utils/formatters';

const EVIDENCE_LABELS = {
  bulk_download: 'Bulk Download',
  impossible_travel: 'Impossible Travel',
  clearance_mismatch: 'Clearance Violation',
  off_hours_access: 'Off-Hours Access',
  new_device: 'New Device',
  resignation: 'Resignation Flag',
};

export default function AlertCard({ alert, compact = false }) {
  // Evidence can be strings or objects with {feature, shap_value}
  const topEvidence = alert.evidence?.[0];
  const evidenceLabel =
    typeof topEvidence === 'string'
      ? EVIDENCE_LABELS[topEvidence] || topEvidence.replace(/_/g, ' ')
      : topEvidence?.feature
      ? EVIDENCE_LABELS[topEvidence.feature] || topEvidence.feature
      : null;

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
              {alert.user_name || alert.user_id}
              {!compact && alert.threat_persona && (
                <span className="text-slate-500 font-normal ml-2">
                  · {alert.threat_persona}
                </span>
              )}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              {alert.department && (
                <span className="text-slate-500 text-xs">{alert.department}</span>
              )}
              {evidenceLabel && (
                <span className="text-xs text-indigo-400/70">
                  {compact ? '' : '· '}{evidenceLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 ml-3">
          {!compact && (
            <div className="text-right">
              <p className="text-white text-sm font-semibold">
                {((alert.risk_score || 0) * 100).toFixed(0)}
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
