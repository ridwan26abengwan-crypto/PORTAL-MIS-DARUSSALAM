import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  Image as ImageIcon,
  Megaphone,
  School,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link, useRouter } from '../../hooks/useRouter';
import { usePortalData } from '../../hooks/usePortalData';
import {
  listAnnouncements,
  listDocuments,
  listEvents,
  listGalleryItems,
  listNews,
  listTeachers,
} from '../../services/firestoreService';
import type {
  AnnouncementItem,
  DocumentItem,
  EventItem,
  GalleryItem,
  NewsItem,
} from '../../types/models';
import { ASSETS } from '../../data/defaults';
import { formatFileSize, formatIndonesianShortDateParts } from '../../utils/portalLogic';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { AnimatedCounter } from '../../components/AnimatedCounter';
import { NewsCardSkeleton } from '../../components/SkeletonLoader';
import { LightboxModal } from '../../components/LightboxModal';

export function HomePage() {
  const { navigate } = useRouter();
  const { settings, profile } = usePortalData();

  const [news, setNews] = useState<NewsItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [teacherCount, setTeacherCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const slides =
    settings.heroSlides && settings.heroSlides.length > 0
      ? settings.heroSlides
      : [
          {
            title: settings.siteName,
            subtitle: settings.slogan,
            imageUrl: settings.bannerUrl || ASSETS.heroBanner,
          },
        ];

  useEffect(() => {
    let active = true;
    Promise.all([
      listNews(true, 6).catch(() => []),
      listAnnouncements(true, 4).catch(() => []),
      listEvents(true, 6).catch(() => []),
      listGalleryItems(true, 6).catch(() => []),
      listDocuments(true, 4).catch(() => []),
      listTeachers(true, 50).catch(() => []),
    ]).then(([n, a, e, g, d, t]) => {
      if (!active) return;
      setNews(n);
      setAnnouncements(a);
      setEvents(e);
      setGallery(g);
      setDocuments(d);
      setTeacherCount(t.length);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[slideIdx % slides.length] || slides[0];

  const quickCards = [
    {
      title: 'Profil Madrasah',
      desc: 'Kenali lebih dekat MIS Darussalam',
      to: '/profil',
      iconBg: 'bg-[#0B62D6]',
      icon: <BookOpen className="w-6 h-6 text-white" />,
    },
    {
      title: 'Berita Terbaru',
      desc: 'Informasi terkini madrasah',
      to: '/berita',
      iconBg: 'bg-[#10A352]',
      icon: <Megaphone className="w-6 h-6 text-white" />,
    },
    {
      title: 'Agenda Kegiatan',
      desc: 'Jadwal kegiatan madrasah',
      to: '/agenda',
      iconBg: 'bg-[#F59E0B]',
      icon: <Calendar className="w-6 h-6 text-white" />,
    },
    {
      title: 'Galeri Foto',
      desc: 'Dokumentasi kegiatan',
      to: '/galeri',
      iconBg: 'bg-[#7C3AED]',
      icon: <ImageIcon className="w-6 h-6 text-white" />,
    },
    {
      title: 'Dokumen Penting',
      desc: 'Download berbagai berkas',
      to: '/dokumen',
      iconBg: 'bg-[#16A34A]',
      icon: <FolderOpen className="w-6 h-6 text-white" />,
    },
    {
      title: `PPDB ${settings.academicYear}`,
      desc: 'Pendaftaran Peserta Didik Baru',
      to: '/ppdb',
      iconBg: 'bg-[#DC2626]',
      icon: <GraduationCap className="w-6 h-6 text-white" />,
    },
  ];

  const totalStudentsStat = settings.statsSummary?.totalStudents ?? 0;
  const totalTeachersStat = Math.max(teacherCount, settings.statsSummary?.totalTeachers ?? 0);
  const activeEventsStat = Math.max(events.length, settings.statsSummary?.activeEvents ?? 0);
  const totalDocumentsStat = Math.max(documents.length, settings.statsSummary?.totalDocuments ?? 0);

  return (
    <div className="pb-6">
      {/* Hero Banner matching Reference Image 1 */}
      <section className="relative overflow-hidden bg-[#0A3D8F]">
        <div className="relative h-[340px] sm:h-[410px] lg:h-[450px] w-full">
          <ImageWithFallback
            src={currentSlide.imageUrl || ASSETS.heroBanner}
            fallbackSrc={ASSETS.heroBanner}
            alt={currentSlide.title}
            eager
            className="w-full h-full object-cover object-center transition-all duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-sky-950/45 via-[#072E6E]/35 to-[#063E26]/70" />

          {/* Centered Identity Overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pb-14 sm:pb-16">
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="max-w-3xl"
            >
              <span className="inline-block px-5 py-1.5 rounded-full bg-[#0A3D8F] text-white text-sm sm:text-base font-bold shadow-md mb-3">
                Selamat Datang di
              </span>
              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#0A6B37] text-stroke-white leading-tight text-balance">
                {currentSlide.title || settings.siteName}
              </h1>
              <p className="mt-1.5 text-base sm:text-2xl font-extrabold text-white drop-shadow">
                {settings.fullName}
              </p>
              <div className="mt-4 inline-block px-6 py-2 rounded-xl bg-[#F5C518] text-[#0A2558] font-bold italic text-sm sm:text-lg shadow-lg">
                “{currentSlide.subtitle || settings.slogan}”
              </div>
            </motion.div>

            {/* Carousel Controls */}
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                  aria-label="Slide sebelumnya"
                  className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-[#0A3D8F] items-center justify-center shadow"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                  aria-label="Slide berikutnya"
                  className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-[#0A3D8F] items-center justify-center shadow"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-2 mt-5">
                  {slides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`Pilih slide ${idx + 1}`}
                      className={`h-2.5 rounded-full transition-all ${
                        idx === slideIdx ? 'w-7 bg-white' : 'w-2.5 bg-white/60 hover:bg-white/90'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Curved Yellow + Green Bottom Wave */}
          <svg
            viewBox="0 0 1440 70"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute bottom-0 left-0 w-full h-10 sm:h-14 pointer-events-none"
          >
            <path
              d="M0,15 C360,65 1080,65 1440,15 L1440,70 L0,70 Z"
              fill="#F5B800"
            />
            <path
              d="M0,28 C380,72 1060,72 1440,28 L1440,70 L0,70 Z"
              fill="#0C6B37"
            />
            <path
              d="M0,45 C420,76 1020,76 1440,45 L1440,70 L0,70 Z"
              fill="#F4F7FB"
            />
          </svg>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
        {/* 6 Quick Access Cards Row */}
        <section aria-label="Akses Cepat Layanan" className="-mt-4 relative z-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {quickCards.map((card, i) => (
              <motion.button
                key={card.to}
                type="button"
                onClick={() => navigate(card.to)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: i * 0.04 }}
                className="group h-full bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all p-4 text-center flex flex-col items-center justify-start"
              >
                <div
                  className={`w-12 h-12 rounded-full ${card.iconBg} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform mb-3 shrink-0`}
                >
                  {card.icon}
                </div>
                <h2 className="text-sm font-bold text-[#0A3D8F] group-hover:text-[#0C6B37] transition-colors">
                  {card.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1 leading-snug">{card.desc}</p>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Berita Terbaru (2/3) + Agenda Kegiatan (1/3) Split matching Reference Image 1 */}
        <section className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Berita Terbaru */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="bg-[#0B4EA2] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Megaphone className="w-5 h-5 text-amber-300" />
                <h2 className="text-base sm:text-lg font-bold">Berita Terbaru</h2>
              </div>
              <Link
                to="/berita"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-blue-100 hover:text-white whitespace-nowrap shrink-0"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <NewsCardSkeleton />
                  <NewsCardSkeleton />
                  <NewsCardSkeleton />
                </div>
              ) : news.length === 0 ? (
                <div className="py-10 text-center flex-1 flex flex-col items-center justify-center">
                  <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
                  <p className="text-sm font-semibold text-slate-700">Belum ada berita yang diterbitkan</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Berita terbaru madrasah akan tampil di sini setelah diterbitkan melalui Dashboard Admin.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {news.slice(0, 3).map((item) => {
                    const d = formatIndonesianShortDateParts(item.publishedAt);
                    return (
                      <article
                        key={item.id}
                        className="group rounded-xl border border-slate-200 bg-white overflow-hidden hover:shadow-md transition-all flex flex-col"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                          <ImageWithFallback
                            src={item.imageUrl}
                            alt={item.title}
                            fallbackTitle={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute bottom-2 left-2 bg-[#0B4EA2] text-white text-[11px] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1.5 shadow tabular-nums">
                            <Calendar className="w-3 h-3 text-amber-300" />
                            <span>{d.full}</span>
                          </div>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-[11px] font-semibold text-emerald-700 mb-1">
                              {item.category}
                            </p>
                            <h3 className="text-sm font-bold text-[#0A3D8F] group-hover:text-[#0C6B37] line-clamp-2 leading-snug">
                              {item.title}
                            </h3>
                          </div>
                          <Link
                            to={`/berita/${item.id}`}
                            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0B4EA2] hover:text-[#0C6B37]"
                          >
                            <span>Selengkapnya</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Agenda Kegiatan */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="bg-[#0B4EA2] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-amber-300" />
                <h2 className="text-base sm:text-lg font-bold">Agenda Kegiatan</h2>
              </div>
              <Link
                to="/agenda"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-blue-100 hover:text-white whitespace-nowrap shrink-0"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div
              className={`p-4 divide-y divide-slate-100 flex-1 flex flex-col ${
                events.length === 0 && !loading ? 'justify-center' : 'justify-start'
              }`}
            >
              {loading ? (
                <div className="space-y-3 py-2">
                  {[1, 2, 3].map((k) => (
                    <div key={k} className="h-14 rounded-lg skeleton-shimmer" />
                  ))}
                </div>
              ) : events.length === 0 ? (
                <div className="py-10 text-center">
                  <Calendar className="w-9 h-9 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">Belum ada agenda kegiatan</p>
                  <p className="text-xs text-slate-500 mt-1">Agenda madrasah akan tampil otomatis setelah dijadwalkan.</p>
                </div>
              ) : (
                events.slice(0, 4).map((evt) => {
                  const parts = formatIndonesianShortDateParts(evt.date);
                  return (
                    <Link
                      key={evt.id}
                      to="/agenda"
                      className="flex items-center gap-3.5 py-3 first:pt-1 last:pb-1 hover:bg-slate-50 rounded-lg px-2 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-[#0A3D8F] flex flex-col items-center justify-center shrink-0">
                        <span className="text-base font-extrabold leading-none tabular-nums">{parts.day}</span>
                        <span className="text-[11px] font-bold uppercase mt-0.5">{parts.month}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-[#0A3D8F] truncate">{evt.title}</h3>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {evt.time ? `Pukul ${evt.time}` : parts.full} · {evt.location}
                        </p>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Sambutan Kepala Madrasah & Statistik Madrasah */}
        <section className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
            <div className="w-32 h-36 sm:w-36 sm:h-44 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 shadow-sm">
              <ImageWithFallback
                src={profile.principalPhotoUrl || ASSETS.principalPortrait}
                alt={profile.principalName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-bold text-[#0C6B37]">Sambutan Kepala Madrasah</p>
              <h2 className="text-xl font-extrabold text-[#0A3D8F] mt-1">{profile.principalName}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{profile.principalTitle || settings.fullName}</p>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-5">
                {profile.principalGreeting}
              </p>
              <Link
                to="/profil?tab=kepala"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B4EA2] hover:text-[#0C6B37]"
              >
                <span>Baca Profil & Sambutan Lengkap</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-[#0C6B37]">Data & Statistik Madrasah</p>
              <h2 className="text-xl font-extrabold text-[#0A3D8F] mt-1">
                Ringkasan {settings.siteName}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Tahun Ajaran {settings.academicYear} · {settings.foundationName}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3.5 mt-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#0B62D6] to-[#0A3D8F] text-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-blue-100 font-medium">Peserta Didik</span>
                  <Users className="w-4 h-4 text-amber-300" />
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  <AnimatedCounter value={totalStudentsStat} />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#10A352] to-[#0C6B37] text-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-100 font-medium">Tenaga Pendidik</span>
                  <School className="w-4 h-4 text-amber-300" />
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  <AnimatedCounter value={totalTeachersStat} />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-50 font-medium">Agenda Publik</span>
                  <Calendar className="w-4 h-4 text-white" />
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  <AnimatedCounter value={activeEventsStat} />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-purple-100 font-medium">Dokumen Publik</span>
                  <FileText className="w-4 h-4 text-amber-300" />
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  <AnimatedCounter value={totalDocumentsStat} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pengumuman & Dokumen Terbaru */}
        <section className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0A3D8F]">Pengumuman Terbaru</h2>
              <Link to="/berita?tab=pengumuman" className="text-xs font-bold text-[#0B4EA2] hover:underline whitespace-nowrap shrink-0">
                Lihat Semua
              </Link>
            </div>
            <div className={`p-5 flex-1 flex flex-col ${announcements.length === 0 ? 'justify-center' : 'justify-start'}`}>
              {announcements.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  Belum ada pengumuman terbaru yang diterbitkan.
                </p>
              ) : (
                <div className="space-y-3">
                  {announcements.slice(0, 3).map((ann) => (
                    <div key={ann.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                        <span className="font-semibold text-emerald-700">
                          {ann.priority === 'urgent' ? 'Penting Sekali' : ann.priority === 'important' ? 'Penting' : 'Informasi'}
                        </span>
                        <span>{formatIndonesianShortDateParts(ann.publishedAt).full}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">{ann.title}</h3>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ann.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0A3D8F]">Dokumen Terbaru</h2>
              <Link to="/dokumen" className="text-xs font-bold text-[#0B4EA2] hover:underline whitespace-nowrap shrink-0">
                Lihat Semua
              </Link>
            </div>
            <div className={`p-5 flex-1 flex flex-col ${documents.length === 0 ? 'justify-center' : 'justify-start'}`}>
              {documents.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  Belum ada dokumen publik yang diunggah admin.
                </p>
              ) : (
                <div className="space-y-3">
                  {documents.slice(0, 3).map((docItem) => (
                    <div
                      key={docItem.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"
                    >
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{docItem.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {docItem.category} · {docItem.fileType.toUpperCase()} · {formatFileSize(docItem.fileSize)}
                        </p>
                      </div>
                      <a
                        href={docItem.fileUrl}
                        download={docItem.fileName}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A3D8F] text-white text-xs font-semibold hover:bg-[#083072] shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Unduh
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Galeri Foto Preview */}
        <section className="mt-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#0A3D8F]" />
              <h2 className="text-base sm:text-lg font-bold text-[#0A3D8F]">Galeri Dokumentasi</h2>
            </div>
            <Link to="/galeri" className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#0B4EA2] hover:underline">
              <span>Lihat Semua</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="p-5">
            {gallery.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                Dokumentasi foto dan video madrasah akan tampil di sini setelah ditambahkan melalui Dashboard Admin.
              </p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {gallery.slice(0, 6).map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 text-left"
                  >
                    <ImageWithFallback
                      src={item.thumbnailUrl || item.mediaUrl}
                      alt={item.title}
                      fallbackTitle={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2.5">
                      <span className="text-xs font-semibold text-white line-clamp-2">{item.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* CTA PPDB Banner */}
        <section className="mt-8 rounded-2xl bg-gradient-to-r from-[#0A3D8F] via-[#0B55B5] to-[#0C6B37] text-white p-6 sm:p-8 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold text-amber-300">
              Penerimaan Peserta Didik Baru · Tahun Ajaran {settings.academicYear}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
              Bergabung Bersama {settings.siteName} Wanasari
            </h2>
            <p className="text-sm text-blue-100 mt-1.5 max-w-2xl">
              {settings.ppdbOpen
                ? `Pendaftaran peserta didik baru sedang dibuka dengan kuota ${settings.ppdbQuota} siswa. Daftar online atau cek status pendaftaran Anda.`
                : 'Informasi jadwal dan persyaratan PPDB dapat dipantau langsung melalui halaman resmi PPDB.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/ppdb"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F5B800] text-[#0A2558] text-sm font-extrabold hover:bg-amber-300 transition-colors shadow whitespace-nowrap"
            >
              <GraduationCap className="w-5 h-5" />
              Daftar PPDB Sekarang
            </Link>
            <Link
              to="/ppdb?tab=status"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Cek Status Pendaftaran
            </Link>
          </div>
        </section>
      </div>

      <LightboxModal
        items={gallery}
        currentIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(next) => setLightboxIdx(next)}
      />
    </div>
  );
}
