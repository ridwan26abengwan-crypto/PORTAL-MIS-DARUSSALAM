import React, { useEffect, useState } from 'react';
import { Calendar, Edit2, MapPin, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useToast } from '../../components/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { deleteEvent, listEvents, saveEvent } from '../../services/firestoreService';
import type { EventItem } from '../../types/models';
import { formatIndonesianShortDateParts } from '../../utils/portalLogic';

export function AdminEventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('08.00 WIB');
  const [location, setLocation] = useState('Aula Madrasah');
  const [category, setCategory] = useState('Kegiatan');
  const [status, setStatus] = useState<EventItem['status']>('upcoming');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setEvents(await listEvents(false, 100));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setDate(new Date().toISOString().slice(0, 10));
    setTime('08.00 WIB');
    setLocation('Aula Madrasah');
    setCategory('Kegiatan');
    setStatus('upcoming');
    setIsPublic(true);
    setModalOpen(true);
  };

  const openEdit = (ev: EventItem) => {
    setEditing(ev);
    setTitle(ev.title);
    setDescription(ev.description);
    setDate(ev.date);
    setTime(ev.time);
    setLocation(ev.location);
    setCategory(ev.category);
    setStatus(ev.status);
    setIsPublic(ev.isPublic);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveEvent(
        {
          title: title.trim(),
          description: description.trim(),
          date,
          time: time.trim(),
          location: location.trim(),
          category: category.trim(),
          status,
          isPublic,
        },
        editing?.id,
      );
      setModalOpen(false);
      await load();
      showToast('Agenda kegiatan berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan agenda.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteEvent(deleteTarget.id, deleteTarget.title);
      setDeleteTarget(null);
      await load();
      showToast('Agenda berhasil dihapus.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus agenda.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Manajemen Agenda Kegiatan</h2>
          <p className="text-xs text-slate-500 mt-0.5">Kelola jadwal kegiatan, rapat, dan kalender akademik madrasah.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0C6B37] hover:bg-[#09532A] text-white text-xs sm:text-sm font-bold shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Agenda
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat agenda kegiatan...</div>
        ) : events.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Belum ada agenda kegiatan.</div>
        ) : (
          events.map((ev) => {
            const p = formatIndonesianShortDateParts(ev.date);
            return (
              <div key={ev.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0A3D8F] flex flex-col items-center justify-center shrink-0">
                    <span className="text-sm font-extrabold leading-none">{p.day}</span>
                    <span className="text-[10px] font-bold uppercase mt-0.5">{p.month}</span>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-bold text-[#0C6B37]">{ev.category}</span>
                      <span>·</span>
                      <span>{ev.status}</span>
                      <span>·</span>
                      <span>{ev.isPublic ? 'Publik' : 'Internal'}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">{ev.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {p.full} ({ev.time})</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {ev.location}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-center">
                  <button type="button" onClick={() => openEdit(ev)} aria-label={`Edit ${ev.title}`} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(ev)} aria-label={`Hapus ${ev.title}`} className="p-2 rounded-lg text-red-600 hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setModalOpen(false)} className="fixed inset-0 bg-slate-950/50" />
            <motion.form
              onSubmit={handleSave}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[#0A3D8F]">{editing ? 'Edit Agenda' : 'Tambah Agenda'}</h3>
                <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400"><X className="w-5 h-5" /></button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Kegiatan *</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal *</label>
                  <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Waktu</label>
                  <input value={time} onChange={(e) => setTime(e.target.value)} placeholder="08.00 WIB" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lokasi</label>
                  <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <input value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <select value={status} onChange={(e) => setStatus(e.target.value as EventItem['status'])} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                  <option value="upcoming">Akan Datang</option>
                  <option value="ongoing">Berlangsung</option>
                  <option value="completed">Selesai</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="rounded" />
                  Tampilkan di Portal Publik
                </label>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi</label>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#0A3D8F] text-white text-xs font-bold">Simpan Agenda</button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Agenda"
        description={`Hapus agenda "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
