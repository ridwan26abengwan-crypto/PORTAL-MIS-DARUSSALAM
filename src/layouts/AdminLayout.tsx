import React, { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  GraduationCap,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Newspaper,
  Phone,
  School,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, useRouter } from '../hooks/useRouter';
import { useAuth } from '../firebase/authContext';
import { usePortalData } from '../hooks/usePortalData';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { formatIndonesianFullDayDate } from '../utils/portalLogic';
import { listActivityLogs, listPpdbRegistrations } from '../services/firestoreService';
import type { ActivityLogItem } from '../types/models';
import { ASSETS } from '../data/defaults';

interface AdminNavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  children?: { label: string; to: string }[];
}

export function AdminLayout({
  title,
  subtitle = 'MIS Darussalam Wanasari',
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { path, navigate } = useRouter();
  const { user, userProfile, logout } = useAuth();
  const { settings, profile } = usePortalData();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [pendingPpdbCount, setPendingPpdbCount] = useState(0);
  const [recentLogs, setRecentLogs] = useState<ActivityLogItem[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      listPpdbRegistrations(50).catch(() => []),
      listActivityLogs(6).catch(() => []),
    ]).then(([ppdb, logs]) => {
      if (!active) return;
      setPendingPpdbCount(ppdb.filter((r) => r.status === 'pending').length);
      setRecentLogs(logs);
    });
    return () => {
      active = false;
    };
  }, [path]);

  const navItems: AdminNavItem[] = [
    { label: 'Dashboard', to: '/admin', icon: <LayoutDashboard className="w-5 h-5" /> },
    {
      label: 'Profil Madrasah',
      to: '/admin/profil',
      icon: <School className="w-5 h-5" />,
      children: [
        { label: 'Sejarah, Visi & Misi', to: '/admin/profil' },
        { label: 'Sambutan & Struktur', to: '/admin/profil?tab=kepala' },
      ],
    },
    { label: 'Berita & Pengumuman', to: '/admin/berita', icon: <Newspaper className="w-5 h-5" /> },
    { label: 'Agenda Kegiatan', to: '/admin/agenda', icon: <Calendar className="w-5 h-5" /> },
    { label: 'Galeri', to: '/admin/galeri', icon: <ImageIcon className="w-5 h-5" /> },
    { label: 'Dokumen', to: '/admin/dokumen', icon: <FileText className="w-5 h-5" /> },
    { label: 'PPDB', to: '/admin/ppdb', icon: <GraduationCap className="w-5 h-5" /> },
    { label: 'Data Siswa', to: '/admin/siswa', icon: <Users className="w-5 h-5" /> },
    { label: 'Data GTK', to: '/admin/gtk', icon: <UserCheck className="w-5 h-5" /> },
    {
      label: 'Pengaturan',
      to: '/admin/pengaturan',
      icon: <Settings className="w-5 h-5" />,
      children: [
        { label: 'Website & PPDB', to: '/admin/pengaturan' },
        { label: 'Log Aktivitas', to: '/admin/aktivitas' },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const displayName = userProfile?.displayName || user?.displayName || 'Administrator';
  const roleLabel =
    userProfile?.role === 'super_admin'
      ? 'Super Administrator'
      : userProfile?.role === 'admin'
      ? 'Administrator'
      : 'Operator';

  const SidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0A3D8F] via-[#08347B] to-[#052357] text-white select-none">
      {/* Logo Header */}
      <div className="px-4 py-4 flex items-center justify-between border-b border-white/10">
        <Link to="/admin" className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white p-0.5 shrink-0 overflow-hidden shadow">
            <ImageWithFallback
              src={settings.logoUrl || ASSETS.logo}
              fallbackSrc={ASSETS.logo}
              alt={settings.siteName}
              eager
              className="w-full h-full object-contain"
            />
          </div>
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0 leading-tight">
              <div className="font-extrabold text-sm tracking-tight truncate">{settings.siteName}</div>
              <div className="text-[11px] text-blue-200 truncate">Wanasari · {settings.foundationName}</div>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup sidebar"
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Admin Identity Card */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="mx-3 mt-3 p-3 rounded-xl bg-white/10 border border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-white/20 border border-white/30 shrink-0">
            <ImageWithFallback
              src={user?.photoURL || userProfile?.photoUrl || ASSETS.principalPortrait}
              alt={displayName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold truncate">{displayName}</div>
            <div className="text-[11px] text-blue-200 truncate">{roleLabel}</div>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav aria-label="Menu Admin" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active =
            item.to === '/admin'
              ? path === '/admin'
              : path.startsWith(item.to) || (item.children?.some((c) => path === c.to) ?? false);
          const hasChildren = Boolean(item.children?.length);
          const expanded = expandedGroup === item.label;

          return (
            <div key={item.to}>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    navigate(item.to);
                    if (isMobile) setMobileOpen(false);
                  }}
                  title={sidebarCollapsed && !isMobile ? item.label : undefined}
                  className={`flex-1 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? 'bg-[#1472E8] text-white shadow-md'
                      : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {(!sidebarCollapsed || isMobile) && (
                    <span className="truncate flex-1 text-left">{item.label}</span>
                  )}
                </button>
                {hasChildren && (!sidebarCollapsed || isMobile) && (
                  <button
                    type="button"
                    onClick={() => setExpandedGroup(expanded ? null : item.label)}
                    aria-label={`Buka submenu ${item.label}`}
                    className="p-2 text-blue-200 hover:text-white"
                  >
                    <ChevronRight className={`w-4 h-4 transition-transform ${expanded ? 'rotate-90' : ''}`} />
                  </button>
                )}
              </div>

              {hasChildren && expanded && (!sidebarCollapsed || isMobile) && (
                <div className="ml-8 mt-1 space-y-1 border-l border-white/20 pl-3">
                  {item.children!.map((sub) => (
                    <button
                      key={sub.to}
                      type="button"
                      onClick={() => {
                        navigate(sub.to);
                        if (isMobile) setMobileOpen(false);
                      }}
                      className="block w-full text-left py-1.5 text-xs font-medium text-blue-100 hover:text-white"
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-200 hover:bg-red-500/20 hover:text-white transition-colors mt-2"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Logout</span>}
        </button>
      </nav>

      {/* Bottom Madrasah Badge */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="p-3 m-3 rounded-xl bg-gradient-to-r from-[#0C6B37] to-[#118444] border border-emerald-400/30 text-center shadow-inner">
          <p className="text-xs font-bold italic text-amber-200">Madrasah Maju</p>
          <p className="text-[11px] font-medium text-white">Untuk Generasi Islami</p>
        </div>
      )}
    </div>
  );

  const notifTotal = pendingPpdbCount + (recentLogs.length > 0 ? 1 : 0);

  return (
    <div className="min-h-screen flex bg-[#F1F5FA] text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 no-print ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{SidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-950/55"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed left-0 top-0 bottom-0 w-72 z-10 shadow-2xl"
            >
              {SidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {(notifOpen || profileMenuOpen) && (
          <div
            aria-hidden="true"
            onClick={() => {
              setNotifOpen(false);
              setProfileMenuOpen(false);
            }}
            className="fixed inset-0 z-20"
          />
        )}
        {/* White Top Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka navigasi admin"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label="Perluas atau kecilkan sidebar"
              className="hidden lg:inline-flex p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-[#0A3D8F] truncate">{title}</h1>
              <p className="text-xs text-slate-500 truncate">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 whitespace-nowrap tabular-nums">
              <Calendar className="w-4 h-4 text-[#0A3D8F]" />
              <span>{formatIndonesianFullDayDate()}</span>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifikasi admin"
                className="relative p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#0A3D8F] transition-colors"
              >
                <Bell className="w-5 h-5" />
                {notifTotal > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {notifTotal}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Notifikasi Sistem</span>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('/admin/aktivitas');
                        }}
                        className="text-xs font-semibold text-[#0A3D8F] hover:underline"
                      >
                        Semua Log
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {pendingPpdbCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('/admin/ppdb');
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-amber-50/70 transition-colors"
                        >
                          <p className="text-xs font-bold text-amber-800">
                            {pendingPpdbCount} Pendaftar PPDB Menunggu Verifikasi
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Klik untuk meninjau berkas pendaftar.</p>
                        </button>
                      )}
                      {recentLogs.slice(0, 4).map((log) => (
                        <div key={log.id} className="px-4 py-2.5 text-xs">
                          <p className="font-semibold text-slate-800">{log.action}</p>
                          <p className="text-slate-500 truncate">{log.description}</p>
                        </div>
                      ))}
                      {pendingPpdbCount === 0 && recentLogs.length === 0 && (
                        <p className="px-4 py-6 text-xs text-center text-slate-500">
                          Belum ada notifikasi terbaru.
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                <div className="w-7 h-7 rounded-full overflow-hidden bg-blue-100 shrink-0">
                  <ImageWithFallback
                    src={user?.photoURL || userProfile?.photoUrl || ASSETS.principalPortrait}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="hidden sm:inline text-xs font-bold text-slate-800 max-w-[110px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink className="w-4 h-4 text-[#0A3D8F]" />
                      Lihat Portal Publik
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/admin/aktivitas');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <History className="w-4 h-4 text-emerald-600" />
                      Riwayat Aktivitas
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/admin/pengaturan');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="w-4 h-4 text-amber-600" />
                      Pengaturan Website
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto animate-fade-in admin-print-main">
          {/* Official Kop Surat Header for Direct Browser Printing */}
          <header className="print-only mb-4">
            <div className="print-official-header flex items-center gap-4">
              <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                <ImageWithFallback
                  src={settings.logoUrl || ASSETS.logo}
                  fallbackSrc={ASSETS.logo}
                  alt={`Logo ${settings.siteName}`}
                  eager
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 text-center leading-tight">
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#0C6B37]">
                  {settings.foundationName || 'YPI-DTQ'}
                </p>
                <h1 className="text-xl font-extrabold tracking-tight uppercase text-[#0A3D8F] mt-0.5">
                  {settings.siteName || 'MIS DARUSSALAM WANASARI'}
                </h1>
                <p className="text-xs font-semibold text-slate-800">{settings.fullName}</p>
                <p className="text-[11px] text-slate-600 mt-1">{settings.address}</p>
                {(settings.phone || settings.email) && (
                  <p className="text-[11px] text-slate-600">
                    {[settings.phone ? `Telp. ${settings.phone}` : '', settings.email ? `Email: ${settings.email}` : '']
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
              <div className="w-16 shrink-0" aria-hidden="true" />
            </div>

            <div className="print-official-meta-bar">
              <h2 className="text-base font-extrabold uppercase tracking-wide text-slate-900">{title}</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {[subtitle, `Tahun Ajaran ${settings.academicYear}`, `Dicetak: ${formatIndonesianFullDayDate()}`]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </header>

          {children}

          {/* Official Signature & Document Provenance Footer for Direct Browser Printing */}
          <footer className="print-only print-official-footer">
            <div className="flex justify-between items-end gap-6 text-xs text-slate-700">
              <div className="space-y-0.5">
                <p className="font-semibold text-slate-800">
                  Dokumen Resmi Dashboard Admin {settings.siteName}
                </p>
                <p className="text-slate-600">
                  Dicetak oleh: {displayName} ({roleLabel})
                </p>
                <p className="text-slate-500 tabular-nums">{formatIndonesianFullDayDate()}</p>
              </div>
              <div className="print-signature-block text-left min-w-[220px]">
                <p>Subang, {formatIndonesianFullDayDate()}</p>
                <p className="font-semibold text-slate-800 mt-0.5">Mengetahui, Kepala Madrasah</p>
                <div className="h-14" />
                <p className="font-bold text-slate-900 underline underline-offset-4">
                  {profile.principalName || 'Kepala MIS Darussalam Wanasari'}
                </p>
                {profile.nsm && (
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">NSM: {profile.nsm}</p>
                )}
              </div>
            </div>
          </footer>
        </main>

        {/* Bottom Dark Blue Admin Footer matching Reference Image 2 */}
        <footer className="bg-[#0A3D8F] text-white text-xs px-4 sm:px-6 py-3 no-print">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">{settings.address}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {settings.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-300" />
                  {settings.phone}
                </span>
              )}
              {settings.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-amber-300" />
                  {settings.email}
                </span>
              )}
              <span className="text-blue-200">{settings.copyrightText}</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
