import { api } from './api';

export const contactService = {
  async submit(payload) {
    const { data } = await api.post('/contact', payload);
    return data;
  },

  async list(params = {}) {
    const { data } = await api.get('/contact', { params });
    return data;
  },

  async update(id, payload) {
    const { data } = await api.patch(`/contact/${id}`, payload);
    return data;
  },

  async remove(id) {
    const { data } = await api.delete(`/contact/${id}`);
    return data;
  },
};
