import { api } from './api';

export const publicService = {
  async getHomeData() {
    const { data } = await api.get('/products/home');
    return data;
  },

  async listProducts(params = {}) {
    const { data } = await api.get('/products', { params });
    return data;
  },

  async getProductBySlug(slug) {
    const { data } = await api.get(`/products/slug/${slug}`);
    return data;
  },

  async searchSuggestions(q) {
    const { data } = await api.get('/products/suggestions', { params: { q } });
    return data;
  },

  async getProductsByIds(ids = []) {
    if (!ids.length) return { success: true, data: { products: [] } };
    const { data } = await api.get('/products/by-ids', { params: { ids: ids.join(',') } });
    return data;
  },

  async getPublicSettings() {
    const { data } = await api.get('/settings/public');
    return data;
  },

  async listBanners(placement) {
    const { data } = await api.get('/banners', { params: placement ? { placement } : {} });
    return data;
  },
};
