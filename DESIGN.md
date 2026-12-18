# DESIGN.md : Portal Pegawai SDN Ragunan 14 Pagi

## Identitas & Audiens
* **Produk:** Portal Pegawai & Administrasi Ajar (`pegawai.sdnragunan14pagi.sch.id`)
* **Audiens:** Guru Kelas, Guru Mata Pelajaran, Tenaga Kependidikan, dan Kepala Sekolah SDN Ragunan 14 Pagi (Jakarta Selatan)
* **Bahasa Visual:** Administrasi sekolah resmi yang tenang, tegas, dan mudah dipahami di layar desktop maupun ponsel.

## Dials
`Dial: ENERGY 1 / RHYTHM 2 / MOTION 1`

* **ENERGY 1 (Calm):** Permukaan kerja bersih tanpa gradasi dekoratif atau efek mengambang berlebihan.
* **RHYTHM 2 (Balanced with Variation):** Setiap layar memiliki struktur kerja yang berbeda sesuai tugasnya (kartu ringkas pada Beranda, daftar checklist bersekat pada Arsip Pegawai, meja kerja 2 panel pada Generator KKTP & Perangkat Ajar AI, serta tabel matriks kepatuhan pada Monitoring Admin).
* **MOTION 1 (Tactile & Subtle):** Transisi warna hover/aktif dan buka-tutup drawer navigasi saja.

## Palet Warna (Maks. 2 Warna Inti + 1 Aksen + Netral)
* **Primer (Core):** Biru Institusi `#0a4ea0` (hover `#083d7f`) untuk identitas navigasi aktif dan tombol tindakan utama.
* **Aksen Tunggal (Deliberate Accent):** Emas Hangat `#f5c542` digunakan secara selektif hanya sebagai penanda bar aktif di sisi kiri item navigasi terpilih dan garis aksen pengesahan sekolah.
* **Dasar Netral:**
  * Mode Terang: kanvas kerja `#f5f7fa`, kartu `#ffffff`, batas `#dbe3ee`, teks utama `#0f172a`, teks sekunder `#475569`.
  * Mode Gelap (opsional toggle di sidebar): kanvas `#0f172a`, kartu `#1e293b`, batas `#334155`, teks `#f8fafc`, sementara **lembar Pratinjau A4 dokumen resmi tetap putih kertas `#ffffff`** agar akurat saat dicetak.

## Tipografi
* **Font Utama:** `Plus Jakarta Sans` (selaras dengan portal `web-absensi` SDN Ragunan 14 Pagi, ramah dibaca untuk formulir administrasi panjang).
* **Dokumen Cetak A4 (KKTP / Modul Ajar / Soal):** `Arial` / `sans-serif` sesuai standar persuratan dinas pendidikan.

## Pola Navigasi
* **Sidebar Kiri (Sesuai Arahan Pengguna):**
  * Desktop (`lg+`): Sidebar tetap di sisi kiri selebar `252px`, dapat diciutkan (*collapse*) menjadi rail `72px` agar ruang Pratinjau A4 tetap luas saat menyusun KKTP/Modul Ajar.
  * Mobile (`< lg`): Header ringkas dengan tombol berlabel **"Menu"** yang membuka drawer navigasi dari sisi kiri, berjarak nyaman (>= 44px) dan mendukung penutupan lewat tombol `Escape`.

## Levers
* **Satu Titik Fokus Per Layar:** Di Beranda fokusnya progres kelengkapan arsip pribadi; di Arsip Pegawai fokusnya unggah berkas per checklist; di Generator KKTP/AI fokusnya Pratinjau Kertas A4 yang siap diunduh Word/PDF.
* **Motif Identitas:** Penanda aktif sisi kiri selebar `3px` berwarna emas `#f5c542` pada sidebar serta kop resmi SDN Ragunan 14 Pagi di setiap dokumen.
