import { Home } from 'lucide-react';
import { Link } from '../../hooks/useRouter';

export function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="text-6xl font-extrabold text-[#0A3D8F] tabular-nums">404</div>
      <h1 className="text-2xl font-bold text-slate-900 mt-3">Halaman Tidak Ditemukan</h1>
      <p className="text-sm text-slate-600 mt-2 max-w-md">
        Maaf, halaman yang Anda tuju tidak tersedia atau telah dipindahkan.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A3D8F] text-white text-sm font-semibold hover:bg-[#083072]"
      >
        <Home className="w-4 h-4" />
        Kembali ke Beranda
      </Link>
    </div>
  );
}
