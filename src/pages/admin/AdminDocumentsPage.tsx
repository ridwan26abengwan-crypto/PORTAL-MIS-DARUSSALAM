import React, { useEffect, useState } from 'react';
import { Download, Edit2, FileText, Plus, Trash2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useToast } from '../../components/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import {
  deleteDocument,
  listDocuments,
  saveDocument,
  uploadMediaFile,
} from '../../services/firestoreService';
import type { DocumentItem } from '../../types/models';
import { formatFileSize, validateUploadFile } from '../../utils/portalLogic';

export function AdminDocumentsPage() {
  const { showToast } = useToast();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Akademik');
  const [description, setDescription] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<DocumentItem['fileType']>('pdf');
  const [fileSize, setFileSize] = useState(0);
  const [fileUrl, setFileUrl] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setDocs(await listDocuments(false, 100));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setCategory('Akademik');
    setDescription('');
    setFileName('');
    setFileType('pdf');
    setFileSize(0);
    setFileUrl('');
    setIsPublic(true);
    setModalOpen(true);
  };

  const openEdit = (d: DocumentItem) => {
    setEditing(d);
    setTitle(d.title);
    setCategory(d.category);
    setDescription(d.description);
    setFileName(d.fileName);
    setFileType(d.fileType);
    setFileSize(d.fileSize);
    setFileUrl(d.fileUrl);
    setIsPublic(d.isPublic);
    setModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file, ['.pdf', '.docx', '.xlsx']);
    if (!check.valid) {
      showToast(check.error || 'Format dokumen harus PDF, DOCX, atau XLSX.', 'error');
      return;
    }
    setUploading(true);
    try {
      const res = await uploadMediaFile(file, 'admin');
      setFileName(res.fileName);
      setFileType(res.fileType);
      setFileSize(res.fileSize);
      setFileUrl(res.url);
      if (!title) setTitle(res.fileName.replace(/\.[^.]+$/, ''));
      showToast(`Berkas "${res.fileName}" berhasil diunggah.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah dokumen.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileUrl) {
      showToast('Unggah berkas PDF, DOCX, atau XLSX terlebih dahulu.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveDocument(
        {
          title: title.trim(),
          category: category.trim(),
          description: description.trim(),
          fileName,
          fileType,
          fileSize,
          fileUrl,
          isPublic,
        },
        editing?.id,
      );
      setModalOpen(false);
      await load();
      showToast('Dokumen berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan dokumen.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDocument(deleteTarget.id, deleteTarget.title);
      setDeleteTarget(null);
      await load();
      showToast('Dokumen berhasil dihapus.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus dokumen.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Manajemen Dokumen</h2>
          <p className="text-xs text-slate-500 mt-0.5">Unggah berkas PDF, DOCX, dan XLSX untuk dibagikan kepada publik atau internal.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0C6B37] hover:bg-[#09532A] text-white text-xs sm:text-sm font-bold shrink-0"
        >
          <Plus className="w-4 h-4" />
          Upload Dokumen
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat daftar dokumen...</div>
        ) : docs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Belum ada dokumen yang diunggah.</div>
        ) : (
          docs.map((d) => (
            <div key={d.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0A3D8F] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0C6B37]">
                    {d.category} · {d.fileType.toUpperCase()} · {formatFileSize(d.fileSize)} · {d.isPublic ? 'Publik' : 'Privat'}
                  </p>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">{d.title}</h3>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{d.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                <a href={d.fileUrl} download={d.fileName} target="_blank" rel="noreferrer" className="p-2 rounded-lg text-slate-600 hover:bg-slate-100" aria-label={`Unduh ${d.title}`}>
                  <Download className="w-4 h-4" />
                </a>
                <button type="button" onClick={() => openEdit(d)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50" aria-label={`Edit ${d.title}`}>
                  <Edit2 className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setDeleteTarget(d)} className="p-2 rounded-lg text-red-600 hover:bg-red-50" aria-label={`Hapus ${d.title}`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setModalOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.form
              onSubmit={handleSave}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[#0A3D8F]">{editing ? 'Edit Dokumen' : 'Upload Dokumen Baru'}</h3>
                <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A3D8F] text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? 'Mengunggah...' : 'Pilih Berkas (PDF / DOCX / XLSX)'}</span>
                  <input type="file" accept=".pdf,.docx,.xlsx" onChange={handleFileChange} className="hidden" />
                </label>
                {fileName && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Terunggah: {fileName} ({formatFileSize(fileSize)})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Dokumen *</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                  <option value="Akademik">Akademik & Kurikulum</option>
                  <option value="Surat Edaran">Surat Edaran</option>
                  <option value="PPDB">PPDB</option>
                  <option value="Tata Tertib">Tata Tertib</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
                  Tampilkan di Portal Publik
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#0A3D8F] text-white text-xs font-bold">Simpan Dokumen</button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Dokumen"
        description={`Yakin ingin menghapus dokumen "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
