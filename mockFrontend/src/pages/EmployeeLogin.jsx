import React, { useState, useEffect } from 'react';
import { Shield, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getEmployees } from '../services/api';

const EmployeeLogin = () => {
    const navigate = useNavigate();
    const [employees, setEmployees] = useState([]);
    const [selectedUserId, setSelectedUserId] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEmployees = async () => {
            try {
                const res = await getEmployees();
                setEmployees(res.data);
                if (res.data.length > 0) setSelectedUserId(res.data[0].user_id);
            } catch (err) {
                console.error("Failed to fetch employees", err);
            } finally {
                setLoading(false);
            }
        };
        fetchEmployees();
    }, []);

    const handleLogin = (e) => {
        e.preventDefault();
        const emp = employees.find(u => u.user_id === selectedUserId);
        if (emp) {
            localStorage.setItem('mock_user_id', emp.user_id);
            localStorage.setItem('mock_user_email', emp.user_name.toLowerCase().replace(' ', '.') + '@organization.gov');
            localStorage.setItem('mock_user_name', emp.user_name);
            localStorage.setItem('mock_user_dept', emp.department);
            localStorage.setItem('mock_user_clearance', emp.clearance_level);
            navigate('/portal');
        }
    };

    return (
        <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
            <div className="max-w-md w-full relative">
                
                {/* Simulated Org Logo / Branding */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-800 border-2 border-gray-700 rounded-full shadow-lg mb-4 text-gray-500 overflow-hidden">
                        {/* Placeholder for real org logo */}
                        <div className="text-center w-full bg-gradient-to-tr from-gray-700 to-gray-600 py-6">
                            <span className="font-bold text-gray-300 uppercase tracking-widest text-xl">ORG</span>
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Internal Employee Portal</h2>
                    <p className="text-slate-400 text-sm">Sign in to access corporate resources and intranet panels.</p>
                </div>

                <div className="bg-[#1e293b] border border-[#334155] rounded-xl shadow-xl overflow-hidden relative z-10">
                    <div className="p-8">
                        <form className="space-y-6" onSubmit={handleLogin}>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Select Employee Identity</label>
                                {loading ? (
                                    <div className="text-slate-500 text-sm py-3 text-center">Loading roster...</div>
                                ) : (
                                    <div className="space-y-3">
                                        <select 
                                            value={selectedUserId}
                                            onChange={(e) => setSelectedUserId(e.target.value)}
                                            className="w-full bg-[#0f172a] border border-[#334155] rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                                        >
                                            {employees.map(emp => (
                                                <option key={emp.user_id} value={emp.user_id}>
                                                    {emp.user_name} ({emp.department})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Password (Any for Simulation)</label>
                                <input 
                                    type="password" 
                                    placeholder="••••••••"
                                    defaultValue="password123"
                                    className="w-full bg-[#0f172a] border border-[#334155] rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                                    required
                                />
                            </div>

                            <button 
                                type="submit"
                                className="block w-full text-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200"
                            >
                                Sign In
                            </button>
                        </form>
                    </div>

                    {/* Restricted Access Disclaimer */}
                    <div className="bg-[#0f172a]/50 p-4 border-t border-[#334155] text-center">
                        <p className="text-xs text-slate-500 leading-relaxed uppercase tracking-widest font-semibold flex flex-col items-center justify-center gap-1">
                            <Shield size={14} className="text-yellow-600 mb-1" />
                            Authorized Personnel Only
                        </p>
                        <p className="text-[10px] text-slate-600 mt-2 max-w-xs mx-auto">
                            This system is the property of the Organization. Unauthorized access is strictly prohibited and subject to legal prosecution. All activities are continually monitored by the INDRA Protected Infrastructure.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EmployeeLogin;
