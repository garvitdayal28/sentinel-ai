/**
 * INDRA — Alert Detail Page
 * Full investigation view: baseline, SHAP, timeline, MITRE, analyst actions.
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, AlertTriangle, ChevronUp, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import SeverityBadge from '../components/alerts/SeverityBadge';
import MitreTag from '../components/alerts/MitreTag';
import ShapChart from '../components/charts/ShapChart';
import BaselineCard from '../components/user/BaselineCard';
import useStore from '../store/useStore';
import { updateAlert } from '../services/api';

const EVIDENCE_LABELS = {
  bulk_download: 'Bulk Download',
  impossible_travel: 'Impossible Travel',
  clearance_mismatch: 'Clearance Violation',
  off_hours_access: 'Off-Hours Access',
  new_device: 'New Device',
  resignation: 'Resignation Flag',
};

export default function AlertDetail() {
  const { alertId } = useParams();
  const navigate = useNavigate();
  const alerts = useStore((s) => s.alerts);
  const [alert, setAlert] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    // Find alert from store (demo or API data)
    const found = alerts.find((a) => a.alert_id === alertId);
    if (found) {
      setAlert(found);
      setResolutionNote(found.resolution_note || '');
    } else {
      // If not in store, show a demo alert
      setAlert({
        alert_id: alertId,
        user_id: 'EMP001',
        user_name: 'Dr. Rajesh Kumar',
        department: 'Research',
        timestamp: new Date().toISOString(),
        severity: 'CRITICAL',
        risk_score: 0.94,
        threat_persona: 'MALICIOUS',
        mitre_techniques: ['T1005', 'T1078'],
        evidence: ['bulk_download', 'off_hours_access', 'resignation'],
        status: 'OPEN',
      });
    }
  }, [alertId, alerts]);

  // Transform evidence for ShapChart
  const shapEvidence = (alert?.evidence || []).map((e, i) => {
    if (typeof e === 'string') {
      return { feature: e, shap_value: 0.3 - i * 0.05 };
    }
    return e;
  });

  const handleAction = async (action) => {
    setActionLoading(true);
    try {
      await updateAlert(alertId, {
        status: action,
        resolution_note: resolutionNote,
      });
      setAlert((prev) => ({ ...prev, status: action }));
    } catch (err) {
      // In demo mode, just update locally
      setAlert((prev) => ({ ...prev, status: action }));
    }
    setActionLoading(false);
  };

  if (!alert) {
    return (
      <div className="text-slate-500 text-center py-12">
        Loading alert details...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back + Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg bg-[#1e293b] border border-[#334155] text-slate-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">
              Alert {alert.alert_id}
            </h1>
            <SeverityBadge severity={alert.severity} />
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                alert.status === 'OPEN'
                  ? 'bg-amber-500/10 text-amber-400'
                  : alert.status === 'CONFIRMED'
                  ? 'bg-red-500/10 text-red-400'
                  : alert.status === 'DISMISSED'
                  ? 'bg-slate-500/10 text-slate-400'
                  : 'bg-blue-500/10 text-blue-400'
              }`}
            >
              {alert.status}
            </span>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            <span
              className="text-indigo-400 hover:underline cursor-pointer"
              onClick={() => navigate(`/user/${alert.user_id}`)}
            >
              {alert.user_name || alert.user_id}
            </span>
            {alert.department && (
              <span className="text-slate-500"> · {alert.department}</span>
            )}
            {alert.threat_persona && (
              <span className="text-slate-500"> · {alert.threat_persona}</span>
            )}
            <span className="text-slate-600 ml-2">
              {new Date(alert.timestamp).toLocaleString()}
            </span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-white">
            {((alert.risk_score || 0) * 100).toFixed(0)}
          </p>
          <p className="text-xs text-slate-400">Risk Score</p>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SHAP Explanation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#1e293b] border border-[#334155] rounded-xl p-5"
        >
          <h2 className="text-lg font-semibold text-white mb-4">
            Why This Alert Fired
          </h2>
          <ShapChart evidence={shapEvidence} />
        </motion.div>

        {/* User Baseline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <BaselineCard userId={alert.user_id} />
        </motion.div>
      </div>

      {/* Evidence Details */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">
          Detected Behaviors
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(alert.evidence || []).map((ev, i) => {
            const label =
              typeof ev === 'string'
                ? EVIDENCE_LABELS[ev] || ev
                : ev.feature || 'Unknown';
            return (
              <div
                key={i}
                className="flex items-center gap-3 bg-[#0f172a] rounded-lg p-3 border border-[#334155]/50"
              >
                <div className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                <span className="text-sm text-white">{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* MITRE Techniques */}
      {alert.mitre_techniques?.length > 0 && (
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4">
            MITRE ATT&CK Mapping
          </h2>
          <div className="flex flex-wrap gap-2">
            {alert.mitre_techniques.map((techId) => (
              <MitreTag key={techId} techniqueId={techId} />
            ))}
          </div>
        </div>
      )}

      {/* Analyst Action Panel */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">
          Analyst Actions
        </h2>

        {alert.resolution_note && alert.status !== 'OPEN' && (
          <div className="bg-[#0f172a] border border-[#334155]/50 rounded-lg p-4 mb-4">
            <p className="text-xs text-slate-500 mb-1">Resolution Note</p>
            <p className="text-sm text-slate-300">{alert.resolution_note}</p>
          </div>
        )}

        <textarea
          id="resolution-note"
          value={resolutionNote}
          onChange={(e) => setResolutionNote(e.target.value)}
          placeholder="Add investigation notes..."
          className="w-full p-3 bg-[#0f172a] border border-[#334155] rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 mb-4 resize-none h-24"
        />
        <div className="flex gap-3">
          <button
            id="confirm-alert"
            onClick={() => handleAction('CONFIRMED')}
            disabled={actionLoading}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg font-medium transition"
          >
            <CheckCircle className="w-4 h-4" /> Confirm Threat
          </button>
          <button
            id="dismiss-alert"
            onClick={() => handleAction('DISMISSED')}
            disabled={actionLoading}
            className="flex items-center gap-2 px-4 py-2 bg-[#334155] hover:bg-[#475569] disabled:opacity-50 text-white rounded-lg font-medium transition"
          >
            <XCircle className="w-4 h-4" /> Dismiss
          </button>
          <button
            id="escalate-alert"
            onClick={() => handleAction('ESCALATED')}
            disabled={actionLoading}
            className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg font-medium transition"
          >
            <ChevronUp className="w-4 h-4" /> Escalate
          </button>
        </div>
      </div>
    </div>
  );
}
