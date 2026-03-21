// A sleek marketing landing page introducing INDRA and directing to Register/Login.
import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Zap, Activity, ChevronRight } from 'lucide-react';

const Landing = () => {
    return (
        <div className="min-h-screen bg-[#0f172a] text-slate-300 font-sans">
            <header className="container mx-auto px-6 py-8 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <Shield className="text-indigo-500" size={32} />
                    <span className="text-2xl font-bold text-white tracking-wider">INDRA</span>
                </div>
                <div className="flex gap-4 items-center">
                    <Link to="/login" className="text-sm font-medium hover:text-white transition">Sign In</Link>
                    <Link to="/register" className="text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-lg transition">Get Started</Link>
                </div>
            </header>
            
            <main className="container mx-auto px-6 py-20 text-center">
                <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-8">
                    Intelligent Network Defense <br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
                        & Risk Analysis
                    </span>
                </h1>
                <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-12">
                    Predictive anomaly detection and automated SOC playbook generation mapped directly to the MITRE ATT&CK® framework.
                </p>
                <div className="flex justify-center gap-6">
                    <Link to="/register" className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 rounded-xl font-bold text-lg transition shadow-lg shadow-indigo-500/30">
                        Deploy INDRA <ChevronRight size={20} />
                    </Link>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-32 text-left">
                    <div className="bg-[#1e293b] p-8 rounded-2xl border border-slate-800">
                        <Activity className="text-cyan-400 mb-4" size={32} />
                        <h3 className="text-xl font-bold text-white mb-2">Real-Time Insight</h3>
                        <p className="text-slate-400 text-sm">Streaming ingestion engine evaluates thousands of events per second with sub-100ms latency.</p>
                    </div>
                    <div className="bg-[#1e293b] p-8 rounded-2xl border border-slate-800">
                        <Shield className="text-indigo-400 mb-4" size={32} />
                        <h3 className="text-xl font-bold text-white mb-2">MITRE ATT&CK Mapped</h3>
                        <p className="text-slate-400 text-sm">Behaviors are automatically mapped to adversary tactics and techniques for immediate context.</p>
                    </div>
                    <div className="bg-[#1e293b] p-8 rounded-2xl border border-slate-800">
                        <Zap className="text-yellow-400 mb-4" size={32} />
                        <h3 className="text-xl font-bold text-white mb-2">Automated Playbooks</h3>
                        <p className="text-slate-400 text-sm">Generate SOC responses instantly based on contextual analysis of the anomaly's root cause.</p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Landing;
