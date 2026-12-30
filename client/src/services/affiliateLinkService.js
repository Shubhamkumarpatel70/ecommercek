import { api } from './api';

export const affiliateLinkService = {
  async listByProduct(productId) {
    const { data } = await api.get(`/affiliate-links/product/${productId}`);
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/affiliate-links', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.patch(`/affiliate-links/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/affiliate-links/${id}`);
    return data;
  },
  async refreshPrice(id) {
    const { data } = await api.post(`/affiliate-links/${id}/refresh-price`);
    return data;
  },
  async syncAllPrices(limit = 40) {
    const { data } = await api.post('/affiliate-links/sync-all-prices', { limit });
    return data;
  },
};
