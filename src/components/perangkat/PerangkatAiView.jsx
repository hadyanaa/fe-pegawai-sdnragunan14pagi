import React, { useEffect, useState } from 'react';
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
  FASE_KELAS_OPTIONS,
  MAPEL_SD_OPTIONS,
  formatTanggalIndonesia,
  getCurrentAcademicYear,
  getTodayIsoDate,
} from '../../utils/kurikulumConstants';
import { sanitizeBaseFilename } from '../../utils/kktpExport';
import {
  buildPerangkatPdfBlob,
  exportPerangkatDocx,
  exportPerangkatPdf,
} from '../../utils/perangkatAiExport';
import { Spinner, uiBtnPrimary, uiBtnSecondary, uiInput } from '../ui/Modal';

const DOC_TYPES = [
  { id: 'MODUL_AJAR', label: 'Modul Ajar / RPP', desc: 'Rencana pembelajaran lengkap beserta asesmen & tindak lanjut.' },
  { id: 'ATP_PROTA', label: 'ATP, Prota & Promes', desc: 'Pemetaan unit tujuan pembelajaran, alokasi JP, dan jadwal semester.' },
  { id: 'KISI_SOAL', label: 'Kisi-Kisi & Soal + Kunci', desc: 'Tabel kisi-kisi, soal PG/Isian/Uraian siap cetak, beserta kunci jawaban.' },
  { id: 'LKPD', label: 'LKPD (Lembar Kerja)', desc: 'Lembar aktivitas terpandu siswa untuk diskusi atau praktik.' },
];

const BLANK_TEMPLATES = {
  MODUL_AJAR: {
    judulModul: 'Modul Ajar Pembelajaran Mendalam',
    alokasiWaktu: '2 x 35 Menit',
    capaianPembelajaran: 'Peserta didik memahami konsep utama materi sesuai fase pembelajaran.',
    tujuanPembelajaran: ['Menjelaskan konsep inti materi pembelajaran secara runtut.'],
    dimensiProfilLulusan: ['Bernalar Kritis', 'Mandiri', 'Gotong Royong'],
    pemahamanBermakna: 'Materi pembelajaran membantu siswa memahami fenomena di sekitar mereka.',
    pertanyaanPemantik: ['Apa yang kalian ketahui tentang topik hari ini?'],
    saranaPrasarana: ['Buku siswa, papan tulis, alat peraga sederhana'],
    kegiatanPembelajaran: {
      pendahuluan: ['Guru membuka pembelajaran dengan salam, doa, dan apersepsi.'],
      inti: ['Siswa mengamati bahan ajar, berdiskusi kelompok, dan mempresentasikan hasil.'],
      penutup: ['Guru bersama siswa menyimpulkan materi dan melakukan refleksi singkat.'],
    },
    asesmen: {
      diagnostik: 'Tanya jawab singkat di awal kegiatan.',
      formatif: 'Observasi keaktifan diskusi dan lembar latihan.',
      sumatif: 'Tes tertulis di akhir lingkup materi.',
    },
    pengayaanRemedial: {
      pengayaan: 'Memberikan soal tantangan atau proyek mini.',
      remedial: 'Pendampingan ulang menggunakan contoh konkret.',
    },
  },
  ATP_PROTA: {
    judulDokumen: 'Alur Tujuan Pembelajaran (ATP) & Pemetaan Semester',
    capaianPembelajaranUmum: 'Capaian pembelajaran fase disesuaikan dengan kebutuhan satuan pendidikan.',
    daftarUnit: [
      {
        kodeTp: 'TP.1',
        materiPokok: 'Materi Pokok Unit 1',
        tujuanPembelajaran: 'Peserta didik memahami konsep awal materi secara mandiri.',
        alurMateri: 'Pengenalan konsep dan contoh nyata.',
        alokasiJp: 6,
        bulanPerkiraan: 'Juli / Minggu 3-4',
        dimensiProfil: 'Bernalar Kritis',
      },
    ],
  },
  KISI_SOAL: {
    judulPaket: 'Asesmen Formatif Harian',
    petunjukUmum: 'Tulislah nama lengkap dan kelas pada lembar jawaban sebelum mengerjakan soal.',
    kisiKisi: [
      { nomor: 1, indikatorSoal: 'Menentukan konsep dasar materi yang dipelajari.', bentuk: 'PG', levelKognitif: 'C2' },
    ],
    soalPg: [
      {
        nomor: 1,
        pertanyaan: 'Contoh pertanyaan pilihan ganda untuk disesuaikan guru...',
        pilihan: { A: 'Pilihan A', B: 'Pilihan B', C: 'Pilihan C', D: 'Pilihan D' },
        kunci: 'A',
        pembahasan: 'Penjelasan singkat kunci jawaban.',
      },
    ],
    soalIsian: [{ nomor: 1, pertanyaan: 'Isilah titik-titik berikut dengan jawaban tepat: ...', kunci: 'Contoh jawaban' }],
    soalUraian: [{ nomor: 1, pertanyaan: 'Jelaskan menurut pemahamanmu...', kunci: 'Sesuai rubrik penilaian.', skorMaksimal: 5 }],
  },
  LKPD: {
    judulLkpd: 'Lembar Kerja Peserta Didik (LKPD)',
    tujuanKegiatan: 'Siswa dapat mengeksplorasi materi pembelajaran melalui kegiatan terpandu.',
    petunjukBelajar: ['Berdoalah sebelum memulai kegiatan.', 'Bacalah setiap langkah dengan cermat.'],
    alatDanBahan: ['Alat tulis', 'Buku catatan'],
    langkahKegiatan: ['Amati permasalahan yang diberikan guru.', 'Diskusikan bersama kelompok dan tuliskan hasilnya.'],
    pertanyaanDiskusi: [{ nomor: 1, pertanyaan: 'Apa temuan utama kelompokmu?', catatanKunci: 'Menjelaskan inti temuan.' }],
    refleksiSiswa: 'Hal apa yang paling menarik dari kegiatan hari ini?',
  },
};

