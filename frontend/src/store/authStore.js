import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../config/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      mfaRequired: false,
      tempToken: null,
      loading: false,
      error: null,

      login: async (email, password, enterprise=false) => {
        set({ loading: true, error: null });
        try {
          const { data } = await (enterprise ? api.post('/auth/enterprise',{}) : api.post('/auth/login', { email, password }));

          if (data.mfaRequired) {
            set({ mfaRequired: true, tempToken: data.tempToken, loading: false });
            return { mfaRequired: true };
          }

          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            loading: false,
          });
          return data;
        } catch (err) {
          set({ error: err.response?.data?.error || 'Login failed', loading: false });
          throw err;
        }
      },

      verifyMFA: async (code) => {
        set({ loading: true, error: null });
        try {
          const { data } = await api.post('/auth/mfa/verify', {
            tempToken: get().tempToken,
            code,
          });

          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            mfaRequired: false,
            tempToken: null,
            loading: false,
          });
          return data;
        } catch (err) {
          set({ error: err.response?.data?.error || 'MFA verification failed', loading: false });
          throw err;
        }
      },

      register: async (userData) => {
        set({ loading: true, error: null });
        try {
          const { data } = await api.post('/auth/register', userData);
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            loading: false,
          });
          return data;
        } catch (err) {
          set({ error: err.response?.data?.error || 'Registration failed', loading: false });
          throw err;
        }
      },

      logout: async () => {
        try {
          await api.post('/auth/logout');
        } catch {
          // Logout even if API call fails
        }
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          mfaRequired: false,
          tempToken: null,
        });
      },

      setTokens: (accessToken, refreshToken) => {
        set({ accessToken, refreshToken });
      },
    }),
    {
      name: 'remoteconnect-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
