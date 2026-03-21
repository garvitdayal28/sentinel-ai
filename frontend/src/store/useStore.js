/**
 * INDRA — Zustand Global Store
 * Manages alerts, active user, auth role, and UI state.
 * Seeds demo data for hackathon demo.
 */

import { create } from 'zustand';
import { getAlerts, getUsers, getUserProfile, healthCheck } from '../services/api';

// Demo alerts for when backend has no Firestore alerts yet
const DEMO_ALERTS = [
  {
    alert_id: 'ALT-001',
    user_id: 'EMP001',
    user_name: 'Dr. Rajesh Kumar',
    department: 'Research',
    timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
    severity: 'CRITICAL',
    risk_score: 0.94,
    threat_persona: 'MALICIOUS',
    mitre_techniques: ['T1005', 'T1078.002'],
    evidence: ['bulk_download', 'off_hours_access'],
    status: 'OPEN',
    analyst_id: null,
    resolution_note: null,
  },
  {
    alert_id: 'ALT-002',
    user_id: 'EMP003',
    user_name: 'Vikram Singh',
    department: 'IT',
    timestamp: new Date(Date.now() - 5 * 3600000).toISOString(),
    severity: 'CRITICAL',
    risk_score: 0.88,
    threat_persona: 'COMPROMISED',
    mitre_techniques: ['T1078'],
    evidence: ['impossible_travel'],
    status: 'OPEN',
    analyst_id: null,
    resolution_note: null,
  },
  {
    alert_id: 'ALT-003',
    user_id: 'EMP002',
    user_name: 'Priya Sharma',
    department: 'HR',
    timestamp: new Date(Date.now() - 8 * 3600000).toISOString(),
    severity: 'CRITICAL',
    risk_score: 0.85,
    threat_persona: 'COMPROMISED',
    mitre_techniques: ['T1078'],
    evidence: ['clearance_mismatch'],
    status: 'ACKNOWLEDGED',
    analyst_id: 'analyst-01',
    resolution_note: null,
  },
  {
    alert_id: 'ALT-004',
    user_id: 'EMP005',
    user_name: 'Suresh Nair',
    department: 'Admin',
    timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
    severity: 'MEDIUM',
    risk_score: 0.62,
    threat_persona: 'NEGLIGENT',
    mitre_techniques: ['T1078'],
    evidence: ['clearance_mismatch'],
    status: 'OPEN',
    analyst_id: null,
    resolution_note: null,
  },
  {
    alert_id: 'ALT-005',
    user_id: 'EMP008',
    user_name: 'Deepa Iyer',
    department: 'Research',
    timestamp: new Date(Date.now() - 36 * 3600000).toISOString(),
    severity: 'LOW',
    risk_score: 0.35,
    threat_persona: 'NEGLIGENT',
    mitre_techniques: [],
    evidence: ['off_hours_access'],
    status: 'DISMISSED',
    analyst_id: 'analyst-01',
    resolution_note: 'Normal after-hours research activity.',
  },
  {
    alert_id: 'ALT-006',
    user_id: 'EMP001',
    user_name: 'Dr. Rajesh Kumar',
    department: 'Research',
    timestamp: new Date(Date.now() - 48 * 3600000).toISOString(),
    severity: 'CRITICAL',
    risk_score: 0.91,
    threat_persona: 'MALICIOUS',
    mitre_techniques: ['T1005', 'T1039'],
    evidence: ['bulk_download', 'off_hours_access', 'resignation'],
    status: 'CONFIRMED',
    analyst_id: 'analyst-02',
    resolution_note: 'Confirmed data exfiltration attempt. Employee on resignation notice.',
  },
];

// Demo users for hackathon
const DEMO_USERS = [
  { user_id: 'EMP001', name: 'Dr. Rajesh Kumar', department: 'Research', clearance_level: 3, risk_score: 0.94, resignation_notice: true, alert_count: 2 },
  { user_id: 'EMP002', name: 'Priya Sharma', department: 'HR', clearance_level: 1, risk_score: 0.85, resignation_notice: false, alert_count: 1 },
  { user_id: 'EMP003', name: 'Vikram Singh', department: 'IT', clearance_level: 2, risk_score: 0.88, resignation_notice: false, alert_count: 1 },
  { user_id: 'EMP004', name: 'Anita Desai', department: 'Finance', clearance_level: 1, risk_score: 0.12, resignation_notice: false, alert_count: 0 },
  { user_id: 'EMP005', name: 'Suresh Nair', department: 'Admin', clearance_level: 1, risk_score: 0.62, resignation_notice: false, alert_count: 1 },
  { user_id: 'EMP006', name: 'Kavitha Menon', department: 'Security', clearance_level: 2, risk_score: 0.08, resignation_notice: false, alert_count: 0 },
  { user_id: 'EMP007', name: 'Arjun Patel', department: 'IT', clearance_level: 2, risk_score: 0.15, resignation_notice: false, alert_count: 0 },
  { user_id: 'EMP008', name: 'Deepa Iyer', department: 'Research', clearance_level: 2, risk_score: 0.35, resignation_notice: false, alert_count: 1 },
];

