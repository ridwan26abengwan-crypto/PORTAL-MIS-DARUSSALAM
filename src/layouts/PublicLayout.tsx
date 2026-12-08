import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  FileText,
  GraduationCap,
  Home,
  Image as ImageIcon,
  Lock,
  Mail,
  MapPin,
  Menu,
  Newspaper,
  Phone,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, useRouter } from '../hooks/useRouter';
import { usePortalData } from '../hooks/usePortalData';
import { GlobalSearchModal } from '../components/GlobalSearchModal';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { ASSETS } from '../data/defaults';

interface DropdownItem {
  label: string;
  to: string;
}

interface NavGroup {
  key: string;
  label: string;
  to: string;
  icon: React.ReactNode;
  children?: DropdownItem[];
}

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { path, navigate } = useRouter();
  const { settings } = usePortalData();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const navGroups: NavGroup[] = [
    { key: 'beranda', label: 'Beranda', to: '/', icon: <Home className="w-4 h-4" /> },
    {
      key: 'profil',
      label: 'Profil',
      to: '/profil',
      icon: <UserCheck className="w-4 h-4" />,
      children: [
        { label: 'Sejarah Madrasah', to: '/profil?tab=sejarah' },
        { label: 'Visi & Misi', to: '/profil?tab=visi-misi' },
        { label: 'Tujuan Madrasah', to: '/profil?tab=tujuan' },
        { label: 'Struktur Organisasi', to: '/profil?tab=struktur' },
        { label: 'Kepala Madrasah', to: '/profil?tab=kepala' },
        { label: 'Tenaga Pendidik & GTK', to: '/profil?tab=gtk' },
        { label: 'Fasilitas Madrasah', to: '/profil?tab=fasilitas' },
      ],
    },
    {
      key: 'informasi',
      label: 'Informasi',
      to: '/berita',
      icon: <Newspaper className="w-4 h-4" />,
      children: [
        { label: 'Berita Madrasah', to: '/berita' },
        { label: 'Pengumuman Resmi', to: '/berita?tab=pengumuman' },
      ],
    },
    {
      key: 'kegiatan',
      label: 'Kegiatan',
      to: '/agenda',
      icon: <Calendar className="w-4 h-4" />,
      children: [
        { label: 'Daftar Agenda Kegiatan', to: '/agenda' },
        { label: 'Kalender Kegiatan', to: '/agenda?view=kalender' },
      ],
    },
    {
      key: 'galeri',
      label: 'Galeri',
      to: '/galeri',
      icon: <ImageIcon className="w-4 h-4" />,
      children: [
        { label: 'Galeri Foto', to: '/galeri?tab=photo' },
        { label: 'Galeri Video', to: '/galeri?tab=video' },
      ],
    },
    {
      key: 'dokumen',
      label: 'Dokumen',
      to: '/dokumen',
      icon: <FileText className="w-4 h-4" />,
      children: [
        { label: 'Semua Dokumen Publik', to: '/dokumen' },
        { label: 'Dokumen Kurikulum & Surat', to: '/dokumen?cat=Akademik' },
      ],
    },
    { key: 'ppdb', label: 'PPDB', to: '/ppdb', icon: <GraduationCap className="w-4 h-4" /> },
  ];

  const isActive = (group: NavGroup) => {
    if (group.to === '/') return path === '/';
    return path.startsWith(group.to);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900">
      {/* Top Dark Blue Utility Bar */}
      <div className="bg-[#0A3D8F] text-white text-[11px] sm:text-xs no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">{settings.address}</span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className="hidden md:inline-flex items-center gap-1.5 hover:text-amber-200 transition-colors">
                <Phone className="w-3.5 h-3.5 text-amber-300" />
                <span className="tabular-nums">{settings.phone}</span>
              </a>
            )}
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="hidden sm:inline-flex items-center gap-1.5 hover:text-amber-200 transition-colors">
                <Mail className="w-3.5 h-3.5 text-amber-300" />
                <span>{settings.email}</span>
              </a>
            )}
            <div className="flex items-center gap-2">
              {settings.socialMedia?.youtube && (
                <a
                  href={settings.socialMedia.youtube}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="YouTube MIS Darussalam"
                  className="w-6 h-6 rounded-full bg-red-600 flex items-center justify-center hover:scale-105 transition-transform text-[10px] font-bold"
                >
                  YT
                </a>
              )}
              {settings.socialMedia?.facebook && (
                <a
                  href={settings.socialMedia.facebook}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook MIS Darussalam"
                  className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center hover:scale-105 transition-transform text-[10px] font-bold"
                >
                  FB
                </a>
              )}
              {settings.socialMedia?.instagram && (
                <a
                  href={settings.socialMedia.instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram MIS Darussalam"
                  className="w-6 h-6 rounded-full bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 flex items-center justify-center hover:scale-105 transition-transform text-[10px] font-bold"
                >
                  IG
                </a>
              )}
              <span className="hidden sm:inline text-white/30" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Buka pencarian portal"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Cari</span>
              </button>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 transition-colors font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <Lock className="w-3 h-3 text-amber-300" />
                <span>Admin</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main White Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 lg:gap-6">
          {/* Brand Lockup */}
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 lg:flex-initial group">
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-white border border-slate-100 shadow-sm shrink-0">
              <ImageWithFallback
                src={settings.logoUrl || ASSETS.logo}
                fallbackSrc={ASSETS.logo}
                alt={`Logo ${settings.siteName}`}
                eager
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            <div className="leading-tight min-w-0">
              <div className="text-[11px] font-bold tracking-wide text-[#0C6B37] truncate">
                {settings.foundationName}
              </div>
              <div className="text-base sm:text-xl font-extrabold text-[#0C6B37] tracking-tight truncate">
                {settings.siteName}
              </div>
              <div className="text-[10px] sm:text-xs font-bold text-[#0A3D8F] tracking-wide truncate">
                {settings.fullName.toUpperCase()}
              </div>
              <div className="hidden sm:block text-[11px] italic text-slate-600 truncate">
                “{settings.slogan}”
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Navigasi Utama" className="hidden lg:flex items-center gap-1.5">
            {navGroups.map((group) => {
              const active = isActive(group);
              const hasDropdown = Boolean(group.children && group.children.length > 0);
              return (
                <div
                  key={group.key}
                  className="relative"
                  onMouseEnter={() => hasDropdown && setOpenDropdown(group.key)}
                  onMouseLeave={() => hasDropdown && setOpenDropdown(null)}
                >
                  <div className="flex items-center">
                    <Link
                      to={group.to}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 ${
                        active
                          ? 'bg-[#0A3D8F] text-white shadow-sm'
                          : 'text-[#0A3D8F] hover:bg-blue-50'
                      }`}
                    >
                      {group.icon}
                      <span>{group.label}</span>
                      {hasDropdown && (
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            openDropdown === group.key ? 'rotate-180' : ''
                          }`}
                        />
                      )}
                    </Link>
                  </div>

                  <AnimatePresence>
                    {hasDropdown && openDropdown === group.key && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-0 top-full pt-1.5 w-56 z-50"
                      >
                        <div className="bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 overflow-hidden">
                          {group.children!.map((sub) => (
                            <button
                              key={sub.to}
                              type="button"
                              onClick={() => {
                                setOpenDropdown(null);
                                navigate(sub.to);
                              }}
                              className="w-full text-left px-4 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0A3D8F] transition-colors"
                            >
                              {sub.label}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          {/* Mobile Controls */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Cari informasi"
              className="p-2.5 rounded-lg bg-slate-100 text-[#0A3D8F] hover:bg-blue-50"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="p-2.5 rounded-lg bg-[#0A3D8F] text-white hover:bg-[#083073]"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/50"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-white shadow-2xl flex flex-col"
            >
              <div className="px-5 py-4 bg-[#0A3D8F] text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-5 h-5 text-amber-300" />
                  <span className="font-bold text-sm">{settings.siteName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="p-1.5 rounded-lg hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
                {navGroups.map((group) => {
                  const hasChildren = Boolean(group.children?.length);
                  const expanded = mobileExpanded === group.key;
                  return (
                    <div key={group.key} className="rounded-xl border border-slate-100 overflow-hidden">
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            navigate(group.to);
                          }}
                          className={`flex-1 flex items-center gap-2.5 px-3.5 py-3 text-sm font-semibold text-left ${
                            isActive(group) ? 'bg-blue-50 text-[#0A3D8F]' : 'text-slate-800'
                          }`}
                        >
                          {group.icon}
                          <span>{group.label}</span>
                        </button>
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={() => setMobileExpanded(expanded ? null : group.key)}
                            aria-label={`Submenu ${group.label}`}
                            className="px-3 py-3 text-slate-500 hover:text-[#0A3D8F]"
                          >
                            <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                          </button>
                        )}
                      </div>
                      {hasChildren && expanded && (
                        <div className="bg-slate-50 px-4 py-2 space-y-1 border-t border-slate-100">
                          {group.children!.map((sub) => (
                            <button
                              key={sub.to}
                              type="button"
                              onClick={() => {
                                setMobileMenuOpen(false);
                                navigate(sub.to);
                              }}
                              className="block w-full text-left py-1.5 text-xs font-medium text-slate-600 hover:text-[#0A3D8F]"
                            >
                              {sub.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="p-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/admin');
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0A3D8F] text-white text-sm font-semibold"
                >
                  <Lock className="w-4 h-4 text-amber-300" />
                  Dashboard Admin
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Page Content */}
      <main className="flex-1 animate-fade-in">{children}</main>

      {/* Blue Footer matching Reference Image 1 */}
      <footer className="bg-[#0A3D8F] text-white mt-14 no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-xl bg-white p-1 shrink-0 overflow-hidden shadow">
                <ImageWithFallback
                  src={settings.logoUrl || ASSETS.logo}
                  fallbackSrc={ASSETS.logo}
                  alt={`Logo ${settings.siteName}`}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-extrabold tracking-tight">{settings.siteName}</h2>
                <p className="text-sm text-blue-100 font-medium">{settings.fullName}</p>
                <p className="text-xs text-blue-200 mt-0.5 max-w-md leading-relaxed">{settings.address}</p>
              </div>
            </div>

            <div className="lg:col-span-4 lg:border-x lg:border-white/20 lg:px-6 text-left lg:text-center">
              <p className="text-base sm:text-lg italic font-semibold text-amber-200 leading-snug">
                {settings.footerTagline || 'Pendidikan Berkualitas, Madrasah Bermartabat'}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center lg:justify-center gap-x-3 gap-y-1.5 text-xs text-blue-100">
                <Link to="/profil" className="hover:text-white underline-offset-4 hover:underline whitespace-nowrap">Profil</Link>
                <span aria-hidden="true">·</span>
                <Link to="/berita" className="hover:text-white underline-offset-4 hover:underline whitespace-nowrap">Berita</Link>
                <span aria-hidden="true">·</span>
                <Link to="/agenda" className="hover:text-white underline-offset-4 hover:underline whitespace-nowrap">Agenda</Link>
                <span aria-hidden="true">·</span>
                <Link to="/dokumen" className="hover:text-white underline-offset-4 hover:underline whitespace-nowrap">Dokumen</Link>
                <span aria-hidden="true">·</span>
                <Link to="/ppdb" className="hover:text-white underline-offset-4 hover:underline whitespace-nowrap">PPDB</Link>
                <span aria-hidden="true">·</span>
                <Link to="/admin/login" className="hover:text-amber-300 font-semibold whitespace-nowrap">Login Admin</Link>
              </div>
            </div>

            <div className="lg:col-span-3 flex flex-wrap items-center lg:justify-end gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-blue-100 whitespace-nowrap">Ikuti Kami:</span>
                {settings.socialMedia?.youtube && (
                  <a href={settings.socialMedia.youtube} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-xs font-bold hover:opacity-90 shrink-0">YT</a>
                )}
                {settings.socialMedia?.facebook && (
                  <a href={settings.socialMedia.facebook} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-xs font-bold hover:opacity-90 shrink-0">FB</a>
                )}
                {settings.socialMedia?.instagram && (
                  <a href={settings.socialMedia.instagram} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-pink-600 flex items-center justify-center text-xs font-bold hover:opacity-90 shrink-0">IG</a>
                )}
                {!settings.socialMedia?.youtube && !settings.socialMedia?.facebook && !settings.socialMedia?.instagram && (
                  <Link to="/profil" className="text-xs text-amber-200 hover:underline whitespace-nowrap">
                    {settings.foundationName}
                  </Link>
                )}
              </div>

              <div className="bg-white text-[#0C6B37] rounded-xl px-3.5 py-2 shadow-sm flex items-center gap-2 shrink-0">
                <GraduationCap className="w-5 h-5 text-[#F5B800] shrink-0" />
                <div className="leading-tight text-[11px] font-extrabold whitespace-nowrap">
                  <div>Madrasah Maju</div>
                  <div className="text-[#0A3D8F]">Bermutu Mendunia</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-[#072E6E] py-3 px-4 text-center text-xs text-blue-100">
          {settings.copyrightText || '© 2026 MIS Darussalam Wanasari. All Rights Reserved.'}
        </div>
      </footer>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
