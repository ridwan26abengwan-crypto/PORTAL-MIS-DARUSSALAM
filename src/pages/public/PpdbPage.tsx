import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  FileUp,
  GraduationCap,
  Info,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { usePortalData } from '../../hooks/usePortalData';
import { useRouter } from '../../hooks/useRouter';
import { useToast } from '../../components/ToastContext';
import { Breadcrumb } from '../../components/Breadcrumb';
import { PrintPreviewModal } from '../../components/PrintPreviewModal';
import {
  lookupPpdbStatus,
  submitPpdbRegistration,
  uploadMediaFile,
} from '../../services/firestoreService';
import { exportPpdbReceiptToPdf } from '../../services/exportService';
import type { PpdbDocumentAttachment, PpdbStatusLookup } from '../../types/models';
import { formatIndonesianFullDayDate, validateUploadFile } from '../../utils/portalLogic';

type PpdbTab = 'info' | 'daftar' | 'status';

interface SubmittedReceiptState {
  registrationNumber: string;
  academicYear: string;
  studentName: string;
  nik: string;
  gender: 'L' | 'P';
  birthPlace: string;
  birthDate: string;
  previousSchool: string;
  parentName: string;
  parentPhone: string;
  address: string;
  statusLabel: string;
  printedAtLabel: string;
}

