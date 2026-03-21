import React, { useState, useEffect } from 'react';
import { getStatus, toggleStreaming, triggerScenario, stopContinuousScenario, getEmployees, toggleResignation, getEventLog, updateSettings } from '../services/api';
import { Play, Square, AlertTriangle, User, RefreshCw, UserMinus, UserPlus, Settings, Activity } from 'lucide-react';

const AdminPanel = () => {
  const [status, setStatus] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [eventLog, setEventLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Settings State
  const [indraUrl, setIndraUrl] = useState("http://localhost:5000");
  const [apiKey, setApiKey] = useState("");

  const fetchData = async () => {
    try {
      const [statusRes, employeesRes, logRes] = await Promise.all([getStatus(), getEmployees(), getEventLog()]);
      setStatus(statusRes.data);
      setEmployees(employeesRes.data);
      setEventLog(logRes.data);
      if (!apiKey && statusRes.data.api_key) setApiKey(statusRes.data.api_key);
      if (statusRes.data.indra_url) setIndraUrl(statusRes.data.indra_url);
      setError(null);
    } catch (err) {
      setError("Failed to connect to Mock Backend (port 4000). Ensure it's running.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleStreaming = async () => {
    try {
      const res = await toggleStreaming(!status?.streaming_active);
      setStatus({ ...status, streaming_active: res.data.streaming_active });
    } catch (err) {
      alert("Error toggling streaming");
    }
  };

  const handleUpdateSettings = async () => {
    try {
      await updateSettings(indraUrl, apiKey);
      alert("Settings updated. Mock backend is attempting reconnection.");
      fetchData();
    } catch(err) {
      alert("Error updating settings");
    }
  };

  const handleTriggerScenario = async (type, userId, mode) => {
    try {
      await triggerScenario(type, userId, mode);
      fetchData();
    } catch (err) {
      alert("Error triggering scenario");
    }
  };

  const handleStopContinuous = async (userId) => {
    try {
      await stopContinuousScenario(userId);
      fetchData();
    } catch (err) {
      alert("Error stopping scenario");
    }
  };

  const handleToggleResignation = async (userId, status) => {
    try {
      await toggleResignation(userId, status);
      fetchData();
    } catch (err) {
      alert("Error toggling resignation status");
    }
  };

  if (loading) return <div className="p-8 text-center text-white">Loading Admin Panel...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-slate-300 p-6 font-sans">
      <header className="flex justify-between items-center mb-8 pb-4 border-b border-gray-700">
        <div>
          <h1 className="text-2xl font-bold text-blue-400">INDRA — Demo Control Room</h1>
          <p className="text-gray-400 text-sm">Organization Status: Corporate (Simulated)</p>
        </div>
        <div className="flex gap-4 items-center">
            <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${status?.is_connected_to_indra ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-500'}`}>
                {status?.is_connected_to_indra ? 'Connected to INDRA' : 'INDRA DISCONNECTED'}
            </div>
          <button 
            onClick={handleToggleStreaming}
            className={`flex items-center gap-2 px-6 py-2 rounded-lg font-bold text-white transition-all ${status?.streaming_active ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
          >
            {status?.streaming_active ? <Square size={18} /> : <Play size={18} />}
            {status?.streaming_active ? 'Stop Streaming' : 'Start Streaming'}
          </button>
        </div>
      </header>

      {error && (
        <div className="mb-8 p-4 bg-red-900/30 border border-red-500 rounded-lg text-red-400 flex items-center gap-3">
          <AlertTriangle size={20} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (Controls & Scenarios) */}
        <div className="lg:col-span-2 space-y-6">
          
          <section className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-white">
              <User size={20} className="text-blue-400" />
              Employee Controls & Scenario Injection
            </h2>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-gray-400 text-sm uppercase">
                  <tr className="border-b border-gray-700">
                    <th className="pb-3 px-2">Employee</th>
                    <th className="pb-3 px-2 text-center">Resignation</th>
                    <th className="pb-3 px-2">Fire Once</th>
                    <th className="pb-3 px-2">Continuous Flow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700/50">
                  {employees.map(emp => {
                    const isContinuous = status?.continuous_scenarios && status.continuous_scenarios[emp.user_id];
                    const activeScenarioText = isContinuous ? status.continuous_scenarios[emp.user_id] : null;

                    return (
                    <tr key={emp.user_id} className="hover:bg-gray-700/30">
                      <td className="py-4 px-2">
                        <div className="font-medium text-white">{emp.user_name} ({emp.user_id})</div>
                        <div className="text-xs text-gray-500">{emp.department} — Lvl {emp.clearance_level}</div>
                      </td>
                      <td className="py-4 px-2 text-center">
                        <button 
                            onClick={() => handleToggleResignation(emp.user_id, !emp.resignation_notice)}
                            className={`p-1.5 rounded-md transition-colors ${emp.resignation_notice ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
                            title="Toggle Resignation flag (Risk Amplifier)"
                        >
                            {emp.resignation_notice ? <UserMinus size={16} /> : <UserPlus size={16} />}
                        </button>
                      </td>
                      <td className="py-4 px-2">
                        <div className="flex flex-wrap gap-1">
                          <button onClick={() => handleTriggerScenario('malicious', emp.user_id, 'once')} className="px-2 py-1 text-xs bg-red-900/30 text-red-400 border border-red-800 rounded">Malicious</button>
                          <button onClick={() => handleTriggerScenario('negligent', emp.user_id, 'once')} className="px-2 py-1 text-xs bg-yellow-900/30 text-yellow-500 border border-yellow-800 rounded">Negligent</button>
                          <button onClick={() => handleTriggerScenario('compromised', emp.user_id, 'once')} className="px-2 py-1 text-xs bg-purple-900/30 text-purple-400 border border-purple-800 rounded">Compromised</button>
                          <button onClick={() => handleTriggerScenario('slow_escalator', emp.user_id, 'once')} className="px-2 py-1 text-xs bg-blue-900/30 text-blue-400 border border-blue-800 rounded">Escalator</button>
                        </div>
                      </td>
                      <td className="py-4 px-2 border-l border-gray-700/50 pl-4">
                        {isContinuous ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-red-400 animate-pulse font-bold tracking-wider uppercase">{activeScenarioText}</span>
                            <button onClick={() => handleStopContinuous(emp.user_id)} className="p-1 bg-gray-700 text-white rounded hover:bg-gray-600"><Square size={12} /></button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            <button onClick={() => handleTriggerScenario('malicious', emp.user_id, 'continuous')} className="px-2 py-1 text-xs hover:bg-red-900/50 border border-gray-600 hover:border-red-800 rounded">Malicious</button>
                            <button onClick={() => handleTriggerScenario('slow_escalator', emp.user_id, 'continuous')} className="px-2 py-1 text-xs hover:bg-blue-900/50 border border-gray-600 hover:border-blue-800 rounded">Escalator</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )})}
                </tbody>
              </table>
            </div>
          </section>

          {/* Connection Settings */}
          <section className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-white">
              <Settings size={20} className="text-blue-400" />
              Connect to INDRA Platform
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs text-gray-400 mb-1">INDRA API URL / WebSocket URL</label>
                <input 
                  type="text" 
                  value={indraUrl} 
                  onChange={(e) => setIndraUrl(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" 
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">API Key (sk_live_...)</label>
                <input 
                  type="password" 
                  value={apiKey} 
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" 
                />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <button onClick={handleUpdateSettings} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium transition">
                  Update & Reconnect
                </button>
              </div>
            </div>
          </section>

        </div>

        {/* Right Column (Logs & Stats) */}
        <div className="space-y-6">
          <section className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-white">
              <RefreshCw size={20} className="text-blue-400" />
              Streaming Stats
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg">
                <span className="text-gray-400">Stream Status</span>
                <span className={`font-bold ${status?.streaming_active ? 'text-green-400' : 'text-gray-500'}`}>
                  {status?.streaming_active ? 'ACTIVE' : 'INACTIVE'}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg">
                <span className="text-gray-400">Target Interval</span>
                <span className="font-bold">{status?.interval} Seconds</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg">
                <span className="text-gray-400">WebSocket Transport</span>
                <span className={`font-bold ${status?.is_connected_to_indra ? 'text-green-400' : 'text-red-500'}`}>
                  {status?.is_connected_to_indra ? 'CONNECTED' : 'DISCONNECTED'}
                </span>
              </div>
            </div>
          </section>

          <section className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-white">
              <Activity size={20} className="text-blue-400" />
              Live Event Log
            </h2>
            <div className="bg-gray-900 rounded-lg border border-gray-700 h-64 overflow-y-auto p-3 space-y-2">
              {eventLog.length === 0 ? (
                <div className="text-gray-500 text-sm text-center mt-20">No events logged yet.</div>
              ) : (
                eventLog.map(ev => (
                  <div key={ev.event_id} className="text-xs font-mono border-b border-gray-800 pb-2">
                    <span className="text-gray-500">[{new Date(ev.timestamp).toLocaleTimeString()}]</span>{' '}
                    <span className="text-blue-400">{ev.event_type}</span>{' '}
                    <span className="text-gray-300">{ev.user_name}</span>{' '}
                    <span className="text-gray-500">→</span>{' '}
                    <span className="text-gray-400">{ev.resource_id}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
