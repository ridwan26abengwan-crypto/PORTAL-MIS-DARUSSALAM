import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Printer, Share2, User } from 'lucide-react';
import { Link } from '../../hooks/useRouter';
import { getNewsById, listNews } from '../../services/firestoreService';
import type { NewsItem } from '../../types/models';
import { Breadcrumb } from '../../components/Breadcrumb';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { PrintPreviewModal } from '../../components/PrintPreviewModal';
import { ASSETS } from '../../data/defaults';
import { formatIndonesianShortDateParts } from '../../utils/portalLogic';
import { useToast } from '../../components/ToastContext';

export function NewsDetailPage({ newsId }: { newsId: string }) {
  const { showToast } = useToast();
  const [article, setArticle] = useState<NewsItem | null>(null);
  const [related, setRelated] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [printOpen, setPrintOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getNewsById(newsId).catch(() => null),
      listNews(true, 10).catch(() => []),
    ]).then(([docItem, allNews]) => {
      if (!active) return;
      setArticle(docItem);
      setRelated(allNews.filter((n) => n.id !== newsId).slice(0, 3));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [newsId]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Tautan berita disalin ke papan klip.', 'success');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-4">
        <div className="h-8 w-64 rounded skeleton-shimmer" />
        <div className="h-80 rounded-2xl skeleton-shimmer" />
        <div className="h-40 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-[#0A3D8F]">Berita Tidak Ditemukan</h1>
        <p className="text-sm text-slate-600 mt-2">Berita yang Anda cari mungkin telah dihapus atau belum diterbitkan.</p>
        <Link
          to="/berita"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A3D8F] text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Berita
        </Link>
      </div>
    );
  }

  const formattedDate = formatIndonesianShortDateParts(article.publishedAt).full;

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Berita', to: '/berita' }, { label: article.title }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <article className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="aspect-[16/9] bg-slate-100">
            <ImageWithFallback
              src={article.imageUrl}
              alt={article.title}
              fallbackTitle={article.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-[#0C6B37]">{article.category}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#0A3D8F]" />
                  {formattedDate}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-[#0A3D8F]" />
                  {article.authorName}
                </span>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => setPrintOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0A3D8F] font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0A3D8F] font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Bagikan
                </button>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A3D8F] mt-3 leading-tight text-balance">
              {article.title}
            </h1>

            <div className="mt-6 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {article.content}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 no-print">
              <Link
                to="/berita"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#0A3D8F] hover:text-[#0C6B37]"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Semua Berita
              </Link>
            </div>
          </div>
        </article>

        {/* Berita Terkait */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 no-print">
          <h2 className="text-base font-extrabold text-[#0A3D8F] pb-3 border-b border-slate-100">
            Berita Terkait
          </h2>
          {related.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Belum ada berita terkait lainnya.</p>
          ) : (
            <div className="space-y-4">
              {related.map((item) => (
                <Link key={item.id} to={`/berita/${item.id}`} className="flex gap-3 group">
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    <ImageWithFallback
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 group-hover:text-[#0A3D8F] line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      {formatIndonesianShortDateParts(item.publishedAt).full}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>

      <PrintPreviewModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        documentTitle={article.title}
        documentSubtitle={`${article.category} · ${formattedDate} · Penulis: ${article.authorName}`}
        showSignature={false}
      >
        {article.imageUrl && (
          <div className="mb-5 rounded-xl overflow-hidden border border-slate-200 max-h-72 print-avoid-break">
            <ImageWithFallback
              src={article.imageUrl}
              fallbackSrc={ASSETS.newsCeremony}
              alt={article.title}
              eager
              className="w-full h-64 object-cover"
            />
          </div>
        )}
        <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
          {article.content}
        </div>
      </PrintPreviewModal>
    </div>
  );
}
