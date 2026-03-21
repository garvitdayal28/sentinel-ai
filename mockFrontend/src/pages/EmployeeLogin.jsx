import React from 'react';
import { Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

const EmployeeLogin = () => {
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
                        <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); alert("Simulated login."); }}>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Employee Email</label>
                                <input 
                                    type="email" 
                                    placeholder="name@organization.com"
                                    className="w-full bg-[#0f172a] border border-[#334155] rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
                                <input 
                                    type="password" 
                                    placeholder="••••••••"
                                    className="w-full bg-[#0f172a] border border-[#334155] rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                                    required
                                />
                            </div>

                            <div className="flex items-center justify-between text-sm">
                                <label className="flex items-center text-slate-400 hover:text-white cursor-pointer transition-colors">
                                    <input type="checkbox" className="mr-2 rounded border-[#334155] bg-[#0f172a] cursor-pointer" />
                                    Remember me
                                </label>
                                <a href="#" className="text-indigo-400 hover:text-indigo-300 transition-colors">Forgot password?</a>
                            </div>

                            <Link 
                                to="/portal"
                                className="block w-full text-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200"
                            >
                                Sign In
                            </Link>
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
