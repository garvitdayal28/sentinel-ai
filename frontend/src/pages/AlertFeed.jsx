/**
 * INDRA â€” Alert Feed Page
 * Paginated + filterable alert list.
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Filter, Search, RefreshCw } from 'lucide-react';
import AlertCard from '../components/alerts/AlertCard';
import useStore from '../store/useStore';

const SEVERITY_OPTIONS = ['ALL', 'LOW', 'MEDIUM', 'CRITICAL'];
const STATUS_OPTIONS = ['ALL', 'OPEN', 'ACKNOWLEDGED', 'CONFIRMED', 'DISMISSED'];

export default function AlertFeed() {
  const alerts = useStore((s) => s.alerts);
  const alertsLoading = useStore((s) => s.alertsLoading);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAlerts = alerts.filter((alert) => {
    if (severityFilter !== 'ALL' && alert.severity !== severityFilter) return false;
    if (statusFilter !== 'ALL' && alert.status !== statusFilter) return false;
    if (searchQuery && !alert.user_id?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const fetchAlerts = useStore((s) => s.fetchAlerts);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Alert Feed</h1>
          <p className="text-slate-400 text-sm mt-1">
            {filteredAlerts.length} alert{filteredAlerts.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          id="refresh-alerts"
          onClick={() => fetchAlerts()}
          className="flex items-center gap-2 px-4 py-2 bg-[#1e293b] border border-[#334155] rounded-lg text-slate-300 hover:text-white hover:border-indigo-500 transition"
        >
          <RefreshCw className={`w-4 h-4 ${alertsLoading ? 'animate-spin' : ''}`} />
          {alertsLoading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center bg-[#1e293b] border border-[#334155] rounded-xl p-4">
        <Filter className="w-4 h-4 text-slate-400" />

        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            id="alert-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by user ID..."
            className="w-full pl-9 pr-4 py-2 bg-[#0f172a] border border-[#334155] rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        {/* Severity Filter */}
        <select
          id="severity-filter"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="px-3 py-2 bg-[#0f172a] border border-[#334155] rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
        >
          {SEVERITY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>{opt === 'ALL' ? 'All Severities' : opt}</option>
          ))}
        </select>

        {/* Status Filter */}
        <select
          id="status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-[#0f172a] border border-[#334155] rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>{opt === 'ALL' ? 'All Statuses' : opt}</option>
          ))}
        </select>
      </div>

      {/* Alert List */}
      <div className="space-y-3">
        {alertsLoading ? (
          <div className="text-center py-12 text-slate-500">Loading alerts...</div>
        ) : filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert, i) => (
            <motion.div
              key={alert.alert_id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <AlertCard alert={alert} />
            </motion.div>
          ))
        ) : (
          <div className="text-center py-12 text-slate-500">
            <p className="text-lg">No alerts match your filters</p>
            <p className="text-sm mt-1">Try adjusting your filter criteria</p>
          </div>
        )}
      </div>
    </div>
  );
}
