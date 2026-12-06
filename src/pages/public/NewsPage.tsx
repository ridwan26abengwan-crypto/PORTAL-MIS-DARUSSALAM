import { useEffect, useState } from 'react';
import { ArrowRight, Bell, Calendar, Newspaper, Search } from 'lucide-react';
import { Link, useRouter } from '../../hooks/useRouter';
import { listAnnouncements, listNews } from '../../services/firestoreService';
import type { AnnouncementItem, NewsItem } from '../../types/models';
import { Breadcrumb } from '../../components/Breadcrumb';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { NewsCardSkeleton } from '../../components/SkeletonLoader';
import { PaginationControls } from '../../components/PaginationControls';
import { formatIndonesianShortDateParts, paginateItems } from '../../utils/portalLogic';

export function NewsPage() {
  const { search, navigate } = useRouter();
  const initialTab = new URLSearchParams(search).get('tab') === 'pengumuman' ? 'pengumuman' : 'berita';
  const [tab, setTab] = useState<'berita' | 'pengumuman'>(initialTab);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setTab(new URLSearchParams(search).get('tab') === 'pengumuman' ? 'pengumuman' : 'berita');
  }, [search]);

  useEffect(() => {
    let active = true;
    Promise.all([
      listNews(true, 100).catch(() => []),
      listAnnouncements(true, 50).catch(() => []),
    ]).then(([n, a]) => {
      if (!active) return;
      setNews(n);
      setAnnouncements(a);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const categories = ['Semua', ...Array.from(new Set(news.map((n) => n.category).filter(Boolean)))];

  const filteredNews = news.filter((item) => {
    const matchCat = categoryFilter === 'Semua' || item.category === categoryFilter;
    const term = searchTerm.trim().toLowerCase();
    const matchTerm =
      !term ||
      item.title.toLowerCase().includes(term) ||
      item.excerpt.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term);
    return matchCat && matchTerm;
  });

  const filteredAnn = announcements.filter((item) => {
    const term = searchTerm.trim().toLowerCase();
    return !term || item.title.toLowerCase().includes(term) || item.content.toLowerCase().includes(term);
  });

  const pagedNews = paginateItems(filteredNews, page, 6);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Berita & Pengumuman' }]} />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0A3D8F]">Berita & Pengumuman</h1>
          <p className="text-sm text-slate-600 mt-1">
            Informasi kegiatan, prestasi, dan pengumuman resmi MIS Darussalam Wanasari.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 self-start">
          <button
            type="button"
            onClick={() => {
              setTab('berita');
              navigate('/berita');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'berita' ? 'bg-[#0A3D8F] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Newspaper className="w-4 h-4" />
            Berita ({news.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('pengumuman');
              navigate('/berita?tab=pengumuman');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'pengumuman' ? 'bg-[#0A3D8F] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bell className="w-4 h-4" />
            Pengumuman ({announcements.length})
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder={tab === 'berita' ? 'Cari judul atau isi berita...' : 'Cari pengumuman...'}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
          />
        </div>

        {tab === 'berita' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#0C6B37] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <NewsCardSkeleton />
          <NewsCardSkeleton />
          <NewsCardSkeleton />
        </div>
      ) : tab === 'berita' ? (
        filteredNews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Newspaper className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="text-base font-bold text-slate-800">Belum ada berita ditemukan</h2>
            <p className="text-sm text-slate-500 mt-1">
              Coba ubah kata kunci pencarian atau tunggu pembaruan dari administrator.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pagedNews.items.map((item) => (
                <article
                  key={item.id}
                  className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md overflow-hidden flex flex-col transition-all"
                >
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    <ImageWithFallback
                      src={item.imageUrl}
                      alt={item.title}
                      fallbackTitle={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute bottom-2.5 left-2.5 bg-[#0A3D8F] text-white text-xs font-semibold px-2.5 py-1 rounded-md flex items-center gap-1.5 shadow">
                      <Calendar className="w-3.5 h-3.5 text-amber-300" />
                      <span>{formatIndonesianShortDateParts(item.publishedAt).full}</span>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-semibold text-[#0C6B37]">
                        {item.category} · {item.authorName}
                      </div>
                      <h2 className="text-base font-bold text-[#0A3D8F] mt-1.5 line-clamp-2 group-hover:text-[#0C6B37]">
                        {item.title}
                      </h2>
                      <p className="text-sm text-slate-600 mt-2 line-clamp-3">{item.excerpt}</p>
                    </div>
                    <Link
                      to={`/berita/${item.id}`}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B4EA2] hover:text-[#0C6B37]"
                    >
                      <span>Baca Selengkapnya</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            <PaginationControls
              currentPage={pagedNews.currentPage}
              totalPages={pagedNews.totalPages}
              onPageChange={setPage}
            />
          </>
        )
      ) : filteredAnn.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800">Belum ada pengumuman</h2>
          <p className="text-sm text-slate-500 mt-1">Pengumuman resmi akan ditampilkan di sini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAnn.map((ann) => (
            <div key={ann.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-bold text-[#0C6B37]">
                  {ann.priority === 'urgent' ? 'Pengumuman Mendesak' : ann.priority === 'important' ? 'Pengumuman Penting' : 'Pengumuman Umum'}
                </span>
                <span>{formatIndonesianShortDateParts(ann.publishedAt).full}</span>
              </div>
              <h2 className="text-lg font-bold text-[#0A3D8F] mt-1.5">{ann.title}</h2>
              <p className="text-sm text-slate-700 mt-2 leading-relaxed whitespace-pre-line">{ann.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
