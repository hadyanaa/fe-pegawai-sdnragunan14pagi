import React, { useEffect, useMemo, useState } from 'react';
import {
  createPegawaiAdmin,
  fetchArsipFileBlob,
  getArsipMonitoring,
  getErrorMessage,
  getPengaturanSekolah,
  updatePegawaiAdmin,
  updatePengaturanSekolah,
} from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { Spinner, StatusStateCard, uiBtnPrimary, uiInput } from '../ui/Modal';
import SignatureUploadBox from '../ui/SignatureUploadBox';

export default function MonitoringAdminView({ mode = 'monitoring' }) {
  const notify = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pegawaiData, setPegawaiData] = useState([]);
  const [katalog, setKatalog] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Form tambah Tendik/Pegawai baru
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPegawai, setNewPegawai] = useState({
    username: '',
    nama_guru: '',
    password: '',
    role: 'TENDIK',
    status_kepegawaian: 'KKI',
    jabatan: '',
    nip_nikki: '',
  });
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Pengaturan Pengesahan Sekolah (Kepsek & Stempel)
  const [pengaturan, setPengaturan] = useState({
    nama_sekolah: 'SDN Ragunan 14 Pagi',
    kota_titimangsa: 'Jakarta',
    nama_kepsek: '',
    nip_kepsek: '',
    ttd_kepsek_data: '',
    stempel_data: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [monRes, setRes] = await Promise.all([
        getArsipMonitoring(),
        getPengaturanSekolah(),
      ]);
      setKatalog(monRes.data?.katalog || []);
      setPegawaiData(monRes.data?.data || []);
      if (setRes.data?.data) {
        setPengaturan({
          nama_sekolah: setRes.data.data.nama_sekolah || 'SDN Ragunan 14 Pagi',
          kota_titimangsa: setRes.data.data.kota_titimangsa || 'Jakarta',
          nama_kepsek: setRes.data.data.nama_kepsek || '',
          nip_kepsek: setRes.data.data.nip_kepsek || '',
          ttd_kepsek_data: setRes.data.data.ttd_kepsek_data || '',
          stempel_data: setRes.data.data.stempel_data || '',
        });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat data admin pegawai.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([getArsipMonitoring(), getPengaturanSekolah()])
      .then(([monRes, setRes]) => {
        if (!active) return;
        setKatalog(monRes.data?.katalog || []);
        setPegawaiData(monRes.data?.data || []);
        if (setRes.data?.data) {
          setPengaturan({
            nama_sekolah: setRes.data.data.nama_sekolah || 'SDN Ragunan 14 Pagi',
            kota_titimangsa: setRes.data.data.kota_titimangsa || 'Jakarta',
            nama_kepsek: setRes.data.data.nama_kepsek || '',
            nip_kepsek: setRes.data.data.nip_kepsek || '',
            ttd_kepsek_data: setRes.data.data.ttd_kepsek_data || '',
            stempel_data: setRes.data.data.stempel_data || '',
          });
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Gagal memuat data admin pegawai.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const wajibItems = useMemo(
    () => katalog.flatMap((k) => (k.items || []).filter((it) => it.wajib).map((it) => ({ ...it, kategori: k.kode }))),
    [katalog]
  );

  const filteredPegawai = useMemo(() => {
    return pegawaiData.filter((g) => {
      if (filterStatus === 'UNSET' && g.status_kepegawaian) return false;
      if (filterStatus !== 'ALL' && filterStatus !== 'UNSET' && g.status_kepegawaian !== filterStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          (g.nama_guru || '').toLowerCase().includes(q) ||
          (g.username || '').toLowerCase().includes(q) ||
          (g.nip_nikki || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [pegawaiData, filterStatus, searchQuery]);

  const handleQuickStatusChange = async (guruId, nextStatus) => {
    setUpdatingId(guruId);
    try {
      await updatePegawaiAdmin(guruId, { status_kepegawaian: nextStatus || null });
      setPegawaiData((prev) =>
        prev.map((p) => (p.id === guruId ? { ...p, status_kepegawaian: nextStatus || null } : p))
      );
      notify('success', 'Status kepegawaian berhasil diperbarui.');
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal memperbarui status kepegawaian.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreatePegawai = async (e) => {
    e.preventDefault();
    if (!newPegawai.username.trim() || !newPegawai.nama_guru.trim() || !newPegawai.password.trim()) {
      notify('error', 'Username, nama lengkap, dan kata sandi wajib diisi.');
      return;
    }
    setCreating(true);
    try {
      await createPegawaiAdmin(newPegawai);
      notify('success', `Akun "${newPegawai.nama_guru}" berhasil ditambahkan.`);
      setShowAddForm(false);
      setNewPegawai({
        username: '',
        nama_guru: '',
        password: '',
        role: 'TENDIK',
        status_kepegawaian: 'KKI',
        jabatan: '',
        nip_nikki: '',
      });
      await loadAll();
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menambahkan akun pegawai.'));
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadFile = async (fileRow) => {
    try {
      const res = await fetchArsipFileBlob(fileRow.id, true);
      const blob = new Blob([res.data], { type: fileRow.mime_type || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileRow.nama_file_asli;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal mengunduh berkas pegawai.'));
    }
  };

  const handleSavePengaturan = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updatePengaturanSekolah(pengaturan);
      notify('success', 'Pengaturan pengesahan Kepala Sekolah & Stempel disimpan.');
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menyimpan pengaturan sekolah.'));
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return <StatusStateCard kind="loading" title="Memuat data admin portal pegawai..." />;
  }

  if (error) {
    return (
      <StatusStateCard
        kind="error"
        title="Gagal memuat data admin"
        description={error}
        action={
          <button type="button" onClick={loadAll} className={uiBtnPrimary}>
            Coba Lagi
          </button>
        }
      />
    );
  }

  if (mode === 'pengaturan') {
    return (
      <div className="space-y-6">
        {/* Pengaturan Pengesahan Sekolah Default */}
        <form
          onSubmit={handleSavePengaturan}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Pengaturan Pengesahan Sekolah &amp; Kepala Sekolah
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Data ini otomatis digunakan sebagai nilai awal pada Generator KKTP, Modul Ajar, dan Kisi-Kisi Soal seluruh guru.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="set-sekolah" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Nama Satuan Pendidikan
              </label>
              <input
                id="set-sekolah"
                type="text"
                value={pengaturan.nama_sekolah}
                onChange={(e) => setPengaturan((p) => ({ ...p, nama_sekolah: e.target.value }))}
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="set-kota" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Kota Titimangsa Default
              </label>
              <input
                id="set-kota"
                type="text"
                value={pengaturan.kota_titimangsa}
                onChange={(e) => setPengaturan((p) => ({ ...p, kota_titimangsa: e.target.value }))}
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="set-kepsek" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Nama Kepala Sekolah &amp; Gelar
              </label>
              <input
                id="set-kepsek"
                type="text"
                value={pengaturan.nama_kepsek}
                onChange={(e) => setPengaturan((p) => ({ ...p, nama_kepsek: e.target.value }))}
                placeholder="Nama lengkap Kepala Sekolah"
                className={uiInput}
              />
            </div>

            <div>
              <label htmlFor="set-nip-kepsek" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                NIP Kepala Sekolah
              </label>
              <input
                id="set-nip-kepsek"
                type="text"
                value={pengaturan.nip_kepsek}
                onChange={(e) => setPengaturan((p) => ({ ...p, nip_kepsek: e.target.value }))}
                placeholder="19xxxxxxxx xxxxxx x xxx"
                className={uiInput}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <SignatureUploadBox
              id="set-ttd-kepsek"
              label="Tanda Tangan Digital Kepala Sekolah"
              description="Opsional. Otomatis tampil di kolom Mengetahui pada KKTP dan dokumen ajar."
              value={pengaturan.ttd_kepsek_data}
              onChange={(val) => setPengaturan((p) => ({ ...p, ttd_kepsek_data: val }))}
              autoRemoveBg={true}
            />
            <SignatureUploadBox
              id="set-stempel"
              label="Stempel Resmi Sekolah"
              description="Unggah scan cap sekolah. Latar belakang putih dihapus otomatis agar menindih TTD Kepala Sekolah secara rapi."
              value={pengaturan.stempel_data}
              onChange={(val) => setPengaturan((p) => ({ ...p, stempel_data: val }))}
              autoRemoveBg={true}
            />
          </div>

          <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
            <button type="submit" disabled={savingSettings} className={uiBtnPrimary}>
              {savingSettings && <Spinner />}
              <span>{savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Sekolah'}</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Filter Monitoring */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Monitoring Kelengkapan Arsip &amp; Status Pegawai
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Kelola status PNS/PPPK/KKI/Honorer setiap pegawai dan pantau kelengkapan berkas Nextcloud tanpa mengubah data presensi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className={uiBtnPrimary}
          >
            {showAddForm ? 'Tutup Form Tambah' : '+ Tambah Pegawai / Tendik'}
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreatePegawai}
            className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-blue-900 dark:bg-slate-800/70"
          >
            <input
              type="text"
              placeholder="Username login *"
              value={newPegawai.username}
              onChange={(e) => setNewPegawai((p) => ({ ...p, username: e.target.value }))}
              className={uiInput}
            />
            <input
              type="text"
              placeholder="Nama lengkap & gelar *"
              value={newPegawai.nama_guru}
              onChange={(e) => setNewPegawai((p) => ({ ...p, nama_guru: e.target.value }))}
              className={uiInput}
            />
            <input
              type="password"
              placeholder="Kata sandi awal *"
              value={newPegawai.password}
              onChange={(e) => setNewPegawai((p) => ({ ...p, password: e.target.value }))}
              className={uiInput}
            />
            <select
              aria-label="Peran pegawai"
              value={newPegawai.role}
              onChange={(e) => setNewPegawai((p) => ({ ...p, role: e.target.value }))}
              className={uiInput}
            >
              <option value="TENDIK">Tenaga Kependidikan (TU/Operator/Penjaga)</option>
              <option value="WALI_KELAS">Wali Kelas</option>
              <option value="GURU_MAPEL">Guru Mata Pelajaran</option>
              <option value="PIKET">Petugas Piket</option>
            </select>
            <select
              aria-label="Status kepegawaian"
              value={newPegawai.status_kepegawaian}
              onChange={(e) => setNewPegawai((p) => ({ ...p, status_kepegawaian: e.target.value }))}
              className={uiInput}
            >
              <option value="PNS">PNS</option>
              <option value="PPPK">PPPK</option>
              <option value="KKI">KKI</option>
              <option value="HONORER">Honorer</option>
            </select>
            <input
              type="text"
              placeholder="Jabatan (misal: Operator / Tata Usaha)"
              value={newPegawai.jabatan}
              onChange={(e) => setNewPegawai((p) => ({ ...p, jabatan: e.target.value }))}
              className={uiInput}
            />
            <input
              type="text"
              placeholder="NIP / NIKKI (opsional)"
              value={newPegawai.nip_nikki}
              onChange={(e) => setNewPegawai((p) => ({ ...p, nip_nikki: e.target.value }))}
              className={uiInput}
            />
            <button type="submit" disabled={creating} className={uiBtnPrimary}>
              {creating && <Spinner />}
              <span>{creating ? 'Menyimpan...' : 'Buat Akun Pegawai'}</span>
            </button>
          </form>
        )}

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pegawai, username, atau NIP/NIKKI..."
            className={`${uiInput} sm:max-w-sm`}
          />
          <select
            aria-label="Filter status kepegawaian"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className={`${uiInput} sm:w-56`}
          >
            <option value="ALL">Semua Status Kepegawaian</option>
            <option value="PNS">PNS</option>
            <option value="PPPK">PPPK</option>
            <option value="KKI">KKI</option>
            <option value="HONORER">Honorer</option>
            <option value="UNSET">Belum Diatur</option>
          </select>
        </div>
      </section>

      {/* Tabel Matriks Kelengkapan */}
      {filteredPegawai.length === 0 ? (
        <StatusStateCard
          kind="empty"
          title="Tidak ada pegawai yang cocok"
          description="Coba ubah kata kunci pencarian atau filter status kepegawaian."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                <th className="px-4 py-3">Nama Pegawai</th>
                <th className="px-3 py-3">Status Kepegawaian</th>
                <th className="px-3 py-3">Berkas Wajib</th>
                <th className="px-4 py-3">Rincian Berkas Terunggah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredPegawai.map((g) => {
                const uploadedSet = new Set(
                  (g.berkas || []).map((b) => `${b.kategori}:${b.jenis_dokumen}`)
                );
                const doneCount = wajibItems.filter((w) =>
                  uploadedSet.has(`${w.kategori}:${w.kode}`)
                ).length;

                return (
                  <tr key={g.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">{g.nama_guru}</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        @{g.username} · {g.jabatan || g.role}
                      </p>
                      {g.nip_nikki && (
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          NIP/NIKKI: {g.nip_nikki}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <select
                        aria-label={`Status kepegawaian ${g.nama_guru}`}
                        disabled={updatingId === g.id}
                        value={g.status_kepegawaian || ''}
                        onChange={(e) => handleQuickStatusChange(g.id, e.target.value)}
                        className="min-h-11 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="">Belum Diatur</option>
                        <option value="PNS">PNS</option>
                        <option value="PPPK">PPPK</option>
                        <option value="KKI">KKI</option>
                        <option value="HONORER">Honorer</option>
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block rounded-md border px-2 py-1 font-bold tabular-nums ${
                          wajibItems.length > 0 && doneCount === wajibItems.length
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                            : 'border-slate-200 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {doneCount} / {wajibItems.length} wajib
                      </span>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        Total: {g.total_file} file
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {g.berkas.length === 0 ? (
                        <span className="text-slate-400">Belum ada file terunggah</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {g.berkas.slice(0, 8).map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => handleDownloadFile(b)}
                              title={`Unduh ${b.nama_file_asli}`}
                              className="min-h-9 rounded border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-[#0a4ea0] hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200 cursor-pointer"
                            >
                              {b.jenis_dokumen.toUpperCase()}
                            </button>
                          ))}
                          {g.berkas.length > 8 && (
                            <span className="px-1.5 py-1 text-[11px] font-semibold text-slate-500">
                              +{g.berkas.length - 8} lainnya
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
