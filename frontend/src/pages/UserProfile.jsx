/**
 * SENTINEL-AI — User Profile Page
 * Per-user risk timeline + activity log + baseline stats.
 */

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, User, Clock, Database, Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import RiskTimeline from '../components/charts/RiskTimeline';
import BaselineCard from '../components/user/BaselineCard';
import UserEventLog from '../components/user/UserEventLog';
import SeverityBadge from '../components/alerts/SeverityBadge';

export default function UserProfile() {
  const { userId } = useParams();
  const [profile, setProfile] = useState(null);
  const [linkedAlerts, setLinkedAlerts] = useState([]);

  useEffect(() => {
    // TODO: Fetch from GET /api/user/<userId>
    setProfile({
      user_id: userId,
      name: `Employee ${userId?.split('-')[1]}`,
      department: 'Engineering',
      clearance_level: 3,
      employment_status: 'active',
      resignation_notice: false,
      current_risk_score: 0.23,
    });

    setLinkedAlerts([]);
  }, [userId]);

  if (!profile) {
    return <div className="text-slate-500 text-center py-12">Loading user profile...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/overview"
          className="p-2 rounded-lg bg-[#1e293b] border border-[#334155] text-slate-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-white">{profile.name}</h1>
          <p className="text-slate-400 text-sm mt-1">
            {profile.department} · Clearance Level {profile.clearance_level} · {profile.user_id}
          </p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-white">{(profile.current_risk_score * 100).toFixed(0)}</p>
          <p className="text-xs text-slate-400">Current Risk</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Department', value: profile.department, icon: User },
          { label: 'Clearance', value: `Level ${profile.clearance_level}`, icon: Shield },
          { label: 'Status', value: profile.employment_status, icon: Clock },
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

      {/* Event Log */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">Recent Activity</h2>
        <UserEventLog userId={userId} />
      </div>
    </div>
  );
}
