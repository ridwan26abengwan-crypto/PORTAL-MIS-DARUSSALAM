import React, { useEffect, useState } from 'react';
import { Bell, Edit2, Eye, Newspaper, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useToast } from '../../components/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { PaginationControls } from '../../components/PaginationControls';
import {
  deleteAnnouncement,
  deleteNews,
  listAnnouncements,
  listNews,
  saveAnnouncement,
  saveNews,
  uploadMediaFile,
} from '../../services/firestoreService';
import type { AnnouncementItem, NewsItem } from '../../types/models';
import { formatIndonesianShortDateParts, paginateItems, validateUploadFile } from '../../utils/portalLogic';
import { ASSETS } from '../../data/defaults';

export function AdminNewsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'berita' | 'pengumuman'>('berita');
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [annList, setAnnList] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  // News Modal
  const [newsModalOpen, setNewsModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<NewsItem | null>(null);
  const [nTitle, setNTitle] = useState('');
  const [nCategory, setNCategory] = useState('Kegiatan Madrasah');
  const [nDate, setNDate] = useState(new Date().toISOString().slice(0, 10));
  const [nImage, setNImage] = useState(ASSETS.newsCeremony);
  const [nExcerpt, setNExcerpt] = useState('');
  const [nContent, setNContent] = useState('');
  const [nStatus, setNStatus] = useState<'draft' | 'published'>('published');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);

  // Preview Modal
  const [previewNews, setPreviewNews] = useState<NewsItem | null>(null);

  // Announcement Modal
  const [annModalOpen, setAnnModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState<AnnouncementItem | null>(null);
  const [aTitle, setATitle] = useState('');
  const [aContent, setAContent] = useState('');
  const [aPriority, setAPriority] = useState<AnnouncementItem['priority']>('normal');
  const [aDate, setADate] = useState(new Date().toISOString().slice(0, 10));
  const [aStatus, setAStatus] = useState<'draft' | 'published'>('published');

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'news' | 'ann'; id: string; title: string } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [n, a] = await Promise.all([listNews(false, 100), listAnnouncements(false, 50)]);
      setNewsList(n);
      setAnnList(a);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openNewNews = () => {
    setEditingNews(null);
    setNTitle('');
    setNCategory('Kegiatan Madrasah');
    setNDate(new Date().toISOString().slice(0, 10));
    setNImage(ASSETS.newsCeremony);
    setNExcerpt('');
    setNContent('');
    setNStatus('published');
    setNewsModalOpen(true);
  };

  const openEditNews = (item: NewsItem) => {
    setEditingNews(item);
    setNTitle(item.title);
    setNCategory(item.category);
    setNDate(item.publishedAt);
    setNImage(item.imageUrl);
    setNExcerpt(item.excerpt);
    setNContent(item.content);
    setNStatus(item.status);
    setNewsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file, ['.jpg', '.jpeg', '.png', '.webp']);
    if (!check.valid) {
      showToast(check.error || 'Format gambar tidak didukung.', 'error');
      return;
    }
    setUploadingImg(true);
    try {
      const res = await uploadMediaFile(file, 'admin');
      setNImage(res.url);
      showToast('Foto berita berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah gambar.', 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveNews = async (e: React.FormEvent, overrideStatus?: 'draft' | 'published') => {
    e.preventDefault();
    if (nTitle.trim().length < 3 || nContent.trim().length < 10) {
      showToast('Judul minimal 3 karakter dan isi berita minimal 10 karakter.', 'error');
      return;
    }
    setSaving(true);
    try {
      const finalStatus = overrideStatus || nStatus;
      await saveNews(
        {
          title: nTitle.trim(),
          category: nCategory.trim(),
          publishedAt: nDate,
          imageUrl: nImage.trim() || ASSETS.newsCeremony,
          excerpt: nExcerpt.trim() || nContent.trim().slice(0, 180),
          content: nContent.trim(),
          status: finalStatus,
        },
        editingNews?.id,
      );
      setNewsModalOpen(false);
      await loadAll();
      showToast(
        finalStatus === 'published' ? 'Berita berhasil diterbitkan ke portal publik.' : 'Berita disimpan sebagai draft.',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan berita.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNewsStatus = async (item: NewsItem) => {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await saveNews(
        {
          title: item.title,
          category: item.category,
          publishedAt: item.publishedAt,
          imageUrl: item.imageUrl,
          excerpt: item.excerpt,
          content: item.content,
          status: nextStatus,
        },
        item.id,
      );
      await loadAll();
      showToast(nextStatus === 'published' ? 'Berita diterbitkan.' : 'Publikasi berita dibatalkan (Draft).', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status berita.', 'error');
    }
  };

  const openNewAnn = () => {
    setEditingAnn(null);
    setATitle('');
    setAContent('');
    setAPriority('normal');
    setADate(new Date().toISOString().slice(0, 10));
    setAStatus('published');
    setAnnModalOpen(true);
  };

  const openEditAnn = (item: AnnouncementItem) => {
    setEditingAnn(item);
    setATitle(item.title);
    setAContent(item.content);
    setAPriority(item.priority);
    setADate(item.publishedAt);
    setAStatus(item.status);
    setAnnModalOpen(true);
  };

  const handleSaveAnn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aTitle.trim().length < 3 || aContent.trim().length < 5) {
      showToast('Judul dan isi pengumuman wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveAnnouncement(
        {
          title: aTitle.trim(),
          content: aContent.trim(),
          priority: aPriority,
          publishedAt: aDate,
          status: aStatus,
        },
        editingAnn?.id,
      );
      setAnnModalOpen(false);
      await loadAll();
      showToast('Pengumuman berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengumuman.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'news') {
        await deleteNews(deleteTarget.id, deleteTarget.title);
      } else {
        await deleteAnnouncement(deleteTarget.id, deleteTarget.title);
      }
      setDeleteTarget(null);
      await loadAll();
      showToast('Data berhasil dihapus.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus data.', 'error');
    }
  };

  const term = searchTerm.trim().toLowerCase();
  const filteredNews = newsList.filter(
    (n) => !term || n.title.toLowerCase().includes(term) || n.category.toLowerCase().includes(term),
  );
  const pagedNews = paginateItems(filteredNews, page, 8);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 self-start">
          <button
            type="button"
            onClick={() => setTab('berita')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap ${
              tab === 'berita' ? 'bg-[#0A3D8F] text-white' : 'text-slate-600'
            }`}
          >
            <Newspaper className="w-4 h-4" />
            Berita ({newsList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('pengumuman')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap ${
              tab === 'pengumuman' ? 'bg-[#0A3D8F] text-white' : 'text-slate-600'
            }`}
          >
            <Bell className="w-4 h-4" />
            Pengumuman ({annList.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Cari judul..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={tab === 'berita' ? openNewNews : openNewAnn}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C6B37] hover:bg-[#09532A] text-white text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {tab === 'berita' ? 'Tambah Berita' : 'Tambah Pengumuman'}
          </button>
        </div>
      </div>

      {tab === 'berita' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Memuat daftar berita...</div>
          ) : pagedNews.items.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">Belum ada berita.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse print-table">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="px-4 py-3">Berita</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right no-print">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {pagedNews.items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                            <ImageWithFallback src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 line-clamp-1">{item.title}</p>
                            <p className="text-xs text-slate-500 line-clamp-1">{item.excerpt}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">{item.category}</td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {formatIndonesianShortDateParts(item.publishedAt).full}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleNewsStatus(item)}
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                            item.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {item.status === 'published' ? 'Diterbitkan' : 'Draft'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1 no-print">
                        <button
                          type="button"
                          onClick={() => setPreviewNews(item)}
                          aria-label={`Preview ${item.title}`}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditNews(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'news', id: item.id, title: item.title })}
                          aria-label={`Hapus ${item.title}`}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-4 pb-4 no-print">
                <PaginationControls currentPage={pagedNews.currentPage} totalPages={pagedNews.totalPages} onPageChange={setPage} />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
          {annList.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">Belum ada pengumuman.</div>
          ) : (
            annList.map((ann) => (
              <div key={ann.id} className="p-5 flex items-start justify-between gap-4 print-avoid-break">
                <div>
                  <p className="text-xs font-semibold text-[#0C6B37]">
                    {ann.priority.toUpperCase()} · {ann.status === 'published' ? 'Diterbitkan' : 'Draft'} · {ann.publishedAt}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{ann.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{ann.content}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0 no-print">
                  <button
                    type="button"
                    onClick={() => openEditAnn(ann)}
                    aria-label={`Edit ${ann.title}`}
                    className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'ann', id: ann.id, title: ann.title })}
                    aria-label={`Hapus ${ann.title}`}
                    className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal Tambah/Edit Berita */}
      <AnimatePresence>
        {newsModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setNewsModalOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.form
              onSubmit={(e) => handleSaveNews(e)}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#0A3D8F]">
                  {editingNews ? 'Edit Berita' : 'Tambah Berita Baru'}
                </h2>
                <button type="button" onClick={() => setNewsModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="news-title">Judul Berita *</label>
                <input
                  id="news-title"
                  required
                  value={nTitle}
                  onChange={(e) => setNTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={nCategory}
                    onChange={(e) => setNCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Kegiatan Madrasah">Kegiatan Madrasah</option>
                    <option value="Akademik">Akademik</option>
                    <option value="Keagamaan">Keagamaan</option>
                    <option value="Prestasi">Prestasi</option>
                    <option value="Pengumuman">Pengumuman</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Publikasi</label>
                  <input
                    type="date"
                    value={nDate}
                    onChange={(e) => setNDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={nStatus}
                    onChange={(e) => setNStatus(e.target.value as 'draft' | 'published')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="published">Terbitkan (Publik)</option>
                    <option value="draft">Simpan Draft</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="w-36 h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  <ImageWithFallback src={nImage} alt="Preview gambar berita" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 w-full space-y-2">
                  <label className="block text-xs font-bold text-slate-700">Foto Thumbnail Berita</label>
                  <div className="flex gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>{uploadingImg ? 'Mengunggah...' : 'Upload Foto'}</span>
                      <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleImageUpload} className="hidden" />
                    </label>
                    <input
                      value={nImage}
                      onChange={(e) => setNImage(e.target.value)}
                      placeholder="atau URL gambar"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ringkasan Singkat</label>
                <input
                  value={nExcerpt}
                  onChange={(e) => setNExcerpt(e.target.value)}
                  placeholder="Ringkasan 1-2 kalimat..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="news-content">Isi Berita Lengkap *</label>
                <textarea
                  id="news-content"
                  required
                  rows={6}
                  value={nContent}
                  onChange={(e) => setNContent(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={(e) => handleSaveNews(e, 'draft')}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                >
                  Simpan Draft
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] text-white text-xs font-bold"
                >
                  {saving ? 'Menyimpan...' : 'Simpan & Terbitkan'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewNews && (
          <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
            <div onClick={() => setPreviewNews(null)} className="fixed inset-0 bg-slate-950/60" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0C6B37]">Preview Berita · {previewNews.category}</span>
                <button type="button" onClick={() => setPreviewNews(null)} className="p-1 text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100">
                <ImageWithFallback src={previewNews.imageUrl} alt={previewNews.title} className="w-full h-full object-cover" />
              </div>
              <h2 className="text-xl font-extrabold text-[#0A3D8F]">{previewNews.title}</h2>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{previewNews.content}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Announcement Modal */}
      <AnimatePresence>
        {annModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setAnnModalOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.form
              onSubmit={handleSaveAnn}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 space-y-4"
            >
              <h2 className="text-lg font-extrabold text-[#0A3D8F]">
                {editingAnn ? 'Edit Pengumuman' : 'Tambah Pengumuman'}
              </h2>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Pengumuman *</label>
                <input
                  required
                  value={aTitle}
                  onChange={(e) => setATitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select value={aPriority} onChange={(e) => setAPriority(e.target.value as AnnouncementItem['priority'])} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
                  <option value="normal">Normal</option>
                  <option value="important">Penting</option>
                  <option value="urgent">Mendesak</option>
                </select>
                <input type="date" value={aDate} onChange={(e) => setADate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <select value={aStatus} onChange={(e) => setAStatus(e.target.value as 'draft' | 'published')} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
                  <option value="published">Terbit</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Isi Pengumuman *</label>
                <textarea required rows={4} value={aContent} onChange={(e) => setAContent(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAnnModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#0A3D8F] text-white text-xs font-bold">
                  Simpan
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data"
        description={`Apakah Anda yakin ingin menghapus "${deleteTarget?.title || ''}"? Tindakan ini tidak dapat dibatalkan.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
