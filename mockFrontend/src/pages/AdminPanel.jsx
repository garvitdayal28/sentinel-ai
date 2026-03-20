import React, { useState, useEffect } from 'react';
import { getStatus, toggleStreaming, triggerScenario, getEmployees, toggleResignation } from '../services/api';
import { Play, Square, AlertTriangle, User, RefreshCw, UserMinus, UserPlus } from 'lucide-react';

const AdminPanel = () => {
  const [status, setStatus] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      const [statusRes, employeesRes] = await Promise.all([getStatus(), getEmployees()]);
      setStatus(statusRes.data);
      setEmployees(employeesRes.data);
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
    const interval = setInterval(fetchData, 5000);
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

  const handleTriggerScenario = async (type, userId) => {
    try {
      await triggerScenario(type, userId);
      alert(`Scenario ${type} queued for ${userId}`);
    } catch (err) {
      alert("Error triggering scenario");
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

  if (loading) return <div className="p-8 text-center">Loading Admin Panel...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6 font-sans">
      <header className="flex justify-between items-center mb-8 pb-4 border-b border-gray-700">
        <div>
          <h1 className="text-2xl font-bold text-blue-400">SENTINEL-AI — Demo Control Room</h1>
          <p className="text-gray-400 text-sm">Organization Status: Corporate (Simulated)</p>
        </div>
        <div className="flex gap-4 items-center">
            <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${status?.is_connected_to_sentinel ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {status?.is_connected_to_sentinel ? 'Connected to Sentinel-AI' : 'SENTINEL-AI DISCONNECTED'}
            </div>
          <button 
            onClick={handleToggleStreaming}
            className={`flex items-center gap-2 px-6 py-2 rounded-lg font-bold transition-all ${status?.streaming_active ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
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
        {/* Scenario Control */}
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <User size={20} className="text-blue-400" />
              Employee Controls & Scenario Injection
            </h2>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-gray-400 text-sm uppercase">
                  <tr className="border-b border-gray-700">
                    <th className="pb-3 px-2">ID</th>
                    <th className="pb-3 px-2">Name</th>
                    <th className="pb-3 px-2">Role/Dept</th>
                    <th className="pb-3 px-2 text-center">Resignation</th>
                    <th className="pb-3 px-2 text-right">Scenarios</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700/50">
                  {employees.map(emp => (
                    <tr key={emp.user_id} className="hover:bg-gray-700/30">
                      <td className="py-4 px-2 font-mono text-sm">{emp.user_id}</td>
                      <td className="py-4 px-2 font-medium">{emp.user_name}</td>
                      <td className="py-4 px-2 text-gray-400 text-sm">{emp.department} (Tier {emp.clearance_level})</td>
                      <td className="py-4 px-2 text-center">
                        <button 
                            onClick={() => handleToggleResignation(emp.user_id, !emp.resignation_notice)}
                            className={`p-1.5 rounded-md transition-colors ${emp.resignation_notice ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
                            title={emp.resignation_notice ? 'Remove resignation notice' : 'Add resignation notice (Risk Amplifier)'}
                        >
                            {emp.resignation_notice ? <UserMinus size={16} /> : <UserPlus size={16} />}
                        </button>
                      </td>
                      <td className="py-4 px-2 text-right">
                        <div className="flex gap-2 justify-end">
                          <button 
                            onClick={() => handleTriggerScenario('malicious', emp.user_id)}
                            className="px-2 py-1 text-xs bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-800 rounded font-bold"
                          >
                            Malicious
                          </button>
                          <button 
                            onClick={() => handleTriggerScenario('negligent', emp.user_id)}
                            className="px-2 py-1 text-xs bg-yellow-900/30 hover:bg-yellow-900/50 text-yellow-500 border border-yellow-800 rounded font-bold"
                          >
                            Negligent
                          </button>
                          <button 
                            onClick={() => handleTriggerScenario('compromised', emp.user_id)}
                            className="px-2 py-1 text-xs bg-purple-900/30 hover:bg-purple-900/50 text-purple-400 border border-purple-800 rounded font-bold"
                          >
                            Compromised
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Sidebar Status/Info */}
        <div className="space-y-6">
          <section className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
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
                <span className="text-gray-400">Interval</span>
                <span className="font-bold">{status?.interval} Seconds</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg">
                <span className="text-gray-400">Active Employees</span>
                <span className="font-bold">{status?.employees_count}</span>
              </div>
            </div>
          </section>

          <section className="bg-blue-900/20 rounded-xl p-6 border border-blue-800/50 text-blue-200">
            <h3 className="font-bold mb-2 flex items-center gap-2">
              <AlertTriangle size={18} className="text-blue-400" />
              Demo Tip
            </h3>
            <p className="text-sm opacity-80 leading-relaxed">
                1. Start the main SENTINEL-AI dashboard first (port 3000/5000)<br/>
                2. Copy API Key from SENTINEL-AI settings<br/>
                3. Ensure Mock Backend .env has the API key<br/>
                4. Start streaming here to see live alerts on the main dashboard.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