export default function PerangkatAiView({ loadedProject }) {
  const { user } = useAuth();
  const notify = useToast();
  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const hasLoadedPerangkat = Boolean(
    loadedProject && loadedProject.jenis_dokumen !== 'KKTP' && loadedProject.konten_json
  );
  const initialJenis = hasLoadedPerangkat ? loadedProject.jenis_dokumen : 'MODUL_AJAR';
  const initialContent = hasLoadedPerangkat
    ? loadedProject.konten_json.content || loadedProject.konten_json
    : BLANK_TEMPLATES.MODUL_AJAR;

  const [jenisDokumen, setJenisDokumen] = useState(initialJenis);
  const [meta, setMeta] = useState(() => ({
    namaSekolah: 'SDN Ragunan 14 Pagi',
    mataPelajaran: MAPEL_SD_OPTIONS[1],
    faseKelasSemester: FASE_KELAS_OPTIONS[6],
    tahunAjaran: getCurrentAcademicYear(),
    topik: '',
    tujuanPembelajaran: '',
    alokasiWaktu: '2 x 35 Menit',
    modelPembelajaran: 'Pembelajaran Mendalam (Deep Learning)',
    jumlahUnit: 6,
    jenisPenilaian: 'Asesmen Sumatif Lingkup Materi',
    jumlahPg: 5,
    jumlahIsian: 3,
    jumlahUraian: 2,
    modelKerja: 'Kelompok Kecil (3-4 siswa)',
    kotaTitimangsa: 'Jakarta',
    tanggalTitimangsa: getTodayIsoDate(),
    namaKepalaSekolah: '',
    nipKepalaSekolah: '',
    namaGuru: user?.nama_guru && user.role !== 'ADMIN' ? user.nama_guru : '',
    nipGuru: user?.nip_nikki || '',
    ...(hasLoadedPerangkat && loadedProject.konten_json.meta ? loadedProject.konten_json.meta : {}),
  }));

  const [content, setContent] = useState(() => initialContent);
  const [jsonEditorText, setJsonEditorText] = useState(() => JSON.stringify(initialContent, null, 2));
  const [showRawEdit, setShowRawEdit] = useState(false);

  const [aiStatus, setAiStatus] = useState(null);
  const [customApiKey, setCustomApiKey] = useState('');
  const [showCustomKey, setShowCustomKey] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [busyAction, setBusyAction] = useState(null);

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
        setMeta((prev) => ({
          ...prev,
          namaSekolah: ps.nama_sekolah || prev.namaSekolah,
          kotaTitimangsa: ps.kota_titimangsa || prev.kotaTitimangsa,
          namaKepalaSekolah: ps.nama_kepsek || prev.namaKepalaSekolah,
          nipKepalaSekolah: ps.nip_kepsek || prev.nipKepalaSekolah,
          namaGuru: !isAdmin && d.nama_guru ? d.nama_guru : prev.namaGuru,
          nipGuru: !isAdmin && d.nip_nikki ? d.nip_nikki : prev.nipGuru,
        }));
      }
      if (aiRes?.data?.data) setAiStatus(aiRes.data.data);
    });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleSelectJenis = (nextJenis) => {
    setJenisDokumen(nextJenis);
    const tpl = BLANK_TEMPLATES[nextJenis];
    setContent(tpl);
    setJsonEditorText(JSON.stringify(tpl, null, 2));
  };

  const handleGenerate = async () => {
    if (!meta.topik.trim() && !meta.tujuanPembelajaran.trim()) {
      notify('error', 'Isi Topik / Pokok Materi atau Tujuan Pembelajaran terlebih dahulu.');
      return;
    }
    setGenerating(true);
    try {
      const res = await generateDokumenAi({
        jenis_dokumen: jenisDokumen,
        input: meta,
        custom_api_key: customApiKey.trim() || undefined,
      });
      const generated = res.data?.data;
      if (generated) {
        setContent(generated);
        setJsonEditorText(JSON.stringify(generated, null, 2));
      }
      if (res.data?.quota) {
        setAiStatus((prev) => (prev ? { ...prev, ...res.data.quota } : res.data.quota));
      }
      notify('success', `Dokumen berhasil disusun oleh ${res.data?.model || 'Gemini AI'}.`);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menyusun dokumen dengan Gemini AI.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleApplyRawJson = () => {
    try {
      const parsed = JSON.parse(jsonEditorText);
      setContent(parsed);
      setShowRawEdit(false);
      notify('success', 'Perubahan isi dokumen diterapkan ke pratinjau.');
    } catch {
      notify('error', 'Format JSON belum valid. Periksa tanda kutip atau koma.');
    }
  };

  const handleExportPdf = () => {
    setBusyAction('pdf');
    try {
      const fn = exportPerangkatPdf({ jenisDokumen, meta, content });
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
      const fn = await exportPerangkatDocx({ jenisDokumen, meta, content });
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
      const titleFromContent =
        content?.judulModul ||
        content?.judulDokumen ||
        content?.judulPaket ||
        content?.judulLkpd ||
        `${jenisDokumen} ${meta.mataPelajaran}`;

      await savePustakaDokumen({
        jenis_dokumen: jenisDokumen,
        mata_pelajaran: meta.mataPelajaran,
        fase_kelas: meta.faseKelasSemester,
        tahun_ajaran: meta.tahunAjaran,
        judul: `${titleFromContent} (${meta.faseKelasSemester})`,
        konten_json: { meta, content },
        is_shared: true,
      });
      notify('success', 'Dokumen disimpan ke Pustaka Sekolah.');
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menyimpan ke Pustaka Sekolah.'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveArsip = async () => {
    if (isAdmin) {
      notify('error', 'Admin dapat mengunggah arsip spesifik pegawai lewat menu Arsip Pegawai.');
      return;
    }
    setBusyAction('arsip');
    try {
      const blob = buildPerangkatPdfBlob({ jenisDokumen, meta, content });
      const base = sanitizeBaseFilename(jenisDokumen, meta.mataPelajaran, meta.tahunAjaran);
      const fileObj = new File([blob], `${base}.pdf`, { type: 'application/pdf' });
      const jenisCode =
        jenisDokumen === 'MODUL_AJAR'
          ? 'modul_ajar'
          : jenisDokumen === 'ATP_PROTA'
            ? 'atp_prota'
            : jenisDokumen === 'KISI_SOAL'
              ? 'kisi_soal'
              : 'lkpd';

      const fd = new FormData();
      fd.append('file', fileObj);
      fd.append('kategori', 'PERANGKAT_AJAR');
      fd.append('jenis_dokumen', jenisCode);
      fd.append('judul', `${jenisDokumen} ${meta.mataPelajaran} (${meta.faseKelasSemester})`);
      fd.append('tahun', meta.tahunAjaran);

      await uploadArsipFile(fd);
      notify('success', 'Dokumen PDF tersimpan ke folder Perangkat Ajar Nextcloud Anda.');
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menyimpan ke Nextcloud.'));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Pilihan Jenis Dokumen */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Generator Perangkat Ajar AI
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {aiStatus?.server_key_configured
                ? `Sisa kuota AI sekolah hari ini: ${aiStatus.remaining_today} / ${aiStatus.daily_limit} kali`
                : 'Susun Modul Ajar, ATP/Prota, Kisi-Kisi & Soal, serta LKPD siap ekspor Word dan PDF.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {DOC_TYPES.map((dt) => {
            const active = jenisDokumen === dt.id;
            return (
              <button
                key={dt.id}
                type="button"
                onClick={() => handleSelectJenis(dt.id)}
                className={`min-h-11 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0a4ea0] bg-blue-50 text-[#0a4ea0] dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200'
                }`}
              >
                <p className="text-xs font-extrabold">{dt.label}</p>
                <p className="mt-0.5 text-[11px] opacity-85">{dt.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* PANEL KIRI: PARAMETER INPUT */}
        <section className="no-print space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Konteks Materi &amp; Parameter
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pa-mapel" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Mata Pelajaran
              </label>
              <select
                id="pa-mapel"
                value={meta.mataPelajaran}
                onChange={(e) => setMeta((m) => ({ ...m, mataPelajaran: e.target.value }))}
                className={uiInput}
              >
                {MAPEL_SD_OPTIONS.filter((x) => x !== 'Muatan Lokal Lainnya').map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pa-fase" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Fase / Kelas / Semester
              </label>
              <select
                id="pa-fase"
                value={meta.faseKelasSemester}
                onChange={(e) => setMeta((m) => ({ ...m, faseKelasSemester: e.target.value }))}
                className={uiInput}
              >
                {FASE_KELAS_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pa-topik" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
              Topik / Pokok Materi
            </label>
            <input
              id="pa-topik"
              type="text"
              value={meta.topik}
              onChange={(e) => setMeta((m) => ({ ...m, topik: e.target.value }))}
              placeholder="Contoh: Siklus Air dan Pelestarian Lingkungan"
              className={uiInput}
            />
          </div>

          <div>
            <label htmlFor="pa-tp" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
              Tujuan Pembelajaran (Opsional bila Topik sudah jelas)
            </label>
            <textarea
              id="pa-tp"
              rows={3}
              value={meta.tujuanPembelajaran}
              onChange={(e) => setMeta((m) => ({ ...m, tujuanPembelajaran: e.target.value }))}
              placeholder="Tuliskan TP atau rincian materi yang diinginkan..."
              className={uiInput}
            />
          </div>

          {jenisDokumen === 'MODUL_AJAR' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pa-jp" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Alokasi Waktu
                </label>
                <input
                  id="pa-jp"
                  type="text"
                  value={meta.alokasiWaktu}
                  onChange={(e) => setMeta((m) => ({ ...m, alokasiWaktu: e.target.value }))}
                  className={uiInput}
                />
              </div>
              <div>
                <label htmlFor="pa-model" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Model Pembelajaran
                </label>
                <input
                  id="pa-model"
                  type="text"
                  value={meta.modelPembelajaran}
                  onChange={(e) => setMeta((m) => ({ ...m, modelPembelajaran: e.target.value }))}
                  className={uiInput}
                />
              </div>
            </div>
          )}

          {jenisDokumen === 'ATP_PROTA' && (
            <div>
              <label htmlFor="pa-unit" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Jumlah Unit / Lingkup Materi
              </label>
              <input
                id="pa-unit"
                type="number"
                min={3}
                max={12}
                value={meta.jumlahUnit}
                onChange={(e) => setMeta((m) => ({ ...m, jumlahUnit: Number(e.target.value) || 6 }))}
                className={uiInput}
              />
            </div>
          )}

          {jenisDokumen === 'KISI_SOAL' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="pa-jpen" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Jenis Penilaian
                </label>
                <input
                  id="pa-jpen"
                  type="text"
                  value={meta.jenisPenilaian}
                  onChange={(e) => setMeta((m) => ({ ...m, jenisPenilaian: e.target.value }))}
                  className={uiInput}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="pa-pg" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    Soal PG
                  </label>
                  <input
                    id="pa-pg"
                    type="number"
                    min={0}
                    max={15}
                    value={meta.jumlahPg}
                    onChange={(e) => setMeta((m) => ({ ...m, jumlahPg: Number(e.target.value) || 0 }))}
                    className={uiInput}
                  />
                </div>
                <div>
                  <label htmlFor="pa-isian" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    Soal Isian
                  </label>
                  <input
                    id="pa-isian"
                    type="number"
                    min={0}
                    max={10}
                    value={meta.jumlahIsian}
                    onChange={(e) => setMeta((m) => ({ ...m, jumlahIsian: Number(e.target.value) || 0 }))}
                    className={uiInput}
                  />
                </div>
                <div>
                  <label htmlFor="pa-uraian" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    Soal Uraian
                  </label>
                  <input
                    id="pa-uraian"
                    type="number"
                    min={0}
                    max={5}
                    value={meta.jumlahUraian}
                    onChange={(e) => setMeta((m) => ({ ...m, jumlahUraian: Number(e.target.value) || 0 }))}
                    className={uiInput}
                  />
                </div>
              </div>
            </div>
          )}

          {jenisDokumen === 'LKPD' && (
            <div>
              <label htmlFor="pa-kerja" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Pola Kerja Siswa
              </label>
              <input
                id="pa-kerja"
                type="text"
                value={meta.modelKerja}
                onChange={(e) => setMeta((m) => ({ ...m, modelKerja: e.target.value }))}
                className={uiInput}
              />
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={() => setShowCustomKey((s) => !s)}
              className="text-[11px] font-bold text-[#0a4ea0] underline dark:text-blue-300 cursor-pointer"
            >
              {showCustomKey
                ? 'Sembunyikan API Key Pribadi'
                : 'Opsional: Gunakan API Key Gemini Pribadi'}
            </button>
            {showCustomKey && (
              <input
                type="password"
                value={customApiKey}
                onChange={(e) => setCustomApiKey(e.target.value)}
                placeholder="Tempel AIza... milik pribadi"
                className={`${uiInput} mt-1.5`}
              />
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerate}
              className={`${uiBtnPrimary} flex-1`}
            >
              {generating && <Spinner />}
              <span>{generating ? 'Menyusun Dokumen...' : 'Hasilkan dengan Gemini AI'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRawEdit((s) => !s)}
              className={uiBtnSecondary}
            >
              {showRawEdit ? 'Tutup Editor Teks' : 'Edit Isi'}
            </button>
          </div>

          {showRawEdit && (
            <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <label htmlFor="pa-raw-json" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Sunting Struktur Konten (JSON)
              </label>
              <textarea
                id="pa-raw-json"
                rows={12}
                value={jsonEditorText}
                onChange={(e) => setJsonEditorText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button type="button" onClick={handleApplyRawJson} className={uiBtnPrimary}>
                Terapkan Perubahan ke Pratinjau
              </button>
            </div>
          )}
        </section>

        {/* PANEL KANAN: PRATINJAU A4 */}
        <section className="lg:col-span-7">
          <div className="overflow-auto rounded-xl border border-slate-300 bg-slate-200 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div
              className="a4-print-sheet mx-auto w-full max-w-[794px] border border-slate-300 bg-white p-8 text-[12px] text-slate-900 shadow-lg sm:p-12"
              style={{ fontFamily: 'Arial, sans-serif', lineHeight: 1.45 }}
            >
              <div className="mb-4 border-b-2 border-[#0a4ea0] pb-3 text-center">
                <h3 className="text-[14px] font-bold uppercase">
                  {DOC_TYPES.find((d) => d.id === jenisDokumen)?.label}
                </h3>
                <p className="text-[12px] font-bold uppercase">{meta.namaSekolah}</p>
                <p className="mt-1 text-[11px] text-slate-600">
                  {meta.mataPelajaran} | {meta.faseKelasSemester} | Tahun Ajaran {meta.tahunAjaran}
                </p>
              </div>

              {jenisDokumen === 'MODUL_AJAR' && content && (
                <div className="space-y-3">
                  <p className="text-[13px] font-bold">{content.judulModul}</p>
                  <p><strong>Alokasi Waktu:</strong> {content.alokasiWaktu || meta.alokasiWaktu}</p>
                  <div>
                    <p className="font-bold">A. Capaian &amp; Tujuan Pembelajaran</p>
                    <p className="pl-3">{content.capaianPembelajaran}</p>
                    <ol className="list-decimal pl-8">
                      {(content.tujuanPembelajaran || []).map((t, i) => <li key={i}>{t}</li>)}
                    </ol>
                  </div>
                  <div>
                    <p className="font-bold">B. Pemahaman Bermakna &amp; Pertanyaan Pemantik</p>
                    <p className="pl-3">{content.pemahamanBermakna}</p>
                    <ul className="list-disc pl-8">
                      {(content.pertanyaanPemantik || []).map((q, i) => <li key={i}>{q}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="font-bold">C. Langkah Kegiatan Pembelajaran</p>
                    <p className="pl-3 font-semibold">1. Pendahuluan</p>
                    <ol className="list-decimal pl-8">
                      {(content.kegiatanPembelajaran?.pendahuluan || []).map((x, i) => <li key={i}>{x}</li>)}
                    </ol>
                    <p className="mt-1 pl-3 font-semibold">2. Kegiatan Inti</p>
                    <ol className="list-decimal pl-8">
                      {(content.kegiatanPembelajaran?.inti || []).map((x, i) => <li key={i}>{x}</li>)}
                    </ol>
                    <p className="mt-1 pl-3 font-semibold">3. Penutup</p>
                    <ol className="list-decimal pl-8">
                      {(content.kegiatanPembelajaran?.penutup || []).map((x, i) => <li key={i}>{x}</li>)}
                    </ol>
                  </div>
                  <div>
                    <p className="font-bold">D. Asesmen, Pengayaan &amp; Remedial</p>
                    <p className="pl-3">Diagnostik: {content.asesmen?.diagnostik}</p>
                    <p className="pl-3">Formatif: {content.asesmen?.formatif}</p>
                    <p className="pl-3">Sumatif: {content.asesmen?.sumatif}</p>
                    <p className="pl-3">Pengayaan: {content.pengayaanRemedial?.pengayaan}</p>
                    <p className="pl-3">Remedial: {content.pengayaanRemedial?.remedial}</p>
                  </div>
                </div>
              )}

              {jenisDokumen === 'ATP_PROTA' && content && (
                <div className="space-y-3">
                  <p className="text-[13px] font-bold">{content.judulDokumen}</p>
                  <p>{content.capaianPembelajaranUmum}</p>
                  <table className="w-full border-collapse border border-black text-[11px]">
                    <thead>
                      <tr className="bg-slate-100 font-bold">
                        <th className="border border-black p-1.5">Kode</th>
                        <th className="border border-black p-1.5">Materi Pokok</th>
                        <th className="border border-black p-1.5">Tujuan Pembelajaran</th>
                        <th className="border border-black p-1.5">JP</th>
                        <th className="border border-black p-1.5">Waktu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(content.daftarUnit || []).map((u, i) => (
                        <tr key={i}>
                          <td className="border border-black p-1.5 text-center font-bold">{u.kodeTp}</td>
                          <td className="border border-black p-1.5">{u.materiPokok}</td>
                          <td className="border border-black p-1.5">{u.tujuanPembelajaran}</td>
                          <td className="border border-black p-1.5 text-center">{u.alokasiJp}</td>
                          <td className="border border-black p-1.5">{u.bulanPerkiraan}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {jenisDokumen === 'KISI_SOAL' && content && (
                <div className="space-y-4">
                  <div>
                    <p className="text-[13px] font-bold">{content.judulPaket}</p>
                    <p className="text-[11px] italic">{content.petunjukUmum}</p>
                  </div>

                  <div>
                    <p className="mb-1 font-bold">1. Kisi-Kisi Soal</p>
                    <table className="w-full border-collapse border border-black text-[11px]">
                      <thead>
                        <tr className="bg-slate-100 font-bold">
                          <th className="w-10 border border-black p-1">No</th>
                          <th className="border border-black p-1 text-left">Indikator Soal</th>
                          <th className="w-20 border border-black p-1">Bentuk</th>
                          <th className="w-16 border border-black p-1">Level</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(content.kisiKisi || []).map((k, i) => (
                          <tr key={i}>
                            <td className="border border-black p-1 text-center">{k.nomor}</td>
                            <td className="border border-black p-1">{k.indikatorSoal}</td>
                            <td className="border border-black p-1 text-center">{k.bentuk}</td>
                            <td className="border border-black p-1 text-center">{k.levelKognitif}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {content.soalPg?.length > 0 && (
                    <div>
                      <p className="mb-1 font-bold">2. Pilihan Ganda</p>
                      <div className="space-y-2 pl-2">
                        {content.soalPg.map((s, i) => (
                          <div key={i}>
                            <p>{s.nomor}. {s.pertanyaan}</p>
                            {s.pilihan && (
                              <p className="pl-4 text-[11px]">
                                A. {s.pilihan.A} &nbsp;&nbsp; B. {s.pilihan.B} &nbsp;&nbsp; C. {s.pilihan.C} &nbsp;&nbsp; D. {s.pilihan.D}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {content.soalIsian?.length > 0 && (
                    <div>
                      <p className="mb-1 font-bold">3. Isian Singkat</p>
                      <div className="space-y-1 pl-2">
                        {content.soalIsian.map((s, i) => <p key={i}>{s.nomor}. {s.pertanyaan}</p>)}
                      </div>
                    </div>
                  )}

                  {content.soalUraian?.length > 0 && (
                    <div>
                      <p className="mb-1 font-bold">4. Uraian</p>
                      <div className="space-y-1 pl-2">
                        {content.soalUraian.map((s, i) => <p key={i}>{s.nomor}. {s.pertanyaan}</p>)}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-slate-300 pt-2">
                    <p className="mb-1 font-bold">5. Kunci Jawaban</p>
                    {(content.soalPg || []).map((s, i) => (
                      <p key={`pg${i}`} className="text-[11px]">PG No. {s.nomor}: {s.kunci} {s.pembahasan ? `(${s.pembahasan})` : ''}</p>
                    ))}
                    {(content.soalIsian || []).map((s, i) => (
                      <p key={`is${i}`} className="text-[11px]">Isian No. {s.nomor}: {s.kunci}</p>
                    ))}
                    {(content.soalUraian || []).map((s, i) => (
                      <p key={`ur${i}`} className="text-[11px]">Uraian No. {s.nomor}: {s.kunci}</p>
                    ))}
                  </div>
                </div>
              )}

              {jenisDokumen === 'LKPD' && content && (
                <div className="space-y-3">
                  <p className="text-[13px] font-bold">{content.judulLkpd}</p>
                  <p><strong>Tujuan Kegiatan:</strong> {content.tujuanKegiatan}</p>
                  <div>
                    <p className="font-bold">Petunjuk Belajar</p>
                    <ol className="list-decimal pl-6">
                      {(content.petunjukBelajar || []).map((x, i) => <li key={i}>{x}</li>)}
                    </ol>
                  </div>
                  <div>
                    <p className="font-bold">Alat dan Bahan</p>
                    <ul className="list-disc pl-6">
                      {(content.alatDanBahan || []).map((x, i) => <li key={i}>{x}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="font-bold">Langkah Kegiatan</p>
                    <ol className="list-decimal pl-6">
                      {(content.langkahKegiatan || []).map((x, i) => <li key={i}>{x}</li>)}
                    </ol>
                  </div>
                  <div>
                    <p className="font-bold">Pertanyaan Diskusi</p>
                    {(content.pertanyaanDiskusi || []).map((q, i) => (
                      <p key={i} className="mt-1 pl-2">{q.nomor}. {q.pertanyaan}</p>
                    ))}
                  </div>
                  {content.refleksiSiswa && <p><strong>Refleksi:</strong> {content.refleksiSiswa}</p>}
                </div>
              )}

              <div className="mt-8 grid grid-cols-2 gap-8 border-t border-slate-200 pt-4 text-[11.5px]">
                <div>
                  <p>Mengetahui,</p>
                  <p>Kepala {meta.namaSekolah}</p>
                  <div className="h-14" />
                  <p className="font-bold underline">{meta.namaKepalaSekolah || '........................'}</p>
                  <p>NIP. {meta.nipKepalaSekolah || '-'}</p>
                </div>
                <div>
                  <p>{meta.kotaTitimangsa}, {formatTanggalIndonesia(meta.tanggalTitimangsa)}</p>
                  <p>Guru Pengampu,</p>
                  <div className="h-14" />
                  <p className="font-bold underline">{meta.namaGuru || '........................'}</p>
                  <p>NIP/NIKKI. {meta.nipGuru || '-'}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Action Bar Bawah */}
      <div className="no-print sticky bottom-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-md dark:border-slate-700 dark:bg-slate-900">
        <button type="button" onClick={() => window.print()} className={uiBtnSecondary}>
          Cetak
        </button>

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
              onClick={handleSaveArsip}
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
    </div>
  );
}
