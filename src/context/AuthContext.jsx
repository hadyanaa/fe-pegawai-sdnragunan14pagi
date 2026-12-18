import React, { useState } from 'react';
import axios from 'axios';
import api, { getStoredToken } from '../services/api';
import { AuthContext } from '../hooks/useAuth';

const saveSession = (jwtToken, userData) => {
  localStorage.setItem('pegawai_token', jwtToken);
  localStorage.setItem('pegawai_user', JSON.stringify(userData));
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('pegawai_user') || localStorage.getItem('absensi_guru');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  const login = async (username, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { username, nip: username, password });
      if (res.data?.success) {
        const { token: jwtToken, guru: userData } = res.data;
        setToken(jwtToken);
        setUser(userData);
        saveSession(jwtToken, userData);
        return { success: true };
      }
      return { success: false, message: res.data?.message || 'Login gagal.' };
    } catch (err) {
      if (err.response?.status === 401) {
        try {
          const rootAuthUrl = import.meta.env.DEV
            ? '/auth-proxy/login'
            : `${(import.meta.env.VITE_API_BASE_URL || 'https://api.sdnragunan14pagi.sch.id/api').replace(/\/api\/?$/, '')}/auth/login`;
          const adminRes = await axios.post(rootAuthUrl, { username, nip: username, password });
          if (adminRes.data?.token) {
            const jwtToken = adminRes.data.token;
            const userData = adminRes.data.guru || {
              id: 0,
              username,
              nip: username,
              nip_nikki: null,
              nama_guru: 'Administrator Sekolah',
              role: 'ADMIN',
              status_kepegawaian: null,
            };
            setToken(jwtToken);
            setUser(userData);
            saveSession(jwtToken, userData);
            return { success: true };
          }
        } catch {
          // Biarkan pesan error asli dikembalikan di bawah
        }
      }

      return {
        success: false,
        message:
          err.response?.data?.message ||
          'Gagal masuk. Periksa kembali username/NIP dan kata sandi Anda.',
      };
    } finally {
      setLoading(false);
    }
  };

  const updateCurrentUser = (patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      localStorage.setItem('pegawai_user', JSON.stringify(updated));
      return updated;
    });
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('pegawai_token');
    localStorage.removeItem('pegawai_user');
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        login,
        logout,
        updateCurrentUser,
        loading,
        isAuthenticated: Boolean(token && user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
