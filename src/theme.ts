import { UserRole } from './lib/types';

export const colors = {
  bg: '#f5f5f5',
  card: '#ffffff',
  fg: '#121212',
  muted: '#737373',
  border: '#e5e5e5',
  primary: '#121212',
  primaryFg: '#fafafa',
  danger: '#dc2626',
  success: '#059669',
  warn: '#d97706',
  green: '#14532d',   // report-card accent used in the result form
  greenSoft: '#f0fdf4',
};

/** Same per-role header colours as the web DashboardLayout gradients. */
export const roleColor: Record<UserRole, string> = {
  admin: '#0f172a',
  teacher: '#1e3a8a',
  parent: '#064e3b',
  central_admin: '#3b0764',
};

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin / School Owner',
  teacher: 'Teacher',
  parent: 'Parent',
  central_admin: 'Central Admin',
};

export const radius = 10;
