import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { usePortalData } from '../hooks/usePortalData';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { ASSETS } from '../data/defaults';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const { settings } = usePortalData();

  return (
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-br from-[#0A3D8F] via-[#083072] to-[#0C6B37] p-4 sm:p-6">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-white/90 hover:text-white bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Portal Publik
        </Link>
        <div className="flex items-center gap-2.5 text-white">
          <div className="w-9 h-9 rounded-lg bg-white p-0.5 overflow-hidden">
            <ImageWithFallback
              src={settings.logoUrl || ASSETS.logo}
              alt={settings.siteName}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="hidden sm:block leading-tight">
            <div className="text-xs font-bold text-amber-300">{settings.foundationName}</div>
            <div className="text-sm font-extrabold">{settings.siteName}</div>
          </div>
        </div>
      </div>

      <main className="w-full max-w-md mx-auto my-8 animate-slide-up">{children}</main>

      <footer className="text-center text-xs text-blue-100/80">
        {settings.copyrightText || '© 2026 MIS Darussalam Wanasari.'}
      </footer>
    </div>
  );
}
