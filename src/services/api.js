import axios from 'axios';

const baseURL = import.meta.env.DEV
  ? '/api-proxy'
  : import.meta.env.VITE_API_BASE_URL || 'https://api.sdnragunan14pagi.sch.id/api';

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

export const getStoredToken = () =>
  localStorage.getItem('pegawai_token') ||
  localStorage.getItem('absensi_token') ||
  localStorage.getItem('token_guru');

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login');
    const hadSession = Boolean(getStoredToken());
    if (error.response?.status === 401 && !isLoginRequest && hadSession) {
      localStorage.removeItem('pegawai_token');
      localStorage.removeItem('pegawai_user');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (err, fallback = 'Terjadi kesalahan. Silakan coba lagi.') =>
  err?.response?.data?.message ||
  (err?.request && !err?.response
    ? 'Tidak dapat terhubung ke server API. Periksa koneksi jaringan Anda.'
    : fallback);

// Profil & Pengaturan Portal Pegawai
export const getPegawaiProfil = () => api.get('/pegawai/profil');
export const updatePegawaiProfil = (data) => api.put('/pegawai/profil', data);
export const getPengaturanSekolah = () => api.get('/pegawai/pengaturan-sekolah');
export const updatePengaturanSekolah = (data) => api.put('/pegawai/pengaturan-sekolah', data);

// Manajemen Pegawai (Berbagi tabel Guru di api-sekolah)
export const getDaftarPegawai = (status = 'AKTIF') =>
  api.get('/guru', { params: status ? { status } : undefined });
export const updatePegawaiAdmin = (id, data) => api.put(`/guru/${id}`, data);
export const createPegawaiAdmin = (data) => api.post('/guru', data);

// Arsip Pegawai (Nextcloud WebDAV Proxy)
export const getArsipKatalog = () => api.get('/arsip/katalog');
export const getArsipList = (params) => api.get('/arsip', { params });
export const getArsipMonitoring = () => api.get('/arsip/monitoring');
export const uploadArsipFile = (formData) =>
  api.post('/arsip/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const fetchArsipFileBlob = (id, download = false) =>
  api.get(`/arsip/${id}/file`, {
    params: download ? { download: '1' } : undefined,
    responseType: 'blob',
  });
export const deleteArsipFile = (id) => api.delete(`/arsip/${id}`);

// Generator Perangkat Ajar AI & Pustaka Sekolah
export const getAiStatus = () => api.get('/ai/status');
export const generateDokumenAi = (payload) => api.post('/ai/generate', payload);
export const getPustakaList = (params) => api.get('/ai/pustaka', { params });
export const savePustakaDokumen = (payload) => api.post('/ai/pustaka', payload);
export const updatePustakaDokumen = (id, payload) => api.put(`/ai/pustaka/${id}`, payload);
export const deletePustakaDokumen = (id) => api.delete(`/ai/pustaka/${id}`);

export default api;
