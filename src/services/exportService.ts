import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PpdbRegistration, StudentItem } from '../types/models';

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

export function exportPpdbToPdf(registrations: PpdbRegistration[], academicYear: string): void {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  pdf.setFontSize(14);
  pdf.text('MIS DARUSSALAM WANASARI (YPI-DTQ)', 40, 40);
  pdf.setFontSize(11);
  pdf.text(`Laporan Pendaftar PPDB Tahun Ajaran ${academicYear}`, 40, 58);
  pdf.setFontSize(9);
  pdf.text('Jl. Wanasari RT.003 RW.003 Desa Pinangsari Kec. Ciasem Kab. Subang', 40, 74);

  autoTable(pdf, {
    startY: 92,
    head: [['No', 'No. Pendaftaran', 'Nama Calon Siswa', 'JK', 'TTL', 'Orang Tua', 'No. HP', 'Status']],
    body: registrations.map((r, idx) => [
      idx + 1,
      r.registrationNumber,
      r.studentName,
      r.gender,
      `${r.birthPlace}, ${r.birthDate}`,
      r.parentName,
      r.parentPhone,
      r.status.toUpperCase(),
    ]),
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [10, 61, 143] },
  });

  pdf.save(`laporan-ppdb-${academicYear.replace(/\//g, '-')}.pdf`);
}
