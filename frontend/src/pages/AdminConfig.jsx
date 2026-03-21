/**
 * INDRA — Admin Configuration Panel
 * Threshold config + user roster management (role-gated).
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Save, Users, Sliders, RefreshCw, Database } from 'lucide-react';
import useStore from '../store/useStore';

export default function AdminConfig() {
  const users = useStore((s) => s.users);
  const fetchUsers = useStore((s) => s.fetchUsers);
  const usersLoading = useStore((s) => s.usersLoading);

  useEffect(() => {
    if (users.length === 0) fetchUsers();
  }, [users.length, fetchUsers]);

  const [thresholds, setThresholds] = useState({
    low: 0.4,
    medium: 0.7,
    critical: 1.0,
  });

  const [playbookEnabled, setPlaybookEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    // TODO: Save config to Firestore /organizations/{orgId}/config
    setTimeout(() => setSaving(false), 1000);
  };

  const handleRetrain = () => {
    // TODO: POST /api/analyze with force_all=true to trigger retraining
    console.log('Retraining triggered');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-indigo-400" />
          Admin Configuration
        </h1>
        <p className="text-slate-400 text-sm mt-1">System thresholds, roster management, and model controls</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Thresholds */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#1e293b] border border-[#334155] rounded-xl p-5"
        >
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-indigo-400" />
            Risk Thresholds
          </h2>
          <div className="space-y-4">
            {[
              { key: 'low', label: 'Low → Medium', color: 'text-green-400' },
              { key: 'medium', label: 'Medium → Critical', color: 'text-amber-400' },
              { key: 'critical', label: 'Max Score', color: 'text-red-400' },
            ].map(({ key, label, color }) => (
              <div key={key}>
                <label className="flex items-center justify-between text-sm mb-1.5">
                  <span className={`font-medium ${color}`}>{label}</span>
                  <span className="text-slate-400">{thresholds[key]}</span>
                </label>
                <input
                  id={`threshold-${key}`}
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={thresholds[key]}
                  onChange={(e) => setThresholds({ ...thresholds, [key]: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>
            ))}
          </div>
        </motion.div>

        {/* System Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-[#1e293b] border border-[#334155] rounded-xl p-5"
        >
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-400" />
            System Controls
          </h2>
          <div className="space-y-4">
            {/* Playbook Toggle */}
            <div className="flex items-center justify-between p-3 bg-[#0f172a] rounded-lg">
              <div>
                <p className="text-white text-sm font-medium">Automated Playbook</p>
                <p className="text-slate-500 text-xs">Auto-respond to CRITICAL alerts</p>
              </div>
              <button
                id="toggle-playbook"
                onClick={() => setPlaybookEnabled(!playbookEnabled)}
                className={`w-12 h-6 rounded-full transition-colors duration-200 ${
                  playbookEnabled ? 'bg-indigo-600' : 'bg-[#334155]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                    playbookEnabled ? 'translate-x-6' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Model Retrain */}
            <button
              id="retrain-models"
              onClick={handleRetrain}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#0f172a] border border-[#334155] rounded-lg text-slate-300 hover:text-white hover:border-indigo-500 transition"
            >
              <RefreshCw className="w-4 h-4" />
              Trigger Model Retraining
            </button>
          </div>
        </motion.div>
      </div>

      {/* User Roster */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-[#1e293b] border border-[#334155] rounded-xl p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            User Roster
          </h2>
          <button
            onClick={() => fetchUsers()}
            className="text-xs text-indigo-400 flex items-center gap-1 hover:text-indigo-300 transition"
          >
            <RefreshCw className={`w-3 h-3 ${usersLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm -mt-2">
            <thead>
              <tr className="text-slate-400 border-b border-[#334155]">
                <th className="text-left py-3 px-4">User ID</th>
                <th className="text-left py-3 px-4">Name</th>
                <th className="text-left py-3 px-4">Department</th>
                <th className="text-left py-3 px-4">Clearance</th>
                <th className="text-left py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {usersLoading && users.length === 0 ? (
                <tr className="text-slate-500 border-b border-[#334155]/50">
                  <td className="py-6 px-4 text-center" colSpan={5}>
                    Loading users...
                  </td>
                </tr>
              ) : users.length > 0 ? (
                users.map((user) => (
                  <tr key={user.user_id} className="text-slate-300 border-b border-[#334155]/50 hover:bg-[#334155]/20 transition">
                    <td className="py-3 px-4 font-medium text-white">{user.user_id}</td>
                    <td className="py-3 px-4">{user.name}</td>
                    <td className="py-3 px-4">{user.department}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        user.clearance_level >= 3 ? 'bg-red-500/10 text-red-400' :
                        user.clearance_level >= 2 ? 'bg-amber-500/10 text-amber-400' :
                        'bg-green-500/10 text-green-400'
                      }`}>
                        Level {user.clearance_level}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {user.resignation_notice ? (
                        <span className="text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full">Resigned</span>
                      ) : (
                        <span className="text-xs text-green-400">Active</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="text-slate-500 border-b border-[#334155]/50">
                  <td className="py-6 px-4 text-center" colSpan={5}>
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          id="save-config"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-medium rounded-lg transition"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>
    </div>
  );
}
