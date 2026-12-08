import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PpdbRegistration, StudentItem } from '../types/models';

export interface PdfInstitutionMeta {
  siteName?: string;
  foundationName?: string;
  address?: string;
  phone?: string;
  email?: string;
  principalName?: string;
}

export interface PpdbReceiptPdfPayload {
  registrationNumber: string;
  academicYear: string;
  studentName: string;
  nik?: string;
  gender?: 'L' | 'P';
  birthPlace?: string;
  birthDate?: string;
  previousSchool?: string;
  parentName?: string;
  parentPhone?: string;
  address?: string;
  statusLabel: string;
  rejectionReason?: string;
  printedAtLabel: string;
}

function drawPdfHeader(
  pdf: jsPDF,
  title: string,
  subtitle: string,
  meta?: PdfInstitutionMeta,
): number {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const foundation = (meta?.foundationName || 'YPI-DTQ').toUpperCase();
  const school = (meta?.siteName || 'MIS DARUSSALAM WANASARI').toUpperCase();
  const address =
    meta?.address || 'Jl. Wanasari RT.003 RW.003 Desa Pinangsari Kec. Ciasem Kab. Subang';
  const contact = [meta?.phone ? `Telp: ${meta.phone}` : '', meta?.email ? `Email: ${meta.email}` : '']
    .filter(Boolean)
    .join('  |  ');

  pdf.setTextColor(10, 61, 143);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.text(foundation, pageWidth / 2, 34, { align: 'center' });

  pdf.setFontSize(15);
  pdf.text(school, pageWidth / 2, 51, { align: 'center' });

  pdf.setTextColor(51, 65, 85);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.text(address, pageWidth / 2, 65, { align: 'center' });
  if (contact) {
    pdf.text(contact, pageWidth / 2, 77, { align: 'center' });
  }

  const lineY = contact ? 86 : 75;
  pdf.setDrawColor(15, 23, 42);
  pdf.setLineWidth(1.6);
  pdf.line(40, lineY, pageWidth - 40, lineY);
  pdf.setLineWidth(0.5);
  pdf.line(40, lineY + 3, pageWidth - 40, lineY + 3);

  pdf.setTextColor(15, 23, 42);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.text(title, pageWidth / 2, lineY + 22, { align: 'center' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(71, 85, 105);
  pdf.text(subtitle, pageWidth / 2, lineY + 36, { align: 'center' });

  return lineY + 50;
}

export function exportStudentsToExcel(students: StudentItem[], fileName = 'data-siswa-mis-darussalam.xlsx'): void {
  const rows = students.map((s, idx) => ({
    No: idx + 1,
    NIS: s.nis,
    NISN: s.nisn || '-',
    'Nama Lengkap': s.fullName,
    JK: s.gender,
    Kelas: s.grade,
    Rombel: s.className,
    'Tahun Ajaran': s.academicYear,
    Status: s.status === 'active' ? 'Aktif' : s.status === 'graduated' ? 'Lulus' : 'Pindah',
  }));
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Siswa');
  XLSX.writeFile(workbook, fileName);
}

export function exportStudentsToPdf(
  students: StudentItem[],
  academicYear: string,
  meta?: PdfInstitutionMeta,
): void {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const totalL = students.filter((s) => s.gender === 'L').length;
  const totalP = students.filter((s) => s.gender === 'P').length;
  const startY = drawPdfHeader(
    pdf,
    'LAPORAN DATA PESERTA DIDIK',
    `Tahun Ajaran ${academicYear}  ·  Total: ${students.length} Siswa (L: ${totalL}, P: ${totalP})`,
    meta,
  );

  autoTable(pdf, {
    startY,
    head: [['No', 'NIS', 'NISN', 'Nama Lengkap', 'JK', 'Kelas', 'Rombel', 'Orang Tua / Wali', 'No. HP', 'Status']],
    body: students.map((s, idx) => [
      idx + 1,
      s.nis,
      s.nisn || '-',
      s.fullName,
      s.gender,
      `Kelas ${s.grade}`,
      s.className,
      s.parentName || '-',
      s.parentPhone || '-',
      s.status === 'active' ? 'Aktif' : s.status === 'graduated' ? 'Lulus' : 'Pindah',
    ]),
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [15, 23, 42] },
    headStyles: { fillColor: [10, 61, 143], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 40, right: 40 },
  });

  pdf.save(`data-siswa-${academicYear.replace(/\//g, '-')}.pdf`);
}

export function downloadStudentImportTemplate(): void {
  const sample = [
    {
      NIS: '2026001',
      NISN: '0151234567',
      'Nama Lengkap': 'Contoh Nama Siswa',
      JK: 'L',
      Kelas: '1',
      Rombel: '1A',
      'Tahun Ajaran': '2026/2027',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Siswa');
  XLSX.writeFile(wb, 'template-impor-siswa-mis-darussalam.xlsx');
}

export function exportPpdbToExcel(registrations: PpdbRegistration[], fileName = 'laporan-ppdb-mis-darussalam.xlsx'): void {
  const rows = registrations.map((r, idx) => ({
    No: idx + 1,
    'No. Pendaftaran': r.registrationNumber,
    'Tahun Ajaran': r.academicYear,
    'Nama Calon Siswa': r.studentName,
    NIK: r.nik,
    JK: r.gender,
    'Tempat Lahir': r.birthPlace,
    'Tanggal Lahir': r.birthDate,
    'Orang Tua / Wali': r.parentName,
    'No. HP': r.parentPhone,
    Alamat: r.address,
    Status: r.status.toUpperCase(),
    Catatan: r.rejectionReason || r.notes || '-',
  }));
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Pendaftar PPDB');
  XLSX.writeFile(workbook, fileName);
}

export function exportPpdbToPdf(
  registrations: PpdbRegistration[],
  academicYear: string,
  meta?: PdfInstitutionMeta,
): void {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const accepted = registrations.filter((r) => r.status === 'accepted').length;
  const verified = registrations.filter((r) => r.status === 'verified').length;
  const pending = registrations.filter((r) => r.status === 'pending').length;

  const startY = drawPdfHeader(
    pdf,
    'LAPORAN PENDAFTAR PENERIMAAN PESERTA DIDIK BARU (PPDB)',
    `Tahun Ajaran ${academicYear}  ·  Total: ${registrations.length}  |  Diterima: ${accepted}  |  Terverifikasi: ${verified}  |  Menunggu: ${pending}`,
    meta,
  );

  const statusText: Record<PpdbRegistration['status'], string> = {
    pending: 'Menunggu',
    verified: 'Terverifikasi',
    accepted: 'Diterima',
    rejected: 'Ditolak',
  };

  autoTable(pdf, {
    startY,
    head: [['No', 'No. Pendaftaran', 'Nama Calon Siswa', 'NIK', 'JK', 'TTL', 'Orang Tua', 'No. HP', 'Status']],
    body: registrations.map((r, idx) => [
      idx + 1,
      r.registrationNumber,
      r.studentName,
      r.nik,
      r.gender,
      `${r.birthPlace}, ${r.birthDate}`,
      r.parentName,
      r.parentPhone,
      statusText[r.status] || r.status.toUpperCase(),
    ]),
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [15, 23, 42] },
    headStyles: { fillColor: [10, 61, 143], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 40, right: 40 },
  });

  pdf.save(`laporan-ppdb-${academicYear.replace(/\//g, '-')}.pdf`);
}

export function exportPpdbReceiptToPdf(
  receipt: PpdbReceiptPdfPayload,
  meta?: PdfInstitutionMeta,
): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  let y = drawPdfHeader(
    pdf,
    'BUKTI PENDAFTARAN PESERTA DIDIK BARU (PPDB)',
    `Tahun Ajaran ${receipt.academicYear}`,
    meta,
  );

  // Registration number box
  pdf.setFillColor(239, 246, 255);
  pdf.setDrawColor(147, 197, 253);
  pdf.roundedRect(40, y, pageWidth - 80, 56, 6, 6, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(71, 85, 105);
  pdf.text('NOMOR PENDAFTARAN RESMI', pageWidth / 2, y + 19, { align: 'center' });

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(18);
  pdf.setTextColor(10, 61, 143);
  pdf.text(receipt.registrationNumber, pageWidth / 2, y + 41, { align: 'center' });

  y += 74;

  const rows: [string, string][] = [
    ['Nama Calon Siswa', receipt.studentName],
    ...(receipt.nik ? [['NIK Calon Siswa', receipt.nik] as [string, string]] : []),
    ...(receipt.gender
      ? [['Jenis Kelamin', receipt.gender === 'L' ? 'Laki-laki' : 'Perempuan'] as [string, string]]
      : []),
    ...(receipt.birthPlace || receipt.birthDate
      ? [['Tempat, Tanggal Lahir', `${receipt.birthPlace || '-'}, ${receipt.birthDate || '-'}`] as [string, string]]
      : []),
    ...(receipt.previousSchool ? [['Asal TK / RA / PAUD', receipt.previousSchool] as [string, string]] : []),
    ...(receipt.parentName ? [['Nama Orang Tua / Wali', receipt.parentName] as [string, string]] : []),
    ...(receipt.parentPhone ? [['Nomor HP / WhatsApp', receipt.parentPhone] as [string, string]] : []),
    ...(receipt.address ? [['Alamat Lengkap', receipt.address] as [string, string]] : []),
    ['Status Pendaftaran', receipt.statusLabel],
    ...(receipt.rejectionReason ? [['Catatan Panitia', receipt.rejectionReason] as [string, string]] : []),
    ['Tanggal Cetak', receipt.printedAtLabel],
  ];

  autoTable(pdf, {
    startY: y,
    body: rows,
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 7, textColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 165, fontStyle: 'bold', fillColor: [248, 250, 252] },
    },
    margin: { left: 40, right: 40 },
  });

  const finalY = (pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 220;
  const sigY = Math.min(finalY + 42, pdf.internal.pageSize.getHeight() - 105);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(51, 65, 85);
  pdf.text(`Subang, ${receipt.printedAtLabel}`, pageWidth - 185, sigY);
  pdf.text('Panitia PPDB / Kepala Madrasah,', pageWidth - 185, sigY + 15);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(15, 23, 42);
  pdf.text(meta?.principalName || 'Kepala MIS Darussalam Wanasari', pageWidth - 185, sigY + 68);

  pdf.save(`bukti-ppdb-${receipt.registrationNumber}.pdf`);
}