const useStore = create((set, get) => ({
  // ——— Auth State ————————————————————————————————————————————
  user: null,
  authRole: null, // 'admin' | 'analyst' | 'readonly'
  isAuthenticated: false,

  setUser: (user, role) =>
    set({ user, authRole: role, isAuthenticated: !!user }),

  logout: () => {
    set({ user: null, authRole: null, isAuthenticated: false });
    window.location.href = '/login';
  },

  // ——— Alerts State ———————————————————————————————————————————
  alerts: [],
  alertsLoading: false,
  alertsFilter: {
    severity: null,
    status: null,
    department: null,
  },

  setAlerts: (alerts) => set({ alerts }),
  addAlert: (alert) =>
    set((state) => ({ alerts: [alert, ...state.alerts] })),
  setAlertsLoading: (loading) => set({ alertsLoading: loading }),
  setAlertsFilter: (filter) =>
    set((state) => ({
      alertsFilter: { ...state.alertsFilter, ...filter },
    })),

  // Fetch alerts from API or fallback to demo data
  fetchAlerts: async () => {
    set({ alertsLoading: true });
    try {
      const res = await getAlerts();
      const apiAlerts = res.data?.alerts || [];
      if (apiAlerts.length > 0) {
        set({ alerts: apiAlerts, alertsLoading: false });
      } else {
        // Fallback to demo data if Firestore is empty
        set({ alerts: DEMO_ALERTS, alertsLoading: false });
      }
    } catch (err) {
      console.warn('[Store] API unavailable, using demo alerts:', err.message);
      set({ alerts: DEMO_ALERTS, alertsLoading: false });
    }
  },

  // ——— Users State ————————————————————————————————————————————
  users: [],
  usersLoading: false,

  setUsers: (users) => set({ users }),

  fetchUsers: async () => {
    set({ usersLoading: true });
    try {
      const res = await getUsers();
      const apiUsers = res.data?.users || [];
      if (apiUsers.length > 0) {
        set({ users: apiUsers, usersLoading: false });
      } else {
        set({ users: DEMO_USERS, usersLoading: false });
      }
    } catch (err) {
      console.warn('[Store] API unavailable, using demo users:', err.message);
      set({ users: DEMO_USERS, usersLoading: false });
    }
  },

  // ——— Active User (Investigation) ———————————————————————————
  activeUserId: null,
  activeUserProfile: null,

  setActiveUser: (userId, profile) =>
    set({ activeUserId: userId, activeUserProfile: profile }),
  clearActiveUser: () =>
    set({ activeUserId: null, activeUserProfile: null }),

  // ——— Dashboard Stats ———————————————————————————————————————
  dashboardStats: {
    totalEvents: 0,
    openAlerts: 0,
    criticalAlerts: 0,
    usersMonitored: 0,
    modelLoaded: false,
    backendConnected: false,
  },

  fetchDashboardStats: async () => {
    try {
      const res = await healthCheck();
      const health = res.data || {};
      const alerts = get().alerts;
      set({
        dashboardStats: {
          totalEvents: alerts.length * 150 + Math.floor(Math.random() * 500),
          openAlerts: alerts.filter(a => a.status === 'OPEN').length,
          criticalAlerts: alerts.filter(a => a.severity === 'CRITICAL').length,
          usersMonitored: 8,
          modelLoaded: health.model_loaded || false,
          backendConnected: true,
        },
      });
    } catch (err) {
      const alerts = get().alerts;
      set({
        dashboardStats: {
          totalEvents: 2465,
          openAlerts: alerts.filter(a => a.status === 'OPEN').length || 3,
          criticalAlerts: alerts.filter(a => a.severity === 'CRITICAL').length || 3,
          usersMonitored: 8,
          modelLoaded: false,
          backendConnected: false,
        },
      });
    }
  },

  // ——— UI State ———————————————————————————————————————————————
  sidebarCollapsed: false,
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));

export default useStore;
