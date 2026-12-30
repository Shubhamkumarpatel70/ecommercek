import { api } from './api';

export const analyticsService = {
  async getOverview(params = {}) {
    const { data } = await api.get('/analytics/overview', { params });
    return data;
  },

  async listClicks(params = {}) {
    const { data } = await api.get('/analytics/clicks', { params });
    return data;
  },

  async downloadCsv({ type = 'products', range = '30d', marketplace, category } = {}) {
    const params = { type, range };
    if (marketplace && marketplace !== 'ALL') params.marketplace = marketplace;
    if (category && category !== 'ALL') params.category = category;

    const response = await api.get('/analytics/export', {
      params,
      responseType: 'blob',
    });

    const disposition = response.headers['content-disposition'] || '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match ? match[1] : `analytics-${type}-${range}.csv`;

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
