import { useEffect, useState } from 'react';
import { Image as ImageIcon, PlayCircle } from 'lucide-react';
import { useRouter } from '../../hooks/useRouter';
import { listGalleryAlbums, listGalleryItems } from '../../services/firestoreService';
import type { GalleryAlbum, GalleryItem } from '../../types/models';
import { Breadcrumb } from '../../components/Breadcrumb';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { GalleryGridSkeleton } from '../../components/SkeletonLoader';
import { LightboxModal } from '../../components/LightboxModal';

export function GalleryPage() {
  const { search } = useRouter();
  const initialTab = new URLSearchParams(search).get('tab') === 'video' ? 'video' : 'photo';
  const [mediaTab, setMediaTab] = useState<'all' | 'photo' | 'video'>(initialTab === 'video' ? 'video' : 'all');
  const [selectedAlbum, setSelectedAlbum] = useState('all');
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(search).get('tab');
    if (t === 'video') setMediaTab('video');
    else if (t === 'photo') setMediaTab('photo');
  }, [search]);

  useEffect(() => {
    let active = true;
    Promise.all([
      listGalleryAlbums(true).catch(() => []),
      listGalleryItems(true, 100).catch(() => []),
    ]).then(([albs, media]) => {
      if (!active) return;
      setAlbums(albs);
      setItems(media);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = items.filter((item) => {
    const matchType = mediaTab === 'all' || item.mediaType === mediaTab;
    const matchAlbum = selectedAlbum === 'all' || item.albumId === selectedAlbum;
    return matchType && matchAlbum;
  });

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Galeri Dokumentasi' }]} />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0A3D8F]">Galeri Foto & Video</h1>
          <p className="text-sm text-slate-600 mt-1">
            Dokumentasi kegiatan belajar, upacara, prestasi siswa, dan acara madrasah.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 self-start">
          {[
            { key: 'all', label: 'Semua' },
            { key: 'photo', label: 'Foto' },
            { key: 'video', label: 'Video' },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setMediaTab(t.key as 'all' | 'photo' | 'video')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                mediaTab === t.key ? 'bg-[#0A3D8F] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Album Filter */}
      {albums.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedAlbum('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              selectedAlbum === 'all'
                ? 'bg-[#0C6B37] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Semua Album
          </button>
          {albums.map((alb) => (
            <button
              key={alb.id}
              type="button"
              onClick={() => setSelectedAlbum(alb.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                selectedAlbum === alb.id
                  ? 'bg-[#0C6B37] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {alb.title}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <GalleryGridSkeleton />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ImageIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800">Belum ada dokumentasi galeri</h2>
          <p className="text-sm text-slate-500 mt-1">Foto dan video kegiatan madrasah akan tampil setelah diunggah admin.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md overflow-hidden text-left transition-all"
            >
              <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                <ImageWithFallback
                  src={item.thumbnailUrl || item.mediaUrl}
                  alt={item.title}
                  fallbackTitle={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {item.mediaType === 'video' && (
                  <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
                    <PlayCircle className="w-12 h-12 text-white drop-shadow" />
                  </div>
                )}
              </div>
              <div className="p-4">
                <p className="text-xs font-semibold text-[#0C6B37]">
                  {item.category} · {item.mediaType === 'video' ? 'Video' : 'Foto'}
                </p>
                <h2 className="text-sm font-bold text-[#0A3D8F] mt-1 line-clamp-2">{item.title}</h2>
              </div>
            </button>
          ))}
        </div>
      )}

      <LightboxModal
        items={filtered}
        currentIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(next) => setLightboxIdx(next)}
      />
    </div>
  );
}
