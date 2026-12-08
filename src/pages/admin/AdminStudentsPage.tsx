import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowUpDown,
  Download,
  FileDown,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePortalData } from '../../hooks/usePortalData';
import { useToast } from '../../components/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { PaginationControls } from '../../components/PaginationControls';
import { PrintPreviewModal } from '../../components/PrintPreviewModal';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { TableSkeleton } from '../../components/SkeletonLoader';
import {
  bulkImportStudents,
  deleteStudent,
  listStudents,
  saveStudent,
  saveWebsiteSettings,
  uploadMediaFile,
} from '../../services/firestoreService';
import {
  downloadStudentImportTemplate,
  exportStudentsToExcel,
  exportStudentsToPdf,
} from '../../services/exportService';
import { paginateItems, parseImportedStudentRow, validateUploadFile } from '../../utils/portalLogic';
import type { StudentGrade, StudentItem } from '../../types/models';

const GRADES: StudentGrade[] = ['1', '2', '3', '4', '5', '6'];
const STATUS_LABELS: Record<StudentItem['status'], { label: string; cls: string }> = {
  active: { label: 'Aktif', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  graduated: { label: 'Lulus', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  transferred: { label: 'Pindah', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
};

interface ImportPreviewRow {
  rowNumber: number;
  valid: boolean;
  error?: string;
  student?: Omit<StudentItem, 'id' | 'createdAt' | 'updatedAt'>;
}

export function AdminStudentsPage() {
  const { settings, profile, refreshPortalData } = usePortalData();
  const { showToast } = useToast();

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'all' | StudentGrade>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentItem['status']>('all');
  const [sortBy, setSortBy] = useState<'grade' | 'fullName' | 'nis'>('grade');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StudentItem | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  // Import Excel Modal State
  const [importOpen, setImportOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<ImportPreviewRow[]>([]);
  const [importing, setImporting] = useState(false);

  const [form, setForm] = useState<Omit<StudentItem, 'id' | 'createdAt' | 'updatedAt'>>({
    nis: '',
    nisn: '',
    fullName: '',
    gender: 'L',
    grade: '1',
    className: '1A',
    academicYear: settings.academicYear || '2026/2027',
    birthPlace: '',
    birthDate: '',
    parentName: '',
    parentPhone: '',
    address: '',
    photoUrl: '',
    status: 'active',
  });

  const syncSummaryCount = async (nextList: StudentItem[]) => {
    try {
      const activeTotal = nextList.filter((s) => s.status === 'active').length;
      if (settings.statsSummary?.totalStudents !== activeTotal) {
        await saveWebsiteSettings({
          ...settings,
          statsSummary: {
            totalStudents: activeTotal,
            totalTeachers: settings.statsSummary?.totalTeachers ?? 0,
            activeEvents: settings.statsSummary?.activeEvents ?? 0,
            totalDocuments: settings.statsSummary?.totalDocuments ?? 0,
          },
        });
        await refreshPortalData();
      }
    } catch {
      // Abaikan sinkronisasi ringkasan jika gagal tanpa mengganggu simpan siswa
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const rows = await listStudents(500);
      setStudents(rows);
      return rows;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      nis: '',
      nisn: '',
      fullName: '',
      gender: 'L',
      grade: '1',
      className: '1A',
      academicYear: settings.academicYear || '2026/2027',
      birthPlace: '',
      birthDate: '',
      parentName: '',
      parentPhone: '',
      address: '',
      photoUrl: '',
      status: 'active',
    });
    setModalOpen(true);
  };

  const openEdit = (item: StudentItem) => {
    setEditing(item);
    setForm({
      nis: item.nis,
      nisn: item.nisn || '',
      fullName: item.fullName,
      gender: item.gender,
      grade: item.grade,
      className: item.className,
      academicYear: item.academicYear,
      birthPlace: item.birthPlace || '',
      birthDate: item.birthDate || '',
      parentName: item.parentName || '',
      parentPhone: item.parentPhone || '',
      address: item.address || '',
      photoUrl: item.photoUrl || '',
      status: item.status,
    });
    setModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateUploadFile(file, ['.jpg', '.jpeg', '.png', '.webp'], 3 * 1024 * 1024);
    if (!validation.valid) {
      showToast(validation.error || 'Format foto tidak valid.', 'error');
      return;
    }
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadMediaFile(file, 'admin');
      setForm((prev) => ({ ...prev, photoUrl: uploaded.url }));
      showToast('Foto siswa berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah foto siswa.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nis.trim() || !form.fullName.trim()) {
      showToast('NIS dan Nama Lengkap siswa wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveStudent(form, editing?.id);
      setModalOpen(false);
      const next = await load();
      if (next) await syncSummaryCount(next);
      showToast(editing ? 'Data siswa berhasil diperbarui.' : 'Siswa baru berhasil ditambahkan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan data siswa.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteStudent(deleteTarget.id, deleteTarget.fullName);
      setDeleteTarget(null);
      const next = await load();
      if (next) await syncSummaryCount(next);
      showToast('Data siswa berhasil dihapus.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus siswa.', 'error');
    }
  };

  const handleExcelFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateUploadFile(file, ['.xlsx', '.xls', '.csv'], 5 * 1024 * 1024);
    if (!validation.valid) {
      showToast(validation.error || 'Gunakan berkas Excel (.xlsx/.xls/.csv).', 'error');
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });
      const parsed: ImportPreviewRow[] = rawRows.slice(0, 500).map((row, idx) => {
        const res = parseImportedStudentRow(row, settings.academicYear || '2026/2027');
        return {
          rowNumber: idx + 2,
          valid: res.valid,
          error: res.error,
          student: res.student,
        };
      });
      setImportPreview(parsed);
      if (parsed.length === 0) {
        showToast('Berkas Excel tidak berisi baris data.', 'error');
      }
    } catch {
      showToast('Gagal membaca isi berkas Excel. Pastikan format kolom sesuai template.', 'error');
    }
  };

  const handleConfirmImport = async () => {
    const validStudents = importPreview.filter((r) => r.valid && r.student).map((r) => r.student!);
    if (validStudents.length === 0) {
      showToast('Tidak ada baris valid untuk diimpor.', 'error');
      return;
    }
    setImporting(true);
    try {
      const importedCount = await bulkImportStudents(validStudents);
      setImportOpen(false);
      setImportPreview([]);
      const next = await load();
      if (next) await syncSummaryCount(next);
      showToast(`Berhasil mengimpor ${importedCount} data siswa ke database.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengimpor data siswa.', 'error');
    } finally {
      setImporting(false);
    }
  };

  const filteredAndSorted = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const filtered = students.filter((s) => {
      const matchGrade = gradeFilter === 'all' || s.grade === gradeFilter;
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchTerm =
        !term ||
        s.fullName.toLowerCase().includes(term) ||
        s.nis.toLowerCase().includes(term) ||
        (s.nisn || '').toLowerCase().includes(term) ||
        s.className.toLowerCase().includes(term);
      return matchGrade && matchStatus && matchTerm;
    });
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'grade') cmp = a.grade.localeCompare(b.grade) || a.className.localeCompare(b.className);
      else if (sortBy === 'fullName') cmp = a.fullName.localeCompare(b.fullName);
      else cmp = a.nis.localeCompare(b.nis);
      return sortAsc ? cmp : -cmp;
    });
  }, [students, searchTerm, gradeFilter, statusFilter, sortBy, sortAsc]);

  const paginated = paginateItems(filteredAndSorted, page, 15);
  const validImportCount = importPreview.filter((r) => r.valid).length;

  const toggleSort = (col: 'grade' | 'fullName' | 'nis') => {
    if (sortBy === col) setSortAsc((a) => !a);
    else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Manajemen Data Siswa</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola data peserta didik kelas 1–6, impor massal dari Excel, cetak laporan, dan pantau statistik rombel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadStudentImportTemplate()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" />
            Template Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setImportPreview([]);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Impor Excel
          </button>
          <button
            type="button"
            onClick={() => exportStudentsToExcel(filteredAndSorted)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() =>
              exportStudentsToPdf(filteredAndSorted, settings.academicYear, {
                siteName: settings.siteName,
                foundationName: settings.foundationName,
                address: settings.address,
                phone: settings.phone,
                email: settings.email,
                principalName: profile.principalName,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => setPrintOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Cetak
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Siswa
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col lg:flex-row gap-3 justify-between no-print">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama siswa, NIS, NISN, atau rombel..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter Kelas"
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value as 'all' | StudentGrade);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="all">Semua Kelas (1–6)</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>Kelas {g}</option>
            ))}
          </select>

          <select
            aria-label="Filter Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | StudentItem['status']);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="all">Semua Status ({students.length})</option>
            <option value="active">Aktif</option>
            <option value="graduated">Lulus</option>
            <option value="transferred">Pindah</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : paginated.items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            Belum ada data siswa yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse print-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('nis')} className="inline-flex items-center gap-1 hover:text-[#0A3D8F]">
                      NIS / NISN
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('fullName')} className="inline-flex items-center gap-1 hover:text-[#0A3D8F]">
                      Nama Siswa
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3">JK</th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('grade')} className="inline-flex items-center gap-1 hover:text-[#0A3D8F]">
                      Kelas / TA
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Wali / Telepon</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {paginated.items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-[#0A3D8F] tabular-nums">{item.nis}</p>
                      {item.nisn && <p className="font-mono text-[11px] text-slate-500 tabular-nums">NISN: {item.nisn}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-blue-50 text-[#0A3D8F] flex items-center justify-center text-xs font-bold shrink-0">
                          {item.photoUrl ? (
                            <ImageWithFallback src={item.photoUrl} alt={item.fullName} className="w-full h-full object-cover" />
                          ) : (
                            item.fullName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{item.fullName}</p>
                          {(item.birthPlace || item.birthDate) && (
                            <p className="text-[11px] text-slate-500">
                              {item.birthPlace || '-'}, {item.birthDate || '-'}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {item.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-slate-800">Kelas {item.grade} ({item.className})</p>
                      <p className="text-[11px] text-slate-500">{item.academicYear}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-800">{item.parentName || '-'}</p>
                      <p className="text-slate-500 tabular-nums">{item.parentPhone || '-'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-lg border ${STATUS_LABELS[item.status].cls}`}>
                        {STATUS_LABELS[item.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1 no-print">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        aria-label={`Ubah ${item.fullName}`}
                        className="p-1.5 rounded-lg text-[#0A3D8F] hover:bg-blue-50"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Hapus ${item.fullName}`}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 pb-4 no-print">
          <PaginationControls currentPage={paginated.currentPage} totalPages={paginated.totalPages} onPageChange={setPage} />
        </div>
      </div>

      {/* Add / Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setModalOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-extrabold text-[#0A3D8F]">
                  {editing ? 'Ubah Data Siswa' : 'Tambah Siswa Baru'}
                </h3>
                <button type="button" onClick={() => setModalOpen(false)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">NIS *</label>
                    <input
                      required
                      value={form.nis}
                      onChange={(e) => setForm({ ...form, nis: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">NISN</label>
                    <input
                      value={form.nisn || ''}
                      onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap *</label>
                    <input
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Kelamin</label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="L">Laki-laki (L)</option>
                      <option value="P">Perempuan (P)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Status Siswa</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as StudentItem['status'] })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="active">Aktif</option>
                      <option value="graduated">Lulus</option>
                      <option value="transferred">Pindah</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tingkat Kelas</label>
                    <select
                      value={form.grade}
                      onChange={(e) => {
                        const g = e.target.value as StudentGrade;
                        setForm({ ...form, grade: g, className: `${g}A` });
                      }}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>Kelas {g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Rombel / Nama Kelas</label>
                    <input
                      value={form.className}
                      onChange={(e) => setForm({ ...form, className: e.target.value })}
                      placeholder="Contoh: 1A"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tahun Ajaran</label>
                    <input
                      value={form.academicYear}
                      onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                      placeholder="2026/2027"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tempat Lahir</label>
                    <input
                      value={form.birthPlace || ''}
                      onChange={(e) => setForm({ ...form, birthPlace: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Lahir</label>
                    <input
                      type="date"
                      value={form.birthDate || ''}
                      onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nama Orang Tua / Wali</label>
                    <input
                      value={form.parentName || ''}
                      onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">No. HP Wali</label>
                    <input
                      value={form.parentPhone || ''}
                      onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Foto Siswa (Opsional)</label>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
                        <Upload className="w-4 h-4" />
                        {uploadingPhoto ? 'Mengunggah...' : 'Unggah Foto'}
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                      {form.photoUrl && (
                        <img src={form.photoUrl} alt="Preview" className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                      )}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Alamat</label>
                    <textarea
                      rows={2}
                      value={form.address || ''}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploadingPhoto}
                    className="px-5 py-2 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] disabled:opacity-60 text-white text-xs font-bold"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan Data Siswa'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Excel Bulk Import Modal */}
      <AnimatePresence>
        {importOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setImportOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-[#0A3D8F]">Impor Data Siswa dari Excel</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Unggah file .xlsx/.xls sesuai kolom template (NIS, NISN, Nama Lengkap, JK, Kelas, Rombel, Tahun Ajaran).
                  </p>
                </div>
                <button type="button" onClick={() => setImportOpen(false)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-3">
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelFileChange}
                  className="text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => downloadStudentImportTemplate()}
                  className="text-xs font-bold text-[#0A3D8F] hover:underline"
                >
                  Unduh Template Kosong
                </button>
              </div>

              {importPreview.length > 0 && (
                <>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-emerald-700">Baris valid siap impor: {validImportCount}</span>
                    <span className="text-red-600">Dilewati/tidak valid: {importPreview.length - validImportCount}</span>
                  </div>
                  <div className="max-h-64 overflow-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                        <tr>
                          <th className="px-3 py-2">Baris</th>
                          <th className="px-3 py-2">NIS</th>
                          <th className="px-3 py-2">Nama Lengkap</th>
                          <th className="px-3 py-2">JK / Kelas</th>
                          <th className="px-3 py-2">Validasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importPreview.slice(0, 40).map((row) => (
                          <tr key={row.rowNumber}>
                            <td className="px-3 py-2 tabular-nums">#{row.rowNumber}</td>
                            <td className="px-3 py-2 font-mono">{row.student?.nis || '-'}</td>
                            <td className="px-3 py-2 font-semibold">{row.student?.fullName || '-'}</td>
                            <td className="px-3 py-2">
                              {row.student ? `${row.student.gender} · Kelas ${row.student.grade} (${row.student.className})` : '-'}
                            </td>
                            <td className="px-3 py-2">
                              {row.valid ? (
                                <span className="text-emerald-700 font-bold">Valid</span>
                              ) : (
                                <span className="text-red-600 font-semibold">{row.error}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={importing || validImportCount === 0}
                  onClick={handleConfirmImport}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold"
                >
                  {importing ? 'Mengimpor...' : `Impor ${validImportCount} Siswa`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data Siswa"
        description={`Yakin ingin menghapus data siswa "${deleteTarget?.fullName || ''}" (NIS: ${deleteTarget?.nis || ''})?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <PrintPreviewModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        documentTitle="Laporan Data Peserta Didik"
        documentSubtitle={`Tahun Ajaran ${settings.academicYear} · Total: ${filteredAndSorted.length} Siswa (${
          gradeFilter === 'all' ? 'Semua Kelas 1–6' : `Kelas ${gradeFilter}`
        })`}
        defaultLandscape
        onDownloadPdf={() =>
          exportStudentsToPdf(filteredAndSorted, settings.academicYear, {
            siteName: settings.siteName,
            foundationName: settings.foundationName,
            address: settings.address,
            phone: settings.phone,
            email: settings.email,
            principalName: profile.principalName,
          })
        }
      >
        <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
            <span className="text-slate-500">Total Tercetak</span>
            <p className="font-extrabold text-slate-900 text-sm tabular-nums">{filteredAndSorted.length} Siswa</p>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
            <span className="text-slate-500">Laki-laki (L)</span>
            <p className="font-extrabold text-slate-900 text-sm tabular-nums">
              {filteredAndSorted.filter((s) => s.gender === 'L').length} Siswa
            </p>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
            <span className="text-slate-500">Perempuan (P)</span>
            <p className="font-extrabold text-slate-900 text-sm tabular-nums">
              {filteredAndSorted.filter((s) => s.gender === 'P').length} Siswa
            </p>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
            <span className="text-slate-500">Status Aktif</span>
            <p className="font-extrabold text-slate-900 text-sm tabular-nums">
              {filteredAndSorted.filter((s) => s.status === 'active').length} Siswa
            </p>
          </div>
        </div>

        <table className="print-table text-left text-xs">
          <thead>
            <tr>
              <th className="print-col-center print-col-nowrap w-12">No</th>
              <th>NIS / NISN</th>
              <th>Nama Lengkap</th>
              <th className="print-col-center print-col-nowrap w-12">JK</th>
              <th>Kelas / Rombel</th>
              <th>Orang Tua / HP</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan={7} className="print-col-center py-6 text-slate-500">
                  Tidak ada data siswa yang sesuai filter.
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((s, idx) => (
                <tr key={s.id}>
                  <td className="print-col-center tabular-nums">{idx + 1}</td>
                  <td className="font-mono tabular-nums">
                    <div>{s.nis}</div>
                    {s.nisn && <div className="text-[10px] text-slate-500">NISN: {s.nisn}</div>}
                  </td>
                  <td className="font-semibold">{s.fullName}</td>
                  <td className="print-col-center">{s.gender}</td>
                  <td>
                    Kelas {s.grade} ({s.className})
                  </td>
                  <td>
                    <div>{s.parentName || '-'}</div>
                    {s.parentPhone && <div className="text-[10px] text-slate-500 tabular-nums">{s.parentPhone}</div>}
                  </td>
                  <td className="font-semibold">
                    {STATUS_LABELS[s.status].label}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </PrintPreviewModal>
    </div>
  );
}
