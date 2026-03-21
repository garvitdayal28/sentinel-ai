import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  FileText, 
  Settings, 
  Bell, 
  LogOut, 
  Search,
  CheckCircle2,
  Clock,
  Briefcase,
  Database,
  Globe,
  HardDrive,
  User as UserIcon,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { sendManualEvent } from '../services/api';

const OrgPortal = () => {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState('');
  const [userDept, setUserDept] = useState('');
  const [userClearance, setUserClearance] = useState(1);
  const [lastAction, setLastAction] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const storedName = localStorage.getItem('mock_user_name');
    const storedId = localStorage.getItem('mock_user_id');
    const storedDept = localStorage.getItem('mock_user_dept');
    const storedClearance = localStorage.getItem('mock_user_clearance');

    if (!storedId) {
      navigate('/');
      return;
    }

    setUserName(storedName);
    setUserId(storedId);
    setUserDept(storedDept);
    setUserClearance(parseInt(storedClearance));
  }, [navigate]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const performAction = async (type, resource, volume = 500, clearance = null, geo = "Mumbai, India", ip = "10.0.0.1") => {
    setIsProcessing(true);
    try {
      const eventData = {
        user_id: userId,
        event_type: type,
        resource_id: resource,
        data_volume: volume,
        resource_clearance: clearance || userClearance,
        geolocation: geo,
        ip_address: ip,
        hour_of_day: new Date().getHours()
      };
      
      await sendManualEvent(eventData);
      setLastAction({ type, resource, time: new Date().toLocaleTimeString(), success: true });
    } catch (err) {
      setLastAction({ type, resource, time: new Date().toLocaleTimeString(), success: false });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-800">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col pt-8">
        <div className="px-6 mb-12 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg text-white">
            <Briefcase size={24} />
          </div>
          <span className="text-xl font-bold text-white tracking-tight">OrgPortal</span>
        </div>

        <nav className="flex-1 space-y-2 px-4">
          <NavItem icon={<BarChart3 size={20} />} label="Dashboard" active />
          <NavItem icon={<FileText size={20} />} label="File Explorer" />
          <NavItem icon={<Database size={20} />} label="Databases" />
          <NavItem icon={<Globe size={20} />} label="Network" />
          <NavItem icon={<ShieldCheck size={20} />} label="Security" />
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-6 p-2 bg-slate-800/50 rounded-lg">
            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
              {userName.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{userName}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">{userDept}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 text-slate-400 hover:text-red-400 p-2 w-full transition-colors"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 sticky top-0 z-10">
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold border border-blue-100">
                <ShieldCheck size={14} />
                Clearance Level {userClearance}
             </div>
             {isProcessing && <div className="text-xs text-blue-500 animate-pulse font-medium">Uplinking to INDRA...</div>}
          </div>
          
          <div className="flex items-center gap-6">
            {lastAction && (
                <div className={`text-xs px-3 py-1.5 rounded-md flex items-center gap-2 ${lastAction.success ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                    {lastAction.success ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                    Sent: {lastAction.type} ({lastAction.resource}) at {lastAction.time}
                </div>
            )}
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-slate-600">Secure Session</span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </header>

        <div className="p-10 space-y-8">
          <div className="flex justify-between items-end">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2">Internal Dashboard</h1>
              <p className="text-slate-500">Perform actions as <span className="text-slate-900 font-semibold">{userName}</span> to test INDRA detection.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* File Access Section */}
            <ActionCard 
              title="File Explorer" 
              icon={<HardDrive className="text-blue-500" size={24} />}
              description="Access internal documents and project files."
            >
              <div className="space-y-2 mt-4">
                <ActionButton 
                  label="View Project Roadmap" 
                  onClick={() => performAction('file_access', 'PROJECT_ROADMAP_2024.pdf')}
                />
                <ActionButton 
                  label="Download Budget Sheets" 
                  onClick={() => performAction('file_access', 'FINANCE_Q1_DRAFT.xlsx', 1500000)}
                />
                <ActionButton 
                  label="Access Classified Specs (Lvl 3)" 
                  variant="danger"
                  onClick={() => performAction('file_access', 'SATELLITE_WAVE_SPECS.enc', 500000, 3)}
                  badge="Restricted"
                />
              </div>
            </ActionCard>

            {/* Database Access Section */}
            <ActionCard 
              title="Database Management" 
              icon={<Database className="text-purple-500" size={24} />}
              description="Query organizational databases and repositories."
            >
              <div className="space-y-2 mt-4">
                <ActionButton 
                  label="Query Public Roster" 
                  onClick={() => performAction('db_query', 'EMP_PUBLIC_DB')}
                />
                <ActionButton 
                  label="Fetch Technical Logs" 
                  onClick={() => performAction('db_query', 'SERVER_SYSLOG_MAIN', 2500000)}
                />
                <ActionButton 
                  label="Query Intel Repository (Lvl 3)" 
                  variant="danger"
                  onClick={() => performAction('db_query', 'GLOBAL_THREAT_INTEL_DB', 8000000, 3)}
                  badge="Sensitive"
                />
              </div>
            </ActionCard>

            {/* Network / External Section */}
            <ActionCard 
              title="Remote Connectivity" 
              icon={<Globe className="text-emerald-500" size={24} />}
              description="Simulate network activity and remote logins."
            >
              <div className="space-y-2 mt-4">
                <ActionButton 
                  label="Ping VPN Gateway" 
                  onClick={() => performAction('network', 'VPN_GATEWAY_HQ')}
                />
                <ActionButton 
                  label="Simulate Login from Moscow" 
                  variant="danger"
                  onClick={() => performAction('login', 'EXTERNAL_PORTAL_LOG', 1200, 1, 'Moscow, Russia', '185.151.242.10')}
                  badge="Anomalous Geo"
                />
                <ActionButton 
                  label="Bulk Exfiltrate Data" 
                  variant="danger"
                  onClick={() => performAction('network', 'EXTERNAL_STORAGE_S3', 500000000)}
                  badge="High Vol"
                />
              </div>
            </ActionCard>
          </div>

          <div className="bg-slate-900 rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden">
             <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                <div className="max-w-xl">
                   <h2 className="text-2xl font-bold mb-3 flex items-center gap-2">
                      <ShieldCheck className="text-blue-400" />
                      INDRA Protected Mode Active
                   </h2>
                   <p className="text-slate-400 text-sm leading-relaxed">
                      Every action you take in this portal is being streamed in real-time to the INDRA backend. 
                      Try performing actions that deviate from your profile to see if the AI detects you.
                   </p>
                </div>
                <div className="flex gap-4">
                    <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center">
                        <div className="text-2xl font-bold text-blue-400">P0-Ready</div>
                        <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-1">Status</div>
                    </div>
                    <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center">
                        <div className="text-2xl font-bold text-emerald-400">Live</div>
                        <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-1">Uplink</div>
                    </div>
                </div>
             </div>
             {/* Decorative background element */}
             <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
          </div>
        </div>
      </main>
    </div>
  );
};

const NavItem = ({ icon, label, active = false }) => (
  <button className={`w-full flex items-center gap-4 px-4 py-3 rounded-lg font-medium transition-colors ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-slate-800 hover:text-white'}`}>
    {icon}
    {label}
  </button>
);

const ActionCard = ({ title, icon, description, children }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col hover:shadow-md transition-shadow">
    <div className="p-3 bg-slate-50 rounded-xl w-fit mb-4">
      {icon}
    </div>
    <h3 className="font-bold text-lg text-slate-900">{title}</h3>
    <p className="text-xs text-slate-500 mt-1 mb-6">{description}</p>
    <div className="flex-1">
      {children}
    </div>
  </div>
);

const ActionButton = ({ label, onClick, variant = 'default', badge = null }) => {
  const baseStyles = "w-full text-left p-3.5 rounded-xl border font-semibold text-sm transition-all flex justify-between items-center group";
  const variants = {
    default: "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300",
    danger: "bg-red-50/30 border-red-100 text-red-700 hover:bg-red-50 hover:border-red-200"
  };

  return (
    <button onClick={onClick} className={`${baseStyles} ${variants[variant]}`}>
      <span>{label}</span>
      <div className="flex items-center gap-2">
        {badge && <span className={`text-[9px] uppercase tracking-tighter px-2 py-0.5 rounded-full font-bold ${variant === 'danger' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'}`}>{badge}</span>}
        <div className={`w-1.5 h-1.5 rounded-full transition-transform group-hover:scale-150 ${variant === 'danger' ? 'bg-red-400' : 'bg-slate-300'}`}></div>
      </div>
    </button>
  );
};

export default OrgPortal;
