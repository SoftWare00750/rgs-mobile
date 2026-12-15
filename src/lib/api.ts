/**
 * Thin fetch wrapper (port of web lib/api.ts). JWT lives in expo-secure-store
 * (Keychain / Keystore) instead of localStorage, with an in-memory mirror so
 * request headers can be built synchronously.
 */
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../config';
import { APP_PLATFORM, APP_VERSION } from './appInfo';

const TOKEN_KEY = 'rgs_auth_token';
let memToken: string | null = null;

export async function loadToken(): Promise<string | null> {
  try { memToken = await SecureStore.getItemAsync(TOKEN_KEY); } catch { memToken = null; }
  return memToken;
}
export const getToken = () => memToken;
export async function setToken(t: string) {
  memToken = t;
  try { await SecureStore.setItemAsync(TOKEN_KEY, t); } catch { /* keep in memory */ }
}
export async function clearToken() {
  memToken = null;
  try { await SecureStore.deleteItemAsync(TOKEN_KEY); } catch { /* ignore */ }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
interface Opts { skipAuth?: boolean }

// Fired when the server says the token is no longer valid (401) so the app can sign out.
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

async function request<T>(method: Method, path: string, body?: unknown, opts: Opts = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-App-Version': APP_VERSION, 'X-App-Platform': APP_PLATFORM };
  if (!opts.skipAuth && memToken) headers.Authorization = `Bearer ${memToken}`;

  const url = `${API_URL}${path}`;
  const controller = new AbortController();
  // Render free-tier backends can cold-start slowly, so allow a generous timeout.
  const timer = setTimeout(() => controller.abort(), 30000);
  let res: Response;
  try {
    res = await fetch(url, {
      method, headers, signal: controller.signal,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      throw new ApiError('The server took too long to respond. Please try again in a moment.', 0);
    }
    throw new ApiError('Could not reach the server. Check your internet connection and try again.', 0);
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  if (text.trim().startsWith('<')) {
    throw new ApiError(`The server returned an unexpected page (status ${res.status}). Check the API URL.`, res.status);
  }
  let data: any = null;
  if (text) {
    try { data = JSON.parse(text); }
    catch { throw new ApiError(`Unexpected server response (status ${res.status}).`, res.status); }
  }
  if (!res.ok) {
    if (res.status === 401 && !opts.skipAuth && onUnauthorized) onUnauthorized();
    throw new ApiError((data && (data.message || data.error)) || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export const api = {
  get: <T>(p: string, o?: Opts) => request<T>('GET', p, undefined, o),
  post: <T>(p: string, b?: unknown, o?: Opts) => request<T>('POST', p, b, o),
  patch: <T>(p: string, b?: unknown, o?: Opts) => request<T>('PATCH', p, b, o),
  put: <T>(p: string, b?: unknown, o?: Opts) => request<T>('PUT', p, b, o),
  del: <T = void>(p: string, o?: Opts) => request<T>('DELETE', p, undefined, o),
};
export default api;
