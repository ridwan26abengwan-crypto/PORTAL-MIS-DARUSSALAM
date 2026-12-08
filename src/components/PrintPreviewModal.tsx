import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileDown, Printer, X } from 'lucide-react';
import { usePortalData } from '../hooks/usePortalData';
import { useToast } from './ToastContext';
import { ImageWithFallback } from './ImageWithFallback';
import { ASSETS } from '../data/defaults';
import { formatIndonesianFullDayDate } from '../utils/portalLogic';

interface PrintPreviewModalProps {
  open: boolean;
  onClose: () => void;
  documentTitle: string;
  documentSubtitle?: string;
  onDownloadPdf?: () => void;
  landscapeHint?: boolean;
  defaultLandscape?: boolean;
  showSignature?: boolean;
  signatureRole?: string;
  children: React.ReactNode;
}

export function PrintPreviewModal({
  open,
  onClose,
  documentTitle,
  documentSubtitle,
  onDownloadPdf,
  landscapeHint = false,
  defaultLandscape,
  showSignature = true,
  signatureRole = 'Kepala Madrasah',
  children,
}: PrintPreviewModalProps) {
  const { settings, profile } = usePortalData();
  const { showToast } = useToast();
  const [isLandscape, setIsLandscape] = React.useState<boolean>(defaultLandscape ?? landscapeHint);

  useEffect(() => {
    setIsLandscape(defaultLandscape ?? landscapeHint);
  }, [defaultLandscape, landscapeHint, open]);

  useEffect(() => {
    if (!open) {
      document.body.classList.remove('printing-modal-only');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.classList.remove('printing-modal-only');
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleTriggerPrint = () => {
    document.body.classList.add('printing-modal-only');
    const cleanup = () => {
      document.body.classList.remove('printing-modal-only');
    };
    window.addEventListener('afterprint', cleanup, { once: true });

    try {
      window.print();
    } catch {
      cleanup();
      showToast('Gunakan tombol "Unduh PDF" apabila pratinjau browser dibatasi.', 'info');
    }

    setTimeout(cleanup, 1500);
  };

  const todayFull = formatIndonesianFullDayDate();
  const sheetWidthClass = isLandscape ? 'max-w-[1140px]' : 'max-w-[920px]';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau Cetak: ${documentTitle}`}
      className="fixed inset-0 z-[100] bg-slate-950/65 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 print-modal-backdrop"
    >
      {/* Interactive Action Bar (hidden during print) */}
      <div
        className={`${sheetWidthClass} mx-auto mb-3 bg-white rounded-2xl border border-slate-200 shadow-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 print-modal-chrome no-print`}
      >
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-extrabold text-[#0A3D8F] truncate">
            Pratinjau Dokumen Siap Cetak
          </h2>
          <p className="text-xs text-slate-500 truncate">{documentTitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setIsLandscape(false)}
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                !isLandscape ? 'bg-white text-[#0A3D8F] shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Potret
            </button>
            <button
              type="button"
              onClick={() => setIsLandscape(true)}
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                isLandscape ? 'bg-white text-[#0A3D8F] shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lanskap
            </button>
          </div>
          {onDownloadPdf && (
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Unduh PDF
            </button>
          )}
          <button
            type="button"
            onClick={handleTriggerPrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Cetak Sekarang
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau cetak"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
            Tutup
          </button>
        </div>
      </div>

      {/* Official A4 Sheet */}
      <div
        id="official-print-sheet"
        className={`${sheetWidthClass} mx-auto bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-6 sm:p-10 ${
          isLandscape ? 'print-sheet-landscape' : ''
        }`}
      >
        {/* Official Kop Surat Madrasah */}
        <header className="print-official-header flex items-center gap-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
            <ImageWithFallback
              src={settings.logoUrl || ASSETS.logo}
              fallbackSrc={ASSETS.logo}
              alt={`Logo ${settings.siteName}`}
              eager
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex-1 text-center leading-tight">
            <p className="text-[11px] sm:text-xs font-bold tracking-wider uppercase text-[#0C6B37]">
              {settings.foundationName || 'YPI-DTQ'}
            </p>
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight uppercase text-[#0A3D8F] mt-0.5">
              {settings.siteName || 'MIS DARUSSALAM WANASARI'}
            </h1>
            <p className="text-xs font-semibold text-slate-800">{settings.fullName}</p>
            <p className="text-[11px] text-slate-600 mt-1">{settings.address}</p>
            {(settings.phone || settings.email) && (
              <p className="text-[11px] text-slate-600">
                {[settings.phone ? `Telp. ${settings.phone}` : '', settings.email ? `Email: ${settings.email}` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
          <div className="hidden sm:block w-16 shrink-0" aria-hidden="true" />
        </header>

        {/* Document Heading */}
        <div className="print-official-meta-bar">
          <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-slate-900">
            {documentTitle}
          </h2>
          {documentSubtitle && (
            <p className="text-xs text-slate-600 mt-1">{documentSubtitle}</p>
          )}
        </div>

        {/* Body Content */}
        <div className="text-sm text-slate-800">{children}</div>

        {/* Official Signature Block & Document Footer */}
        {showSignature && (
          <footer className="print-official-footer flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 text-xs text-slate-700">
            <div className="space-y-0.5">
              <p className="font-semibold text-slate-700">Dokumen Resmi {settings.siteName}</p>
              <p className="text-slate-500">Dicetak melalui Portal Resmi Madrasah</p>
              <p className="text-slate-500 tabular-nums">{todayFull}</p>
            </div>
            <div className="print-signature-block text-left sm:min-w-[230px]">
              <p>Subang, {todayFull}</p>
              <p className="font-semibold text-slate-800 mt-0.5">{signatureRole},</p>
              <div className="h-14" />
              <p className="font-bold text-slate-900 underline underline-offset-4">
                {profile.principalName || 'Kepala MIS Darussalam Wanasari'}
              </p>
              {profile.nsm && <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">NSM: {profile.nsm}</p>}
            </div>
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
