import { useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ToastContext';
import { FirebaseProvider, useAuth } from './firebase/authContext';
import { RouterProvider, useRouter } from './hooks/useRouter';
import { PortalDataProvider, usePortalData } from './hooks/usePortalData';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { HomePage } from './pages/public/HomePage';
import { ProfilePage } from './pages/public/ProfilePage';
import { NewsPage } from './pages/public/NewsPage';
import { NewsDetailPage } from './pages/public/NewsDetailPage';
import { EventsPage } from './pages/public/EventsPage';
import { GalleryPage } from './pages/public/GalleryPage';
import { DocumentsPage } from './pages/public/DocumentsPage';
import { PpdbPage } from './pages/public/PpdbPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AccessDeniedPage } from './pages/admin/AccessDeniedPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminProfilePage } from './pages/admin/AdminProfilePage';
import { AdminNewsPage } from './pages/admin/AdminNewsPage';
import { AdminEventsPage } from './pages/admin/AdminEventsPage';
import { AdminGalleryPage } from './pages/admin/AdminGalleryPage';
import { AdminDocumentsPage } from './pages/admin/AdminDocumentsPage';
import { AdminPpdbPage } from './pages/admin/AdminPpdbPage';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';
import { AdminTeachersPage } from './pages/admin/AdminTeachersPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminLogsPage } from './pages/admin/AdminLogsPage';

const ADMIN_PAGE_TITLES: Record<string, string> = {
  '/admin': 'Dashboard Admin',
  '/admin/profil': 'Profil Madrasah',
  '/admin/berita': 'Berita & Pengumuman',
  '/admin/agenda': 'Agenda Kegiatan',
  '/admin/galeri': 'Galeri Dokumentasi',
  '/admin/dokumen': 'Manajemen Dokumen',
  '/admin/ppdb': 'Manajemen PPDB',
  '/admin/siswa': 'Data Siswa',
  '/admin/gtk': 'Data Pendidik & GTK',
  '/admin/pengaturan': 'Pengaturan Website',
  '/admin/aktivitas': 'Log Aktivitas Admin',
};

function ProtectedAdminRoute({ currentPath }: { currentPath: string }) {
  const { authReady, user, isAdmin } = useAuth();
  const { navigate } = useRouter();
  const { settings } = usePortalData();

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      navigate('/admin/login');
    } else if (!isAdmin) {
      navigate('/admin/akses-ditolak');
    }
  }, [authReady, user, isAdmin, navigate]);

  if (!authReady) {
    return (
      <AuthLayout>
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#0A3D8F]/20 border-t-[#0A3D8F] animate-spin" />
          <p className="mt-4 text-sm font-semibold text-slate-600">Memeriksa sesi administrator...</p>
        </div>
      </AuthLayout>
    );
  }

  if (!user) {
    return (
      <AuthLayout>
        <AdminLoginPage />
      </AuthLayout>
    );
  }

  if (!isAdmin) {
    return (
      <AuthLayout>
        <AccessDeniedPage />
      </AuthLayout>
    );
  }

  const normalized = currentPath.replace(/\/+$/, '') || '/admin';
  const title = ADMIN_PAGE_TITLES[normalized] || 'Dashboard Admin';

  let pageContent = <AdminDashboardPage />;
  if (normalized === '/admin/profil') pageContent = <AdminProfilePage />;
  else if (normalized === '/admin/berita') pageContent = <AdminNewsPage />;
  else if (normalized === '/admin/agenda') pageContent = <AdminEventsPage />;
  else if (normalized === '/admin/galeri') pageContent = <AdminGalleryPage />;
  else if (normalized === '/admin/dokumen') pageContent = <AdminDocumentsPage />;
  else if (normalized === '/admin/ppdb') pageContent = <AdminPpdbPage />;
  else if (normalized === '/admin/siswa') pageContent = <AdminStudentsPage />;
  else if (normalized === '/admin/gtk') pageContent = <AdminTeachersPage />;
  else if (normalized === '/admin/pengaturan') pageContent = <AdminSettingsPage />;
  else if (normalized === '/admin/aktivitas') pageContent = <AdminLogsPage />;

  return (
    <AdminLayout title={title} subtitle={`${settings.siteName} Wanasari · ${settings.foundationName}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={normalized}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {pageContent}
        </motion.div>
      </AnimatePresence>
    </AdminLayout>
  );
}

function AppRoutes() {
  const { path } = useRouter();
  const normalizedPath = path === '/' ? '/' : path.replace(/\/+$/, '');

  if (normalizedPath === '/admin/login') {
    return (
      <AuthLayout>
        <AdminLoginPage />
      </AuthLayout>
    );
  }

  if (normalizedPath === '/admin/akses-ditolak') {
    return (
      <AuthLayout>
        <AccessDeniedPage />
      </AuthLayout>
    );
  }

  if (normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')) {
    return <ProtectedAdminRoute currentPath={normalizedPath} />;
  }

  let publicPage = <NotFoundPage />;
  if (normalizedPath === '/') {
    publicPage = <HomePage />;
  } else if (normalizedPath === '/profil') {
    publicPage = <ProfilePage />;
  } else if (normalizedPath === '/berita') {
    publicPage = <NewsPage />;
  } else if (normalizedPath.startsWith('/berita/')) {
    const newsId = decodeURIComponent(normalizedPath.slice('/berita/'.length));
    publicPage = <NewsDetailPage newsId={newsId} />;
  } else if (normalizedPath === '/agenda') {
    publicPage = <EventsPage />;
  } else if (normalizedPath === '/galeri') {
    publicPage = <GalleryPage />;
  } else if (normalizedPath === '/dokumen') {
    publicPage = <DocumentsPage />;
  } else if (normalizedPath === '/ppdb') {
    publicPage = <PpdbPage />;
  }

  return (
    <PublicLayout>
      <AnimatePresence mode="wait">
        <motion.div
          key={normalizedPath}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {publicPage}
        </motion.div>
      </AnimatePresence>
    </PublicLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <FirebaseProvider>
            <RouterProvider>
              <PortalDataProvider>
                <AppRoutes />
              </PortalDataProvider>
            </RouterProvider>
          </FirebaseProvider>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
