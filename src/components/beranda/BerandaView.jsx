import React, { useEffect, useState } from 'react';
import {
  getArsipKatalog,
  getArsipList,
  getErrorMessage,
  getPegawaiProfil,
  updatePegawaiProfil,
} from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Spinner, StatusStateCard, uiBtnPrimary, uiBtnSecondary, uiInput } from '../ui/Modal';
import SignatureUploadBox from '../ui/SignatureUploadBox';

const STATUS_OPTIONS = [
  { value: '', label: 'Belum ditentukan' },
  { value: 'PNS', label: 'PNS (Pegawai Negeri Sipil)' },
  { value: 'PPPK', label: 'PPPK (Pegawai Pemerintah dengan Perjanjian Kerja)' },
  { value: 'KKI', label: 'KKI (Kontrak Kerja Individu)' },
  { value: 'HONORER', label: 'Honorer / Tenaga Kontrak Sekolah' },
];

export default function BerandaView({ onNavigate }) {
  const { user, updateCurrentUser } = useAuth();
  const notify = useToast();
  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [profil, setProfil] = useState({
    nama_guru: '',
    username: '',
    nip_nikki: '',
    nuptk: '',
    nrg: '',
    golongan_ruang: '',
    jabatan: '',
    tingkat_pendidikan: '',
    jurusan: '',
    alamat: '',
    status_kepegawaian: '',
    ttd_data: '',
  });
  const [arsipStats, setArsipStats] = useState({ totalFiles: 0, wajibDone: 0, wajibTotal: 0 });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [profilRes, katalogRes, arsipRes] = await Promise.all([
        getPegawaiProfil(),
        getArsipKatalog(),
        isAdmin ? Promise.resolve({ data: { data: [] } }) : getArsipList(),
      ]);

      const d = profilRes.data?.data || {};
      setProfil({
        nama_guru: d.nama_guru || '',
        username: d.username || '',
        nip_nikki: d.nip_nikki || '',
        nuptk: d.nuptk || '',
        nrg: d.nrg || '',
        golongan_ruang: d.golongan_ruang || '',
        jabatan: d.jabatan || '',
        tingkat_pendidikan: d.tingkat_pendidikan || '',
        jurusan: d.jurusan || '',
        alamat: d.alamat || '',
        status_kepegawaian: d.status_kepegawaian || '',
        ttd_data: d.ttd_data || '',
      });

      const katalog = katalogRes.data?.data || [];
      const files = arsipRes.data?.data || [];
      const wajibCodes = katalog.flatMap((k) =>
        (k.items || []).filter((item) => item.wajib).map((item) => `${k.kode}:${item.kode}`)
      );
      const uploadedCodes = new Set(files.map((f) => `${f.kategori}:${f.jenis_dokumen}`));
      const wajibDone = wajibCodes.filter((code) => uploadedCodes.has(code)).length;
      setArsipStats({
        totalFiles: files.length,
        wajibDone,
        wajibTotal: wajibCodes.length,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat profil pegawai.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      getPegawaiProfil(),
      getArsipKatalog(),
      isAdmin ? Promise.resolve({ data: { data: [] } }) : getArsipList(),
    ])
      .then(([profilRes, katalogRes, arsipRes]) => {
        if (!active) return;
        const d = profilRes.data?.data || {};
        setProfil({
          nama_guru: d.nama_guru || '',
          username: d.username || '',
          nip_nikki: d.nip_nikki || '',
          nuptk: d.nuptk || '',
          nrg: d.nrg || '',
          golongan_ruang: d.golongan_ruang || '',
          jabatan: d.jabatan || '',
          tingkat_pendidikan: d.tingkat_pendidikan || '',
          jurusan: d.jurusan || '',
          alamat: d.alamat || '',
          status_kepegawaian: d.status_kepegawaian || '',
          ttd_data: d.ttd_data || '',
        });
        const katalog = katalogRes.data?.data || [];
        const files = arsipRes.data?.data || [];
        const wajibCodes = katalog.flatMap((k) =>
          (k.items || []).filter((item) => item.wajib).map((item) => `${k.kode}:${item.kode}`)
        );
        const uploadedCodes = new Set(files.map((f) => `${f.kategori}:${f.jenis_dokumen}`));
        const wajibDone = wajibCodes.filter((code) => uploadedCodes.has(code)).length;
        setArsipStats({
          totalFiles: files.length,
          wajibDone,
          wajibTotal: wajibCodes.length,
        });
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Gagal memuat profil pegawai.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleSaveProfil = async (e) => {
    e.preventDefault();
    if (isAdmin) return;
    setSaving(true);
    try {
      const res = await updatePegawaiProfil({
        nama_guru: profil.nama_guru,
        nip_nikki: profil.nip_nikki,
        nuptk: profil.nuptk,
        nrg: profil.nrg,
        golongan_ruang: profil.golongan_ruang,
        jabatan: profil.jabatan,
        tingkat_pendidikan: profil.tingkat_pendidikan,
        jurusan: profil.jurusan,
        alamat: profil.alamat,
        status_kepegawaian: profil.status_kepegawaian || null,
        ttd_data: profil.ttd_data || null,
      });
      const updated = res.data?.data;
      if (updated) {
        updateCurrentUser({
          nama_guru: updated.nama_guru,
          nip_nikki: updated.nip_nikki,
          status_kepegawaian: updated.status_kepegawaian,
          jabatan: updated.jabatan,
        });
      }
      notify('success', 'Profil & tanda tangan digital berhasil disimpan.');
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menyimpan profil pegawai.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <StatusStateCard kind="loading" title="Memuat beranda pegawai..." />;
  }

  if (error) {
    return (
      <StatusStateCard
        kind="error"
        title="Gagal memuat data beranda"
        description={error}
        action={
          <button type="button" onClick={loadData} className={uiBtnPrimary}>
            Coba Muat Ulang
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Ringkas dengan Fokus Akses Cepat */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0a4ea0] dark:text-blue-400">
              Beranda Pegawai
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              Selamat datang, {profil.nama_guru || user?.nama_guru}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isAdmin
                ? 'Anda masuk sebagai Administrator Sekolah. Gunakan menu Monitoring Arsip & Pengaturan untuk mengelola dokumen seluruh pegawai.'
                : 'Kelola biodata status kepegawaian, unggah berkas ke Nextcloud, dan susun KKTP atau perangkat ajar.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {!isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('arsip')}
                className={uiBtnPrimary}
              >
                Buka Checklist Arsip Nextcloud
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('kktp')}
              className={uiBtnSecondary}
            >
              Susun KKTP Baru
            </button>
          </div>
        </div>

        {/* Progres Nyata Arsip Pegawai (R-17: hanya tampilkan angka nyata) */}
        {!isAdmin && (
          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3 dark:border-slate-800">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Status Kepegawaian
              </p>
              <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                {profil.status_kepegawaian || 'Belum dipilih'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Kelengkapan Berkas Wajib
              </p>
              <p className="mt-1 text-base font-extrabold text-[#0a4ea0] dark:text-blue-400">
                {arsipStats.wajibDone} / {arsipStats.wajibTotal} jenis berkas
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Total File Tersimpan
              </p>
              <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                {arsipStats.totalFiles} berkas di Nextcloud
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Form Profil Pegawai & TTD Digital (Hanya untuk Akun Pegawai/Guru/Tendik) */}
      {!isAdmin && (
        <form
          onSubmit={handleSaveProfil}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Biodata Kepegawaian &amp; Tanda Tangan Dokumen
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Data ini otomatis mengisi identitas dan kolom tanda tangan pada KKTP, Modul Ajar, maupun Soal.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="prof-nama" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Nama Lengkap &amp; Gelar
              </label>
              <input
                id="prof-nama"
                type="text"
                value={profil.nama_guru}
                onChange={(e) => setProfil((p) => ({ ...p, nama_guru: e.target.value }))}
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="prof-status" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Status Kepegawaian
              </label>
              <select
                id="prof-status"
                value={profil.status_kepegawaian}
                onChange={(e) => setProfil((p) => ({ ...p, status_kepegawaian: e.target.value }))}
                className={uiInput}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value || 'empty'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-nip" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                NIP / NIKKI
              </label>
              <input
                id="prof-nip"
                type="text"
                value={profil.nip_nikki}
                onChange={(e) => setProfil((p) => ({ ...p, nip_nikki: e.target.value }))}
                placeholder="Contoh: 19900101 201903 1 002"
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="prof-jabatan" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Jabatan / Mapel
              </label>
              <input
                id="prof-jabatan"
                type="text"
                value={profil.jabatan}
                onChange={(e) => setProfil((p) => ({ ...p, jabatan: e.target.value }))}
                placeholder="Contoh: Guru Kelas 4A, Guru PJOK, Tata Usaha"
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="prof-golongan" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Pangkat / Golongan Ruang
              </label>
              <input
                id="prof-golongan"
                type="text"
                value={profil.golongan_ruang}
                onChange={(e) => setProfil((p) => ({ ...p, golongan_ruang: e.target.value }))}
                placeholder="Contoh: Penata Muda / III-a / IX"
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="prof-nuptk" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                NUPTK
              </label>
              <input
                id="prof-nuptk"
                type="text"
                value={profil.nuptk}
                onChange={(e) => setProfil((p) => ({ ...p, nuptk: e.target.value }))}
                placeholder="Opsional"
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="prof-nrg" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                NRG (Nomor Registrasi Guru)
              </label>
              <input
                id="prof-nrg"
                type="text"
                value={profil.nrg}
                onChange={(e) => setProfil((p) => ({ ...p, nrg: e.target.value }))}
                placeholder="Opsional"
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="prof-pendidikan" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Pendidikan Terakhir &amp; Jurusan
              </label>
              <div className="flex gap-2">
                <input
                  id="prof-pendidikan"
                  type="text"
                  value={profil.tingkat_pendidikan}
                  onChange={(e) => setProfil((p) => ({ ...p, tingkat_pendidikan: e.target.value }))}
                  placeholder="S1"
                  className={`${uiInput} w-24 shrink-0`}
                />
                <input
                  aria-label="Jurusan pendidikan"
                  type="text"
                  value={profil.jurusan}
                  onChange={(e) => setProfil((p) => ({ ...p, jurusan: e.target.value }))}
                  placeholder="PGSD"
                  className={uiInput}
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-alamat" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Alamat Singkat
              </label>
              <input
                id="prof-alamat"
                type="text"
                value={profil.alamat}
                onChange={(e) => setProfil((p) => ({ ...p, alamat: e.target.value }))}
                placeholder="Jakarta Selatan"
                className={uiInput}
              />
            </div>
          </div>

          <div className="max-w-lg border-t border-slate-200 pt-4 dark:border-slate-800">
            <SignatureUploadBox
              id="prof-ttd"
              label="Tanda Tangan Digital Pegawai"
              description="Unggah foto tanda tangan di kertas putih. Latar belakang otomatis dijadikan transparan."
              value={profil.ttd_data}
              onChange={(val) => setProfil((p) => ({ ...p, ttd_data: val }))}
              autoRemoveBg={true}
            />
          </div>

          <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
            <button type="submit" disabled={saving} className={uiBtnPrimary}>
              {saving && <Spinner />}
              <span>{saving ? 'Menyimpan...' : 'Simpan Profil Pegawai'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
