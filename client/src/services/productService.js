import { api } from './api';

export const productService = {
  async listManaged(params = {}) {
    const { data } = await api.get('/products/manage', { params });
    return data;
  },
  async getManagedById(id) {
    const { data } = await api.get(`/products/manage/${id}`);
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/products', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.patch(`/products/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/products/${id}`);
    return data;
  },
  async submitForApproval(id) {
    const { data } = await api.post(`/products/${id}/submit`);
    return data;
  },
  async approve(id) {
    const { data } = await api.post(`/products/${id}/approve`);
    return data;
  },
  async reject(id, reason) {
    const { data } = await api.post(`/products/${id}/reject`, { reason });
    return data;
  },
  async togglePublish(id, publish) {
    const { data } = await api.patch(`/products/${id}/publish`, { publish });
    return data;
  },
  async toggleFeatured(id, isFeatured) {
    const { data } = await api.patch(`/products/${id}/featured`, { isFeatured });
    return data;
  },
  async importUrl(url) {
    const { data } = await api.post('/products/import-url', { url });
    return data;
  },
};
