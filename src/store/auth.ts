import { create } from 'zustand';
import { User } from '../lib/types';

interface AuthState {
  user: User | null;
  ready: boolean;                 // true once the stored session has been checked
  setUser: (u: User | null) => void;
  setReady: (r: boolean) => void;
}
export const useAuth = create<AuthState>((set) => ({
  user: null, ready: false,
  setUser: (user) => set({ user }),
  setReady: (ready) => set({ ready }),
}));
