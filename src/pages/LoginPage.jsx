import React, { useState } from 'react';
import logoSekolah from '../assets/logo-sekolah.jpg';
import { useAuth } from '../hooks/useAuth';
import { Spinner, uiBtnPrimary, uiInput } from '../components/ui/Modal';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!username.trim() || !password) {
      setErrorMsg('Username atau NIP dan kata sandi wajib diisi.');
      return;
    }
    const res = await login(username.trim(), password);
    if (!res.success) {
      setErrorMsg(res.message || 'Username atau kata sandi tidak sesuai.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f7fa] px-4 py-8 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3.5 border-b border-slate-200 pb-5 dark:border-slate-800">
          <img
            src={logoSekolah}
            alt="Logo SDN Ragunan 14 Pagi"
            className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
          />
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0a4ea0] dark:text-blue-400">
              SDN Ragunan 14 Pagi
            </p>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Portal Pegawai &amp; Perangkat Ajar
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Masuk menggunakan akun Web Absensi Anda
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="login-username"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              Username / NIP
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username atau NIP"
              className={uiInput}
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              Kata Sandi
            </label>
            <div className="flex gap-2">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className={uiInput}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="min-h-11 shrink-0 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {showPassword ? 'Tutup' : 'Lihat'}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className={`${uiBtnPrimary} w-full py-3`}>
            {loading && <Spinner />}
            <span>{loading ? 'Memeriksa akun...' : 'Masuk ke Portal Pegawai'}</span>
          </button>
        </form>

        <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
          Akun ini terhubung langsung dengan sistem Presensi SDN Ragunan 14 Pagi tanpa mengubah data presensi siswa.
        </div>
      </div>
    </div>
  );
}
