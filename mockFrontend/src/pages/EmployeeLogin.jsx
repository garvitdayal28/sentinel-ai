import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, ShieldCheck, Mail, Lock } from 'lucide-react';

const EmployeeLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    // Simulating a fake login to the internal portal
    if (email && password) {
      localStorage.setItem('mock_user_email', email);
      navigate('/portal');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 font-sans text-slate-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 space-y-8">
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 bg-blue-600/20 rounded-xl flex items-center justify-center mb-4">
            <ShieldCheck className="text-blue-500" size={32} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Corporate Portal</h1>
          <p className="text-slate-400">Secure Employee Access System</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Work Email</label>
            <div className="relative">
              <span className="absolute left-3 top-3 text-slate-500"><Mail size={18} /></span>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                placeholder="name@organization.gov"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Security Password</label>
            <div className="relative">
              <span className="absolute left-3 top-3 text-slate-500"><Lock size={18} /></span>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
          >
            <LogIn size={20} />
            Access Secure Portal
          </button>
        </form>

        <div className="pt-4 text-center border-t border-slate-800">
          <p className="text-xs text-slate-500 leading-relaxed">
            Authorized Personnel Only. All access and activity on this system is monitored and recorded for security enforcement purposes.
          </p>
        </div>
      </div>
      
      <p className="mt-8 text-slate-600 text-sm">
        Sentinel-AI Protected Infrastructure
      </p>
    </div>
  );
};

export default EmployeeLogin;
