import { useEffect, useState } from 'react';
import { History, RefreshCw, Search } from 'lucide-react';
import { listActivityLogs } from '../../services/firestoreService';
import type { ActivityLogItem } from '../../types/models';

function formatLogTime(ts: unknown): string {
  if (!ts) return 'Baru saja';
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    const d = new Date(Number((ts as { seconds: number }).seconds) * 1000);
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return 'Tercatat';
}

export function AdminLogsPage() {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');

  const load = async () => {
    setLoading(true);
    try {
      setLogs(await listActivityLogs(150));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const modules = Array.from(new Set(logs.map((l) => l.module).filter(Boolean)));
  const filtered = logs.filter((l) => {
    const matchMod = moduleFilter === 'all' || l.module === moduleFilter;
    const term = searchTerm.trim().toLowerCase();
    const matchTerm =
      !term ||
      l.action.toLowerCase().includes(term) ||
      l.description.toLowerCase().includes(term) ||
      l.actorName.toLowerCase().includes(term);
    return matchMod && matchTerm;
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Log Aktivitas Administrator</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Rekam jejak seluruh perubahan data pada portal dan dashboard admin MIS Darussalam Wanasari.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
        >
          <RefreshCw className="w-4 h-4" />
          Muat Ulang
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-between no-print">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari aktivitas, deskripsi, atau nama admin..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
        <select
          aria-label="Filter Modul"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
        >
          <option value="all">Semua Modul ({logs.length})</option>
          {modules.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat log aktivitas...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            Belum ada riwayat aktivitas yang tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse print-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Modul</th>
                  <th className="px-4 py-3">Aktivitas</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-4 py-3">Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatLogTime(item.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#0A3D8F] text-xs font-bold">
                        {item.module}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{item.action}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-md">{item.description}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700 whitespace-nowrap">{item.actorName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
