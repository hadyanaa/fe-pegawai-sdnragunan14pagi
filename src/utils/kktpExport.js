import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { computeIntervalScale, formatTanggalIndonesia } from './kurikulumConstants';

export function resolveMapelName(data) {
  return data.mataPelajaran === 'Muatan Lokal Lainnya' && data.mataPelajaranCustom?.trim()
    ? data.mataPelajaranCustom.trim()
    : data.mataPelajaran || '-';
}

export function resolveAsesmenName(data) {
  return data.bentukAsesmen === 'Lainnya' && data.bentukAsesmenCustom?.trim()
    ? data.bentukAsesmenCustom.trim()
    : data.bentukAsesmen || '-';
}

export function sanitizeBaseFilename(prefix, mapel, tahunAjaran) {
  const safeM = (mapel || 'Mapel').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const safeY = (tahunAjaran || 'TA').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `${prefix}_${safeM}_${safeY}`.slice(0, 65);
}

function dataUrlToUint8Array(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const parts = dataUrl.split(',');
  const base64 = parts.length > 1 ? parts[1] : parts[0];
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function detectImageType(dataUrl) {
  if (!dataUrl) return 'PNG';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'PNG';
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildKktpPlainText(data) {
  const mapel = resolveMapelName(data);
  const asesmen = resolveAsesmenName(data);
  const intervals = computeIntervalScale(data.nilaiAmbangBatas);
  const titimangsa = `${data.kotaTitimangsa || 'Jakarta'}, ${formatTanggalIndonesia(data.tanggalTitimangsa) || '-'}`;

  let text = 'KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)\n\n';
  text += `Nama Sekolah          : ${data.namaSekolah || '-'}\n`;
  text += `Mata Pelajaran        : ${mapel}\n`;
  text += `Fase / Kelas / Smt    : ${data.faseKelasSemester || '-'}\n`;
  text += `Tahun Ajaran          : ${data.tahunAjaran || '-'}\n\n`;
  text += `A. Tujuan Pembelajaran\n${data.tujuanPembelajaran || '-'}\n\n`;
  text += `B. Bentuk Asesmen\n${asesmen}\n\n`;
  text += `C. Pendekatan KKTP\n${data.pendekatanKKTP} (Ambang Batas Ketuntasan: ${data.nilaiAmbangBatas})\n\n`;
  text += 'D. Kriteria Ketercapaian Tujuan Pembelajaran\n';

  if (data.pendekatanKKTP === 'Deskripsi Kriteria') {
    text += 'Tabel Deskripsi Kriteria:\n';
    (data.deskripsiKriteria || []).forEach((row, idx) => {
      text += `  ${idx + 1}. ${row.kriteria} -> [${row.memadai ? 'Memadai' : 'Belum Memadai'}]\n`;
    });
  } else {
    if (data.pendekatanKKTP === 'Rubrik dan Interval Nilai') {
      text += '1. Tabel Rubrik Penilaian:\n';
      (data.rubrikItems || []).forEach((row, idx) => {
        text += `  ${idx + 1}. ${row.kriteria}\n`;
        text += `     - Perlu Bimbingan (1): ${row.perluBimbingan}\n`;
        text += `     - Cukup (2): ${row.cukup}\n`;
        text += `     - Baik (3): ${row.baik}\n`;
        text += `     - Sangat Baik (4): ${row.sangatBaik}\n`;
      });
      text += '\n2. Tabel Interval Nilai & Tindak Lanjut:\n';
    }
    intervals.forEach((row, idx) => {
      text += `  ${idx + 1}. ${row.min} - ${row.max} (${row.label}): ${row.tindakLanjut}\n`;
    });
  }

  if (data.catatanTindakLanjut?.trim()) {
    text += `\nCatatan Tindak Lanjut:\n${data.catatanTindakLanjut.trim()}\n`;
  }

  text += `\nMengetahui,\nKepala ${data.namaSekolah || 'Sekolah'}\n\n\n${data.namaKepalaSekolah || '........................'}\nNIP. ${data.nipKepalaSekolah || '-'}\n\n`;
  text += `${titimangsa}\nGuru Pengampu,\n\n\n${data.namaGuru || '........................'}\nNIP/NIKKI. ${data.nipGuru || '-'}\n`;
  return text;
}

/**
 * Menghasilkan file PDF A4 asli (teks tajam + tabel autoTable + TTD & Stempel).
 */
export function buildKktpPdfBlob(data) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const mapel = resolveMapelName(data);
  const asesmen = resolveAsesmenName(data);
  const intervals = computeIntervalScale(data.nilaiAmbangBatas);
  const margin = 20;
  const pageWidth = 210;
  const usableWidth = pageWidth - margin * 2;
  let y = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)', pageWidth / 2, y, {
    align: 'center',
  });
  y += 5;
  doc.setFontSize(10.5);
  doc.text((data.namaSekolah || 'SDN Ragunan 14 Pagi').toUpperCase(), pageWidth / 2, y, {
    align: 'center',
  });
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
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 4 },
      2: { cellWidth: usableWidth - 50 },
    },
    body: [
      ['Nama Sekolah', ':', data.namaSekolah || '-'],
      ['Mata Pelajaran', ':', mapel],
      ['Fase / Kelas / Semester', ':', data.faseKelasSemester || '-'],
      ['Tahun Ajaran', ':', data.tahunAjaran || '-'],
    ],
  });
  y = doc.lastAutoTable.finalY + 5;

  const addSection = (heading, bodyText) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(heading, margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const lines = doc.splitTextToSize(bodyText || '-', usableWidth - 4);
    doc.text(lines, margin + 4, y);
    y += lines.length * 4.2 + 3.5;
  };

  addSection('A. Tujuan Pembelajaran', data.tujuanPembelajaran);
  addSection('B. Bentuk Asesmen', asesmen);
  addSection(
    'C. Pendekatan KKTP',
    `${data.pendekatanKKTP} (Ambang Batas Ketuntasan: ${data.nilaiAmbangBatas})`
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('D. Kriteria Ketercapaian Tujuan Pembelajaran', margin, y);
  y += 4;

  if (data.pendekatanKKTP === 'Deskripsi Kriteria') {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.2, lineColor: [50, 50, 50], lineWidth: 0.2 },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: usableWidth - 56 },
        2: { cellWidth: 23, halign: 'center' },
        3: { cellWidth: 23, halign: 'center' },
      },
      head: [['No', 'Kriteria Ketercapaian', 'Memadai', 'Belum']],
      body: (data.deskripsiKriteria || []).map((row, idx) => [
        String(idx + 1),
        row.kriteria || '-',
        row.memadai ? 'Ya' : '-',
        !row.memadai ? 'Ya' : '-',
      ]),
    });
    y = doc.lastAutoTable.finalY + 5;
  } else {
    if (data.pendekatanKKTP === 'Rubrik dan Interval Nilai') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text('1. Tabel Rubrik Penilaian', margin + 2, y + 1);
      y += 3;

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        styles: { font: 'helvetica', fontSize: 8.2, cellPadding: 1.8, lineColor: [40, 40, 40], lineWidth: 0.2 },
        headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', halign: 'center' },
        columnStyles: {
          0: { cellWidth: 8, halign: 'center' },
          1: { cellWidth: 32, fontStyle: 'bold' },
        },
        head: [['No', 'Kriteria', 'Perlu Bimbingan (1)', 'Cukup (2)', 'Baik (3)', 'Sangat Baik (4)']],
        body: (data.rubrikItems || []).map((r, idx) => [
          String(idx + 1),
          r.kriteria || '-',
          r.perluBimbingan || '-',
          r.cukup || '-',
          r.baik || '-',
          r.sangatBaik || '-',
        ]),
      });
      y = doc.lastAutoTable.finalY + 4;

      const maxSkor = (data.rubrikItems || []).length * 4;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.text(
        `Pedoman Penskoran: Nilai Akhir = (Total Skor Perolehan / ${maxSkor}) x 100`,
        margin + 2,
        y
      );
      y += 5;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text('2. Tabel Interval Nilai dan Tindak Lanjut', margin + 2, y);
      y += 2.5;
    }

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 2, lineColor: [40, 40, 40], lineWidth: 0.2 },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { cellWidth: 26, halign: 'center', fontStyle: 'bold' },
        1: { cellWidth: 28, halign: 'center', fontStyle: 'bold' },
        2: { cellWidth: usableWidth - 54 },
      },
      head: [['Interval Nilai', 'Predikat', 'Keterangan / Tindak Lanjut']],
      body: intervals.map((row) => [`${row.min} - ${row.max}`, row.label, row.tindakLanjut]),
    });
    y = doc.lastAutoTable.finalY + 5;
  }

  if (data.catatanTindakLanjut?.trim()) {
    addSection('Catatan Tindak Lanjut', data.catatanTindakLanjut);
  }

  // Pastikan ruang blok pengesahan muat di halaman; jika tidak, tambah halaman
  if (y > 235) {
    doc.addPage();
    y = 22;
  }

  const leftX = margin + 4;
  const rightX = 126;
  const titimangsa = `${data.kotaTitimangsa || 'Jakarta'}, ${formatTanggalIndonesia(data.tanggalTitimangsa) || '-'}`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Mengetahui,', leftX, y);
  doc.text(titimangsa, rightX, y);
  y += 4.5;
  doc.text(`Kepala ${data.namaSekolah || 'Sekolah'}`, leftX, y);
  doc.text('Guru Kelas / Mata Pelajaran,', rightX, y);

  const sigTop = y + 2;
  if (data.tandaTanganKepalaSekolah) {
    try {
      doc.addImage(
        data.tandaTanganKepalaSekolah,
        detectImageType(data.tandaTanganKepalaSekolah),
        leftX + 4,
        sigTop,
        30,
        15
      );
    } catch {
      // Lewati bila format gambar TTD Kepsek tidak valid
    }
  }
  if (data.stempelSekolah) {
    try {
      doc.addImage(
        data.stempelSekolah,
        detectImageType(data.stempelSekolah),
        leftX - 3,
        sigTop - 1,
        22,
        22
      );
    } catch {
      // Lewati bila format gambar stempel tidak valid
    }
  }
  if (data.tandaTanganGuru) {
    try {
      doc.addImage(
        data.tandaTanganGuru,
        detectImageType(data.tandaTanganGuru),
        rightX + 4,
        sigTop,
        30,
        15
      );
    } catch {
      // Lewati bila format gambar TTD Guru tidak valid
    }
  }

  y = sigTop + 19;
  doc.setFont('helvetica', 'bold');
  doc.text(data.namaKepalaSekolah || '........................................', leftX, y);
  doc.text(data.namaGuru || '........................................', rightX, y);
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.text(`NIP. ${data.nipKepalaSekolah || '-'}`, leftX, y);
  doc.text(`NIP/NIKKI. ${data.nipGuru || '-'}`, rightX, y);

  return doc.output('blob');
}

