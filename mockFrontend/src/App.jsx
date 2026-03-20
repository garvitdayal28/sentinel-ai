import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import EmployeeLogin from './pages/EmployeeLogin';
import OrgPortal from './pages/OrgPortal';
import AdminPanel from './pages/AdminPanel';

function App() {
  return (
    <Router>
      <Routes>
        {/* Public facing employee login */}
        <Route path="/" element={<EmployeeLogin />} />
        
        {/* Fake internal portal */}
        <Route path="/portal" element={<OrgPortal />} />
        
        {/* Hidden Demo Admin Panel - In a real app this would be highly protected */}
        <Route path="/sentinel-admin" element={<AdminPanel />} />
      </Routes>
    </Router>
  );
}

export default App;
