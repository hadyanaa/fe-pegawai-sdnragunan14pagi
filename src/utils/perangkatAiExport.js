import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { sanitizeBaseFilename, triggerBlobDownload } from './kktpExport';
import { formatTanggalIndonesia } from './kurikulumConstants';

function getDocTitlePrefix(jenisDokumen) {
  if (jenisDokumen === 'MODUL_AJAR') return 'MODUL AJAR KURIKULUM MERDEKA';
  if (jenisDokumen === 'ATP_PROTA') return 'ALUR TUJUAN PEMBELAJARAN (ATP) & PROTA';
  if (jenisDokumen === 'KISI_SOAL') return 'KISI-KISI & NASKAH SOAL EVALUASI';
  return 'LEMBAR KERJA PESERTA DIDIK (LKPD)';
}

export function buildPerangkatPdfBlob({ jenisDokumen, meta, content }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 20;
  const pageWidth = 210;
  const usable = pageWidth - margin * 2;
  let y = 20;

  const ensureSpace = (needed = 25) => {
    if (y + needed > 275) {
      doc.addPage();
      y = 20;
    }
  };

  const addHeading = (txt) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(txt, margin, y);
    y += 5;
  };

  const addParagraph = (txt, indent = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const lines = doc.splitTextToSize(String(txt || '-'), usable - indent);
    ensureSpace(lines.length * 4.5 + 4);
    doc.text(lines, margin + indent, y);
    y += lines.length * 4.3 + 3;
  };

  const addBulletList = (items = []) => {
    (items || []).forEach((item, idx) => {
      addParagraph(`${idx + 1}. ${item}`, 3);
    });
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(getDocTitlePrefix(jenisDokumen), pageWidth / 2, y, { align: 'center' });
  y += 5;
  doc.setFontSize(10);
  doc.text((meta.namaSekolah || 'SDN Ragunan 14 Pagi').toUpperCase(), pageWidth / 2, y, { align: 'center' });
  y += 3;
  doc.setDrawColor(10, 78, 160);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 1.2 },
    columnStyles: {
      0: { cellWidth: 44, fontStyle: 'bold' },
      1: { cellWidth: 4 },
      2: { cellWidth: usable - 48 },
    },
    body: [
      ['Satuan Pendidikan', ':', meta.namaSekolah || '-'],
      ['Mata Pelajaran', ':', meta.mataPelajaran || '-'],
      ['Fase / Kelas / Smt', ':', meta.faseKelasSemester || '-'],
      ['Tahun Ajaran', ':', meta.tahunAjaran || '-'],
      ['Penyusun', ':', `${meta.namaGuru || '-'} (${meta.nipGuru || '-'})`],
    ],
  });
  y = doc.lastAutoTable.finalY + 5;

  if (jenisDokumen === 'MODUL_AJAR' && content) {
    addHeading(content.judulModul || 'Judul Modul Ajar');
    if (content.alokasiWaktu) addParagraph(`Alokasi Waktu: ${content.alokasiWaktu}`);
    addHeading('A. Capaian & Tujuan Pembelajaran');
    addParagraph(content.capaianPembelajaran);
    addBulletList(content.tujuanPembelajaran);
    addHeading('B. Dimensi Profil Lulusan');
    addParagraph((content.dimensiProfilLulusan || []).join(', '));
    addHeading('C. Pemahaman Bermakna & Pertanyaan Pemantik');
    addParagraph(content.pemahamanBermakna);
    addBulletList(content.pertanyaanPemantik);
    addHeading('D. Langkah Kegiatan Pembelajaran');
    addParagraph('1. Pendahuluan:', 2);
    addBulletList(content.kegiatanPembelajaran?.pendahuluan);
    addParagraph('2. Kegiatan Inti:', 2);
    addBulletList(content.kegiatanPembelajaran?.inti);
    addParagraph('3. Penutup:', 2);
    addBulletList(content.kegiatanPembelajaran?.penutup);
    addHeading('E. Asesmen & Pengayaan / Remedial');
    addParagraph(`Diagnostik: ${content.asesmen?.diagnostik || '-'}`);
    addParagraph(`Formatif: ${content.asesmen?.formatif || '-'}`);
    addParagraph(`Sumatif: ${content.asesmen?.sumatif || '-'}`);
    addParagraph(`Pengayaan: ${content.pengayaanRemedial?.pengayaan || '-'}`);
    addParagraph(`Remedial: ${content.pengayaanRemedial?.remedial || '-'}`);
  } else if (jenisDokumen === 'ATP_PROTA' && content) {
    addHeading(content.judulDokumen || 'Alur Tujuan Pembelajaran');
    addParagraph(content.capaianPembelajaranUmum);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2, lineWidth: 0.2, lineColor: [60, 60, 60] },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
      head: [['Kode', 'Materi Pokok', 'Tujuan Pembelajaran', 'JP', 'Perkiraan Waktu']],
      body: (content.daftarUnit || []).map((u) => [
        u.kodeTp || '-',
        u.materiPokok || '-',
        u.tujuanPembelajaran || '-',
        String(u.alokasiJp || '-'),
        u.bulanPerkiraan || '-',
      ]),
    });
    y = doc.lastAutoTable.finalY + 6;
  } else if (jenisDokumen === 'KISI_SOAL' && content) {
    addHeading(content.judulPaket || 'Paket Asesmen');
    addParagraph(content.petunjukUmum);
    addHeading('1. Tabel Kisi-Kisi Soal');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2, lineWidth: 0.2, lineColor: [60, 60, 60] },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
      head: [['No', 'Indikator Soal', 'Bentuk', 'Level']],
      body: (content.kisiKisi || []).map((k) => [
        String(k.nomor || ''),
        k.indikatorSoal || '-',
        k.bentuk || '-',
        k.levelKognitif || '-',
      ]),
    });
    y = doc.lastAutoTable.finalY + 6;

    if (content.soalPg?.length) {
      addHeading('2. Soal Pilihan Ganda');
      content.soalPg.forEach((s) => {
        addParagraph(`${s.nomor}. ${s.pertanyaan}`, 2);
        if (s.pilihan) {
          addParagraph(
            `A. ${s.pilihan.A || ''}   B. ${s.pilihan.B || ''}   C. ${s.pilihan.C || ''}   D. ${s.pilihan.D || ''}`,
            6
          );
        }
      });
    }
    if (content.soalIsian?.length) {
      addHeading('3. Soal Isian Singkat');
      content.soalIsian.forEach((s) => addParagraph(`${s.nomor}. ${s.pertanyaan}`, 2));
    }
    if (content.soalUraian?.length) {
      addHeading('4. Soal Uraian');
      content.soalUraian.forEach((s) => addParagraph(`${s.nomor}. ${s.pertanyaan}`, 2));
    }

    addHeading('5. Kunci Jawaban & Pedoman');
    (content.soalPg || []).forEach((s) =>
      addParagraph(`PG No. ${s.nomor}: ${s.kunci}${s.pembahasan ? ` (${s.pembahasan})` : ''}`, 2)
    );
    (content.soalIsian || []).forEach((s) => addParagraph(`Isian No. ${s.nomor}: ${s.kunci}`, 2));
    (content.soalUraian || []).forEach((s) =>
      addParagraph(`Uraian No. ${s.nomor} (Skor maks. ${s.skorMaksimal || 5}): ${s.kunci}`, 2)
    );
  } else if (jenisDokumen === 'LKPD' && content) {
    addHeading(content.judulLkpd || 'LKPD');
    addParagraph(`Tujuan Kegiatan: ${content.tujuanKegiatan || '-'}`);
    addHeading('Petunjuk Belajar');
    addBulletList(content.petunjukBelajar);
    addHeading('Alat dan Bahan');
    addBulletList(content.alatDanBahan);
    addHeading('Langkah Kegiatan');
    addBulletList(content.langkahKegiatan);
    addHeading('Tugas / Pertanyaan Diskusi');
    (content.pertanyaanDiskusi || []).forEach((q) => {
      addParagraph(`${q.nomor}. ${q.pertanyaan}`, 2);
    });
    if (content.refleksiSiswa) {
      addHeading('Refleksi Siswa');
      addParagraph(content.refleksiSiswa);
    }
  }

  ensureSpace(35);
  const titimangsa = `${meta.kotaTitimangsa || 'Jakarta'}, ${formatTanggalIndonesia(meta.tanggalTitimangsa) || '-'}`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Mengetahui,', margin + 4, y);
  doc.text(titimangsa, 126, y);
  y += 4.5;
  doc.text(`Kepala ${meta.namaSekolah || 'Sekolah'}`, margin + 4, y);
  doc.text('Guru Pengampu,', 126, y);
  y += 18;
  doc.setFont('helvetica', 'bold');
  doc.text(meta.namaKepalaSekolah || '........................................', margin + 4, y);
  doc.text(meta.namaGuru || '........................................', 126, y);
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.text(`NIP. ${meta.nipKepalaSekolah || '-'}`, margin + 4, y);
  doc.text(`NIP/NIKKI. ${meta.nipGuru || '-'}`, 126, y);

  return doc.output('blob');
}

