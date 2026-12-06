import React, { useEffect, useState } from 'react';
import { Edit2, FolderPlus, Image as ImageIcon, Plus, Star, Trash2, Upload, Video, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useToast } from '../../components/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import {
  deleteGalleryAlbum,
  deleteGalleryItem,
  listGalleryAlbums,
  listGalleryItems,
  saveGalleryAlbum,
  saveGalleryItem,
  uploadMediaFile,
} from '../../services/firestoreService';
import type { GalleryAlbum, GalleryItem } from '../../types/models';
import { validateUploadFile } from '../../utils/portalLogic';
import { ASSETS } from '../../data/defaults';

export function AdminGalleryPage() {
  const { showToast } = useToast();
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [albumModalOpen, setAlbumModalOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<GalleryAlbum | null>(null);
  const [albTitle, setAlbTitle] = useState('');
  const [albCategory, setAlbCategory] = useState('Kegiatan');
  const [albDesc, setAlbDesc] = useState('');
  const [albCover, setAlbCover] = useState(ASSETS.newsCeremony);

  const [selectedAlbumId, setSelectedAlbumId] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [vTitle, setVTitle] = useState('');
  const [vUrl, setVUrl] = useState('');
  const [vCategory, setVCategory] = useState('Kegiatan');

  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'album' | 'item'; id: string; title: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [albs, media] = await Promise.all([listGalleryAlbums(false), listGalleryItems(false, 120)]);
      setAlbums(albs);
      setItems(media);
      if (albs.length > 0 && !selectedAlbumId) {
        setSelectedAlbumId(albs[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNewAlbum = () => {
    setEditingAlbum(null);
    setAlbTitle('');
    setAlbCategory('Kegiatan');
    setAlbDesc('');
    setAlbCover(ASSETS.newsCeremony);
    setAlbumModalOpen(true);
  };

  const openEditAlbum = (alb: GalleryAlbum) => {
    setEditingAlbum(alb);
    setAlbTitle(alb.title);
    setAlbCategory(alb.category);
    setAlbDesc(alb.description);
    setAlbCover(alb.coverUrl);
    setAlbumModalOpen(true);
  };

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const id = await saveGalleryAlbum(
        {
          title: albTitle.trim(),
          category: albCategory.trim(),
          description: albDesc.trim(),
          coverUrl: albCover.trim() || ASSETS.newsCeremony,
          isPublic: true,
        },
        editingAlbum?.id,
      );
      setSelectedAlbumId(id);
      setAlbumModalOpen(false);
      await load();
      showToast('Album galeri berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan album.', 'error');
    }
  };

  const handleMultiPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (!selectedAlbumId) {
      showToast('Buat atau pilih album terlebih dahulu sebelum mengunggah foto.', 'error');
      return;
    }
    const album = albums.find((a) => a.id === selectedAlbumId);
    setUploadingPhotos(true);
    let uploadedCount = 0;
    try {
      for (const file of files) {
        const check = validateUploadFile(file, ['.jpg', '.jpeg', '.png', '.webp']);
        if (!check.valid) {
          showToast(`${file.name}: ${check.error}`, 'error');
          continue;
        }
        const res = await uploadMediaFile(file, 'admin');
        await saveGalleryItem({
          albumId: selectedAlbumId,
          title: file.name.replace(/\.[^.]+$/, ''),
          category: album?.category || 'Kegiatan',
          mediaType: 'photo',
          mediaUrl: res.url,
          thumbnailUrl: res.url,
          featured: false,
          isPublic: true,
        });
        uploadedCount += 1;
      }
      if (uploadedCount > 0) {
        await load();
        showToast(`${uploadedCount} foto berhasil diunggah ke galeri.`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah foto.', 'error');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlbumId) {
      showToast('Pilih album terlebih dahulu.', 'error');
      return;
    }
    try {
      await saveGalleryItem({
        albumId: selectedAlbumId,
        title: vTitle.trim(),
        category: vCategory.trim(),
        mediaType: 'video',
        mediaUrl: vUrl.trim(),
        thumbnailUrl: ASSETS.newsDigital,
        featured: false,
        isPublic: true,
      });
      setVideoModalOpen(false);
      setVTitle('');
      setVUrl('');
      await load();
      showToast('Video berhasil ditambahkan ke galeri.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambahkan video.', 'error');
    }
  };

  const toggleFeatured = async (item: GalleryItem) => {
    try {
      await saveGalleryItem({ ...item, featured: !item.featured }, item.id);
      await load();
      showToast(item.featured ? 'Foto dihapus dari unggulan.' : 'Foto dijadikan foto unggulan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui foto.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === 'album') {
        await deleteGalleryAlbum(deleteTarget.id, deleteTarget.title);
      } else {
        await deleteGalleryItem(deleteTarget.id, deleteTarget.title);
      }
      setDeleteTarget(null);
      await load();
      showToast('Item galeri berhasil dihapus.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus item.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Manajemen Galeri Foto & Video</h2>
          <p className="text-xs text-slate-500 mt-0.5">Kelola album dokumentasi, unggah banyak foto sekaligus, dan tambahkan video.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openNewAlbum}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
          >
            <FolderPlus className="w-4 h-4" />
            Buat Album
          </button>

          <select
            aria-label="Pilih album tujuan unggah"
            value={selectedAlbumId}
            onChange={(e) => setSelectedAlbumId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
          >
            {albums.length === 0 && <option value="">Belum ada album</option>}
            {albums.map((a) => (
              <option key={a.id} value={a.id}>{a.title}</option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C6B37] hover:bg-[#09532A] text-white text-xs font-bold cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{uploadingPhotos ? 'Mengunggah...' : 'Upload Foto (Multi)'}</span>
            <input type="file" multiple accept=".jpg,.jpeg,.png,.webp" onChange={handleMultiPhotoUpload} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => setVideoModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] text-white text-xs font-bold"
          >
            <Video className="w-4 h-4" />
            Tambah Video
          </button>
        </div>
      </div>

      {/* Album Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {albums.map((alb) => (
          <div
            key={alb.id}
            className={`rounded-2xl border p-3 bg-white shadow-sm flex items-center justify-between gap-3 ${
              selectedAlbumId === alb.id ? 'border-[#0A3D8F] ring-2 ring-[#0A3D8F]/20' : 'border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setSelectedAlbumId(alb.id)}
              className="flex items-center gap-3 min-w-0 text-left flex-1"
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                <ImageWithFallback src={alb.coverUrl} alt={alb.title} className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900 truncate">{alb.title}</h3>
                <p className="text-[11px] text-slate-500">{alb.category}</p>
              </div>
            </button>
            <div className="flex items-center gap-0.5 shrink-0">
              <button type="button" onClick={() => openEditAlbum(alb)} aria-label={`Edit album ${alb.title}`} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setDeleteTarget({ kind: 'album', id: alb.id, title: alb.title })} aria-label={`Hapus album ${alb.title}`} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Media Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">Memuat galeri...</div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center">
            <ImageIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-500">Belum ada foto atau video dalam galeri.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col">
                <div className="relative aspect-[4/3] bg-slate-100">
                  <ImageWithFallback src={item.thumbnailUrl || item.mediaUrl} alt={item.title} className="w-full h-full object-cover" />
                  <div className="absolute top-2 right-2 flex gap-1">
                    <button
                      type="button"
                      onClick={() => toggleFeatured(item)}
                      title="Jadikan Unggulan"
                      className={`p-1.5 rounded-lg shadow ${item.featured ? 'bg-amber-400 text-slate-900' : 'bg-white/90 text-slate-600'}`}
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'item', id: item.id, title: item.title })}
                      aria-label={`Hapus ${item.title}`}
                      className="p-1.5 rounded-lg bg-white/90 text-red-600 shadow hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="p-3">
                  <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.category} · {item.mediaType}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Album Modal */}
      <AnimatePresence>
        {albumModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setAlbumModalOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.form
              onSubmit={handleSaveAlbum}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#0A3D8F]">{editingAlbum ? 'Edit Album' : 'Buat Album Baru'}</h3>
                <button type="button" onClick={() => setAlbumModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <input required placeholder="Judul Album *" value={albTitle} onChange={(e) => setAlbTitle(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              <input required placeholder="Kategori (mis: Kegiatan, Prestasi)" value={albCategory} onChange={(e) => setAlbCategory(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              <textarea rows={2} placeholder="Deskripsi album" value={albDesc} onChange={(e) => setAlbDesc(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAlbumModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#0A3D8F] text-white text-xs font-bold">Simpan Album</button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Video Modal */}
      <AnimatePresence>
        {videoModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setVideoModalOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.form
              onSubmit={handleSaveVideo}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#0A3D8F]">Tambahkan Video Dokumentasi</h3>
                <button type="button" onClick={() => setVideoModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <input required placeholder="Judul Video *" value={vTitle} onChange={(e) => setVTitle(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              <input required placeholder="URL Embed YouTube (https://www.youtube.com/embed/...)" value={vUrl} onChange={(e) => setVUrl(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              <input placeholder="Kategori" value={vCategory} onChange={(e) => setVCategory(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setVideoModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#0A3D8F] text-white text-xs font-bold inline-flex items-center gap-1"><Plus className="w-4 h-4" /> Simpan Video</button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Item Galeri"
        description={`Yakin ingin menghapus "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
