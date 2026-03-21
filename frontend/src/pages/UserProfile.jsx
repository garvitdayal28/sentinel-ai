/**
 * INDRA — User Profile Page
 * Per-user risk timeline + activity log + baseline stats + linked alerts.
 */

import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Clock, Database, Shield, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import RiskTimeline from '../components/charts/RiskTimeline';
import BaselineCard from '../components/user/BaselineCard';
import UserEventLog from '../components/user/UserEventLog';
import SeverityBadge from '../components/alerts/SeverityBadge';
import useStore from '../store/useStore';

// Map user IDs to full profiles for demo
const USER_PROFILES = {
  EMP001: { name: 'Dr. Rajesh Kumar', department: 'Research', clearance_level: 3, resignation_notice: true, risk_score: 0.94 },
  EMP002: { name: 'Priya Sharma', department: 'HR', clearance_level: 1, resignation_notice: false, risk_score: 0.85 },
  EMP003: { name: 'Vikram Singh', department: 'IT', clearance_level: 2, resignation_notice: false, risk_score: 0.88 },
  EMP004: { name: 'Anita Desai', department: 'Finance', clearance_level: 1, resignation_notice: false, risk_score: 0.12 },
  EMP005: { name: 'Suresh Nair', department: 'Admin', clearance_level: 1, resignation_notice: false, risk_score: 0.62 },
  EMP006: { name: 'Kavitha Menon', department: 'Security', clearance_level: 2, resignation_notice: false, risk_score: 0.08 },
  EMP007: { name: 'Arjun Patel', department: 'IT', clearance_level: 2, resignation_notice: false, risk_score: 0.15 },
  EMP008: { name: 'Deepa Iyer', department: 'Research', clearance_level: 2, resignation_notice: false, risk_score: 0.35 },
};

export default function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const alerts = useStore((s) => s.alerts);
  const users = useStore((s) => s.users);

  // Find user from store or fallback
  const storeUser = users.find((u) => u.user_id === userId);
  const demoProfile = USER_PROFILES[userId];

  const profile = {
    user_id: userId,
    name: storeUser?.name || demoProfile?.name || `Employee ${userId}`,
    department: storeUser?.department || demoProfile?.department || 'Unknown',
    clearance_level: storeUser?.clearance_level || demoProfile?.clearance_level || 1,
    resignation_notice: storeUser?.resignation_notice || demoProfile?.resignation_notice || false,
    risk_score: storeUser?.risk_score || demoProfile?.risk_score || 0,
  };

  // Get linked alerts from store
  const linkedAlerts = alerts.filter((a) => a.user_id === userId);

  const getRiskColor = (score) => {
    if (score >= 0.7) return 'text-red-400';
    if (score >= 0.4) return 'text-amber-400';
    return 'text-green-400';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg bg-[#1e293b] border border-[#334155] text-slate-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{profile.name}</h1>
            {profile.resignation_notice && (
              <span className="text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full">
                Resigned
              </span>
            )}
          </div>
          <p className="text-slate-400 text-sm mt-1">
            {profile.department} · Clearance Level {profile.clearance_level} · {profile.user_id}
          </p>
        </div>
        <div className="text-right">
          <p className={`text-3xl font-bold ${getRiskColor(profile.risk_score)}`}>
            {(profile.risk_score * 100).toFixed(0)}
          </p>
          <p className="text-xs text-slate-400">Current Risk</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Department', value: profile.department, icon: User },
          { label: 'Clearance', value: `Level ${profile.clearance_level}`, icon: Shield },
          { label: 'Status', value: profile.resignation_notice ? 'Resigned' : 'Active', icon: Clock },
          { label: 'Linked Alerts', value: linkedAlerts.length, icon: Database },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-[#1e293b] border border-[#334155] rounded-xl p-4"
          >
            <div className="flex items-center gap-2 mb-1">
              <stat.icon className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-400">{stat.label}</span>
            </div>
            <p className="text-white font-semibold">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Timeline */}
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4">30-Day Risk Timeline</h2>
          <RiskTimeline userId={userId} />
        </div>

        {/* Baseline */}
        <BaselineCard userId={userId} />
      </div>

      {/* Linked Alerts */}
      {linkedAlerts.length > 0 && (
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            Linked Alerts ({linkedAlerts.length})
          </h2>
          <div className="space-y-3">
            {linkedAlerts.map((alert) => (
              <Link
                key={alert.alert_id}
                to={`/alerts/${alert.alert_id}`}
                className="flex items-center justify-between bg-[#0f172a] border border-[#334155]/50 rounded-lg p-4 hover:border-indigo-500/50 transition"
              >
                <div className="flex items-center gap-3">
                  <SeverityBadge severity={alert.severity} />
                  <div>
                    <p className="text-white text-sm font-medium">{alert.alert_id}</p>
                    <p className="text-slate-500 text-xs">{alert.threat_persona} · {new Date(alert.timestamp).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white text-sm font-semibold">{((alert.risk_score || 0) * 100).toFixed(0)}</p>
                  <p className="text-slate-500 text-xs">{alert.status}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Event Log */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">Recent Activity</h2>
        <UserEventLog userId={userId} />
      </div>
    </div>
  );
}
