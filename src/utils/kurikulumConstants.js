export const MAPEL_SD_OPTIONS = [
  'Pendidikan Pancasila',
  'Bahasa Indonesia',
  'Matematika',
  'IPAS (Ilmu Pengetahuan Alam dan Sosial)',
  'PJOK (Pendidikan Jasmani, Olahraga, dan Kesehatan)',
  'Seni Rupa',
  'Bahasa Inggris',
  'Pendidikan Agama Islam dan Budi Pekerti',
  'PLBJ (Pendidikan Lingkungan dan Budaya Jakarta)',
  'Koding dan Kecerdasan Artifisial',
  'Muatan Lokal Lainnya',
];

export const FASE_KELAS_OPTIONS = [
  'Fase A / Kelas 1 / Semester 1',
  'Fase A / Kelas 1 / Semester 2',
  'Fase A / Kelas 2 / Semester 1',
  'Fase A / Kelas 2 / Semester 2',
  'Fase B / Kelas 3 / Semester 1',
  'Fase B / Kelas 3 / Semester 2',
  'Fase B / Kelas 4 / Semester 1',
  'Fase B / Kelas 4 / Semester 2',
  'Fase C / Kelas 5 / Semester 1',
  'Fase C / Kelas 5 / Semester 2',
  'Fase C / Kelas 6 / Semester 1',
  'Fase C / Kelas 6 / Semester 2',
];

export const BENTUK_ASESMEN_OPTIONS = [
  'Tes Tertulis',
  'Unjuk Kerja / Kinerja',
  'Proyek',
  'Portofolio',
  'Observasi',
  'Tes Lisan',
  'Penugasan',
];

export const KKTP_APPROACH_OPTIONS = [
  {
    id: 'Deskripsi Kriteria',
    label: 'Deskripsi Kriteria',
    desc: 'Daftar indikator ketercapaian dengan status Memadai / Belum Memadai sesuai Kriteria Kurikulum Merdeka.',
  },
  {
    id: 'Interval Nilai',
    label: 'Interval Nilai',
    desc: 'Rentang nilai 4 tingkat (Kurang, Cukup, Baik, Sangat Baik) dengan tindak lanjut remedial dan pengayaan.',
  },
  {
    id: 'Rubrik dan Interval Nilai',
    label: 'Rubrik & Interval Nilai',
    desc: 'Tabel rubrik 4 level capaian (Skor 1-4) dilengkapi pedoman penskoran dan konversi ke interval nilai.',
  },
];

