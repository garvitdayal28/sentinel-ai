/**
 * INDRA — Overview Dashboard
 * Landing screen: stat cards, risk trend chart, recent alerts, top risk users.
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Shield,
  Users,
  TrendingUp,
  Cpu,
  Wifi,
  WifiOff,
  ChevronRight,
} from 'lucide-react';
import AlertCard from '../components/alerts/AlertCard';
import RiskTimeline from '../components/charts/RiskTimeline';
import SeverityBadge from '../components/alerts/SeverityBadge';
import useStore from '../store/useStore';

export default function Overview() {
  const navigate = useNavigate();
  const alerts = useStore((s) => s.alerts);
  const users = useStore((s) => s.users);
  const stats = useStore((s) => s.dashboardStats);
  const fetchAlerts = useStore((s) => s.fetchAlerts);
  const fetchUsers = useStore((s) => s.fetchUsers);
  const fetchDashboardStats = useStore((s) => s.fetchDashboardStats);

  useEffect(() => {
    fetchAlerts();
    fetchUsers();
  }, []);

  useEffect(() => {
    if (alerts.length > 0) {
      fetchDashboardStats();
    }
  }, [alerts]);

  // Sort users by risk score descending for "top risky users"
  const topRiskyUsers = [...users]
    .sort((a, b) => (b.risk_score || 0) - (a.risk_score || 0))
    .slice(0, 5);

  const statCards = [
    {
      label: 'Events Processed',
      value: stats.totalEvents.toLocaleString(),
      icon: Activity,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'Open Alerts',
      value: stats.openAlerts,
      icon: AlertTriangle,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
    },
    {
      label: 'Critical',
      value: stats.criticalAlerts,
      icon: Shield,
      color: 'text-red-400',
      bg: 'bg-red-500/10',
    },
    {
      label: 'Users Monitored',
      value: stats.usersMonitored,
      icon: Users,
      color: 'text-green-400',
      bg: 'bg-green-500/10',
    },
  ];

  const getRiskColor = (score) => {
    if (score >= 0.7) return 'text-red-400';
    if (score >= 0.4) return 'text-amber-400';
    return 'text-green-400';
  };

  const getRiskBg = (score) => {
    if (score >= 0.7) return 'bg-red-500/10';
    if (score >= 0.4) return 'bg-amber-500/10';
    return 'bg-green-500/10';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Overview Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">
            Real-time insider threat monitoring & risk assessment
          </p>
        </div>
        <div className="flex items-center gap-2">
          {stats.backendConnected ? (
            <span className="flex items-center gap-1.5 text-xs text-green-400 bg-green-500/10 px-3 py-1.5 rounded-full">
              <Wifi className="w-3 h-3" />
              Backend Connected
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full">
              <WifiOff className="w-3 h-3" />
              Demo Mode
            </span>
          )}
          {stats.modelLoaded && (
            <span className="flex items-center gap-1.5 text-xs text-indigo-400 bg-indigo-500/10 px-3 py-1.5 rounded-full">
              <Cpu className="w-3 h-3" />
              IF Model Active
            </span>
          )}
        </div>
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
                <p className="text-2xl font-bold text-white mt-1">{stat.value}</p>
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
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              Recent Alerts
            </h2>
            <button
              onClick={() => navigate('/alerts')}
              className="text-xs text-indigo-400 hover:text-indigo-300 transition"
            >
              View All →
            </button>
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {alerts.length > 0 ? (
              alerts.slice(0, 5).map((alert) => (
                <AlertCard key={alert.alert_id} alert={alert} compact />
              ))
            ) : (
              <p className="text-slate-500 text-sm text-center py-8">
                No alerts yet
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Top Risky Users Table */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-red-400" />
            Highest Risk Users
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-400 border-b border-[#334155]">
                <th className="text-left py-3 px-4 font-medium">User</th>
                <th className="text-left py-3 px-4 font-medium">Department</th>
                <th className="text-left py-3 px-4 font-medium">Clearance</th>
                <th className="text-left py-3 px-4 font-medium">Risk Score</th>
                <th className="text-left py-3 px-4 font-medium">Alerts</th>
                <th className="text-left py-3 px-4 font-medium">Status</th>
                <th className="text-right py-3 px-4 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {topRiskyUsers.map((user, i) => (
                <motion.tr
                  key={user.user_id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="border-b border-[#334155]/50 hover:bg-[#334155]/20 cursor-pointer transition"
                  onClick={() => navigate(`/user/${user.user_id}`)}
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${getRiskBg(user.risk_score)} ${getRiskColor(user.risk_score)}`}>
                        {user.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-white font-medium">{user.name}</p>
                        <p className="text-slate-500 text-xs">{user.user_id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{user.department}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      user.clearance_level >= 3
                        ? 'bg-red-500/10 text-red-400'
                        : user.clearance_level >= 2
                        ? 'bg-amber-500/10 text-amber-400'
                        : 'bg-green-500/10 text-green-400'
                    }`}>
                      Level {user.clearance_level}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-[#334155] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            user.risk_score >= 0.7
                              ? 'bg-red-500'
                              : user.risk_score >= 0.4
                              ? 'bg-amber-500'
                              : 'bg-green-500'
                          }`}
                          style={{ width: `${(user.risk_score || 0) * 100}%` }}
                        />
                      </div>
                      <span className={`text-sm font-mono ${getRiskColor(user.risk_score)}`}>
                        {(user.risk_score || 0).toFixed(2)}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {user.alert_count > 0 ? (
                      <span className="text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full">
                        {user.alert_count}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {user.resignation_notice ? (
                      <span className="text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full">
                        Resigned
                      </span>
                    ) : (
                      <span className="text-xs text-green-400">Active</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
