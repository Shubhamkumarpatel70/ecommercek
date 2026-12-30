import { api } from './api';

export const mediaService = {
  async status() {
    const { data } = await api.get('/media/status');
    return data;
  },

  async uploadSingle(file, folder = 'general') {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', folder);
    const { data } = await api.post('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async uploadMultiple(files) {
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append('images', file));
    const { data } = await api.post('/media/upload-multiple', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async uploadAvatar(file) {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post('/media/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async deleteImage(publicId) {
    const { data } = await api.delete(`/media/${encodeURIComponent(publicId)}`);
    return data;
  },
};
