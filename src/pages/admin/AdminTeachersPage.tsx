import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Search, Trash2, Upload, UserCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePortalData } from '../../hooks/usePortalData';
import { useToast } from '../../components/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import {
  deleteTeacher,
  listTeachers,
  saveTeacher,
  saveWebsiteSettings,
  uploadMediaFile,
} from '../../services/firestoreService';
import { validateUploadFile } from '../../utils/portalLogic';
import type { TeacherItem } from '../../types/models';

const EMPLOYMENT_STATUSES: TeacherItem['employmentStatus'][] = ['PNS', 'PPPK', 'GTY', 'GTT', 'Tendik'];

export function AdminTeachersPage() {
  const { settings, refreshPortalData } = usePortalData();
  const { showToast } = useToast();

  const [list, setList] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TeacherItem['employmentStatus']>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TeacherItem | null>(null);

  const [form, setForm] = useState<Omit<TeacherItem, 'id' | 'createdAt' | 'updatedAt'>>({
    fullName: '',
    nip: '',
    position: 'Guru Kelas',
    subject: '',
    employmentStatus: 'GTY',
    education: 'S1',
    photoUrl: '',
    isPublic: true,
    order: 1,
  });

  const syncTeacherCount = async (nextList: TeacherItem[]) => {
    try {
      if (settings.statsSummary?.totalTeachers !== nextList.length) {
        await saveWebsiteSettings({
          ...settings,
          statsSummary: {
            totalStudents: settings.statsSummary?.totalStudents ?? 0,
            totalTeachers: nextList.length,
            activeEvents: settings.statsSummary?.activeEvents ?? 0,
            totalDocuments: settings.statsSummary?.totalDocuments ?? 0,
          },
        });
        await refreshPortalData();
      }
    } catch {
      // Abaikan kegagalan sinkronisasi angka ringkasan
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const rows = await listTeachers(false, 100);
      setList(rows);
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
      fullName: '',
      nip: '',
      position: 'Guru Kelas',
      subject: '',
      employmentStatus: 'GTY',
      education: 'S1',
      photoUrl: '',
      isPublic: true,
      order: list.length + 1,
    });
    setModalOpen(true);
  };

  const openEdit = (item: TeacherItem) => {
    setEditing(item);
    setForm({
      fullName: item.fullName,
      nip: item.nip || '',
      position: item.position,
      subject: item.subject || '',
      employmentStatus: item.employmentStatus,
      education: item.education || '',
      photoUrl: item.photoUrl || '',
      isPublic: item.isPublic,
      order: item.order ?? 1,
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
    setUploading(true);
    try {
      const uploaded = await uploadMediaFile(file, 'admin');
      setForm((prev) => ({ ...prev, photoUrl: uploaded.url }));
      showToast('Foto GTK berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah foto.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.position.trim()) {
      showToast('Nama lengkap dan jabatan GTK wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveTeacher(form, editing?.id);
      setModalOpen(false);
      const next = await load();
      if (next) await syncTeacherCount(next);
      showToast(editing ? 'Data GTK diperbarui.' : 'Data GTK baru ditambahkan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan data GTK.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteTeacher(deleteTarget.id, deleteTarget.fullName);
      setDeleteTarget(null);
      const next = await load();
      if (next) await syncTeacherCount(next);
      showToast('Data GTK dihapus.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus data GTK.', 'error');
    }
  };

  const filtered = list.filter((t) => {
    const matchStatus = statusFilter === 'all' || t.employmentStatus === statusFilter;
    const term = searchTerm.trim().toLowerCase();
    const matchTerm =
      !term ||
      t.fullName.toLowerCase().includes(term) ||
      t.position.toLowerCase().includes(term) ||
      (t.subject || '').toLowerCase().includes(term);
    return matchStatus && matchTerm;
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Data Guru & Tenaga Kependidikan (GTK)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola daftar pendidik, wali kelas, staf tata usaha, foto resmi, dan urutan tampil di portal publik.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] text-white text-xs font-bold shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Data GTK
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between no-print">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama guru, jabatan, atau mapel..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', ...EMPLOYMENT_STATUSES] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                statusFilter === s ? 'bg-[#0A3D8F] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {s === 'all' ? `Semua (${list.length})` : s}
            </button>
          ))}
        </div>
      </div>

      {/* Cards / Table */}
      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
          Memuat data pendidik & tenaga kependidikan...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
          <UserCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          Belum ada data GTK.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex gap-4 print-avoid-break">
              <div className="w-16 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center text-slate-400 font-bold text-lg">
                {item.photoUrl ? (
                  <ImageWithFallback src={item.photoUrl} alt={item.fullName} className="w-full h-full object-cover" />
                ) : (
                  item.fullName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#0C6B37] bg-emerald-50 px-2 py-0.5 rounded">
                    {item.employmentStatus} · #{item.order}
                  </span>
                  <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                    {item.isPublic ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {item.isPublic ? 'Publik' : 'Privat'}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1.5 truncate">{item.fullName}</h3>
                <p className="text-xs font-semibold text-[#0A3D8F] truncate">{item.position}</p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {item.subject || item.education || '-'} {item.nip ? `· NIP ${item.nip}` : ''}
                </p>
                <div className="mt-3 flex items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#0A3D8F] text-xs font-bold hover:bg-blue-100"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Form */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setModalOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-extrabold text-[#0A3D8F]">
                  {editing ? 'Ubah Data GTK' : 'Tambah Data GTK'}
                </h3>
                <button type="button" onClick={() => setModalOpen(false)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap & Gelar *</label>
                    <input
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Contoh: H. Ahmad Fauzi, S.Pd.I"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Jabatan *</label>
                    <input
                      required
                      value={form.position}
                      onChange={(e) => setForm({ ...form, position: e.target.value })}
                      placeholder="Guru Kelas / Kepala Madrasah"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Status Kepegawaian</label>
                    <select
                      value={form.employmentStatus}
                      onChange={(e) => setForm({ ...form, employmentStatus: e.target.value as TeacherItem['employmentStatus'] })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      {EMPLOYMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">NIP / NUPTK</label>
                    <input
                      value={form.nip || ''}
                      onChange={(e) => setForm({ ...form, nip: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Pendidikan Terakhir</label>
                    <input
                      value={form.education || ''}
                      onChange={(e) => setForm({ ...form, education: e.target.value })}
                      placeholder="S1 PGMI / S1 PAI"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Mata Pelajaran / Tugas</label>
                    <input
                      value={form.subject || ''}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="Tematik / Al-Qur'an Hadits"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Urutan Tampil</label>
                    <input
                      type="number"
                      min={1}
                      value={form.order}
                      onChange={(e) => setForm({ ...form, order: Number(e.target.value) || 1 })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Foto Profil GTK</label>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
                      <Upload className="w-4 h-4" />
                      {uploading ? 'Mengunggah...' : 'Unggah Foto'}
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                    {form.photoUrl && (
                      <img src={form.photoUrl} alt="Preview GTK" className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                    )}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isPublic}
                    onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
                  />
                  Tampilkan pada halaman Profil Tenaga Pendidik di portal publik
                </label>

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
                    disabled={saving || uploading}
                    className="px-5 py-2 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] disabled:opacity-60 text-white text-xs font-bold"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan Data GTK'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data GTK"
        description={`Yakin ingin menghapus data "${deleteTarget?.fullName || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
