import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteArsipFile,
  fetchArsipFileBlob,
  getArsipKatalog,
  getArsipList,
  getDaftarPegawai,
  getErrorMessage,
  uploadArsipFile,
} from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import {
  Modal,
  Spinner,
  StatusStateCard,
  uiBtnDanger,
  uiBtnPrimary,
  uiBtnSecondary,
  uiInput,
} from '../ui/Modal';

const formatBytes = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDateShort = (iso) => {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};

export default function ArsipPegawaiView() {
  const { user } = useAuth();
  const notify = useToast();
  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [katalog, setKatalog] = useState([]);
  const [files, setFiles] = useState([]);
  const [pegawaiList, setPegawaiList] = useState([]);
  const [selectedGuruId, setSelectedGuruId] = useState('');
  const [activeKategori, setActiveKategori] = useState('ALL');

  const [uploadTarget, setUploadTarget] = useState(null); // { kategori, jenis_dokumen, label }
  const [uploadTahun, setUploadTahun] = useState(() => String(new Date().getFullYear()));
  const [uploadJudul, setUploadJudul] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const [previewDoc, setPreviewDoc] = useState(null); // { title, url, mimeType }
  const [previewLoadingId, setPreviewLoadingId] = useState(null);

  const loadArsip = async (guruIdOverride) => {
    setLoading(true);
    setError('');
    try {
      const [katRes, listRes] = await Promise.all([
        getArsipKatalog(),
        getArsipList(isAdmin && guruIdOverride ? { guru_id: guruIdOverride } : undefined),
      ]);
      setKatalog(katRes.data?.data || []);
      setFiles(listRes.data?.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat data arsip Nextcloud.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchInitial = async (guruIdOverride) => {
      try {
        const [katRes, listRes] = await Promise.all([
          getArsipKatalog(),
          getArsipList(isAdmin && guruIdOverride ? { guru_id: guruIdOverride } : undefined),
        ]);
        if (!active) return;
        setKatalog(katRes.data?.data || []);
        setFiles(listRes.data?.data || []);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Gagal memuat data arsip Nextcloud.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    if (isAdmin) {
      getDaftarPegawai('AKTIF')
        .then((res) => {
          if (!active) return;
          const list = res.data?.data || [];
          setPegawaiList(list);
          const firstId = list[0]?.id ? String(list[0].id) : '';
          setSelectedGuruId(firstId);
          return fetchInitial(firstId);
        })
        .catch(() => fetchInitial(''));
    } else {
      fetchInitial('');
    }
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleAdminGuruChange = (val) => {
    setSelectedGuruId(val);
    loadArsip(val);
  };

  const visibleKatalog = useMemo(() => {
    if (activeKategori === 'ALL') return katalog;
    return katalog.filter((k) => k.kode === activeKategori);
  }, [katalog, activeKategori]);

  const openUploadModal = (kategoriKode, item) => {
    if (isAdmin && !selectedGuruId) {
      notify('error', 'Pilih nama pegawai terlebih dahulu sebelum mengunggah arsip.');
      return;
    }
    setUploadTarget({
      kategori: kategoriKode,
      jenis_dokumen: item.kode,
      label: item.nama,
    });
    setUploadJudul(item.nama);
    setUploadFile(null);
  };

  const handleSubmitUpload = async (e) => {
    e.preventDefault();
    if (!uploadTarget || !uploadFile) {
      notify('error', 'Pilih file yang akan diunggah terlebih dahulu.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('kategori', uploadTarget.kategori);
      fd.append('jenis_dokumen', uploadTarget.jenis_dokumen);
      fd.append('judul', uploadJudul.trim() || uploadTarget.label);
      if (uploadTahun.trim()) fd.append('tahun', uploadTahun.trim());
      if (isAdmin && selectedGuruId) fd.append('guru_id', selectedGuruId);

      await uploadArsipFile(fd);
      notify('success', `Berkas "${uploadFile.name}" berhasil tersimpan ke Arsip Nextcloud.`);
      setUploadTarget(null);
      await loadArsip(selectedGuruId);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal mengunggah berkas ke Nextcloud.'));
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (row) => {
    setPreviewLoadingId(row.id);
    try {
      const res = await fetchArsipFileBlob(row.id, false);
      const blob = new Blob([res.data], { type: row.mime_type || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      setPreviewDoc({
        title: row.nama_file_asli,
        url,
        mimeType: row.mime_type || '',
      });
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal membuka pratinjau berkas.'));
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const handleDownload = async (row) => {
    try {
      const res = await fetchArsipFileBlob(row.id, true);
      const blob = new Blob([res.data], { type: row.mime_type || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = row.nama_file_asli;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal mengunduh berkas dari Nextcloud.'));
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Hapus berkas "${row.nama_file_asli}" dari arsip?`)) return;
    try {
      await deleteArsipFile(row.id);
      notify('success', 'Berkas arsip berhasil dihapus.');
      await loadArsip(selectedGuruId);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menghapus berkas.'));
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Filter Kategori */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Arsip Digital Pegawai (Nextcloud)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Unggah langsung berdasarkan checklist di bawah. Folder dan penamaan file diatur otomatis di drive sekolah.
            </p>
          </div>

          {isAdmin && (
            <div className="w-full lg:w-80">
              <label htmlFor="arsip-admin-guru" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Lihat / Unggah Arsip Pegawai
              </label>
              <select
                id="arsip-admin-guru"
                value={selectedGuruId}
                onChange={(e) => handleAdminGuruChange(e.target.value)}
                className={uiInput}
              >
                {pegawaiList.map((g) => (
                  <option key={g.id} value={String(g.id)}>
                    {g.nama_guru} {g.status_kepegawaian ? `(${g.status_kepegawaian})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveKategori('ALL')}
            className={`min-h-11 rounded-lg border px-3 text-xs font-bold transition-colors cursor-pointer ${
              activeKategori === 'ALL'
                ? 'border-[#0a4ea0] bg-[#0a4ea0] text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            Semua Kategori
          </button>
          {katalog.map((kat) => (
            <button
              key={kat.kode}
              type="button"
              onClick={() => setActiveKategori(kat.kode)}
              className={`min-h-11 rounded-lg border px-3 text-xs font-bold transition-colors cursor-pointer ${
                activeKategori === kat.kode
                  ? 'border-[#0a4ea0] bg-[#0a4ea0] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {kat.label}
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <StatusStateCard kind="loading" title="Memuat daftar checklist arsip..." />
      ) : error ? (
        <StatusStateCard
          kind="error"
          title="Gagal memuat arsip pegawai"
          description={error}
          action={
            <button type="button" onClick={() => loadArsip(selectedGuruId)} className={uiBtnPrimary}>
              Muat Ulang
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {visibleKatalog.map((kat) => (
            <section
              key={kat.kode}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-3 border-b border-slate-200 pb-2.5 dark:border-slate-800">
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#0a4ea0] dark:text-blue-400">
                  {kat.label}
                </h3>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {kat.items.map((item) => {
                  const matchedFiles = files.filter(
                    (f) => f.kategori === kat.kode && f.jenis_dokumen === item.kode
                  );
                  const hasFile = matchedFiles.length > 0;

                  return (
                    <div key={item.kode} className="py-3.5 first:pt-1 last:pb-1">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {item.nama}
                            </span>
                            {item.wajib && (
                              <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                Wajib
                              </span>
                            )}
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                                hasFile
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                                  : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {hasFile ? `${matchedFiles.length} berkas tersimpan` : 'Belum diunggah'}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openUploadModal(kat.kode, item)}
                          className={hasFile ? uiBtnSecondary : uiBtnPrimary}
                        >
                          {hasFile ? 'Tambah / Ganti Berkas' : 'Unggah Berkas'}
                        </button>
                      </div>

                      {hasFile && (
                        <div className="mt-2.5 space-y-2 pl-0 sm:pl-3">
                          {matchedFiles.map((fileRow) => (
                            <div
                              key={fileRow.id}
                              className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-800/60"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                  {fileRow.judul && fileRow.judul !== item.nama
                                    ? `${fileRow.judul} (${fileRow.nama_file_asli})`
                                    : fileRow.nama_file_asli}
                                </p>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                  {formatBytes(fileRow.file_size)}
                                  {fileRow.tahun ? ` · Tahun ${fileRow.tahun}` : ''}
                                  {` · Diunggah ${formatDateShort(fileRow.updated_at)}`}
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {(fileRow.mime_type?.includes('pdf') ||
                                  fileRow.mime_type?.startsWith('image/')) && (
                                  <button
                                    type="button"
                                    disabled={previewLoadingId === fileRow.id}
                                    onClick={() => handlePreview(fileRow)}
                                    className="min-h-11 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-[#0a4ea0] hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200 cursor-pointer"
                                  >
                                    {previewLoadingId === fileRow.id ? 'Membuka...' : 'Lihat'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDownload(fileRow)}
                                  className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 cursor-pointer"
                                >
                                  Unduh
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(fileRow)}
                                  className={uiBtnDanger}
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Modal Upload Berkas ke Nextcloud */}
      <Modal
        open={Boolean(uploadTarget)}
        onClose={() => !uploading && setUploadTarget(null)}
        title={`Unggah: ${uploadTarget?.label || ''}`}
        subtitle="File dikirim terenkripsi ke server Nextcloud sekolah dan tercatat di checklist Anda."
      >
        <form onSubmit={handleSubmitUpload} className="space-y-4">
          <div>
            <label htmlFor="up-judul" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
              Keterangan / Judul Berkas
            </label>
            <input
              id="up-judul"
              type="text"
              value={uploadJudul}
              onChange={(e) => setUploadJudul(e.target.value)}
              className={uiInput}
            />
          </div>

          <div>
            <label htmlFor="up-tahun" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
              Tahun Dokumen / Tahun Ajaran (Opsional)
            </label>
            <input
              id="up-tahun"
              type="text"
              value={uploadTahun}
              onChange={(e) => setUploadTahun(e.target.value)}
              placeholder="Contoh: 2026 atau 2026/2027"
              className={uiInput}
            />
          </div>

          <div>
            <label htmlFor="up-file" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
              Pilih File (PDF, JPG, PNG, DOC/DOCX, XLS/XLSX, maks. 15 MB)
            </label>
            <input
              ref={fileInputRef}
              id="up-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => setUploadTarget(null)}
              className={uiBtnSecondary}
            >
              Batal
            </button>
            <button type="submit" disabled={uploading || !uploadFile} className={uiBtnPrimary}>
              {uploading && <Spinner />}
              <span>{uploading ? 'Mengunggah ke Nextcloud...' : 'Simpan ke Arsip'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Preview Gambar / PDF */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => {
          if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
          setPreviewDoc(null);
        }}
        title={previewDoc?.title || 'Pratinjau Berkas'}
        maxWidth="max-w-4xl"
      >
        {previewDoc && (
          <div className="flex justify-center rounded-lg border border-slate-200 bg-slate-100 p-2 dark:border-slate-700 dark:bg-slate-800">
            {previewDoc.mimeType.includes('pdf') ? (
              <iframe
                src={previewDoc.url}
                title={previewDoc.title}
                className="h-[70vh] w-full rounded bg-white"
              />
            ) : (
              <img
                src={previewDoc.url}
                alt={previewDoc.title}
                className="max-h-[70vh] w-auto rounded object-contain"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