export const KKTP_PRESETS = [
  {
    name: 'IPAS Kelas 4 - Bagian Tubuh Tumbuhan',
    data: {
      mataPelajaran: 'IPAS (Ilmu Pengetahuan Alam dan Sosial)',
      faseKelasSemester: 'Fase B / Kelas 4 / Semester 1',
      tujuanPembelajaran:
        'Peserta didik dapat mengidentifikasi bagian-bagian tubuh tumbuhan (akar, batang, daun, bunga, buah) dan memahami fungsinya bagi keberlangsungan hidup tumbuhan.',
      bentukAsesmen: 'Unjuk Kerja / Kinerja',
      pendekatanKKTP: 'Rubrik dan Interval Nilai',
      nilaiAmbangBatas: 70,
      rubrikItems: [
        {
          id: '1',
          kriteria: 'Mengidentifikasi bagian tubuh tumbuhan',
          perluBimbingan: 'Belum mampu menyebutkan bagian tumbuhan secara tepat.',
          cukup: 'Menyebutkan 1-2 bagian tumbuhan dengan bimbingan guru.',
          baik: 'Menyebutkan 3-4 bagian tumbuhan secara mandiri dan tepat.',
          sangatBaik: 'Menyebutkan seluruh bagian tubuh tumbuhan secara lengkap dan runtut.',
        },
        {
          id: '2',
          kriteria: 'Menjelaskan fungsi tiap bagian tumbuhan',
          perluBimbingan: 'Belum mampu menjelaskan fungsi bagian tumbuhan.',
          cukup: 'Menjelaskan fungsi bagian tumbuhan secara singkat dan belum lengkap.',
          baik: 'Menjelaskan fungsi sebagian besar bagian tumbuhan dengan tepat.',
          sangatBaik: 'Menjelaskan fungsi seluruh bagian tumbuhan beserta kaitannya dengan fotosintesis.',
        },
      ],
      deskripsiKriteria: [
        { id: 'd1', kriteria: 'Menunjukkan minimal 4 bagian utama tubuh tumbuhan', memadai: true },
        { id: 'd2', kriteria: 'Menjelaskan fungsi akar, batang, dan daun dengan benar', memadai: true },
        { id: 'd3', kriteria: 'Mempresentasikan hasil pengamatan dengan bahasa jelas', memadai: false },
      ],
      catatanTindakLanjut:
        'Siswa dengan capaian Kurang mengikuti pendampingan ulang memakai spesimen tanaman nyata; siswa Sangat Baik membuat poster bagian tumbuhan langka.',
    },
  },
  {
    name: 'Matematika Kelas 1 - Penjumlahan 1-20',
    data: {
      mataPelajaran: 'Matematika',
      faseKelasSemester: 'Fase A / Kelas 1 / Semester 1',
      tujuanPembelajaran:
        'Peserta didik dapat melakukan penjumlahan bilangan cacah sampai 20 menggunakan benda konkret dan gambar secara tepat.',
      bentukAsesmen: 'Tes Tertulis',
      pendekatanKKTP: 'Interval Nilai',
      nilaiAmbangBatas: 70,
      rubrikItems: [
        {
          id: '1',
          kriteria: 'Pemahaman penjumlahan bilangan cacah',
          perluBimbingan: 'Belum mampu menjumlahkan dua kelompok benda konkret.',
          cukup: 'Mampu menjumlahkan benda konkret hingga 10 dengan bimbingan.',
          baik: 'Mampu menjumlahkan bilangan hingga 20 dengan bantuan gambar.',
          sangatBaik: 'Mampu menyelesaikan penjumlahan hingga 20 secara mandiri dan tepat.',
        },
      ],
      deskripsiKriteria: [
        { id: 'd1', kriteria: 'Membilang banyak benda konkret dengan tepat', memadai: true },
        { id: 'd2', kriteria: 'Menuliskan kalimat matematika penjumlahan 1-20 dengan benar', memadai: true },
      ],
      catatanTindakLanjut:
        'Remedial memakai alat peraga stik es krim atau balok hitung; pengayaan berupa soal cerita penjumlahan dua langkah.',
    },
  },
  {
    name: 'Bahasa Indonesia Kelas 5 - Teks Eksplanasi',
    data: {
      mataPelajaran: 'Bahasa Indonesia',
      faseKelasSemester: 'Fase C / Kelas 5 / Semester 1',
      tujuanPembelajaran:
        'Peserta didik mampu menemukan ide pokok serta informasi sebab-akibat dalam teks eksplanasi dan menyusun ringkasannya.',
      bentukAsesmen: 'Portofolio',
      pendekatanKKTP: 'Deskripsi Kriteria',
      nilaiAmbangBatas: 75,
      rubrikItems: [
        {
          id: '1',
          kriteria: 'Menemukan ide pokok dan hubungan sebab-akibat',
          perluBimbingan: 'Belum mampu menentukan ide pokok dan sebab-akibat pada paragraf.',
          cukup: 'Menemukan ide pokok dengan petunjuk pertanyaan pemantik.',
          baik: 'Menemukan ide pokok dan sebab-akibat secara mandiri pada sebagian besar paragraf.',
          sangatBaik: 'Menganalisis ide pokok serta bukti sebab-akibat secara lengkap dan runtut.',
        },
      ],
      deskripsiKriteria: [
        { id: 'd1', kriteria: 'Menentukan ide pokok tiap paragraf teks eksplanasi secara tepat', memadai: true },
        { id: 'd2', kriteria: 'Menguraikan hubungan sebab-akibat fenomena alam berdasarkan bacaan', memadai: true },
        { id: 'd3', kriteria: 'Menulis ringkasan menggunakan kalimat efektif dan ejaan baku', memadai: false },
      ],
      catatanTindakLanjut:
        'Siswa yang belum memadai berlatih menandai kata kunci sebab-akibat; siswa tuntas menyunting ringkasan teman sebaya.',
    },
  },
];

export function getCurrentAcademicYear() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const start = m >= 7 ? y : y - 1;
  return `${start}/${start + 1}`;
}

export function getTodayIsoDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatTanggalIndonesia(isoDate) {
  if (!isoDate) return '';
  const str = String(isoDate).trim();
  const parts = str.split('T')[0].split('-');
  if (parts.length !== 3) return str;
  const [y, m, d] = parts;
  const monthName = NAMA_BULAN[parseInt(m, 10) - 1] || m;
  return `${parseInt(d, 10)} ${monthName} ${y}`;
}

/**
 * Rumus deterministik Interval Nilai Kurikulum Merdeka 4 rentang.
 */
export function computeIntervalScale(ambangInput) {
  let ambang = Math.round(Number(ambangInput) || 70);
  if (ambang < 40) ambang = 40;
  if (ambang > 95) ambang = 95;

  const r1Max = ambang - 1;
  const lebar = Math.floor((100 - ambang) / 3);
  const r2Min = ambang;
  const r2Max = ambang + lebar;
  const r3Min = r2Max + 1;
  const r3Max = r3Min + lebar;
  const r4Min = Math.min(100, r3Max + 1);

  return [
    {
      label: 'Kurang',
      min: 0,
      max: r1Max,
      tindakLanjut: 'Belum mencapai ketuntasan, remedial di seluruh bagian.',
      skorRentang: `0 - ${r1Max}%`,
    },
    {
      label: 'Cukup',
      min: r2Min,
      max: r2Max,
      tindakLanjut: 'Belum mencapai ketuntasan, remedial di bagian yang diperlukan.',
      skorRentang: `${r2Min} - ${r2Max}%`,
    },
    {
      label: 'Baik',
      min: r3Min,
      max: r3Max,
      tindakLanjut: 'Sudah mencapai ketuntasan, tidak perlu remedial.',
      skorRentang: `${r3Min} - ${r3Max}%`,
    },
    {
      label: 'Sangat Baik',
      min: r4Min,
      max: 100,
      tindakLanjut: 'Sudah mencapai ketuntasan, perlu pengayaan atau tantangan lebih.',
      skorRentang: `${r4Min} - 100%`,
    },
  ];
}
