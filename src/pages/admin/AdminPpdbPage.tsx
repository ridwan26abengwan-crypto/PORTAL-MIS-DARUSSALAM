import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileDown,
  FileSpreadsheet,
  Printer,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePortalData } from '../../hooks/usePortalData';
import { useToast } from '../../components/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { PrintPreviewModal } from '../../components/PrintPreviewModal';
import {
  deletePpdbRegistration,
  listPpdbRegistrations,
  saveWebsiteSettings,
  updatePpdbStatus,
} from '../../services/firestoreService';
import { exportPpdbReceiptToPdf, exportPpdbToExcel, exportPpdbToPdf } from '../../services/exportService';
import { formatIndonesianFullDayDate } from '../../utils/portalLogic';
import type { PpdbRegistration } from '../../types/models';

const STATUS_MAP: Record<PpdbRegistration['status'], { label: string; cls: string }> = {
  pending: { label: 'Menunggu Verifikasi', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  verified: { label: 'Terverifikasi', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  accepted: { label: 'Diterima', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rejected: { label: 'Ditolak', cls: 'bg-red-50 text-red-700 border-red-200' },
};

export function AdminPpdbPage() {
  const { settings, profile, refreshPortalData } = usePortalData();
  const { showToast } = useToast();

  const [list, setList] = useState<PpdbRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PpdbRegistration['status']>('all');

  const [quota, setQuota] = useState(settings.ppdbQuota);
  const [ppdbOpen, setPpdbOpen] = useState(settings.ppdbOpen);
  const [savingQuota, setSavingQuota] = useState(false);

  const [detailReg, setDetailReg] = useState<PpdbRegistration | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [notes, setNotes] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PpdbRegistration | null>(null);
  const [printListOpen, setPrintListOpen] = useState(false);
  const [printSlipReg, setPrintSlipReg] = useState<PpdbRegistration | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setList(await listPpdbRegistrations(300));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setQuota(settings.ppdbQuota);
    setPpdbOpen(settings.ppdbOpen);
  }, [settings.ppdbQuota, settings.ppdbOpen]);

  const handleSaveQuota = async () => {
    setSavingQuota(true);
    try {
      await saveWebsiteSettings({ ...settings, ppdbQuota: Number(quota) || 0, ppdbOpen });
      await refreshPortalData();
      showToast('Kuota & status periode PPDB diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan PPDB.', 'error');
    } finally {
      setSavingQuota(false);
    }
  };

  const handleStatusChange = async (
    reg: PpdbRegistration,
    newStatus: PpdbRegistration['status'],
  ) => {
    if (newStatus === 'rejected' && !rejectionReason.trim()) {
      showToast('Masukkan alasan penolakan terlebih dahulu.', 'error');
      return;
    }
    try {
      await updatePpdbStatus(reg, newStatus, newStatus === 'rejected' ? rejectionReason.trim() : '', notes.trim());
      setDetailReg(null);
      setRejectionReason('');
      setNotes('');
      await load();
      showToast(`Status pendaftaran ${reg.registrationNumber} diperbarui menjadi ${STATUS_MAP[newStatus].label}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah status pendaftaran.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deletePpdbRegistration(deleteTarget);
      setDeleteTarget(null);
      await load();
      showToast('Data pendaftar dihapus.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus data pendaftar.', 'error');
    }
  };

  const filtered = list.filter((r) => {
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const term = searchTerm.trim().toLowerCase();
    const matchTerm =
      !term ||
      r.studentName.toLowerCase().includes(term) ||
      r.registrationNumber.toLowerCase().includes(term) ||
      r.parentName.toLowerCase().includes(term);
    return matchStatus && matchTerm;
  });

  return (
    <div className="space-y-5">
      {/* Header & Kuota Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Manajemen PPDB ({settings.academicYear})</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verifikasi dokumen pendaftar, terima/tolak pendaftaran, kelola kuota, serta unduh laporan resmi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <label className="text-xs font-bold text-slate-600">Kuota:</label>
            <input
              type="number"
              min={0}
              value={quota}
              onChange={(e) => setQuota(Number(e.target.value))}
              className="w-16 px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold tabular-nums"
            />
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 ml-2">
              <input type="checkbox" checked={ppdbOpen} onChange={(e) => setPpdbOpen(e.target.checked)} />
              Buka
            </label>
            <button
              type="button"
              disabled={savingQuota}
              onClick={handleSaveQuota}
              className="px-2.5 py-1 rounded-lg bg-[#0A3D8F] text-white text-xs font-bold"
            >
              Simpan
            </button>
          </div>

          <button
            type="button"
            onClick={() => exportPpdbToExcel(filtered)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() =>
              exportPpdbToPdf(filtered, settings.academicYear, {
                siteName: settings.siteName,
                foundationName: settings.foundationName,
                address: settings.address,
                phone: settings.phone,
                email: settings.email,
                principalName: profile.principalName,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => setPrintListOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Cetak
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between no-print">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama siswa, no. pendaftaran, atau orang tua..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'verified', 'accepted', 'rejected'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                statusFilter === s ? 'bg-[#0A3D8F] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {s === 'all' ? `Semua (${list.length})` : STATUS_MAP[s].label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat data pendaftar PPDB...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Belum ada pendaftar PPDB.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse print-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="px-4 py-3">No. Pendaftaran</th>
                  <th className="px-4 py-3">Calon Siswa</th>
                  <th className="px-4 py-3">Orang Tua / HP</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#0A3D8F]">{reg.registrationNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{reg.studentName}</p>
                      <p className="text-xs text-slate-500">{reg.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · {reg.birthPlace}, {reg.birthDate}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-slate-800">{reg.parentName}</p>
                      <p className="text-xs text-slate-500 tabular-nums">{reg.parentPhone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg border ${STATUS_MAP[reg.status].cls}`}>
                        {STATUS_MAP[reg.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1 no-print">
                      <button
                        type="button"
                        onClick={() => {
                          setDetailReg(reg);
                          setRejectionReason(reg.rejectionReason || '');
                          setNotes(reg.notes || '');
                        }}
                        aria-label={`Detail ${reg.studentName}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#0A3D8F] text-xs font-bold hover:bg-blue-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Periksa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(reg)}
                        aria-label={`Hapus ${reg.studentName}`}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail & Verification Modal */}
      <AnimatePresence>
        {detailReg && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div onClick={() => setDetailReg(null)} className="fixed inset-0 bg-slate-950/50" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-mono font-bold text-[#0A3D8F]">{detailReg.registrationNumber}</span>
                  <h3 className="text-lg font-extrabold text-slate-900">{detailReg.studentName}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPrintSlipReg(detailReg)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak Bukti
                  </button>
                  <button type="button" onClick={() => setDetailReg(null)} aria-label="Tutup modal detail">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div><span className="text-slate-500">NIK:</span> <strong className="tabular-nums">{detailReg.nik}</strong></div>
                <div><span className="text-slate-500">Jenis Kelamin:</span> <strong>{detailReg.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</strong></div>
                <div><span className="text-slate-500">TTL:</span> <strong>{detailReg.birthPlace}, {detailReg.birthDate}</strong></div>
                <div><span className="text-slate-500">Asal Sekolah:</span> <strong>{detailReg.previousSchool || '-'}</strong></div>
                <div><span className="text-slate-500">Orang Tua / Wali:</span> <strong>{detailReg.parentName}</strong></div>
                <div><span className="text-slate-500">No. HP / Email:</span> <strong>{detailReg.parentPhone} {detailReg.parentEmail ? `(${detailReg.parentEmail})` : ''}</strong></div>
                <div className="sm:col-span-2"><span className="text-slate-500">Alamat:</span> <strong>{detailReg.address}</strong></div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">Dokumen Lampiran ({detailReg.documents.length})</h4>
                {detailReg.documents.length === 0 ? (
                  <p className="text-xs text-slate-500">Tidak ada berkas yang dilampirkan.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {detailReg.documents.map((docItem, idx) => (
                      <a
                        key={idx}
                        href={docItem.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#0A3D8F] text-xs font-semibold hover:underline"
                      >
                        {docItem.name}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Alasan Penolakan (wajib jika ditolak)</label>
                  <input
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Isi alasan apabila pendaftaran ditolak..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Catatan Internal Panitia</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Catatan verifikasi..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(detailReg, 'verified')}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    Tandai Terverifikasi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(detailReg, 'accepted')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Terima Pendaftar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(detailReg, 'rejected')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                  >
                    <XCircle className="w-4 h-4" />
                    Tolak Pendaftar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data Pendaftar"
        description={`Hapus pendaftaran atas nama "${deleteTarget?.studentName || ''}" (${deleteTarget?.registrationNumber || ''})?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      {/* Print Full PPDB List Modal */}
      <PrintPreviewModal
        open={printListOpen}
        onClose={() => setPrintListOpen(false)}
        documentTitle="Laporan Pendaftar Penerimaan Peserta Didik Baru (PPDB)"
        documentSubtitle={`Tahun Ajaran ${settings.academicYear} · Total Data: ${filtered.length} Pendaftar`}
        signatureRole="Ketua Panitia PPDB / Kepala Madrasah"
        defaultLandscape
        onDownloadPdf={() =>
          exportPpdbToPdf(filtered, settings.academicYear, {
            siteName: settings.siteName,
            foundationName: settings.foundationName,
            address: settings.address,
            phone: settings.phone,
            email: settings.email,
            principalName: profile.principalName,
          })
        }
      >
        <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
            <span className="text-slate-500">Total Pendaftar</span>
            <p className="font-extrabold text-slate-900 text-sm tabular-nums">{filtered.length}</p>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
            <span className="text-slate-500">Diterima</span>
            <p className="font-extrabold text-emerald-700 text-sm tabular-nums">
              {filtered.filter((r) => r.status === 'accepted').length}
            </p>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
            <span className="text-slate-500">Terverifikasi</span>
            <p className="font-extrabold text-blue-700 text-sm tabular-nums">
              {filtered.filter((r) => r.status === 'verified').length}
            </p>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
            <span className="text-slate-500">Menunggu</span>
            <p className="font-extrabold text-amber-700 text-sm tabular-nums">
              {filtered.filter((r) => r.status === 'pending').length}
            </p>
          </div>
        </div>

        <table className="print-table text-left text-xs">
          <thead>
            <tr>
              <th className="print-col-center print-col-nowrap w-12">No</th>
              <th>No. Pendaftaran</th>
              <th>Nama Calon Siswa</th>
              <th className="print-col-center print-col-nowrap w-12">JK</th>
              <th>TTL</th>
              <th>Orang Tua / HP</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="print-col-center py-6 text-slate-500">
                  Belum ada data pendaftar PPDB.
                </td>
              </tr>
            ) : (
              filtered.map((r, idx) => (
                <tr key={r.id}>
                  <td className="print-col-center tabular-nums">{idx + 1}</td>
                  <td className="font-mono font-bold">{r.registrationNumber}</td>
                  <td className="font-semibold">{r.studentName}</td>
                  <td className="print-col-center">{r.gender}</td>
                  <td>{r.birthPlace}, {r.birthDate}</td>
                  <td>
                    <div>{r.parentName}</div>
                    <div className="text-[10px] text-slate-500 tabular-nums">{r.parentPhone}</div>
                  </td>
                  <td className="font-semibold">{STATUS_MAP[r.status].label}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </PrintPreviewModal>

      {/* Print Individual PPDB Applicant Slip Modal */}
      {printSlipReg && (
        <PrintPreviewModal
          open={Boolean(printSlipReg)}
          onClose={() => setPrintSlipReg(null)}
          documentTitle="Bukti Pendaftaran Peserta Didik Baru (PPDB)"
          documentSubtitle={`Tahun Ajaran ${printSlipReg.academicYear}`}
          signatureRole="Panitia PPDB / Kepala Madrasah"
          onDownloadPdf={() =>
            exportPpdbReceiptToPdf(
              {
                registrationNumber: printSlipReg.registrationNumber,
                academicYear: printSlipReg.academicYear,
                studentName: printSlipReg.studentName,
                nik: printSlipReg.nik,
                gender: printSlipReg.gender,
                birthPlace: printSlipReg.birthPlace,
                birthDate: printSlipReg.birthDate,
                previousSchool: printSlipReg.previousSchool,
                parentName: printSlipReg.parentName,
                parentPhone: printSlipReg.parentPhone,
                address: printSlipReg.address,
                statusLabel: STATUS_MAP[printSlipReg.status].label,
                rejectionReason: printSlipReg.rejectionReason,
                printedAtLabel: formatIndonesianFullDayDate(),
              },
              {
                siteName: settings.siteName,
                foundationName: settings.foundationName,
                address: settings.address,
                phone: settings.phone,
                email: settings.email,
                principalName: profile.principalName,
              },
            )
          }
        >
          <div className="mb-5 p-4 rounded-xl border border-blue-300 bg-blue-50/70 text-center print-avoid-break">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Nomor Pendaftaran Resmi</p>
            <p className="text-2xl font-extrabold font-mono text-[#0A3D8F] tracking-widest mt-1">
              {printSlipReg.registrationNumber}
            </p>
          </div>

          <table className="print-table text-xs sm:text-sm">
            <tbody>
              <tr>
                <td className="bg-slate-50 font-bold w-48">Nama Calon Siswa</td>
                <td className="font-semibold">{printSlipReg.studentName}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold">NIK Calon Siswa</td>
                <td className="font-mono tabular-nums">{printSlipReg.nik}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold">Jenis Kelamin</td>
                <td>
                  {printSlipReg.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                </td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold">Tempat, Tanggal Lahir</td>
                <td>
                  {printSlipReg.birthPlace}, {printSlipReg.birthDate}
                </td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold">Asal TK / RA / PAUD</td>
                <td>{printSlipReg.previousSchool || '-'}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold">Nama Orang Tua / Wali</td>
                <td>{printSlipReg.parentName}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold">No. HP / WhatsApp</td>
                <td className="tabular-nums">{printSlipReg.parentPhone}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold">Alamat Lengkap</td>
                <td>{printSlipReg.address}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold">Status Verifikasi</td>
                <td className="font-bold">{STATUS_MAP[printSlipReg.status].label}</td>
              </tr>
            </tbody>
          </table>
        </PrintPreviewModal>
      )}
    </div>
  );
}