export function exportPerangkatPdf(payload) {
  const filename = `${sanitizeBaseFilename(
    payload.jenisDokumen,
    payload.meta?.mataPelajaran,
    payload.meta?.tahunAjaran
  )}.pdf`;
  const blob = buildPerangkatPdfBlob(payload);
  triggerBlobDownload(blob, filename);
  return filename;
}

const pWord = (text, opts = {}) =>
  new Paragraph({
    alignment: opts.align || AlignmentType.LEFT,
    spacing: { before: opts.before ?? 0, after: opts.after ?? 70 },
    children: [
      new TextRun({
        text: String(text ?? ''),
        bold: Boolean(opts.bold),
        size: opts.size || 20,
        font: 'Arial',
      }),
    ],
  });

const NO_BORDER = {
  top: { style: BorderStyle.NONE },
  bottom: { style: BorderStyle.NONE },
  left: { style: BorderStyle.NONE },
  right: { style: BorderStyle.NONE },
};

export async function buildPerangkatDocxBlob({ jenisDokumen, meta, content }) {
  const children = [
    pWord(getDocTitlePrefix(jenisDokumen), { align: AlignmentType.CENTER, bold: true, size: 26, after: 40 }),
    pWord((meta.namaSekolah || 'SDN Ragunan 14 Pagi').toUpperCase(), {
      align: AlignmentType.CENTER,
      bold: true,
      size: 22,
      after: 160,
    }),
    pWord(`Mata Pelajaran: ${meta.mataPelajaran || '-'} | ${meta.faseKelasSemester || '-'} | TA ${meta.tahunAjaran || '-'}`, {
      bold: true,
      after: 160,
    }),
  ];

  if (jenisDokumen === 'MODUL_AJAR' && content) {
    children.push(pWord(content.judulModul || 'Modul Ajar', { bold: true, size: 22, after: 80 }));
    children.push(pWord(`Capaian Pembelajaran: ${content.capaianPembelajaran || '-'}`));
    children.push(pWord('Tujuan Pembelajaran:', { bold: true, before: 80 }));
    (content.tujuanPembelajaran || []).forEach((tp, idx) => children.push(pWord(`${idx + 1}. ${tp}`)));
    children.push(pWord(`Pemahaman Bermakna: ${content.pemahamanBermakna || '-'}`, { before: 80 }));
    children.push(pWord('Kegiatan Pembelajaran:', { bold: true, before: 100 }));
    children.push(pWord('Pendahuluan:', { bold: true }));
    (content.kegiatanPembelajaran?.pendahuluan || []).forEach((s, i) => children.push(pWord(`${i + 1}. ${s}`)));
    children.push(pWord('Inti:', { bold: true, before: 60 }));
    (content.kegiatanPembelajaran?.inti || []).forEach((s, i) => children.push(pWord(`${i + 1}. ${s}`)));
    children.push(pWord('Penutup:', { bold: true, before: 60 }));
    (content.kegiatanPembelajaran?.penutup || []).forEach((s, i) => children.push(pWord(`${i + 1}. ${s}`)));
    children.push(pWord(`Asesmen Formatif: ${content.asesmen?.formatif || '-'}`, { before: 80 }));
    children.push(pWord(`Pengayaan: ${content.pengayaanRemedial?.pengayaan || '-'}`));
    children.push(pWord(`Remedial: ${content.pengayaanRemedial?.remedial || '-'}`));
  } else if (jenisDokumen === 'ATP_PROTA' && content) {
    children.push(pWord(content.judulDokumen || 'ATP & Prota', { bold: true, size: 22 }));
    children.push(pWord(content.capaianPembelajaranUmum || '-'));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: ['Kode', 'Materi Pokok', 'Tujuan Pembelajaran', 'JP', 'Waktu'].map(
              (h) =>
                new TableCell({
                  shading: { fill: 'F1F5F9' },
                  children: [pWord(h, { bold: true, size: 18, after: 0 })],
                })
            ),
          }),
          ...(content.daftarUnit || []).map(
            (u) =>
              new TableRow({
                children: [u.kodeTp, u.materiPokok, u.tujuanPembelajaran, String(u.alokasiJp || '-'), u.bulanPerkiraan].map(
                  (val) => new TableCell({ children: [pWord(val || '-', { size: 18, after: 0 })] })
                ),
              })
          ),
        ],
      })
    );
  } else if (jenisDokumen === 'KISI_SOAL' && content) {
    children.push(pWord(content.judulPaket || 'Paket Soal', { bold: true, size: 22 }));
    children.push(pWord(content.petunjukUmum || '-'));
    if (content.kisiKisi?.length) {
      children.push(pWord('1. Kisi-Kisi Soal:', { bold: true, before: 80 }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: ['No', 'Indikator Soal', 'Bentuk', 'Level'].map(
                (h) => new TableCell({ shading: { fill: 'F1F5F9' }, children: [pWord(h, { bold: true, size: 18, after: 0 })] })
              ),
            }),
            ...content.kisiKisi.map(
              (k) =>
                new TableRow({
                  children: [String(k.nomor || ''), k.indikatorSoal, k.bentuk, k.levelKognitif].map(
                    (v) => new TableCell({ children: [pWord(v || '-', { size: 18, after: 0 })] })
                  ),
                })
            ),
          ],
        })
      );
    }
    if (content.soalPg?.length) {
      children.push(pWord('2. Soal Pilihan Ganda:', { bold: true, before: 120 }));
      content.soalPg.forEach((s) => {
        children.push(pWord(`${s.nomor}. ${s.pertanyaan}`, { after: 20 }));
        if (s.pilihan) {
          children.push(
            pWord(`   A. ${s.pilihan.A || ''}  B. ${s.pilihan.B || ''}  C. ${s.pilihan.C || ''}  D. ${s.pilihan.D || ''}`)
          );
        }
      });
    }
    if (content.soalIsian?.length) {
      children.push(pWord('3. Soal Isian:', { bold: true, before: 100 }));
      content.soalIsian.forEach((s) => children.push(pWord(`${s.nomor}. ${s.pertanyaan}`)));
    }
    if (content.soalUraian?.length) {
      children.push(pWord('4. Soal Uraian:', { bold: true, before: 100 }));
      content.soalUraian.forEach((s) => children.push(pWord(`${s.nomor}. ${s.pertanyaan}`)));
    }
    children.push(pWord('5. Kunci Jawaban:', { bold: true, before: 120 }));
    (content.soalPg || []).forEach((s) => children.push(pWord(`PG ${s.nomor}: ${s.kunci}`)));
    (content.soalIsian || []).forEach((s) => children.push(pWord(`Isian ${s.nomor}: ${s.kunci}`)));
    (content.soalUraian || []).forEach((s) => children.push(pWord(`Uraian ${s.nomor}: ${s.kunci}`)));
  } else if (jenisDokumen === 'LKPD' && content) {
    children.push(pWord(content.judulLkpd || 'LKPD', { bold: true, size: 22 }));
    children.push(pWord(`Tujuan: ${content.tujuanKegiatan || '-'}`));
    children.push(pWord('Petunjuk Belajar:', { bold: true, before: 80 }));
    (content.petunjukBelajar || []).forEach((x, i) => children.push(pWord(`${i + 1}. ${x}`)));
    children.push(pWord('Alat & Bahan:', { bold: true, before: 80 }));
    (content.alatDanBahan || []).forEach((x, i) => children.push(pWord(`${i + 1}. ${x}`)));
    children.push(pWord('Langkah Kegiatan:', { bold: true, before: 80 }));
    (content.langkahKegiatan || []).forEach((x, i) => children.push(pWord(`${i + 1}. ${x}`)));
    children.push(pWord('Pertanyaan Diskusi:', { bold: true, before: 80 }));
    (content.pertanyaanDiskusi || []).forEach((q) => children.push(pWord(`${q.nomor}. ${q.pertanyaan}`)));
  }

  const titimangsa = `${meta.kotaTitimangsa || 'Jakarta'}, ${formatTanggalIndonesia(meta.tanggalTitimangsa) || '-'}`;
  children.push(
    new Paragraph({ spacing: { before: 240 }, children: [] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        ...NO_BORDER,
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                pWord('Mengetahui,', { after: 20 }),
                pWord(`Kepala ${meta.namaSekolah || 'Sekolah'}`, { after: 560 }),
                pWord(meta.namaKepalaSekolah || '........................................', { bold: true, after: 20 }),
                pWord(`NIP. ${meta.nipKepalaSekolah || '-'}`, { after: 0 }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                pWord(titimangsa, { after: 20 }),
                pWord('Guru Pengampu,', { after: 560 }),
                pWord(meta.namaGuru || '........................................', { bold: true, after: 20 }),
                pWord(`NIP/NIKKI. ${meta.nipGuru || '-'}`, { after: 0 }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: { page: { margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } },
        children,
      },
    ],
  });
  return Packer.toBlob(doc);
}

export async function exportPerangkatDocx(payload) {
  const filename = `${sanitizeBaseFilename(
    payload.jenisDokumen,
    payload.meta?.mataPelajaran,
    payload.meta?.tahunAjaran
  )}.docx`;
  const blob = await buildPerangkatDocxBlob(payload);
  triggerBlobDownload(blob, filename);
  return filename;
}
