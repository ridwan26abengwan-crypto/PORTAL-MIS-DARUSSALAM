import { useEffect, useState } from 'react';
import { Lock, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../firebase/authContext';
import { useRouter } from '../../hooks/useRouter';
import { usePortalData } from '../../hooks/usePortalData';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { ASSETS } from '../../data/defaults';

export function AdminLoginPage() {
  const { authReady, user, isAdmin, authError, signInWithGoogle } = useAuth();
  const { navigate } = useRouter();
  const { settings } = usePortalData();
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (!signingIn && authReady && user) {
      if (isAdmin) navigate('/admin');
      else navigate('/admin/akses-ditolak');
    }
  }, [signingIn, authReady, user, isAdmin, navigate]);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch {
      // authError handles display
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-white/20 p-6 sm:p-8 text-center">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 border border-slate-200 p-1 overflow-hidden shadow-sm">
        <ImageWithFallback
          src={settings.logoUrl || ASSETS.logo}
          alt={settings.siteName}
          className="w-full h-full object-contain"
        />
      </div>

      <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A3D8F] mt-4">
        Login Administrator
      </h1>
      <p className="text-xs sm:text-sm text-slate-600 mt-1">
        {settings.siteName} · {settings.foundationName}
      </p>

      <div className="mt-6 p-4 rounded-xl bg-blue-50 border border-blue-100 text-left flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#0A3D8F] shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          Gunakan akun Google administrator terverifikasi untuk mengelola profil madrasah, berita, agenda, galeri, dokumen, PPDB, dan data siswa.
        </p>
      </div>

      {authError && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700 text-left">
          {authError}
        </div>
      )}

      <button
        type="button"
        onClick={handleLogin}
        disabled={signingIn}
        className="mt-6 w-full flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] disabled:opacity-60 text-white text-sm font-bold shadow transition-colors"
      >
        <LogIn className="w-4 h-4 text-amber-300" />
        <span>{signingIn ? 'Memverifikasi Akun...' : 'Masuk dengan Akun Google Admin'}</span>
      </button>

      <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
        <Lock className="w-3.5 h-3.5 text-[#0C6B37]" />
        <span>Dilindungi Firebase Authentication & Firestore Rules</span>
      </div>
    </div>
  );
}