export function exportKktpPdf(data) {
  const filename = `${sanitizeBaseFilename('KKTP', resolveMapelName(data), data.tahunAjaran)}.pdf`;
  const blob = buildKktpPdfBlob(data);
  triggerBlobDownload(blob, filename);
  return filename;
}

function pDocx(text, opts = {}) {
  return new Paragraph({
    alignment: opts.align || AlignmentType.LEFT,
    spacing: { after: opts.after ?? 80, before: opts.before ?? 0 },
    children: [
      new TextRun({
        text: text ?? '',
        bold: Boolean(opts.bold),
        italics: Boolean(opts.italic),
        size: opts.size || 20,
        font: 'Arial',
      }),
    ],
  });
}

function makeCell(text, opts = {}) {
  return new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
    shading: opts.fill ? { fill: opts.fill } : undefined,
    margins: { top: 70, bottom: 70, left: 100, right: 100 },
    children: [pDocx(text, { bold: opts.bold, align: opts.align, size: opts.size || 19, after: 0 })],
  });
}

const NO_BORDER = {
  top: { style: BorderStyle.NONE },
  bottom: { style: BorderStyle.NONE },
  left: { style: BorderStyle.NONE },
  right: { style: BorderStyle.NONE },
};

/**
 * Menghasilkan file Microsoft Word (.docx) asli menggunakan library docx.
 */
