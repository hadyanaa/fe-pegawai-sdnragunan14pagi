import React, { useEffect, useMemo, useState } from 'react';
import {
  generateDokumenAi,
  getAiStatus,
  getErrorMessage,
  getPegawaiProfil,
  savePustakaDokumen,
  uploadArsipFile,
} from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import {
  BENTUK_ASESMEN_OPTIONS,
  FASE_KELAS_OPTIONS,
  KKTP_APPROACH_OPTIONS,
  KKTP_PRESETS,
  MAPEL_SD_OPTIONS,
  computeIntervalScale,
  formatTanggalIndonesia,
  getCurrentAcademicYear,
  getTodayIsoDate,
} from '../../utils/kurikulumConstants';
import {
  buildKktpDocxBlob,
  buildKktpPdfBlob,
  buildKktpPlainText,
  exportKktpDocx,
  exportKktpPdf,
  resolveAsesmenName,
  resolveMapelName,
  sanitizeBaseFilename,
} from '../../utils/kktpExport';
import { Modal, Spinner, uiBtnPrimary, uiBtnSecondary, uiInput } from '../ui/Modal';
import SignatureUploadBox from '../ui/SignatureUploadBox';

const STEPS = [
  { id: 'identitas', label: '1. Identitas' },
  { id: 'tujuan', label: '2. Tujuan & Asesmen' },
  { id: 'pendekatan', label: '3. Pendekatan KKTP' },
  { id: 'ttd', label: '4. Pengesahan' },
];

function createDefaultFormData(user) {
  return {
    namaSekolah: 'SDN Ragunan 14 Pagi',
    mataPelajaran: MAPEL_SD_OPTIONS[3],
    mataPelajaranCustom: '',
    faseKelasSemester: FASE_KELAS_OPTIONS[6],
    tahunAjaran: getCurrentAcademicYear(),
    topikMateri: '',
    tujuanPembelajaran:
      'Peserta didik dapat mengidentifikasi konsep utama materi pembelajaran dan menerapkannya dalam tugas sederhana secara mandiri.',
    bentukAsesmen: BENTUK_ASESMEN_OPTIONS[0],
    bentukAsesmenCustom: '',
    pendekatanKKTP: 'Rubrik dan Interval Nilai',
    nilaiAmbangBatas: 70,
    deskripsiKriteria: [
      { id: 'd1', kriteria: 'Menjelaskan konsep inti materi secara tepat', memadai: true },
      { id: 'd2', kriteria: 'Menyelesaikan latihan sesuai instruksi guru', memadai: true },
      { id: 'd3', kriteria: 'Menunjukkan ketelitian dan kerapian hasil kerja', memadai: false },
    ],
    rubrikItems: [
      {
        id: '1',
        kriteria: 'Pemahaman Konsep',
        perluBimbingan: 'Belum mampu memahami konsep dasar materi pembelajaran.',
        cukup: 'Memahami sebagian konsep dasar dengan bantuan bimbingan guru.',
        baik: 'Memahami dan menjelaskan konsep inti dengan tepat secara mandiri.',
        sangatBaik: 'Menguasai konsep secara mendalam dan mampu memberi contoh penerapan.',
      },
      {
        id: '2',
        kriteria: 'Keterampilan Penerapan',
        perluBimbingan: 'Belum mampu menyelesaikan tugas sesuai langkah yang diharapkan.',
        cukup: 'Menyelesaikan sebagian langkah tugas dengan arahan guru.',
        baik: 'Menyelesaikan seluruh tugas dengan langkah runtut dan benar.',
        sangatBaik: 'Menyelesaikan tugas secara sangat tepat, rapi, dan kreatif.',
      },
    ],
    catatanTindakLanjut: '',
    kotaTitimangsa: 'Jakarta',
    tanggalTitimangsa: getTodayIsoDate(),
    namaKepalaSekolah: '',
    nipKepalaSekolah: '',
    tandaTanganKepalaSekolah: '',
    stempelSekolah: '',
    namaGuru: user?.nama_guru && user.role !== 'ADMIN' ? user.nama_guru : '',
    nipGuru: user?.nip_nikki || '',
    tandaTanganGuru: '',
  };
}

