import { api } from './api';

export const brandService = {
  async list(params = {}) {
    const { data } = await api.get('/brands', { params });
    return data;
  },
  async getBySlug(slug) {
    const { data } = await api.get(`/brands/${slug}`);
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/brands', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.patch(`/brands/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/brands/${id}`);
    return data;
  },
};
