import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Public Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';

// Protected Org Flow
import Onboarding from './pages/Onboarding';
import ProtectedRoute from './components/layout/ProtectedRoute';
import Navbar from './components/layout/Navbar';

// Dashboard Pages
import Overview from './pages/Overview';
import AlertFeed from './pages/AlertFeed';
import AlertDetail from './pages/AlertDetail';
import UserProfile from './pages/UserProfile';
import EntityGraph from './pages/EntityGraph';
import AdminConfig from './pages/AdminConfig';

// A wrapper component for dashboard views that includes Navbar
const DashboardLayout = ({ children }) => (
  <div className="flex h-screen bg-[#0f172a] overflow-hidden text-slate-300 font-sans">
    <Navbar />
    <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#0a0f1c] relative z-0">
      {children}
    </main>
  </div>
);

const App = () => {
  return (
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Routes directly to Onboarding (no navbar) */}
        <Route element={<ProtectedRoute />}>
           <Route path="/onboarding" element={<Onboarding />} />
        </Route>

        {/* Protected Dashboard Routes (with navbar) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardLayout><Overview /></DashboardLayout>} />
          <Route path="/alerts" element={<DashboardLayout><AlertFeed /></DashboardLayout>} />
          <Route path="/alerts/:id" element={<DashboardLayout><AlertDetail /></DashboardLayout>} />
          <Route path="/users/:id" element={<DashboardLayout><UserProfile /></DashboardLayout>} />
          <Route path="/graph" element={<DashboardLayout><EntityGraph /></DashboardLayout>} />
          <Route path="/admin" element={<DashboardLayout><AdminConfig /></DashboardLayout>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  );
};

export default App;
