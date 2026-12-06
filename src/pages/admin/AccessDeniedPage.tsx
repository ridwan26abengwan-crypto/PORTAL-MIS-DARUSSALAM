import { useEffect } from 'react';
import { LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../firebase/authContext';
import { useRouter } from '../../hooks/useRouter';

export function AccessDeniedPage() {
  const { authReady, user, isAdmin, logout } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (authReady && user && isAdmin) {
      navigate('/admin');
    }
  }, [authReady, user, isAdmin, navigate]);

  return (
    <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 text-center">
      <div className="w-14 h-14 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
        <ShieldAlert className="w-7 h-7" />
      </div>
      <h1 className="text-xl font-extrabold text-slate-900">Akses Ditolak</h1>
      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
        Akun <span className="font-bold text-slate-900">{user?.email || 'Anda'}</span> belum memiliki hak akses administrator pada sistem MIS Darussalam Wanasari.
      </p>
      <p className="text-xs text-slate-500 mt-2">
        Hubungi Super Administrator madrasah untuk mengaktifkan peran admin pada menu Pengaturan Pengguna.
      </p>

      <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
        >
          Ke Portal Publik
        </button>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/admin/login');
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
        >
          <LogOut className="w-4 h-4" />
          Ganti Akun
        </button>
      </div>
    </div>
  );
}
