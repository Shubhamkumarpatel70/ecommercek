import { api } from './api';

export const categoryService = {
  async list(params = {}) {
    const { data } = await api.get('/categories', { params });
    return data;
  },
  async getBySlug(slug) {
    const { data } = await api.get(`/categories/${slug}`);
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/categories', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.patch(`/categories/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/categories/${id}`);
    return data;
  },
};