export function PpdbPage() {
  const { search } = useRouter();
  const { settings, profile } = usePortalData();
  const { showToast } = useToast();

  const initialTab = (new URLSearchParams(search).get('tab') as PpdbTab) || 'info';
  const [tab, setTab] = useState<PpdbTab>(['info', 'daftar', 'status'].includes(initialTab) ? initialTab : 'info');

  useEffect(() => {
    const t = new URLSearchParams(search).get('tab') as PpdbTab | null;
    if (t && ['info', 'daftar', 'status'].includes(t)) setTab(t);
  }, [search]);

  // Form states
  const [studentName, setStudentName] = useState('');
  const [nik, setNik] = useState('');
  const [gender, setGender] = useState<'L' | 'P'>('L');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [address, setAddress] = useState('');
  const [attachments, setAttachments] = useState<PpdbDocumentAttachment[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRegNumber, setSubmittedRegNumber] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<SubmittedReceiptState | null>(null);
  const [printPreviewMode, setPrintPreviewMode] = useState<'receipt' | 'status' | null>(null);

  // Status check states
  const [checkCode, setCheckCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [statusResult, setStatusResult] = useState<PpdbStatusLookup | null>(null);
  const [statusNotFound, setStatusNotFound] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file, ['.jpg', '.jpeg', '.png', '.webp', '.pdf']);
    if (!check.valid) {
      showToast(check.error || 'Berkas tidak valid.', 'error');
      return;
    }
    if (attachments.length >= 6) {
      showToast('Maksimal 6 berkas persyaratan.', 'error');
      return;
    }

    setUploadingDoc(true);
    try {
      const uploaded = await uploadMediaFile(file, 'ppdb');
      setAttachments((prev) => [...prev, { name: uploaded.fileName, url: uploaded.url }]);
      showToast(`Berkas "${uploaded.fileName}" berhasil diunggah.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah berkas.', 'error');
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings.ppdbOpen) {
      showToast('Pendaftaran PPDB saat ini sedang ditutup.', 'error');
      return;
    }
    if (studentName.trim().length < 2 || nik.trim().length < 8 || parentPhone.trim().length < 6) {
      showToast('Mohon lengkapi nama calon siswa, NIK (minimal 8 digit), dan nomor HP orang tua.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const regNum = await submitPpdbRegistration({
        academicYear: settings.academicYear,
        studentName: studentName.trim(),
        nik: nik.trim(),
        gender,
        birthPlace: birthPlace.trim(),
        birthDate,
        previousSchool: previousSchool.trim(),
        parentName: parentName.trim(),
        parentPhone: parentPhone.trim(),
        parentEmail: parentEmail.trim(),
        address: address.trim(),
        documents: attachments,
      });
      setSubmittedRegNumber(regNum);
      setSubmittedReceipt({
        registrationNumber: regNum,
        academicYear: settings.academicYear,
        studentName: studentName.trim(),
        nik: nik.trim(),
        gender,
        birthPlace: birthPlace.trim(),
        birthDate,
        previousSchool: previousSchool.trim(),
        parentName: parentName.trim(),
        parentPhone: parentPhone.trim(),
        address: address.trim(),
        statusLabel: 'Menunggu Verifikasi Berkas',
        printedAtLabel: formatIndonesianFullDayDate(),
      });
      setCheckCode(regNum);
      showToast(`Pendaftaran berhasil! Nomor Pendaftaran Anda: ${regNum}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim pendaftaran PPDB.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkCode.trim()) return;
    setChecking(true);
    setStatusNotFound(false);
    setStatusResult(null);
    try {
      const res = await lookupPpdbStatus(checkCode);
      if (res) setStatusResult(res);
      else setStatusNotFound(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memeriksa status pendaftaran.', 'error');
    } finally {
      setChecking(false);
    }
  };

  const statusBadgeText: Record<PpdbStatusLookup['status'], { label: string; style: string }> = {
    pending: { label: 'Menunggu Verifikasi Berkas', style: 'text-amber-700 bg-amber-50 border-amber-200' },
    verified: { label: 'Berkas Terverifikasi', style: 'text-blue-700 bg-blue-50 border-blue-200' },
    accepted: { label: 'Diterima sebagai Peserta Didik Baru', style: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    rejected: { label: 'Belum Dapat Diterima', style: 'text-red-700 bg-red-50 border-red-200' },
  };

  const institutionPdfMeta = {
    siteName: settings.siteName,
    foundationName: settings.foundationName,
    address: settings.address,
    phone: settings.phone,
    email: settings.email,
    principalName: profile.principalName,
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumb items={[{ label: `PPDB ${settings.academicYear}` }]} />

      <div className="bg-gradient-to-r from-[#0A3D8F] to-[#0C6B37] rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-bold text-amber-300">
            Tahun Ajaran {settings.academicYear} · Kuota {settings.ppdbQuota} Peserta Didik
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Penerimaan Peserta Didik Baru (PPDB)
          </h1>
          <p className="text-sm text-blue-100 mt-1.5 max-w-2xl">
            {settings.ppdbSchedule || 'Pendaftaran peserta didik baru MIS Darussalam Wanasari.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/15 backdrop-blur self-start">
          {[
            { key: 'info', label: 'Informasi & Syarat', icon: <Info className="w-4 h-4" /> },
            { key: 'daftar', label: 'Formulir Online', icon: <GraduationCap className="w-4 h-4" /> },
            { key: 'status', label: 'Cek Status', icon: <ClipboardCheck className="w-4 h-4" /> },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as PpdbTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                tab === item.key ? 'bg-white text-[#0A3D8F] shadow' : 'text-white hover:bg-white/10'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'info' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#0A3D8F]">Persyaratan Pendaftaran</h2>
            <ul className="space-y-3">
              {(settings.ppdbRequirements || []).map((req, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-[#0C6B37] shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#0A3D8F]">Alur Pendaftaran Online</h2>
            <ol className="space-y-3">
              {(settings.ppdbFlow || []).map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                  <span className="w-6 h-6 rounded-full bg-[#0A3D8F] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <div className="pt-4">
              <button
                type="button"
                onClick={() => setTab('daftar')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0A3D8F] text-white text-sm font-bold hover:bg-[#083072] transition-colors"
              >
                <GraduationCap className="w-5 h-5 text-amber-300" />
                Lanjut ke Formulir Pendaftaran
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'daftar' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          {!settings.ppdbOpen ? (
            <div className="text-center py-10">
              <h2 className="text-lg font-bold text-slate-800">Pendaftaran PPDB Ditutup</h2>
              <p className="text-sm text-slate-500 mt-1">
                Periode pendaftaran Tahun Ajaran {settings.academicYear} sedang tidak menerima pendaftar baru.
              </p>
            </div>
          ) : submittedRegNumber ? (
            <div className="max-w-xl mx-auto text-center space-y-4 py-6">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="text-2xl font-extrabold text-[#0A3D8F]">Pendaftaran Berhasil Dikirim!</h2>
              <p className="text-sm text-slate-600">
                Simpan Nomor Pendaftaran di bawah ini untuk memantau verifikasi dan hasil seleksi PPDB:
              </p>
              <div className="p-5 rounded-2xl bg-blue-50 border border-blue-200">
                <p className="text-xs font-semibold text-slate-600">Nomor Pendaftaran Resmi</p>
                <p className="text-2xl sm:text-3xl font-extrabold font-mono text-[#0A3D8F] mt-1 tracking-wider">
                  {submittedRegNumber}
                </p>
              </div>
              {submittedReceipt && (
                <div className="text-left p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-500">Nama Calon Siswa:</span>{' '}
                    <strong className="text-slate-900">{submittedReceipt.studentName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Orang Tua / Wali:</span>{' '}
                    <strong className="text-slate-900">{submittedReceipt.parentName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Tahun Ajaran:</span>{' '}
                    <strong className="text-slate-900">{submittedReceipt.academicYear}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Status:</span>{' '}
                    <strong className="text-amber-700">{submittedReceipt.statusLabel}</strong>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 no-print">
                <button
                  type="button"
                  onClick={() => setPrintPreviewMode('receipt')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 whitespace-nowrap"
                >
                  <Printer className="w-4 h-4 text-[#0A3D8F]" />
                  Cetak Bukti
                </button>
                {submittedReceipt && (
                  <button
                    type="button"
                    onClick={() => exportPpdbReceiptToPdf(submittedReceipt, institutionPdfMeta)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap"
                  >
                    <FileDown className="w-4 h-4" />
                    Unduh PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRegNumber(null);
                    setTab('status');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A3D8F] text-white text-sm font-bold hover:bg-[#083072] whitespace-nowrap"
                >
                  Cek Status Pendaftaran
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-[#0A3D8F]">
                  Formulir Pendaftaran PPDB ({settings.academicYear})
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Isi data calon peserta didik dengan benar sesuai Akta Kelahiran dan Kartu Keluarga.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-name">
                    Nama Lengkap Calon Siswa *
                  </label>
                  <input
                    id="ppdb-name"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Contoh: Ahmad Fauzan"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-nik">
                    NIK Calon Siswa *
                  </label>
                  <input
                    id="ppdb-nik"
                    required
                    minLength={8}
                    maxLength={20}
                    value={nik}
                    onChange={(e) => setNik(e.target.value)}
                    placeholder="16 digit NIK sesuai KK"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-gender">
                    Jenis Kelamin *
                  </label>
                  <select
                    id="ppdb-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'L' | 'P')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-prev">
                    Asal TK / RA / PAUD (Opsional)
                  </label>
                  <input
                    id="ppdb-prev"
                    value={previousSchool}
                    onChange={(e) => setPreviousSchool(e.target.value)}
                    placeholder="Nama TK/RA sebelumnya"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-bplace">
                    Tempat Lahir *
                  </label>
                  <input
                    id="ppdb-bplace"
                    required
                    value={birthPlace}
                    onChange={(e) => setBirthPlace(e.target.value)}
                    placeholder="Contoh: Subang"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-bdate">
                    Tanggal Lahir *
                  </label>
                  <input
                    id="ppdb-bdate"
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-parent">
                    Nama Orang Tua / Wali *
                  </label>
                  <input
                    id="ppdb-parent"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Nama ayah/ibu/wali"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-phone">
                    Nomor HP / WhatsApp Aktif *
                  </label>
                  <input
                    id="ppdb-phone"
                    required
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-email">
                    Email Orang Tua (Opsional)
                  </label>
                  <input
                    id="ppdb-email"
                    type="email"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="email@contoh.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="ppdb-addr">
                    Alamat Lengkap *
                  </label>
                  <input
                    id="ppdb-addr"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Dusun, RT/RW, Desa, Kecamatan"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
                  />
                </div>
              </div>

              {/* Upload Berkas */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Unggah Dokumen Persyaratan (Opsional / Susulan)</h3>
                    <p className="text-xs text-slate-500">Akta Kelahiran, KK, atau Pas Foto (JPG, PNG, PDF maksimal 5 MB)</p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-[#0A3D8F] hover:bg-blue-50 cursor-pointer shrink-0">
                    <FileUp className="w-4 h-4" />
                    <span>{uploadingDoc ? 'Mengunggah...' : 'Pilih Berkas'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      disabled={uploadingDoc}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {attachments.length > 0 && (
                  <div className="space-y-2">
                    {attachments.map((att, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200 text-xs">
                        <span className="font-semibold text-slate-800 truncate">{att.name}</span>
                        <button
                          type="button"
                          onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Hapus lampiran ${att.name}`}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors"
                >
                  {submitting ? 'Mengirim Pendaftaran...' : 'Kirim Formulir Pendaftaran'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {tab === 'status' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-2xl mx-auto">
          <h2 className="text-xl font-extrabold text-[#0A3D8F]">Cek Status & Hasil Seleksi PPDB</h2>
          <p className="text-sm text-slate-600 mt-1">
            Masukkan Nomor Pendaftaran Anda (contoh: PPDB-2026-XXXXX) untuk melihat status terbaru.
          </p>

          <form onSubmit={handleStatusSearch} className="mt-5 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={checkCode}
                onChange={(e) => setCheckCode(e.target.value.toUpperCase())}
                placeholder="Masukkan Nomor Pendaftaran..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#0A3D8F]/30"
              />
            </div>
            <button
              type="submit"
              disabled={checking}
              className="px-5 py-2.5 rounded-xl bg-[#0A3D8F] text-white text-sm font-bold hover:bg-[#083072] disabled:opacity-60"
            >
              {checking ? 'Memeriksa...' : 'Periksa Status'}
            </button>
          </form>

          {statusResult && (
            <div className="mt-6 p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-[#0A3D8F]">{statusResult.registrationNumber}</span>
                <span className="text-xs text-slate-500">Tahun Ajaran {statusResult.academicYear}</span>
              </div>
              <div>
                <p className="text-xs text-slate-500">Inisial Calon Peserta Didik</p>
                <p className="text-base font-bold text-slate-900">{statusResult.maskedName}</p>
              </div>
              <div className={`p-3.5 rounded-xl border text-sm font-bold ${statusBadgeText[statusResult.status].style}`}>
                {statusBadgeText[statusResult.status].label}
              </div>
              {statusResult.rejectionReason && (
                <p className="text-xs text-red-700">Catatan Panitia: {statusResult.rejectionReason}</p>
              )}
              <div className="pt-2 flex flex-wrap items-center gap-2.5 no-print">
                <button
                  type="button"
                  onClick={() => setPrintPreviewMode('status')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold whitespace-nowrap"
                >
                  <Printer className="w-4 h-4 text-[#0A3D8F]" />
                  Cetak Bukti Status
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPpdbReceiptToPdf(
                      {
                        registrationNumber: statusResult.registrationNumber,
                        academicYear: statusResult.academicYear,
                        studentName: statusResult.maskedName,
                        statusLabel: statusBadgeText[statusResult.status].label,
                        rejectionReason: statusResult.rejectionReason,
                        printedAtLabel: formatIndonesianFullDayDate(),
                      },
                      institutionPdfMeta,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap"
                >
                  <FileDown className="w-4 h-4" />
                  Unduh PDF
                </button>
              </div>
            </div>
          )}

          {statusNotFound && (
            <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
              Nomor pendaftaran tidak ditemukan. Pastikan penulisan kode sesuai bukti pendaftaran.
            </div>
          )}
        </div>
      )}

      {/* Official Print Preview Modal for PPDB Receipt */}
      {printPreviewMode === 'receipt' && submittedReceipt && (
        <PrintPreviewModal
          open
          onClose={() => setPrintPreviewMode(null)}
          documentTitle="Bukti Pendaftaran Peserta Didik Baru (PPDB)"
          documentSubtitle={`Tahun Ajaran ${submittedReceipt.academicYear}`}
          signatureRole="Panitia PPDB / Kepala Madrasah"
          onDownloadPdf={() => exportPpdbReceiptToPdf(submittedReceipt, institutionPdfMeta)}
        >
          <div className="mb-5 p-4 rounded-xl border border-blue-300 bg-blue-50/70 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Nomor Pendaftaran Resmi</p>
            <p className="text-2xl font-extrabold font-mono text-[#0A3D8F] tracking-widest mt-1">
              {submittedReceipt.registrationNumber}
            </p>
          </div>
          <table className="w-full border-collapse border border-slate-300 text-xs sm:text-sm">
            <tbody>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold w-48">Nama Calon Siswa</td>
                <td className="border border-slate-300 px-3 py-2 font-semibold">{submittedReceipt.studentName}</td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">NIK Calon Siswa</td>
                <td className="border border-slate-300 px-3 py-2 font-mono tabular-nums">{submittedReceipt.nik}</td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Jenis Kelamin</td>
                <td className="border border-slate-300 px-3 py-2">
                  {submittedReceipt.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Tempat, Tanggal Lahir</td>
                <td className="border border-slate-300 px-3 py-2">
                  {submittedReceipt.birthPlace}, {submittedReceipt.birthDate}
                </td>
              </tr>
              {submittedReceipt.previousSchool && (
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Asal TK / RA / PAUD</td>
                  <td className="border border-slate-300 px-3 py-2">{submittedReceipt.previousSchool}</td>
                </tr>
              )}
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Nama Orang Tua / Wali</td>
                <td className="border border-slate-300 px-3 py-2">{submittedReceipt.parentName}</td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Nomor HP / WhatsApp</td>
                <td className="border border-slate-300 px-3 py-2 tabular-nums">{submittedReceipt.parentPhone}</td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Alamat Lengkap</td>
                <td className="border border-slate-300 px-3 py-2">{submittedReceipt.address}</td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Status Pendaftaran</td>
                <td className="border border-slate-300 px-3 py-2 font-bold">{submittedReceipt.statusLabel}</td>
              </tr>
            </tbody>
          </table>
          <p className="text-xs text-slate-600 mt-4 leading-relaxed">
            Simpan bukti pendaftaran ini dan bawa saat melakukan verifikasi berkas fisik di sekretariat PPDB{' '}
            {settings.siteName}.
          </p>
        </PrintPreviewModal>
      )}

      {/* Official Print Preview Modal for Status Check */}
      {printPreviewMode === 'status' && statusResult && (
        <PrintPreviewModal
          open
          onClose={() => setPrintPreviewMode(null)}
          documentTitle="Surat Keterangan Status Seleksi PPDB"
          documentSubtitle={`Tahun Ajaran ${statusResult.academicYear}`}
          signatureRole="Panitia PPDB / Kepala Madrasah"
          onDownloadPdf={() =>
            exportPpdbReceiptToPdf(
              {
                registrationNumber: statusResult.registrationNumber,
                academicYear: statusResult.academicYear,
                studentName: statusResult.maskedName,
                statusLabel: statusBadgeText[statusResult.status].label,
                rejectionReason: statusResult.rejectionReason,
                printedAtLabel: formatIndonesianFullDayDate(),
              },
              institutionPdfMeta,
            )
          }
        >
          <div className="mb-5 p-4 rounded-xl border border-blue-300 bg-blue-50/70 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Nomor Pendaftaran Resmi</p>
            <p className="text-2xl font-extrabold font-mono text-[#0A3D8F] tracking-widest mt-1">
              {statusResult.registrationNumber}
            </p>
          </div>
          <table className="w-full border-collapse border border-slate-300 text-xs sm:text-sm">
            <tbody>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold w-48">Inisial Calon Siswa</td>
                <td className="border border-slate-300 px-3 py-2 font-semibold">{statusResult.maskedName}</td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Tahun Ajaran</td>
                <td className="border border-slate-300 px-3 py-2">{statusResult.academicYear}</td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Status Pendaftaran</td>
                <td className="border border-slate-300 px-3 py-2 font-bold">
                  {statusBadgeText[statusResult.status].label}
                </td>
              </tr>
              {statusResult.rejectionReason && (
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold">Catatan Panitia</td>
                  <td className="border border-slate-300 px-3 py-2">{statusResult.rejectionReason}</td>
                </tr>
              )}
            </tbody>
          </table>
        </PrintPreviewModal>
      )}
    </div>
  );
}
