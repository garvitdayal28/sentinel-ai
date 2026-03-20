import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  FileText, 
  Calendar, 
  Settings, 
  Bell, 
  MessageSquare, 
  LogOut, 
  Search,
  CheckCircle2,
  Clock,
  Briefcase
} from 'lucide-react';

const OrgPortal = () => {
  const navigate = useNavigate();
  const user_email = localStorage.getItem('mock_user_email') || 'user@organization.gov';

  const handleLogout = () => {
    localStorage.removeItem('mock_user_email');
    navigate('/');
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
          <NavItem icon={<FileText size={20} />} label="Projects" />
          <NavItem icon={<Calendar size={20} />} label="Leave Management" />
          <NavItem icon={<MessageSquare size={20} />} label="Communication" />
          <NavItem icon={<Bell size={20} />} label="Notifications" />
          <NavItem icon={<Settings size={20} />} label="Settings" />
        </nav>

        <div className="p-4 border-t border-slate-800">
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
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search documents..." 
              className="bg-slate-100 border-none rounded-lg py-2 pl-10 pr-4 w-full text-sm outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium">{user_email}</span>
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold border border-blue-200">
              {user_email.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="p-10 space-y-8">
          <div>
            <h1 className="text-2xl font-bold mb-2">Welcome Back</h1>
            <p className="text-slate-500">Corporate Portal Home Dashboard</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard label="Pending Tasks" value="12" icon={<CheckCircle2 className="text-green-500" />} />
            <StatCard label="Internal Meetings" value="4" icon={<Clock className="text-blue-500" />} />
            <StatCard label="Project Deliverables" value="28" icon={<FileText className="text-orange-500" />} />
            <StatCard label="Notifications" value="2" icon={<Bell className="text-red-500" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h3 className="font-bold text-lg mb-6">Recent Activity</h3>
              <div className="space-y-6">
                <ActivityItem title="Project Report Submitted" time="2h ago" description="Final documentation for Project Sentinel V2" />
                <ActivityItem title="Meeting Scheduled" time="4h ago" description="Weekly security sync-up with DevOps" />
                <ActivityItem title="Database Query Complete" time="1d ago" description="Historical analysis of access records" />
                <ActivityItem title="Document Downloaded" time="2d ago" description="Security guidelines for remote work" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="font-bold text-lg mb-6">Quick Actions</h3>
                <div className="space-y-3">
                    <button className="w-full text-left p-4 rounded-lg bg-blue-50 border border-blue-100 text-blue-700 font-medium hover:bg-blue-100 transition-colors">Apply for Leave</button>
                    <button className="w-full text-left p-4 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-700 font-medium hover:bg-emerald-100 transition-colors">Submit Daily Standup</button>
                    <button className="w-full text-left p-4 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium hover:bg-slate-100 transition-colors">Directory Search</button>
                </div>
            </div>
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

const StatCard = ({ label, value, icon }) => (
  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
    <div className="flex justify-between items-start mb-4">
      <span className="text-slate-500 text-sm font-medium">{label}</span>
      {icon}
    </div>
    <span className="text-3xl font-bold">{value}</span>
  </div>
);

const ActivityItem = ({ title, time, description }) => (
    <div className="flex gap-4">
        <div className="w-1.5 h-full min-h-[40px] bg-slate-100 rounded-full relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1/2 bg-blue-500"></div>
        </div>
        <div className="flex-1">
            <div className="flex justify-between items-center mb-1">
                <h4 className="font-bold text-slate-800 text-sm">{title}</h4>
                <span className="text-xs text-slate-400">{time}</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
        </div>
    </div>
);

export default OrgPortal;
