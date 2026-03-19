/**
 * SENTINEL-AI — Zustand Global Store
 * Manages alerts, active user, auth role, and UI state.
 */

import { create } from 'zustand';

const useStore = create((set, get) => ({
  // ─── Auth State ─────────────────────────────────────────────────────
  user: null,
  authRole: null, // 'admin' | 'analyst' | 'readonly'
  isAuthenticated: false,

  setUser: (user, role) =>
    set({ user, authRole: role, isAuthenticated: !!user }),

  logout: () =>
    set({ user: null, authRole: null, isAuthenticated: false }),

  // ─── Alerts State ───────────────────────────────────────────────────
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

  // ─── Active User (Investigation) ───────────────────────────────────
  activeUserId: null,
  activeUserProfile: null,

  setActiveUser: (userId, profile) =>
    set({ activeUserId: userId, activeUserProfile: profile }),
  clearActiveUser: () =>
    set({ activeUserId: null, activeUserProfile: null }),

  // ─── UI State ───────────────────────────────────────────────────────
  sidebarCollapsed: false,
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));

export default useStore;