export async function buildKktpDocxBlob(data) {
  const mapel = resolveMapelName(data);
  const asesmen = resolveAsesmenName(data);
  const intervals = computeIntervalScale(data.nilaiAmbangBatas);
  const titimangsa = `${data.kotaTitimangsa || 'Jakarta'}, ${formatTanggalIndonesia(data.tanggalTitimangsa) || '-'}`;

  const children = [
    pDocx('KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)', {
      align: AlignmentType.CENTER,
      bold: true,
      size: 26,
      after: 40,
    }),
    pDocx((data.namaSekolah || 'SDN Ragunan 14 Pagi').toUpperCase(), {
      align: AlignmentType.CENTER,
      bold: true,
      size: 22,
      after: 180,
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        ...NO_BORDER,
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE },
      },
      rows: [
        ['Nama Sekolah', data.namaSekolah || '-'],
        ['Mata Pelajaran', mapel],
        ['Fase / Kelas / Semester', data.faseKelasSemester || '-'],
        ['Tahun Ajaran', data.tahunAjaran || '-'],
      ].map(
        ([label, val]) =>
          new TableRow({
            children: [
              new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, borders: NO_BORDER, children: [pDocx(label, { bold: true, after: 40 })] }),
              new TableCell({ width: { size: 3, type: WidthType.PERCENTAGE }, borders: NO_BORDER, children: [pDocx(':', { after: 40 })] }),
              new TableCell({ width: { size: 67, type: WidthType.PERCENTAGE }, borders: NO_BORDER, children: [pDocx(val, { after: 40 })] }),
            ],
          })
      ),
    }),
    pDocx('A. Tujuan Pembelajaran', { bold: true, before: 140, after: 40 }),
    pDocx(data.tujuanPembelajaran || '-', { after: 120 }),
    pDocx('B. Bentuk Asesmen', { bold: true, after: 40 }),
    pDocx(asesmen, { after: 120 }),
    pDocx('C. Pendekatan KKTP', { bold: true, after: 40 }),
    pDocx(`${data.pendekatanKKTP} (Nilai Ambang Batas Ketuntasan: ${data.nilaiAmbangBatas})`, { after: 120 }),
    pDocx('D. Kriteria Ketercapaian Tujuan Pembelajaran', { bold: true, after: 80 }),
  ];

  if (data.pendekatanKKTP === 'Deskripsi Kriteria') {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              makeCell('No', { bold: true, align: AlignmentType.CENTER, fill: 'F1F5F9', width: 8 }),
              makeCell('Kriteria Ketercapaian', { bold: true, fill: 'F1F5F9', width: 62 }),
              makeCell('Memadai', { bold: true, align: AlignmentType.CENTER, fill: 'F1F5F9', width: 15 }),
              makeCell('Belum Memadai', { bold: true, align: AlignmentType.CENTER, fill: 'F1F5F9', width: 15 }),
            ],
          }),
          ...(data.deskripsiKriteria || []).map(
            (r, idx) =>
              new TableRow({
                children: [
                  makeCell(String(idx + 1), { align: AlignmentType.CENTER }),
                  makeCell(r.kriteria || '-'),
                  makeCell(r.memadai ? 'Ya' : '-', { align: AlignmentType.CENTER }),
                  makeCell(!r.memadai ? 'Ya' : '-', { align: AlignmentType.CENTER }),
                ],
              })
          ),
        ],
      })
    );
  } else {
    if (data.pendekatanKKTP === 'Rubrik dan Interval Nilai') {
      children.push(pDocx('1. Tabel Rubrik Penilaian', { bold: true, size: 19, after: 60 }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                makeCell('No', { bold: true, align: AlignmentType.CENTER, fill: 'F1F5F9', width: 6, size: 17 }),
                makeCell('Kriteria', { bold: true, fill: 'F1F5F9', width: 22, size: 17 }),
                makeCell('Perlu Bimbingan (1)', { bold: true, fill: 'FFF1F2', width: 18, size: 17 }),
                makeCell('Cukup (2)', { bold: true, fill: 'FFFBEB', width: 18, size: 17 }),
                makeCell('Baik (3)', { bold: true, fill: 'EFF6FF', width: 18, size: 17 }),
                makeCell('Sangat Baik (4)', { bold: true, fill: 'ECFDF5', width: 18, size: 17 }),
              ],
            }),
            ...(data.rubrikItems || []).map(
              (r, idx) =>
                new TableRow({
                  children: [
                    makeCell(String(idx + 1), { align: AlignmentType.CENTER, size: 17 }),
                    makeCell(r.kriteria || '-', { bold: true, size: 17 }),
                    makeCell(r.perluBimbingan || '-', { size: 17 }),
                    makeCell(r.cukup || '-', { size: 17 }),
                    makeCell(r.baik || '-', { size: 17 }),
                    makeCell(r.sangatBaik || '-', { size: 17 }),
                  ],
                })
            ),
          ],
        })
      );
      const maxSkor = (data.rubrikItems || []).length * 4;
      children.push(
        pDocx(`Pedoman Penskoran: Nilai Akhir = (Total Skor Perolehan / ${maxSkor}) x 100`, {
          italic: true,
          size: 18,
          before: 80,
          after: 100,
        })
      );
      children.push(pDocx('2. Tabel Interval Nilai & Tindak Lanjut', { bold: true, size: 19, after: 60 }));
    }

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              makeCell('Interval Nilai', { bold: true, align: AlignmentType.CENTER, fill: 'F1F5F9', width: 20 }),
              makeCell('Predikat', { bold: true, align: AlignmentType.CENTER, fill: 'F1F5F9', width: 22 }),
              makeCell('Keterangan / Tindak Lanjut', { bold: true, fill: 'F1F5F9', width: 58 }),
            ],
          }),
          ...intervals.map(
            (r) =>
              new TableRow({
                children: [
                  makeCell(`${r.min} - ${r.max}`, { bold: true, align: AlignmentType.CENTER }),
                  makeCell(r.label, { bold: true, align: AlignmentType.CENTER }),
                  makeCell(r.tindakLanjut),
                ],
              })
          ),
        ],
      })
    );
  }

  if (data.catatanTindakLanjut?.trim()) {
    children.push(pDocx('Catatan Tindak Lanjut', { bold: true, before: 140, after: 40 }));
    children.push(pDocx(data.catatanTindakLanjut, { after: 120 }));
  }

  // Tabel Pengesahan 2 Kolom
  const leftSigRuns = [];
  if (data.stempelSekolah) {
    const buf = dataUrlToUint8Array(data.stempelSekolah);
    if (buf) {
      leftSigRuns.push(new ImageRun({ data: buf, transformation: { width: 55, height: 55 } }));
    }
  }
  if (data.tandaTanganKepalaSekolah) {
    const buf = dataUrlToUint8Array(data.tandaTanganKepalaSekolah);
    if (buf) {
      leftSigRuns.push(new ImageRun({ data: buf, transformation: { width: 100, height: 48 } }));
    }
  }

  const rightSigRuns = [];
  if (data.tandaTanganGuru) {
    const buf = dataUrlToUint8Array(data.tandaTanganGuru);
    if (buf) {
      rightSigRuns.push(new ImageRun({ data: buf, transformation: { width: 100, height: 48 } }));
    }
  }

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
                pDocx('Mengetahui,', { after: 20 }),
                pDocx(`Kepala ${data.namaSekolah || 'Sekolah'}`, { after: 80 }),
                leftSigRuns.length > 0
                  ? new Paragraph({ children: leftSigRuns, spacing: { after: 80 } })
                  : new Paragraph({ spacing: { after: 560 }, children: [] }),
                pDocx(data.namaKepalaSekolah || '........................................', { bold: true, after: 20 }),
                pDocx(`NIP. ${data.nipKepalaSekolah || '-'}`, { after: 0 }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                pDocx(titimangsa, { after: 20 }),
                pDocx('Guru Kelas / Mata Pelajaran,', { after: 80 }),
                rightSigRuns.length > 0
                  ? new Paragraph({ children: rightSigRuns, spacing: { after: 80 } })
                  : new Paragraph({ spacing: { after: 560 }, children: [] }),
                pDocx(data.namaGuru || '........................................', { bold: true, after: 20 }),
                pDocx(`NIP/NIKKI. ${data.nipGuru || '-'}`, { after: 0 }),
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
        properties: {
          page: {
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function exportKktpDocx(data) {
  const filename = `${sanitizeBaseFilename('KKTP', resolveMapelName(data), data.tahunAjaran)}.docx`;
  const blob = await buildKktpDocxBlob(data);
  triggerBlobDownload(blob, filename);
  return filename;
}
