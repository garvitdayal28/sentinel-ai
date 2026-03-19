/**
 * SENTINEL-AI — Alert Detail Page
 * Full investigation view: baseline, SHAP, timeline, MITRE, analyst actions.
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, AlertTriangle, ChevronUp } from 'lucide-react';
import { motion } from 'framer-motion';
import SeverityBadge from '../components/alerts/SeverityBadge';
import MitreTag from '../components/alerts/MitreTag';
import ShapChart from '../components/charts/ShapChart';
import BaselineCard from '../components/user/BaselineCard';

export default function AlertDetail() {
  const { alertId } = useParams();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');

  useEffect(() => {
    // TODO: Fetch alert from API/Firestore
    setAlert({
      alert_id: alertId,
      user_id: 'USR-0006',
      timestamp: new Date().toISOString(),
      severity: 'CRITICAL',
      risk_score: 0.87,
      threat_persona: 'MALICIOUS',
      mitre_techniques: ['T1005', 'T1078'],
      evidence: [
        { feature: 'off_hours_flag', shap_value: 0.29 },
        { feature: 'new_device_flag', shap_value: 0.24 },
        { feature: 'data_volume_deviation', shap_value: 0.21 },
        { feature: 'resignation_flag', shap_value: 0.13 },
      ],
      status: 'OPEN',
    });
  }, [alertId]);

  const handleAction = (action) => {
    // TODO: PATCH /api/alerts/<id> with new status
    console.log(`Alert ${alertId}: ${action}`, resolutionNote);
  };

  if (!alert) {
    return <div className="text-slate-500 text-center py-12">Loading alert details...</div>;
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
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">Alert {alert.alert_id}</h1>
            <SeverityBadge severity={alert.severity} />
          </div>
          <p className="text-slate-400 text-sm mt-1">
            User: {alert.user_id} · {new Date(alert.timestamp).toLocaleString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-white">{(alert.risk_score * 100).toFixed(0)}</p>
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
          <h2 className="text-lg font-semibold text-white mb-4">Why This Alert Fired</h2>
          <ShapChart evidence={alert.evidence} />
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

      {/* MITRE Techniques */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">MITRE ATT&CK Mapping</h2>
        <div className="flex flex-wrap gap-2">
          {alert.mitre_techniques.map((techId) => (
            <MitreTag key={techId} techniqueId={techId} />
          ))}
        </div>
      </div>

      {/* Analyst Action Panel */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">Analyst Actions</h2>
        <textarea
          id="resolution-note"
          value={resolutionNote}
          onChange={(e) => setResolutionNote(e.target.value)}
          placeholder="Resolution note (optional)..."
          className="w-full p-3 bg-[#0f172a] border border-[#334155] rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 mb-4 resize-none h-24"
        />
        <div className="flex gap-3">
          <button
            id="confirm-alert"
            onClick={() => handleAction('CONFIRMED')}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-medium transition"
          >
            <CheckCircle className="w-4 h-4" /> Confirm Threat
          </button>
          <button
            id="dismiss-alert"
            onClick={() => handleAction('DISMISSED')}
            className="flex items-center gap-2 px-4 py-2 bg-[#334155] hover:bg-[#475569] text-white rounded-lg font-medium transition"
          >
            <XCircle className="w-4 h-4" /> Dismiss
          </button>
          <button
            id="escalate-alert"
            onClick={() => handleAction('ESCALATED')}
            className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-medium transition"
          >
            <ChevronUp className="w-4 h-4" /> Escalate
          </button>
        </div>
      </div>
    </div>
  );
}
