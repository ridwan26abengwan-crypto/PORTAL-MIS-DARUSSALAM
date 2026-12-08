import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Megaphone,
  Newspaper,
  Sparkles,
  Star,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useRouter } from '../../hooks/useRouter';
import { usePortalData } from '../../hooks/usePortalData';
import { useToast } from '../../components/ToastContext';
import { AnimatedCounter } from '../../components/AnimatedCounter';
import { StudentChart } from '../../components/StudentChart';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { ASSETS } from '../../data/defaults';
import { computeStudentGradeStats, formatIndonesianShortDateParts } from '../../utils/portalLogic';
import {
  checkSystemInitialized,
  initializeStarterMadrasahData,
  listActivityLogs,
  listDocuments,
  listEvents,
  listGalleryItems,
  listNews,
  listPpdbRegistrations,
  listStudents,
  listTeachers,
} from '../../services/firestoreService';
import type {
  ActivityLogItem,
  EventItem,
  GalleryItem,
  NewsItem,
  StudentItem,
} from '../../types/models';

export function AdminDashboardPage() {
  const { navigate } = useRouter();
  const { settings, refreshPortalData } = usePortalData();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [seeded, setSeeded] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [teacherCount, setTeacherCount] = useState(0);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [docCount, setDocCount] = useState(0);
  const [ppdbCount, setPpdbCount] = useState(0);
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [yearFilter, setYearFilter] = useState(settings.academicYear || 'all');

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [
        isInit,
        stdList,
        gtkList,
        newsList,
        evtList,
        galList,
        docList,
        ppdbList,
        logList,
      ] = await Promise.all([
        checkSystemInitialized(),
        listStudents(500).catch(() => []),
        listTeachers(false, 100).catch(() => []),
        listNews(false, 20).catch(() => []),
        listEvents(false, 30).catch(() => []),
        listGalleryItems(false, 20).catch(() => []),
        listDocuments(false, 100).catch(() => []),
        listPpdbRegistrations(300).catch(() => []),
        listActivityLogs(10).catch(() => []),
      ]);
      setSeeded(isInit);
      setStudents(stdList);
      setTeacherCount(gtkList.length);
      setNews(newsList);
      setEvents(evtList);
      setGallery(galList);
      setDocCount(docList.length);
      setPpdbCount(ppdbList.length);
      setLogs(logList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleInitStarter = async () => {
    setSeeding(true);
    try {
      await initializeStarterMadrasahData();
      await refreshPortalData();
      await loadDashboard();
      showToast('Template konten awal MIS Darussalam berhasil disimpan ke Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menginisialisasi data awal.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const activeStudents = students.filter((s) => s.status === 'active');
  const activeEvents = events.filter((e) => e.status === 'upcoming' || e.status === 'ongoing');
  const chartData = computeStudentGradeStats(students, yearFilter);
  const availableYears = Array.from(new Set([settings.academicYear, ...students.map((s) => s.academicYear).filter(Boolean)]));

  const kpiCards = [
    {
      label: 'Total Siswa',
      value: activeStudents.length,
      sub: `${news.length} Berita · ${ppdbCount} Pendaftar PPDB`,
      gradient: 'from-[#1472E8] to-[#0A4AB2]',
      icon: <Users className="w-7 h-7 text-white" />,
      to: '/admin/siswa',
    },
    {
      label: 'Tenaga Pendidik',
      value: teacherCount,
      sub: 'Guru & Tenaga Kependidikan',
      gradient: 'from-[#18B85F] to-[#0E8342]',
      icon: <GraduationCap className="w-7 h-7 text-white" />,
      to: '/admin/gtk',
    },
    {
      label: 'Agenda Aktif',
      value: activeEvents.length,
      sub: 'Kegiatan Akan Datang / Berlangsung',
      gradient: 'from-[#F59E0B] to-[#D97706]',
      icon: <Calendar className="w-7 h-7 text-white" />,
      to: '/admin/agenda',
    },
    {
      label: 'Dokumen',
      value: docCount,
      sub: `Pendaftar PPDB: ${ppdbCount}`,
      gradient: 'from-[#7C3AED] to-[#5B21B6]',
      icon: <FileText className="w-7 h-7 text-white" />,
      to: '/admin/dokumen',
    },
  ];

  const quickMenus = [
    { label: 'Tambah Berita', to: '/admin/berita', bg: 'bg-blue-50 text-[#0A3D8F]', icon: <Newspaper className="w-5 h-5 text-[#1472E8]" /> },
    { label: 'Kelola Agenda', to: '/admin/agenda', bg: 'bg-emerald-50 text-[#0C6B37]', icon: <Calendar className="w-5 h-5 text-[#10A352]" /> },
    { label: 'Upload Dokumen', to: '/admin/dokumen', bg: 'bg-amber-50 text-amber-800', icon: <Upload className="w-5 h-5 text-[#F59E0B]" /> },
    { label: 'Kelola Galeri', to: '/admin/galeri', bg: 'bg-purple-50 text-purple-800', icon: <ImageIcon className="w-5 h-5 text-[#7C3AED]" /> },
    { label: 'Data Siswa', to: '/admin/siswa', bg: 'bg-sky-50 text-sky-800', icon: <Users className="w-5 h-5 text-sky-600" /> },
    { label: 'Kelola PPDB', to: '/admin/ppdb', bg: 'bg-rose-50 text-rose-800', icon: <UserPlus className="w-5 h-5 text-rose-600" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner matching Reference Image 2 */}
      <div className="relative rounded-2xl overflow-hidden shadow-sm border border-slate-200 bg-gradient-to-r from-[#072E6E] via-[#0E59B5] to-[#0C6B37] min-h-[156px] flex items-center">
        <ImageWithFallback
          src={settings.bannerUrl || ASSETS.heroBanner}
          fallbackSrc={ASSETS.heroBanner}
          alt={settings.siteName}
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#072E6E]/85 via-[#0A3D8F]/70 to-[#0C6B37]/80" />
        <div className="relative z-10 w-full px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-white">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white p-1 shadow shrink-0 overflow-hidden">
              <ImageWithFallback
                src={settings.logoUrl || ASSETS.logo}
                fallbackSrc={ASSETS.logo}
                alt={settings.siteName}
                eager
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-300 tracking-wide">
                Selamat Datang di Portal Administrator
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                {settings.siteName}
              </h2>
              <p className="text-xs sm:text-sm italic text-blue-100 font-medium mt-0.5">
                “{settings.slogan}”
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/admin/ppdb')}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold backdrop-blur transition-colors whitespace-nowrap shrink-0"
            >
              Pendaftar PPDB: <span className="tabular-nums">{ppdbCount}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/berita')}
              className="px-4 py-2 rounded-xl bg-[#F5B800] hover:bg-amber-300 text-[#0A2558] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              Total Berita: <span className="tabular-nums">{news.length}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Optional First-Run Starter Data Initializer */}
      {!loading && !seeded && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-950">Database Portal Masih Kosong</h3>
              <p className="text-xs text-amber-800 mt-0.5">
                Muat template konten awal resmi MIS Darussalam Wanasari (profil, berita, agenda, galeri, & GTK) ke Firestore agar portal publik langsung terisi dan siap disunting.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleInitStarter}
            className="px-4 py-2.5 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] disabled:opacity-60 text-white text-xs font-bold shrink-0 transition-colors"
          >
            {seeding ? 'Menyimpan ke Firestore...' : 'Inisialisasi Data Awal Madrasah'}
          </button>
        </div>
      )}

      {/* 4 Colored KPI Cards */}
      <section aria-label="Statistik Utama" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card, idx) => (
          <motion.button
            key={card.label}
            type="button"
            onClick={() => navigate(card.to)}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.05 }}
            className={`group relative rounded-2xl bg-gradient-to-br ${card.gradient} text-white p-5 shadow-sm hover:shadow-md transition-all text-left overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                {card.icon}
              </div>
              <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
            <p className="text-xs font-semibold text-white/85 mt-3">{card.label}</p>
            <div className="text-3xl font-extrabold mt-0.5">
              <AnimatedCounter value={card.value} />
            </div>
            <p className="text-[11px] text-white/80 mt-1 truncate">{card.sub}</p>
          </motion.button>
        ))}
      </section>

      {/* Middle Row: Statistik Sekolah + Aktivitas Terbaru + Menu Cepat */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Statistik Sekolah Bar Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-extrabold text-[#0A3D8F]">Statistik Sekolah</h3>
            <select
              aria-label="Filter Tahun Ajaran Statistik"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
            >
              <option value="all">Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>Tahun Ajaran {yr}</option>
              ))}
            </select>
          </div>
          <StudentChart data={chartData} loading={loading} />
        </div>

        {/* Aktivitas Terbaru */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#0A3D8F]" />
              <h3 className="text-base font-extrabold text-[#0A3D8F]">Aktivitas Terbaru</h3>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/aktivitas')}
              className="text-xs font-bold text-[#1472E8] hover:underline"
            >
              Lihat Semua →
            </button>
          </div>
          <div className="p-4 flex-1 divide-y divide-slate-100">
            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">
                Belum ada catatan aktivitas admin.
              </p>
            ) : (
              logs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-50 text-[#1472E8] flex items-center justify-center shrink-0 mt-0.5">
                    <Megaphone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">{log.action}</p>
                    <p className="text-[11px] text-slate-500 truncate">{log.description}</p>
                  </div>
                  <span className="text-[10px] font-medium text-slate-400 shrink-0">{log.module}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Menu Cepat */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#0E8F49] text-white px-5 py-3.5 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
            <h3 className="text-base font-extrabold">Menu Cepat</h3>
          </div>
          <div className="p-4 grid grid-cols-2 gap-3 flex-1">
            {quickMenus.map((m) => (
              <button
                key={m.to}
                type="button"
                onClick={() => navigate(m.to)}
                className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all text-center bg-slate-50/50 hover:bg-white"
              >
                <div className={`w-10 h-10 rounded-xl ${m.bg} flex items-center justify-center`}>
                  {m.icon}
                </div>
                <span className="text-xs font-bold text-slate-800 leading-tight">{m.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Row: Berita Terbaru + Galeri Terbaru + Agenda Mendatang */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Berita Terbaru */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#0B4EA2] text-white px-4 py-3 flex items-center justify-between">
            <h3 className="text-sm font-bold">Berita Terbaru</h3>
            <button type="button" onClick={() => navigate('/admin/berita')} className="text-xs text-blue-100 hover:text-white whitespace-nowrap shrink-0">
              Lihat Semua →
            </button>
          </div>
          <div className="p-4 space-y-3 flex-1 flex flex-col justify-center">
            {news.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">Belum ada berita.</p>
            ) : (
              news.slice(0, 2).map((n) => (
                <div key={n.id} className="flex items-center gap-3">
                  <div className="w-20 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    <ImageWithFallback src={n.imageUrl} alt={n.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-slate-900 line-clamp-2">{n.title}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {formatIndonesianShortDateParts(n.publishedAt).full} · {n.status === 'published' ? 'Terbit' : 'Draft'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Galeri Terbaru */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#0B4EA2] text-white px-4 py-3 flex items-center justify-between">
            <h3 className="text-sm font-bold">Galeri Terbaru</h3>
            <button type="button" onClick={() => navigate('/admin/galeri')} className="text-xs text-blue-100 hover:text-white whitespace-nowrap shrink-0">
              Lihat Semua →
            </button>
          </div>
          <div className="p-4 flex-1 flex flex-col justify-center">
            {gallery.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">Belum ada foto galeri.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {gallery.slice(0, 3).map((g) => (
                  <div key={g.id} className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100">
                    <ImageWithFallback src={g.thumbnailUrl || g.mediaUrl} alt={g.title} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Agenda Mendatang */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#0B4EA2] text-white px-4 py-3 flex items-center justify-between">
            <h3 className="text-sm font-bold">Agenda Mendatang</h3>
            <button type="button" onClick={() => navigate('/admin/agenda')} className="text-xs text-blue-100 hover:text-white whitespace-nowrap shrink-0">
              Lihat Semua →
            </button>
          </div>
          <div className="p-4 divide-y divide-slate-100 flex-1 flex flex-col justify-center">
            {events.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">Belum ada agenda mendatang.</p>
            ) : (
              events.slice(0, 3).map((ev) => {
                const p = formatIndonesianShortDateParts(ev.date);
                return (
                  <div key={ev.id} className="py-2 first:pt-0 last:pb-0 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#0A3D8F] flex flex-col items-center justify-center shrink-0 tabular-nums">
                      <span className="text-xs font-extrabold leading-none">{p.day}</span>
                      <span className="text-[10px] font-bold uppercase">{p.month}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{ev.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{ev.time} · {ev.location}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
