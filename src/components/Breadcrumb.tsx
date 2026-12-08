import { ChevronRight, Home } from 'lucide-react';
import { Link } from '../hooks/useRouter';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs sm:text-sm text-slate-500 no-print">
      <Link to="/" className="inline-flex items-center gap-1 hover:text-[#0A3D8F] transition-colors">
        <Home className="w-3.5 h-3.5" />
        <span>Beranda</span>
      </Link>
      {items.map((item, idx) => (
        <span key={idx} className="inline-flex items-center gap-1.5">
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          {item.to ? (
            <Link to={item.to} className="hover:text-[#0A3D8F] transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-slate-800">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
