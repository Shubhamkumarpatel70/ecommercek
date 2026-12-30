import { api } from './api';

export const wishlistService = {
  async get() {
    const { data } = await api.get('/wishlist');
    return data;
  },
  async toggle(productId) {
    const { data } = await api.post('/wishlist/toggle', { productId });
    return data;
  },
  async merge(productIds) {
    const { data } = await api.post('/wishlist/merge', { productIds });
    return data;
  },
  async remove(productId) {
    const { data } = await api.delete(`/wishlist/${productId}`);
    return data;
  },
  async getRecentlyViewed() {
    const { data } = await api.get('/users/recently-viewed');
    return data;
  },
  async clearRecentlyViewed() {
    const { data } = await api.delete('/users/recently-viewed');
    return data;
  },
};
