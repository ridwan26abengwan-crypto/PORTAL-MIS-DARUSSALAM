import { useEffect, useState } from 'react';
import { Calendar, FileText, Newspaper, Search, Users, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRouter } from '../hooks/useRouter';
import { listDocuments, listEvents, listNews, listTeachers } from '../services/firestoreService';
import type { DocumentItem, EventItem, NewsItem, TeacherItem } from '../types/models';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const { navigate } = useRouter();
  const [queryText, setQueryText] = useState('');
  const [loading, setLoading] = useState(false);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    Promise.all([
      listNews(true, 20).catch(() => []),
      listEvents(true, 20).catch(() => []),
      listDocuments(true, 20).catch(() => []),
      listTeachers(true, 30).catch(() => []),
    ]).then(([n, e, d, t]) => {
      if (!active) return;
      setNews(n);
      setEvents(e);
      setDocs(d);
      setTeachers(t);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const term = queryText.trim().toLowerCase();
  const matchedNews = term
    ? news.filter((item) => `${item.title} ${item.category} ${item.excerpt}`.toLowerCase().includes(term)).slice(0, 4)
    : news.slice(0, 3);
  const matchedEvents = term
    ? events.filter((item) => `${item.title} ${item.location} ${item.description}`.toLowerCase().includes(term)).slice(0, 3)
    : events.slice(0, 2);
  const matchedDocs = term
    ? docs.filter((item) => `${item.title} ${item.category}`.toLowerCase().includes(term)).slice(0, 3)
    : [];
  const matchedTeachers = term
    ? teachers.filter((item) => `${item.fullName} ${item.position}`.toLowerCase().includes(term)).slice(0, 3)
    : [];

  const quickLinks = [
    { label: 'Profil Madrasah', path: '/profil' },
    { label: 'Berita & Pengumuman', path: '/berita' },
    { label: 'Agenda Kegiatan', path: '/agenda' },
    { label: 'Galeri Dokumentasi', path: '/galeri' },
    { label: 'Unduh Dokumen', path: '/dokumen' },
    { label: 'Pendaftaran PPDB Online', path: '/ppdb' },
  ].filter((q) => !term || q.label.toLowerCase().includes(term));

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] flex items-start justify-center pt-16 sm:pt-24 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian global portal madrasah"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
              <Search className="w-5 h-5 text-[#0A3D8F] shrink-0" />
              <input
                type="search"
                autoFocus
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Cari berita, agenda, dokumen, guru, atau halaman..."
                className="w-full text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pencarian"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
              {loading && (
                <p className="text-xs text-slate-500 py-2">Memuat indeks pencarian madrasah...</p>
              )}

              {quickLinks.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-2">Halaman Cepat</h4>
                  <div className="flex flex-wrap gap-2">
                    {quickLinks.map((q) => (
                      <button
                        key={q.path}
                        type="button"
                        onClick={() => go(q.path)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-[#0A3D8F] text-xs font-semibold text-slate-700 transition-colors"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedNews.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-2">Berita Terbaru</h4>
                  <div className="space-y-1">
                    {matchedNews.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => go(`/berita/${item.id}`)}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 text-left transition-colors"
                      >
                        <Newspaper className="w-4 h-4 text-[#0A3D8F] shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 truncate">{item.category} · {item.publishedAt}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedEvents.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-2">Agenda Kegiatan</h4>
                  <div className="space-y-1">
                    {matchedEvents.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => go('/agenda')}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 text-left transition-colors"
                      >
                        <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 truncate">{item.date} · {item.location}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedDocs.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-2">Dokumen</h4>
                  <div className="space-y-1">
                    {matchedDocs.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => go('/dokumen')}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 text-left transition-colors"
                      >
                        <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 truncate">{item.category} · {item.fileType.toUpperCase()}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedTeachers.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-2">Tenaga Pendidik & Kependidikan</h4>
                  <div className="space-y-1">
                    {matchedTeachers.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => go('/profil?tab=gtk')}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 text-left transition-colors"
                      >
                        <Users className="w-4 h-4 text-purple-600 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 truncate">{item.fullName}</p>
                          <p className="text-xs text-slate-500 truncate">{item.position}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {term &&
                matchedNews.length === 0 &&
                matchedEvents.length === 0 &&
                matchedDocs.length === 0 &&
                matchedTeachers.length === 0 &&
                quickLinks.length === 0 && (
                  <p className="text-sm text-center text-slate-500 py-8">
                    Tidak ditemukan hasil untuk “{queryText}”.
                  </p>
                )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
