import { api } from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },

  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },

  async adminLogin(payload) {
    const { data } = await api.post('/auth/admin/login', payload);
    return data;
  },

  async superAdminLogin(payload) {
    const { data } = await api.post('/auth/super-admin/login', payload);
    return data;
  },

  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },

  async me() {
    const { data } = await api.get('/auth/me');
    return data;
  },

  async refresh() {
    const { data } = await api.post('/auth/refresh');
    return data;
  },

  async forgotPassword(email) {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },

  async resetPassword({ token, password }) {
    const { data } = await api.post('/auth/reset-password', { token, password });
    return data;
  },

  async verifyEmail(token) {
    const { data } = await api.post('/auth/verify-email', { token });
    return data;
  },

  async resendVerification() {
    const { data } = await api.post('/auth/resend-verification');
    return data;
  },

  async updateProfile(payload) {
    const { data } = await api.patch('/auth/profile', payload);
    return data;
  },

  async changePassword(payload) {
    const { data } = await api.patch('/auth/change-password', payload);
    return data;
  },

  async health() {
    const { data } = await api.get('/health');
    return data;
  },
};