export default function KktpGeneratorView({ loadedProject }) {
  const { user } = useAuth();
  const notify = useToast();
  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const [formData, setFormData] = useState(() => {
    const base = createDefaultFormData(user);
    if (loadedProject && loadedProject.jenis_dokumen === 'KKTP' && loadedProject.konten_json) {
      return {
        ...base,
        ...loadedProject.konten_json,
        namaKepalaSekolah: loadedProject.konten_json.namaKepalaSekolah || base.namaKepalaSekolah,
        nipKepalaSekolah: loadedProject.konten_json.nipKepalaSekolah || base.nipKepalaSekolah,
        tandaTanganKepalaSekolah: base.tandaTanganKepalaSekolah,
        stempelSekolah: base.stempelSekolah,
        namaGuru: !isAdmin && base.namaGuru ? base.namaGuru : loadedProject.konten_json.namaGuru || '',
        nipGuru: !isAdmin && base.nipGuru ? base.nipGuru : loadedProject.konten_json.nipGuru || '',
        tandaTanganGuru: base.tandaTanganGuru,
      };
    }
    return base;
  });
  const [activeStep, setActiveStep] = useState('identitas');
  const [mobilePane, setMobilePane] = useState('input'); // 'input' | 'preview'
  const [zoom, setZoom] = useState(85);
  const [showGuide, setShowGuide] = useState(false);

  const [aiStatus, setAiStatus] = useState(null);
  const [customApiKey, setCustomApiKey] = useState('');
  const [showCustomKey, setShowCustomKey] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [busyAction, setBusyAction] = useState(null); // 'pdf' | 'docx' | 'pustaka' | 'arsip' | null
  const [copied, setCopied] = useState(false);

  // Muat profil pengesahan sekolah & tanda tangan pribadi + status kuota Gemini AI
  useEffect(() => {
    let active = true;
    Promise.all([
      getPegawaiProfil().catch(() => null),
      getAiStatus().catch(() => null),
    ]).then(([profRes, aiRes]) => {
      if (!active) return;
      if (profRes?.data?.data) {
        const d = profRes.data.data;
        const ps = d.pengaturan_sekolah || {};
        setFormData((prev) => ({
          ...prev,
          namaSekolah: ps.nama_sekolah || prev.namaSekolah,
          kotaTitimangsa: ps.kota_titimangsa || prev.kotaTitimangsa,
          namaKepalaSekolah: ps.nama_kepsek || prev.namaKepalaSekolah,
          nipKepalaSekolah: ps.nip_kepsek || prev.nipKepalaSekolah,
          tandaTanganKepalaSekolah: ps.ttd_kepsek_data || prev.tandaTanganKepalaSekolah,
          stempelSekolah: ps.stempel_data || prev.stempelSekolah,
          namaGuru: !isAdmin && d.nama_guru ? d.nama_guru : prev.namaGuru,
          nipGuru: !isAdmin && d.nip_nikki ? d.nip_nikki : prev.nipGuru,
          tandaTanganGuru: !isAdmin && d.ttd_data ? d.ttd_data : prev.tandaTanganGuru,
        }));
      }
      if (aiRes?.data?.data) {
        setAiStatus(aiRes.data.data);
      }
    });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const setField = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const intervals = useMemo(
    () => computeIntervalScale(formData.nilaiAmbangBatas),
    [formData.nilaiAmbangBatas]
  );

  const handleLoadPreset = (idxStr) => {
    const idx = parseInt(idxStr, 10);
    if (isNaN(idx) || !KKTP_PRESETS[idx]) return;
    setFormData((prev) => ({ ...prev, ...KKTP_PRESETS[idx].data }));
    notify('success', `Contoh "${KKTP_PRESETS[idx].name}" berhasil dimuat.`);
  };

  const handleGenerateAi = async () => {
    if (!formData.tujuanPembelajaran.trim() && !formData.topikMateri.trim()) {
      notify('error', 'Tuliskan Topik Materi atau Tujuan Pembelajaran terlebih dahulu.');
      return;
    }
    setGeneratingAi(true);
    try {
      const res = await generateDokumenAi({
        jenis_dokumen: 'KKTP',
        input: {
          mataPelajaran: resolveMapelName(formData),
          faseKelasSemester: formData.faseKelasSemester,
          topik: formData.topikMateri,
          tujuanPembelajaran: formData.tujuanPembelajaran,
          bentukAsesmen: resolveAsesmenName(formData),
          pendekatanKKTP: formData.pendekatanKKTP,
        },
        custom_api_key: customApiKey.trim() || undefined,
      });

      const out = res.data?.data || {};
      const nextDeskripsi = Array.isArray(out.deskripsiKriteria)
        ? out.deskripsiKriteria.map((d, i) => ({
            id: `ai_d_${Date.now()}_${i}`,
            kriteria: d.kriteria || '',
            memadai: Boolean(d.memadaiDefault ?? true),
          }))
        : formData.deskripsiKriteria;

      const nextRubrik = Array.isArray(out.rubrikItems)
        ? out.rubrikItems.map((r, i) => ({
            id: `ai_r_${Date.now()}_${i}`,
            kriteria: r.kriteria || '',
            perluBimbingan: r.perluBimbingan || '',
            cukup: r.cukup || '',
            baik: r.baik || '',
            sangatBaik: r.sangatBaik || '',
          }))
        : formData.rubrikItems;

      setFormData((prev) => ({
        ...prev,
        tujuanPembelajaran:
          out.tujuanPembelajaranDisempurnakan?.trim() || prev.tujuanPembelajaran,
        deskripsiKriteria: nextDeskripsi,
        rubrikItems: nextRubrik,
        catatanTindakLanjut: out.catatanTindakLanjut || prev.catatanTindakLanjut,
      }));

      if (res.data?.quota) {
        setAiStatus((prev) => (prev ? { ...prev, ...res.data.quota } : res.data.quota));
      }
      notify('success', `Kriteria KKTP berhasil disusun (${res.data?.model || 'Gemini'}).`);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menyusun KKTP dengan Gemini API.'));
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(buildKktpPlainText(formData));
      setCopied(true);
      notify('success', 'Teks KKTP disalin ke papan klip.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('error', 'Browser menolak akses clipboard.');
    }
  };

  const handleExportPdf = () => {
    setBusyAction('pdf');
    try {
      const fn = exportKktpPdf(formData);
      notify('success', `File PDF diunduh: ${fn}`);
    } catch (err) {
      notify('error', err.message || 'Gagal membuat PDF.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportDocx = async () => {
    setBusyAction('docx');
    try {
      const fn = await exportKktpDocx(formData);
      notify('success', `File Word (.docx) diunduh: ${fn}`);
    } catch (err) {
      notify('error', err.message || 'Gagal membuat dokumen Word.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSavePustaka = async () => {
    setBusyAction('pustaka');
    try {
      const mapel = resolveMapelName(formData);
      // Bersihkan TTD & stempel pribadi sebelum disimpan ke pustaka bersama
      const sanitizedJson = {
        ...formData,
        tandaTanganKepalaSekolah: '',
        stempelSekolah: '',
        tandaTanganGuru: '',
      };
      await savePustakaDokumen({
        jenis_dokumen: 'KKTP',
        mata_pelajaran: mapel,
        fase_kelas: formData.faseKelasSemester,
        tahun_ajaran: formData.tahunAjaran,
        judul: `KKTP ${mapel} (${formData.faseKelasSemester})`,
        konten_json: sanitizedJson,
        is_shared: true,
      });
      notify('success', 'KKTP disimpan ke Pustaka Sekolah agar dapat dipakai ulang.');
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menyimpan ke Pustaka Sekolah.'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveToNextcloud = async (fmt = 'pdf') => {
    if (isAdmin) {
      notify('error', 'Untuk mengunggah ke Nextcloud sebagai Admin, gunakan menu Arsip Pegawai.');
      return;
    }
    setBusyAction('arsip');
    try {
      const mapel = resolveMapelName(formData);
      const baseName = sanitizeBaseFilename('KKTP', mapel, formData.tahunAjaran);
      const blob =
        fmt === 'docx' ? await buildKktpDocxBlob(formData) : buildKktpPdfBlob(formData);
      const ext = fmt === 'docx' ? 'docx' : 'pdf';
      const fileObj = new File([blob], `${baseName}.${ext}`, {
        type:
          fmt === 'docx'
            ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            : 'application/pdf',
      });

      const fd = new FormData();
      fd.append('file', fileObj);
      fd.append('kategori', 'PERANGKAT_AJAR');
      fd.append('jenis_dokumen', 'kktp');
      fd.append('judul', `KKTP ${mapel} - ${formData.faseKelasSemester}`);
      fd.append('tahun', formData.tahunAjaran);

      await uploadArsipFile(fd);
      notify('success', `Dokumen ${ext.toUpperCase()} langsung tersimpan ke folder Perangkat Ajar Nextcloud Anda.`);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menyimpan KKTP ke Arsip Nextcloud.'));
    } finally {
      setBusyAction(null);
    }
  };

  const resolvedMapel = resolveMapelName(formData);
  const resolvedAsesmen = resolveAsesmenName(formData);
  const titimangsaText = `${formData.kotaTitimangsa || 'Jakarta'}, ${
    formatTanggalIndonesia(formData.tanggalTitimangsa) || '-'
  }`;

  return (
    <div className="space-y-4">
      {/* Header Toolbar Atas Editor */}
      <section className="no-print flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Generator KKTP (Kriteria Ketercapaian Tujuan Pembelajaran)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Susun otomatis dengan Gemini AI atau edit manual, lalu unduh Word (.docx), PDF, dan arsipkan ke Nextcloud.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Pilih contoh cepat KKTP"
            defaultValue=""
            onChange={(e) => {
              handleLoadPreset(e.target.value);
              e.target.value = '';
            }}
            className="min-h-11 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="" disabled>
              Muat Contoh Cepat...
            </option>
            {KKTP_PRESETS.map((p, idx) => (
              <option key={p.name} value={idx}>
                {p.name}
              </option>
            ))}
          </select>

          <button type="button" onClick={() => setShowGuide(true)} className={uiBtnSecondary}>
            Petunjuk &amp; Rumus
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Kembalikan formulir KKTP ke kondisi awal?')) {
                setFormData(createDefaultFormData(user));
                notify('info', 'Formulir KKTP direset.');
              }
            }}
            className="min-h-11 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 cursor-pointer"
          >
            Reset
          </button>
        </div>
      </section>

      {/* Switch Mobile Formulir vs Preview */}
      <div className="no-print grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 lg:hidden dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setMobilePane('input')}
          className={`min-h-11 rounded-lg text-xs font-bold cursor-pointer ${
            mobilePane === 'input'
              ? 'bg-[#0a4ea0] text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Formulir Input
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`min-h-11 rounded-lg text-xs font-bold cursor-pointer ${
            mobilePane === 'preview'
              ? 'bg-[#0a4ea0] text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Pratinjau A4
        </button>
      </div>

      {/* Meja Kerja 2 Kolom */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* PANEL KIRI: WIZARD 4 STEP */}
        <section
          aria-label="Formulir KKTP"
          className={`no-print rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900 ${
            mobilePane === 'input' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Tab 4 Langkah */}
          <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:grid-cols-4 dark:border-slate-700 dark:bg-slate-800">
            {STEPS.map((st) => {
              const active = activeStep === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStep(st.id)}
                  className={`min-h-11 rounded-lg px-2 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0a4ea0] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          {activeStep === 'identitas' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="kktp-sekolah" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  1. Nama Sekolah
                </label>
                <input
                  id="kktp-sekolah"
                  type="text"
                  value={formData.namaSekolah}
                  onChange={(e) => setField('namaSekolah', e.target.value)}
                  className={uiInput}
                />
              </div>

              <div>
                <label htmlFor="kktp-mapel" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  2. Mata Pelajaran
                </label>
                <select
                  id="kktp-mapel"
                  value={formData.mataPelajaran}
                  onChange={(e) => setField('mataPelajaran', e.target.value)}
                  className={uiInput}
                >
                  {MAPEL_SD_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                {formData.mataPelajaran === 'Muatan Lokal Lainnya' && (
                  <input
                    type="text"
                    value={formData.mataPelajaranCustom}
                    onChange={(e) => setField('mataPelajaranCustom', e.target.value)}
                    placeholder="Tuliskan nama mata pelajaran muatan lokal..."
                    className={`${uiInput} mt-2`}
                  />
                )}
              </div>

              <div>
                <label htmlFor="kktp-fase" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  3. Fase / Kelas / Semester
                </label>
                <select
                  id="kktp-fase"
                  value={formData.faseKelasSemester}
                  onChange={(e) => setField('faseKelasSemester', e.target.value)}
                  className={uiInput}
                >
                  {FASE_KELAS_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="kktp-ta" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  4. Tahun Ajaran
                </label>
                <input
                  id="kktp-ta"
                  type="text"
                  value={formData.tahunAjaran}
                  onChange={(e) => setField('tahunAjaran', e.target.value)}
                  placeholder="2026/2027"
                  className={uiInput}
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStep('tujuan')}
                  className={uiBtnPrimary}
                >
                  Lanjut: Tujuan &amp; Asesmen
                </button>
              </div>
            </div>
          )}

          {activeStep === 'tujuan' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="kktp-topik" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  5. Topik / Pokok Materi (Untuk Konteks AI)
                </label>
                <input
                  id="kktp-topik"
                  type="text"
                  value={formData.topikMateri}
                  onChange={(e) => setField('topikMateri', e.target.value)}
                  placeholder="Contoh: Bagian Tubuh Tumbuhan / Perkalian Pecahan"
                  className={uiInput}
                />
              </div>

              <div>
                <label htmlFor="kktp-tp" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  6. Tujuan Pembelajaran (TP)
                </label>
                <textarea
                  id="kktp-tp"
                  rows={4}
                  value={formData.tujuanPembelajaran}
                  onChange={(e) => setField('tujuanPembelajaran', e.target.value)}
                  placeholder="Tuliskan tujuan pembelajaran yang diukur..."
                  className={`${uiInput} min-h-[110px]`}
                />
              </div>

              <div>
                <label htmlFor="kktp-asesmen" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  7. Bentuk Asesmen
                </label>
                <select
                  id="kktp-asesmen"
                  value={formData.bentukAsesmen}
                  onChange={(e) => setField('bentukAsesmen', e.target.value)}
                  className={uiInput}
                >
                  {BENTUK_ASESMEN_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                  <option value="Lainnya">Lainnya (Ketik Sendiri)...</option>
                </select>
                {formData.bentukAsesmen === 'Lainnya' && (
                  <input
                    type="text"
                    value={formData.bentukAsesmenCustom}
                    onChange={(e) => setField('bentukAsesmenCustom', e.target.value)}
                    placeholder="Tuliskan bentuk asesmen..."
                    className={`${uiInput} mt-2`}
                  />
                )}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStep('identitas')}
                  className={uiBtnSecondary}
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep('pendekatan')}
                  className={uiBtnPrimary}
                >
                  Lanjut: Pendekatan KKTP
                </button>
              </div>
            </div>
          )}

          {activeStep === 'pendekatan' && (
            <div className="space-y-4">
              {/* Panel Generate Gemini AI */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2.5 dark:border-blue-900 dark:bg-blue-950/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#0a4ea0] dark:text-blue-300">
                      Bantuan Penyusunan Gemini AI (Kurikulum Merdeka)
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {aiStatus
                        ? aiStatus.server_key_configured
                          ? `Sisa kuota AI sekolah hari ini: ${aiStatus.remaining_today} / ${aiStatus.daily_limit} kali`
                          : 'API Key server belum dipasang (masih bisa edit manual atau pakai key pribadi).'
                        : 'Siap menyusun indikator & rubrik spesifik sesuai TP.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={generatingAi}
                    onClick={handleGenerateAi}
                    className={uiBtnPrimary}
                  >
                    {generatingAi && <Spinner />}
                    <span>{generatingAi ? 'Menyusun...' : 'Susun Kriteria dengan AI'}</span>
                  </button>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowCustomKey((s) => !s)}
                    className="text-[11px] font-bold text-[#0a4ea0] underline dark:text-blue-300 cursor-pointer"
                  >
                    {showCustomKey
                      ? 'Sembunyikan API Key Pribadi'
                      : 'Opsional: Gunakan API Key Gemini Pribadi (tanpa kuota sekolah)'}
                  </button>
                  {showCustomKey && (
                    <input
                      type="password"
                      value={customApiKey}
                      onChange={(e) => setCustomApiKey(e.target.value)}
                      placeholder="Tempel AIza... milik pribadi (hanya dipakai di sesi ini, tidak disimpan)"
                      className={`${uiInput} mt-1.5`}
                    />
                  )}
                </div>
              </div>

              {/* Pilihan Pendekatan */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  8. Model Pendekatan KKTP
                </span>
                <div className="space-y-2">
                  {KKTP_APPROACH_OPTIONS.map((opt) => {
                    const checked = formData.pendekatanKKTP === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ${
                          checked
                            ? 'border-[#0a4ea0] bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="pendekatanKKTP"
                          value={opt.id}
                          checked={checked}
                          onChange={() => setField('pendekatanKKTP', opt.id)}
                          className="mt-1 h-4 w-4 accent-[#0a4ea0]"
                        />
                        <div>
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {opt.label}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">
                            {opt.desc}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Ambang Batas untuk Interval Nilai */}
              {formData.pendekatanKKTP !== 'Deskripsi Kriteria' && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="kktp-ambang" className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Nilai Ambang Batas Ketuntasan
                    </label>
                    <input
                      id="kktp-ambang"
                      type="number"
                      min={40}
                      max={95}
                      value={formData.nilaiAmbangBatas}
                      onChange={(e) => setField('nilaiAmbangBatas', Number(e.target.value) || 70)}
                      className="min-h-11 w-20 rounded-lg border border-[#0a4ea0] bg-white text-center text-sm font-extrabold text-slate-900 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[65, 70, 75, 80].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setField('nilaiAmbangBatas', v)}
                        className={`min-h-9 rounded-md border px-2.5 text-xs font-bold cursor-pointer ${
                          Number(formData.nilaiAmbangBatas) === v
                            ? 'border-[#0a4ea0] bg-[#0a4ea0] text-white'
                            : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Editor Deskripsi Kriteria */}
              {formData.pendekatanKKTP === 'Deskripsi Kriteria' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Daftar Indikator Kriteria
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setField('deskripsiKriteria', [
                          ...(formData.deskripsiKriteria || []),
                          { id: `d_${Date.now()}`, kriteria: '', memadai: true },
                        ])
                      }
                      className="min-h-10 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-800 cursor-pointer"
                    >
                      + Tambah Baris
                    </button>
                  </div>
                  {(formData.deskripsiKriteria || []).map((row, idx) => (
                    <div
                      key={row.id}
                      className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-500">{idx + 1}.</span>
                        <input
                          type="text"
                          value={row.kriteria}
                          onChange={(e) =>
                            setField(
                              'deskripsiKriteria',
                              formData.deskripsiKriteria.map((item) =>
                                item.id === row.id ? { ...item, kriteria: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Tuliskan kriteria ketercapaian..."
                          className={uiInput}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (formData.deskripsiKriteria.length <= 1) return;
                            setField(
                              'deskripsiKriteria',
                              formData.deskripsiKriteria.filter((item) => item.id !== row.id)
                            );
                          }}
                          className="min-h-11 rounded border border-rose-200 px-2.5 text-xs font-bold text-rose-700 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={Boolean(row.memadai)}
                          onChange={(e) =>
                            setField(
                              'deskripsiKriteria',
                              formData.deskripsiKriteria.map((item) =>
                                item.id === row.id ? { ...item, memadai: e.target.checked } : item
                              )
                            )
                          }
                          className="h-4 w-4 accent-[#0a4ea0]"
                        />
                        <span>Centang contoh status Memadai</span>
                      </label>
                    </div>
                  ))}
                </div>
              )}

              {/* Editor Rubrik 4 Skala */}
              {formData.pendekatanKKTP === 'Rubrik dan Interval Nilai' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Kriteria &amp; Deskriptor Rubrik (Skor 1-4)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setField('rubrikItems', [
                          ...(formData.rubrikItems || []),
                          {
                            id: `r_${Date.now()}`,
                            kriteria: `Kriteria ${formData.rubrikItems.length + 1}`,
                            perluBimbingan: '',
                            cukup: '',
                            baik: '',
                            sangatBaik: '',
                          },
                        ])
                      }
                      className="min-h-10 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-800 cursor-pointer"
                    >
                      + Tambah Kriteria
                    </button>
                  </div>

                  {(formData.rubrikItems || []).map((r, idx) => (
                    <div
                      key={r.id}
                      className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-[#0a4ea0]">{idx + 1}.</span>
                        <input
                          type="text"
                          value={r.kriteria}
                          onChange={(e) =>
                            setField(
                              'rubrikItems',
                              formData.rubrikItems.map((it) =>
                                it.id === r.id ? { ...it, kriteria: e.target.value } : it
                              )
                            )
                          }
                          placeholder="Nama Aspek Kriteria"
                          className={uiInput}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (formData.rubrikItems.length <= 1) return;
                            setField(
                              'rubrikItems',
                              formData.rubrikItems.filter((it) => it.id !== r.id)
                            );
                          }}
                          className="min-h-11 rounded border border-rose-200 px-2.5 text-xs font-bold text-rose-700 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {[
                          ['perluBimbingan', 'Perlu Bimbingan (1)'],
                          ['cukup', 'Cukup (2)'],
                          ['baik', 'Baik (3)'],
                          ['sangatBaik', 'Sangat Baik (4)'],
                        ].map(([k, lbl]) => (
                          <div key={k}>
                            <label className="mb-0.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                              {lbl}
                            </label>
                            <textarea
                              rows={2}
                              value={r[k]}
                              onChange={(e) =>
                                setField(
                                  'rubrikItems',
                                  formData.rubrikItems.map((it) =>
                                    it.id === r.id ? { ...it, [k]: e.target.value } : it
                                  )
                                )
                              }
                              className="w-full rounded-md border border-slate-300 bg-white p-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label htmlFor="kktp-tl" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Catatan Tindak Lanjut (Opsional)
                </label>
                <textarea
                  id="kktp-tl"
                  rows={2}
                  value={formData.catatanTindakLanjut}
                  onChange={(e) => setField('catatanTindakLanjut', e.target.value)}
                  placeholder="Rencana pengayaan dan remedial singkat..."
                  className={uiInput}
                />
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStep('tujuan')}
                  className={uiBtnSecondary}
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep('ttd')}
                  className={uiBtnPrimary}
                >
                  Lanjut: Pengesahan
                </button>
              </div>
            </div>
          )}

          {activeStep === 'ttd' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="kktp-kota" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Kota Titimangsa
                  </label>
                  <input
                    id="kktp-kota"
                    type="text"
                    value={formData.kotaTitimangsa}
                    onChange={(e) => setField('kotaTitimangsa', e.target.value)}
                    className={uiInput}
                  />
                </div>
                <div>
                  <label htmlFor="kktp-tgl" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Tanggal Penetapan
                  </label>
                  <input
                    id="kktp-tgl"
                    type="date"
                    value={formData.tanggalTitimangsa}
                    onChange={(e) => setField('tanggalTitimangsa', e.target.value)}
                    className={uiInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="kktp-ks" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    id="kktp-ks"
                    type="text"
                    value={formData.namaKepalaSekolah}
                    onChange={(e) => setField('namaKepalaSekolah', e.target.value)}
                    className={uiInput}
                  />
                </div>
                <div>
                  <label htmlFor="kktp-nip-ks" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    NIP Kepala Sekolah
                  </label>
                  <input
                    id="kktp-nip-ks"
                    type="text"
                    value={formData.nipKepalaSekolah}
                    onChange={(e) => setField('nipKepalaSekolah', e.target.value)}
                    className={uiInput}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="kktp-guru" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Nama Guru Pengampu
                  </label>
                  <input
                    id="kktp-guru"
                    type="text"
                    value={formData.namaGuru}
                    onChange={(e) => setField('namaGuru', e.target.value)}
                    className={uiInput}
                  />
                </div>
                <div>
                  <label htmlFor="kktp-nip-guru" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    NIP / NIKKI Guru
                  </label>
                  <input
                    id="kktp-nip-guru"
                    type="text"
                    value={formData.nipGuru}
                    onChange={(e) => setField('nipGuru', e.target.value)}
                    className={uiInput}
                  />
                </div>
              </div>

              <SignatureUploadBox
                id="kktp-ttd-ks-up"
                label="Tanda Tangan Kepala Sekolah"
                value={formData.tandaTanganKepalaSekolah}
                onChange={(val) => setField('tandaTanganKepalaSekolah', val)}
              />
              <SignatureUploadBox
                id="kktp-stempel-up"
                label="Stempel Resmi Sekolah"
                value={formData.stempelSekolah}
                onChange={(val) => setField('stempelSekolah', val)}
              />
              <SignatureUploadBox
                id="kktp-ttd-guru-up"
                label="Tanda Tangan Guru"
                value={formData.tandaTanganGuru}
                onChange={(val) => setField('tandaTanganGuru', val)}
              />

              <div className="flex justify-start pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStep('pendekatan')}
                  className={uiBtnSecondary}
                >
                  Kembali ke Pendekatan
                </button>
              </div>
            </div>
          )}
        </section>

        {/* PANEL KANAN: PRATINJAU A4 LIVE (SELALU PUTIH KERTAS) */}
        <section
          aria-label="Pratinjau Kertas A4 KKTP"
          className={`space-y-3 lg:col-span-7 lg:sticky lg:top-4 ${
            mobilePane === 'preview' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              Pratinjau Dokumen A4 (Arial, Margin 2 cm)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(50, z - 10))}
                aria-label="Perkecil zoom"
                className="min-h-10 min-w-10 rounded-md border border-slate-300 bg-white text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                -
              </button>
              <span className="w-11 text-center font-mono text-xs font-bold">{zoom}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(130, z + 10))}
                aria-label="Perbesar zoom"
                className="min-h-10 min-w-10 rounded-md border border-slate-300 bg-white text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setZoom(85)}
                className="min-h-10 rounded-md border border-slate-300 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="flex max-h-[72vh] justify-center overflow-auto rounded-xl border border-slate-300 bg-slate-200 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: 'top center',
              }}
            >
              <div
                className="a4-print-sheet w-[794px] min-h-[1123px] border border-slate-300 bg-white p-[75px] text-slate-900 shadow-lg"
                style={{ fontFamily: 'Arial, sans-serif', lineHeight: 1.35 }}
              >
                <div className="mb-5 border-b-2 border-[#0a4ea0] pb-3 text-center">
                  <h3 className="text-[14px] font-bold uppercase tracking-wide">
                    KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)
                  </h3>
                  <p className="mt-0.5 text-[12px] font-bold uppercase">
                    {formData.namaSekolah || 'SDN Ragunan 14 Pagi'}
                  </p>
                </div>

                <table className="mb-5 w-full text-left text-[12px]">
                  <tbody>
                    {[
                      ['Nama Sekolah', formData.namaSekolah || '-'],
                      ['Mata Pelajaran', resolvedMapel],
                      ['Fase / Kelas / Semester', formData.faseKelasSemester],
                      ['Tahun Ajaran', formData.tahunAjaran],
                    ].map(([k, v]) => (
                      <tr key={k}>
                        <td className="w-44 py-0.5 font-bold">{k}</td>
                        <td className="w-3 py-0.5">:</td>
                        <td className="py-0.5">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mb-3.5 text-[12px]">
                  <p className="font-bold">A. Tujuan Pembelajaran</p>
                  <p className="mt-0.5 pl-4 text-justify">{formData.tujuanPembelajaran || '-'}</p>
                </div>

                <div className="mb-3.5 text-[12px]">
                  <p className="font-bold">B. Bentuk Asesmen</p>
                  <p className="mt-0.5 pl-4">{resolvedAsesmen}</p>
                </div>

                <div className="mb-3.5 text-[12px]">
                  <p className="font-bold">C. Pendekatan KKTP</p>
                  <p className="mt-0.5 pl-4">
                    {formData.pendekatanKKTP}{' '}
                    {formData.pendekatanKKTP !== 'Deskripsi Kriteria' && (
                      <span className="italic text-slate-600">
                        (Ambang Batas Ketuntasan: <strong>{formData.nilaiAmbangBatas}</strong>)
                      </span>
                    )}
                  </p>
                </div>

                <div className="mb-6 text-[12px]">
                  <p className="mb-2 font-bold">
                    D. Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)
                  </p>

                  {formData.pendekatanKKTP === 'Deskripsi Kriteria' && (
                    <table className="w-full border-collapse border border-black text-[11px]">
                      <thead>
                        <tr className="bg-slate-100 text-center font-bold">
                          <th className="w-10 border border-black px-2 py-1.5">No</th>
                          <th className="border border-black px-2 py-1.5 text-left">Kriteria Ketercapaian</th>
                          <th className="w-24 border border-black px-2 py-1.5">Memadai</th>
                          <th className="w-28 border border-black px-2 py-1.5">Belum Memadai</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(formData.deskripsiKriteria || []).map((row, idx) => (
                          <tr key={row.id}>
                            <td className="border border-black px-2 py-1.5 text-center">{idx + 1}</td>
                            <td className="border border-black px-2 py-1.5">{row.kriteria || '-'}</td>
                            <td className="border border-black px-2 py-1.5 text-center font-bold">
                              {row.memadai ? 'Ya' : '-'}
                            </td>
                            <td className="border border-black px-2 py-1.5 text-center font-bold">
                              {!row.memadai ? 'Ya' : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {formData.pendekatanKKTP !== 'Deskripsi Kriteria' && (
                    <div className="space-y-4">
                      {formData.pendekatanKKTP === 'Rubrik dan Interval Nilai' && (
                        <div>
                          <p className="mb-1 text-[11.5px] font-bold">1. Tabel Rubrik Penilaian</p>
                          <table className="w-full border-collapse border border-black text-[10.5px]">
                            <thead>
                              <tr className="bg-slate-100 text-center font-bold">
                                <th className="w-8 border border-black p-1">No</th>
                                <th className="w-36 border border-black p-1">Kriteria</th>
                                <th className="border border-black bg-rose-50 p-1">Perlu Bimbingan (1)</th>
                                <th className="border border-black bg-amber-50 p-1">Cukup (2)</th>
                                <th className="border border-black bg-blue-50 p-1">Baik (3)</th>
                                <th className="border border-black bg-emerald-50 p-1">Sangat Baik (4)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(formData.rubrikItems || []).map((r, idx) => (
                                <tr key={r.id}>
                                  <td className="border border-black p-1 text-center">{idx + 1}</td>
                                  <td className="border border-black p-1 font-semibold">{r.kriteria}</td>
                                  <td className="border border-black p-1">{r.perluBimbingan}</td>
                                  <td className="border border-black p-1">{r.cukup}</td>
                                  <td className="border border-black p-1">{r.baik}</td>
                                  <td className="border border-black p-1">{r.sangatBaik}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <p className="mt-1 text-[10.5px] italic text-slate-700">
                            Pedoman Penskoran: Nilai Akhir = (Total Skor Perolehan / {(formData.rubrikItems || []).length * 4}) x 100
                          </p>
                        </div>
                      )}

                      <div>
                        <p className="mb-1 text-[11.5px] font-bold">
                          {formData.pendekatanKKTP === 'Rubrik dan Interval Nilai'
                            ? '2. Tabel Interval Nilai & Tindak Lanjut'
                            : 'Tabel Interval Nilai & Tindak Lanjut'}
                        </p>
                        <table className="w-full border-collapse border border-black text-[11px]">
                          <thead>
                            <tr className="bg-slate-100 text-center font-bold">
                              <th className="w-28 border border-black px-2 py-1.5">Interval Nilai</th>
                              <th className="w-32 border border-black px-2 py-1.5">Predikat</th>
                              <th className="border border-black px-2 py-1.5 text-left">Keterangan / Tindak Lanjut</th>
                            </tr>
                          </thead>
                          <tbody>
                            {intervals.map((row) => (
                              <tr key={row.label}>
                                <td className="border border-black px-2 py-1.5 text-center font-bold">
                                  {row.min} - {row.max}
                                </td>
                                <td className="border border-black px-2 py-1.5 text-center font-bold">
                                  {row.label}
                                </td>
                                <td className="border border-black px-2 py-1.5">{row.tindakLanjut}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {formData.catatanTindakLanjut?.trim() && (
                  <div className="mb-6 text-[12px]">
                    <p className="font-bold">Catatan Tindak Lanjut</p>
                    <p className="mt-0.5 pl-4 text-justify">{formData.catatanTindakLanjut}</p>
                  </div>
                )}

                {/* Blok Pengesahan 2 Kolom */}
                <div className="mt-8 grid grid-cols-2 gap-8 text-[12px]">
                  <div>
                    <p>Mengetahui,</p>
                    <p>Kepala {formData.namaSekolah || 'Sekolah'}</p>
                    <div className="relative my-2 h-20">
                      {formData.tandaTanganKepalaSekolah && (
                        <img
                          src={formData.tandaTanganKepalaSekolah}
                          alt="TTD Kepala Sekolah"
                          className="relative z-10 h-16 w-36 object-contain"
                        />
                      )}
                      {formData.stempelSekolah && (
                        <img
                          src={formData.stempelSekolah}
                          alt="Stempel Sekolah"
                          className="pointer-events-none absolute -left-3 top-0 z-20 h-20 w-20 object-contain opacity-90"
                        />
                      )}
                    </div>
                    <p className="font-bold underline">
                      {formData.namaKepalaSekolah || '........................................'}
                    </p>
                    <p>NIP. {formData.nipKepalaSekolah || '-'}</p>
                  </div>

                  <div>
                    <p>{titimangsaText}</p>
                    <p>Guru Kelas / Mata Pelajaran,</p>
                    <div className="my-2 h-20">
                      {formData.tandaTanganGuru && (
                        <img
                          src={formData.tandaTanganGuru}
                          alt="TTD Guru"
                          className="h-16 w-36 object-contain"
                        />
                      )}
                    </div>
                    <p className="font-bold underline">
                      {formData.namaGuru || '........................................'}
                    </p>
                    <p>NIP/NIKKI. {formData.nipGuru || '-'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Action Bar Sticky Bawah */}
      <div className="no-print sticky bottom-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-md dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleCopyText} className={uiBtnSecondary}>
            {copied ? 'Tersalin!' : 'Salin Teks'}
          </button>
          <button type="button" onClick={() => window.print()} className={uiBtnSecondary}>
            Cetak
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={handleSavePustaka}
            className={uiBtnSecondary}
          >
            {busyAction === 'pustaka' && <Spinner />}
            <span>Simpan ke Pustaka</span>
          </button>

          {!isAdmin && (
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleSaveToNextcloud('pdf')}
              className={uiBtnSecondary}
            >
              {busyAction === 'arsip' && <Spinner />}
              <span>Simpan ke Arsip Nextcloud</span>
            </button>
          )}

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={handleExportDocx}
            className={uiBtnPrimary}
          >
            {busyAction === 'docx' && <Spinner />}
            <span>Unduh MS Word (.docx)</span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={handleExportPdf}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-rose-700 px-4 py-2 text-sm font-bold text-white hover:bg-rose-800 disabled:opacity-50 cursor-pointer"
          >
            {busyAction === 'pdf' && <Spinner />}
            <span>Unduh PDF</span>
          </button>
        </div>
      </div>

      {/* Modal Petunjuk & Rumus */}
      <Modal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title="Petunjuk & Rumus KKTP Kurikulum Merdeka"
      >
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          <p>
            <strong>1. Pendekatan KKTP:</strong> Anda dapat memilih <em>Deskripsi Kriteria</em>,{' '}
            <em>Interval Nilai</em>, maupun <em>Rubrik &amp; Interval Nilai</em>.
          </p>
          <p>
            <strong>2. Rumus Interval Otomatis:</strong> Dari Nilai Ambang Batas Ketuntasan, rentang dihitung dengan rumus{' '}
            <code>Lebar = Math.floor((100 - Ambang) / 3)</code> menjadi 4 skala: Kurang, Cukup, Baik, dan Sangat Baik.
          </p>
          <p>
            <strong>3. Tombol Susun Kriteria dengan AI:</strong> Mengirim konteks Mapel, Fase/Kelas, Topik, dan TP ke Gemini API di server sekolah (tanpa mengirim NIP atau data pribadi).
          </p>
        </div>
      </Modal>
    </div>
  );
}
