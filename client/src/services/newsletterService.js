import { api } from './api';

export const newsletterService = {
  async subscribe(email) {
    const { data } = await api.post('/newsletter/subscribe', { email });
    return data;
  },

  async unsubscribe(token) {
    const { data } = await api.post('/newsletter/unsubscribe', { token });
    return data;
  },

  async list(params = {}) {
    const { data } = await api.get('/newsletter', { params });
    return data;
  },

  async remove(id) {
    const { data } = await api.delete(`/newsletter/${id}`);
    return data;
  },

  async downloadCsv(status) {
    const params = status && status !== 'ALL' ? { status } : {};
    const response = await api.get('/newsletter/export', {
      params,
      responseType: 'blob',
    });
    const disposition = response.headers['content-disposition'] || '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match ? match[1] : 'newsletter-subscribers.csv';
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
