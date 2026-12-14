import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setToken, clearToken, getToken, loadToken } from '../lib/api';
import { User, UserRole } from '../lib/types';
import { clearAllCache } from '../lib/cache';
import { rememberPeople, clearPeople } from '../lib/people';

interface BackendUser {
  id: string; name: string; email: string; role: string; phone?: string;
  assigned_classes?: unknown[]; signature_url?: string; created_at: string;
}
interface AuthResponse { token: string; user: BackendUser }

function mapUser(u: BackendUser): User {
  return {
    $id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone || '',
    assignedClasses: JSON.stringify(u.assigned_classes || []),
    signatureUrl: u.signature_url || '', createdAt: u.created_at,
  };
}
const remember = (list: BackendUser[]) =>
  rememberPeople(list.map((u) => ({ id: u.id, name: u.name, role: u.role, signature: u.signature_url })));

export interface RegisterExtras {
  schoolName?: string; schoolLogo?: string; schoolAddress?: string; schoolMotto?: string;
  signatureDataUrl?: string; plan?: string; paymentReference?: string; studentCount?: number;
}
export interface CodeResponse { message: string; devMode?: boolean; cooldownSeconds: number }

export const authService = {
  async login(email: string, password: string): Promise<User> {
    const d = await api.post<AuthResponse>('/auth/login', { email: email.trim(), password }, { skipAuth: true });
    await setToken(d.token);
    await remember([d.user]);
    return mapUser(d.user);
  },

  async register(email: string, password: string, name: string, role: UserRole, authCode: string, phone?: string, extras: RegisterExtras = {}): Promise<User> {
    const d = await api.post<AuthResponse>('/auth/register', { name, email, password, role, authCode, phone, ...extras }, { skipAuth: true });
    await setToken(d.token);
    await remember([d.user]);
    return mapUser(d.user);
  },

  requestAdminSignupCode: (email: string) => api.post<CodeResponse>('/admin-signup/request-code', { email }, { skipAuth: true }),
  verifyAdminSignupCode: (email: string, code: string) => api.post<{ verified: boolean }>('/admin-signup/verify-code', { email, code }, { skipAuth: true }),
  requestPasswordResetCode: (email: string) => api.post<CodeResponse>('/password-reset/request-code', { email }, { skipAuth: true }),
  resetPassword: (email: string, code: string, newPassword: string) =>
    api.post<{ message: string }>('/password-reset/reset', { email, code, newPassword }, { skipAuth: true }),

  /** Restores the session from the stored token (call on app start). */
  async getCurrentUser(): Promise<User | null> {
    if (!getToken()) await loadToken();
    if (!getToken()) return null;
    try {
      const d = await api.get<{ user: BackendUser }>('/auth/me');
      await remember([d.user]);
      return mapUser(d.user);
    } catch (e: any) {
      // Only drop the session when the server rejected the token; keep it on network errors.
      if (e?.status === 401 || e?.status === 403) { await clearToken(); return null; }
      throw e;
    }
  },

  async logout() {
    await clearToken();
    await clearAllCache();
    await clearPeople();
    await AsyncStorage.removeItem('rgs_students_backup').catch(() => {});
  },

  // ── Admin: auth codes ───────────────────────────────────────────────────
  generateAuthCode: (role: UserRole) => api.post('/auth-codes', { role }),
  async getAuthCodes() {
    const rows = await api.get<any[]>('/auth-codes');
    return rows.map((c) => ({
      $id: c.id as string, code: c.code as string, role: c.role as string,
      useCount: (c.use_count ?? 0) as number, usedBy: c.used_by as string | undefined,
      lastUsedAt: c.last_used_at as string | undefined, expiresAt: c.expires_at as string,
      createdAt: c.created_at as string, createdBy: c.created_by as string,
    }));
  },
  deleteAuthCode: (id: string) => api.del(`/auth-codes/${id}`),

  // ── Users ───────────────────────────────────────────────────────────────
  async getAllUsers(): Promise<User[]> {
    const rows = await api.get<BackendUser[]>('/users');
    await remember(rows);
    return rows.map(mapUser);
  },
  /** Admin + teacher names/signatures for this school. Unlike getAllUsers (admin-only) every role can call this, so teachers and parents can print the principal's signature too. */
  async getSignatories(): Promise<void> {
    const rows = await api.get<BackendUser[]>('/school/signatories');
    await remember(rows);
  },
  deleteUser: (id: string) => api.del(`/users/${id}`),
  async updateUser(id: string, data: { name?: string; phone?: string; signatureDataUrl?: string }): Promise<User> {
    const body: Record<string, unknown> = {};
    if (data.name) body.name = data.name;
    if (data.phone !== undefined) body.phone = data.phone;
    if (data.signatureDataUrl) body.signatureDataUrl = data.signatureDataUrl;
    const u = await api.patch<BackendUser>(`/users/${id}`, body);
    await remember([u]);
    return mapUser(u);
  },
};

export type AuthCodeRow = Awaited<ReturnType<typeof authService.getAuthCodes>>[number];
