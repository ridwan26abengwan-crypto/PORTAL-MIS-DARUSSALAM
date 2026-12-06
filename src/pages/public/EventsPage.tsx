import { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, List, MapPin } from 'lucide-react';
import { useRouter } from '../../hooks/useRouter';
import { listEvents } from '../../services/firestoreService';
import type { EventItem } from '../../types/models';
import { Breadcrumb } from '../../components/Breadcrumb';
import { formatIndonesianShortDateParts } from '../../utils/portalLogic';

const STATUS_LABELS: Record<EventItem['status'], string> = {
  upcoming: 'Akan Datang',
  ongoing: 'Berlangsung',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function EventsPage() {
  const { search } = useRouter();
  const initialView = new URLSearchParams(search).get('view') === 'kalender' ? 'kalender' : 'daftar';
  const [view, setView] = useState<'daftar' | 'kalender'>(initialView);
  const [statusFilter, setStatusFilter] = useState<'all' | EventItem['status']>('all');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    setView(new URLSearchParams(search).get('view') === 'kalender' ? 'kalender' : 'daftar');
  }, [search]);

  useEffect(() => {
    let active = true;
    listEvents(true, 100)
      .then((res) => {
        if (active) {
          setEvents(res);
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

  const filtered = events.filter((e) => statusFilter === 'all' || e.status === statusFilter);

  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = new Date(year, month, 1).getDay();

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Agenda Kegiatan' }]} />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0A3D8F]">Agenda Kegiatan Madrasah</h1>
          <p className="text-sm text-slate-600 mt-1">
            Jadwal kegiatan akademik, keagamaan, dan kalender pendidikan MIS Darussalam Wanasari.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 self-start">
          <button
            type="button"
            onClick={() => setView('daftar')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              view === 'daftar' ? 'bg-[#0A3D8F] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-4 h-4" />
            Daftar Agenda
          </button>
          <button
            type="button"
            onClick={() => setView('kalender')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              view === 'kalender' ? 'bg-[#0A3D8F] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
            Kalender
          </button>
        </div>
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'upcoming', 'ongoing', 'completed', 'cancelled'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              statusFilter === s
                ? 'bg-[#0C6B37] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {s === 'all' ? 'Semua Status' : STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-24 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : view === 'daftar' ? (
        filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <CalendarIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="text-base font-bold text-slate-800">Belum ada agenda kegiatan</h2>
            <p className="text-sm text-slate-500 mt-1">Agenda madrasah akan tampil di halaman ini setelah dijadwalkan admin.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((evt) => {
              const parts = formatIndonesianShortDateParts(evt.date);
              return (
                <div
                  key={evt.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row gap-5 items-start"
                >
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 text-[#0A3D8F] flex flex-col items-center justify-center shrink-0">
                    <span className="text-xl font-extrabold leading-none tabular-nums">{parts.day}</span>
                    <span className="text-xs font-bold uppercase mt-1">{parts.month}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0C6B37]">
                        {evt.category} · {STATUS_LABELS[evt.status]}
                      </span>
                      <span className="text-xs text-slate-500">{parts.full}</span>
                    </div>
                    <h2 className="text-lg font-extrabold text-[#0A3D8F] mt-1">{evt.title}</h2>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{evt.description}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#0A3D8F]" />
                        {evt.time || 'Menyesuaikan'}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#0C6B37]" />
                        {evt.location}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold text-[#0A3D8F]">
              {MONTH_NAMES[month]} {year}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalMonth(new Date(year, month - 1, 1))}
                aria-label="Bulan sebelumnya"
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCalMonth(new Date(year, month + 1, 1))}
                aria-label="Bulan berikutnya"
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-slate-500 pb-2">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
              <div key={d} className="py-1.5">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[78px] rounded-lg bg-slate-50/50" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const dayEvents = filtered.filter((e) => e.date === iso);
              return (
                <div
                  key={iso}
                  className={`min-h-[78px] rounded-xl border p-1.5 flex flex-col ${
                    dayEvents.length > 0 ? 'border-blue-300 bg-blue-50/50' : 'border-slate-100 bg-white'
                  }`}
                >
                  <span className="text-xs font-bold text-slate-700 tabular-nums">{dayNum}</span>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        title={`${ev.title} (${ev.time})`}
                        className="px-1.5 py-0.5 rounded bg-[#0A3D8F] text-white text-[10px] font-semibold truncate"
                      >
                        {ev.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
