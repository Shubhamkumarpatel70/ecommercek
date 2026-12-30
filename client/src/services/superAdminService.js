import { api } from './api';

export const superAdminService = {
  async getOverview() {
    const { data } = await api.get('/super-admin/overview');
    return data;
  },

  // Admins
  async listAdmins(params = {}) {
    const { data } = await api.get('/super-admin/admins', { params });
    return data;
  },
  async getAdminById(id) {
    const { data } = await api.get(`/super-admin/admins/${id}`);
    return data;
  },
  async createAdmin(payload) {
    const { data } = await api.post('/super-admin/admins', payload);
    return data;
  },
  async updateAdmin(id, payload) {
    const { data } = await api.patch(`/super-admin/admins/${id}`, payload);
    return data;
  },
  async updateAdminPermissions(id, permissions) {
    const { data } = await api.patch(`/super-admin/admins/${id}/permissions`, { permissions });
    return data;
  },
  async updateAdminStatus(id, { status, reason = '' }) {
    const { data } = await api.patch(`/super-admin/admins/${id}/status`, { status, reason });
    return data;
  },
  async resetAdminPassword(id, password) {
    const { data } = await api.post(`/super-admin/admins/${id}/reset-password`, { password });
    return data;
  },
  async deleteAdmin(id) {
    const { data } = await api.delete(`/super-admin/admins/${id}`);
    return data;
  },

  // Customers
  async listCustomers(params = {}) {
    const { data } = await api.get('/super-admin/customers', { params });
    return data;
  },
  async getCustomerById(id) {
    const { data } = await api.get(`/super-admin/customers/${id}`);
    return data;
  },
  async updateCustomerStatus(id, { status, reason = '' }) {
    const { data } = await api.patch(`/super-admin/customers/${id}/status`, { status, reason });
    return data;
  },
  async deleteCustomer(id) {
    const { data } = await api.delete(`/super-admin/customers/${id}`);
    return data;
  },

  // Activity Logs
  async listActivityLogs(params = {}) {
    const { data } = await api.get('/super-admin/activity-logs', { params });
    return data;
  },
};
