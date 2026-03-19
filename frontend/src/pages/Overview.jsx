/**
 * SENTINEL-AI — Overview Dashboard
 * Landing screen: alert feed, org risk trend, top risk users.
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle, Shield, Users, TrendingUp } from 'lucide-react';
import AlertCard from '../components/alerts/AlertCard';
import RiskTimeline from '../components/charts/RiskTimeline';
import useStore from '../store/useStore';

export default function Overview() {
  const alerts = useStore((s) => s.alerts);
  const [stats, setStats] = useState({
    totalEvents: 0,
    openAlerts: 0,
    criticalAlerts: 0,
    usersMonitored: 0,
  });

  useEffect(() => {
    // TODO: Fetch real stats from API + Firebase listeners
    setStats({
      totalEvents: 1247,
      openAlerts: 12,
      criticalAlerts: 3,
      usersMonitored: 50,
    });
  }, []);

  const statCards = [
    { label: 'Events Today', value: stats.totalEvents, icon: Activity, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Open Alerts', value: stats.openAlerts, icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Critical', value: stats.criticalAlerts, icon: Shield, color: 'text-red-400', bg: 'bg-red-500/10' },
    { label: 'Users Monitored', value: stats.usersMonitored, icon: Users, color: 'text-green-400', bg: 'bg-green-500/10' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Overview Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">Real-time threat monitoring & risk assessment</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-[#1e293b] border border-[#334155] rounded-xl p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">{stat.label}</p>
                <p className="text-2xl font-bold text-white mt-1">{stat.value.toLocaleString()}</p>
              </div>
              <div className={`p-3 rounded-lg ${stat.bg}`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Trend Chart */}
        <div className="lg:col-span-2 bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              Organization Risk Trend
            </h2>
            <span className="text-xs text-slate-500">Last 7 days</span>
          </div>
          <RiskTimeline />
        </div>

        {/* Recent Alerts */}
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            Recent Alerts
          </h2>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {alerts.length > 0 ? (
              alerts.slice(0, 5).map((alert) => (
                <AlertCard key={alert.alert_id} alert={alert} compact />
              ))
            ) : (
              <p className="text-slate-500 text-sm text-center py-8">No alerts yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
