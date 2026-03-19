/**
 * SENTINEL-AI — App Root
 * Router setup + Firebase auth gate
 */

import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/layout/ProtectedRoute';
import Login from './pages/Login';
import Overview from './pages/Overview';
import AlertFeed from './pages/AlertFeed';
import AlertDetail from './pages/AlertDetail';
import UserProfile from './pages/UserProfile';
import EntityGraph from './pages/EntityGraph';
import AdminConfig from './pages/AdminConfig';

export default function App() {
  return (
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<Login />} />

      {/* Protected Routes — wrapped with Navbar layout */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <div className="flex min-h-screen">
              <Navbar />
              <main className="flex-1 ml-64 p-6">
                <Routes>
                  <Route path="/" element={<Navigate to="/overview" replace />} />
                  <Route path="/overview" element={<Overview />} />
                  <Route path="/alerts" element={<AlertFeed />} />
                  <Route path="/alerts/:alertId" element={<AlertDetail />} />
                  <Route path="/user/:userId" element={<UserProfile />} />
                  <Route path="/entity-graph" element={<EntityGraph />} />
                  <Route path="/admin" element={<AdminConfig />} />
                </Routes>
              </main>
            </div>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
