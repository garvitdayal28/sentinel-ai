/**
 * SENTINEL-AI — ProtectedRoute
 * Wraps pages requiring authentication. Checks Firebase Auth + role.
 */

import { Navigate } from 'react-router-dom';
import useStore from '../../store/useStore';

export default function ProtectedRoute({ children, requiredRole = null }) {
  const isAuthenticated = useStore((s) => s.isAuthenticated);
  const authRole = useStore((s) => s.authRole);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && authRole !== requiredRole) {
    return <Navigate to="/overview" replace />;
  }

  return children;
}
