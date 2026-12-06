import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Search } from 'lucide-react';
import { listDocuments } from '../../services/firestoreService';
import type { DocumentItem } from '../../types/models';
import { Breadcrumb } from '../../components/Breadcrumb';
import { formatFileSize } from '../../utils/portalLogic';

export function DocumentsPage() {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('Semua');

  useEffect(() => {
    let active = true;
    listDocuments(true, 100)
      .then((res) => {
        if (active) {
          setDocs(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = ['Semua', ...Array.from(new Set(docs.map((d) => d.category).filter(Boolean)))];

  const filtered = docs.filter((d) => {
    const matchCat = category === 'Semua' || d.category === category;
    const term = searchTerm.trim().toLowerCase();
    const matchTerm =
      !term ||
      d.title.toLowerCase().includes(term) ||
      d.description.toLowerCase().includes(term) ||
      d.category.toLowerCase().includes(term);
    return matchCat && matchTerm;
  });

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Dokumen Publik' }]} />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h1 className="text-2xl font-extrabold text-[#0A3D8F]">Dokumen & Berkas Madrasah</h1>
        <p className="text-sm text-slate-600 mt-1">
          Unduh kalender pendidikan, formulir, surat edaran, dan panduan resmi MIS Darussalam Wanasari.
        </p>

        <div className="mt-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama atau deskripsi dokumen..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  category === cat
                    ? 'bg-[#0C6B37] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-20 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800">Belum ada dokumen tersedia</h2>
          <p className="text-sm text-slate-500 mt-1">Dokumen publik akan muncul di sini setelah diunggah admin.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((docItem) => (
            <div
              key={docItem.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0A3D8F] flex items-center justify-center shrink-0">
                  {docItem.fileType === 'xlsx' ? (
                    <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
                  ) : (
                    <FileText className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0C6B37]">
                    {docItem.category} · {docItem.fileType.toUpperCase()} · {formatFileSize(docItem.fileSize)}
                  </p>
                  <h2 className="text-base font-bold text-[#0A3D8F] mt-0.5 truncate">{docItem.title}</h2>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{docItem.description}</p>
                </div>
              </div>
              <a
                href={docItem.fileUrl}
                download={docItem.fileName}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A3D8F] text-white text-xs font-bold hover:bg-[#083072] shrink-0 transition-colors"
              >
                <Download className="w-4 h-4" />
                Unduh
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
