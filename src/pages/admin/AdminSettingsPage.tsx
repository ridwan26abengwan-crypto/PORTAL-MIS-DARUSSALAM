import React, { useEffect, useState } from 'react';
import { Globe, GraduationCap, Plus, Save, Shield, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../firebase/authContext';
import { usePortalData } from '../../hooks/usePortalData';
import { useToast } from '../../components/ToastContext';
import { DEFAULT_WEBSITE_SETTINGS } from '../../data/defaults';
import {
  listUsers,
  saveWebsiteSettings,
  updateUserRole,
  uploadMediaFile,
} from '../../services/firestoreService';
import { validateSafeExternalUrl, validateUploadFile } from '../../utils/portalLogic';
import type { HeroSlide, UserProfile, UserRole, WebsiteSettings } from '../../types/models';

export function AdminSettingsPage() {
  const { userProfile } = useAuth();
  const { settings, refreshPortalData } = usePortalData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'website' | 'ppdb' | 'users'>('website');
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  const isSuperAdmin = userProfile?.role === 'super_admin';

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      setUsers(await listUsers());
    } catch {
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (tab === 'users') {
      loadUsers();
    }
  }, [tab]);

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'faviconUrl' | 'bannerUrl',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file, ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.ico'], 4 * 1024 * 1024);
    if (!check.valid) {
      showToast(check.error || 'Format gambar tidak didukung.', 'error');
      return;
    }
    setUploadingField(field);
    try {
      const uploaded = await uploadMediaFile(file, 'admin');
      setForm((prev) => ({ ...prev, [field]: uploaded.url }));
      showToast('Berkas gambar berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah gambar.', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSlideUpload = async (e: React.ChangeEvent<HTMLInputElement>, idx: number) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file, ['.jpg', '.jpeg', '.png', '.webp'], 5 * 1024 * 1024);
    if (!check.valid) {
      showToast(check.error || 'Format gambar tidak didukung.', 'error');
      return;
    }
    setUploadingField(`slide-${idx}`);
    try {
      const uploaded = await uploadMediaFile(file, 'admin');
      const slides = [...(form.heroSlides || [])];
      slides[idx] = { ...slides[idx], imageUrl: uploaded.url };
      setForm((prev) => ({ ...prev, heroSlides: slides }));
      showToast('Gambar slide berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah gambar slide.', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const urls = [
      form.socialMedia?.youtube || '',
      form.socialMedia?.facebook || '',
      form.socialMedia?.instagram || '',
      form.socialMedia?.whatsapp || '',
    ];
    if (urls.some((u) => !validateSafeExternalUrl(u))) {
      showToast('URL media sosial harus diawali https:// atau http://.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveWebsiteSettings(form);
      await refreshPortalData();
      showToast('Pengaturan website & PPDB berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan website.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (target: UserProfile, role: UserRole, status: 'active' | 'inactive') => {
    if (!isSuperAdmin) {
      showToast('Hanya Super Administrator yang dapat mengubah peran pengguna.', 'error');
      return;
    }
    setUpdatingUid(target.uid);
    try {
      await updateUserRole(target, role, status);
      await loadUsers();
      showToast(`Hak akses ${target.displayName} diperbarui.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui hak akses.', 'error');
    } finally {
      setUpdatingUid(null);
    }
  };

  const slides: HeroSlide[] = form.heroSlides || DEFAULT_WEBSITE_SETTINGS.heroSlides || [];
  const requirements = form.ppdbRequirements || [];
  const flows = form.ppdbFlow || [];

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Pengaturan Website, PPDB & Akses Admin</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Atur identitas resmi madrasah, logo, banner slider, periode PPDB aktif, serta peran administrator.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('website')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'website' ? 'bg-[#0A3D8F] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Globe className="w-4 h-4" />
            Identitas & Media
          </button>
          <button
            type="button"
            onClick={() => setTab('ppdb')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'ppdb' ? 'bg-[#0A3D8F] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Periode PPDB
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'users' ? 'bg-[#0A3D8F] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Shield className="w-4 h-4" />
            Pengguna & RBAC
          </button>
        </div>
      </div>

      {tab === 'website' && (
        <form onSubmit={handleSave} className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Singkat Website</label>
              <input
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Yayasan</label>
              <input
                value={form.foundationName}
                onChange={(e) => setForm({ ...form, foundationName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap Madrasah</label>
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Slogan Madrasah</label>
              <input
                value={form.slogan}
                onChange={(e) => setForm({ ...form, slogan: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Resmi</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nomor Telepon / WhatsApp</label>
              <input
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Resmi</label>
              <input
                type="email"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tagline Footer</label>
              <input
                value={form.footerTagline || ''}
                onChange={(e) => setForm({ ...form, footerTagline: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teks Hak Cipta</label>
              <input
                value={form.copyrightText || ''}
                onChange={(e) => setForm({ ...form, copyrightText: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          {/* Logo, Favicon, Banner & Media Sosial */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <h3 className="text-sm font-extrabold text-[#0A3D8F]">Logo, Banner & Tautan Media Sosial</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {([
                { key: 'logoUrl', label: 'Logo Madrasah' },
                { key: 'faviconUrl', label: 'Favicon Website' },
                { key: 'bannerUrl', label: 'Banner Utama' },
              ] as const).map((media) => (
                <div key={media.key} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <p className="text-xs font-bold text-slate-700">{media.label}</p>
                  {form[media.key] && (
                    <img
                      src={form[media.key]}
                      alt={media.label}
                      className="w-full h-24 object-contain bg-white rounded-lg border border-slate-200 p-1"
                    />
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A3D8F] text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingField === media.key ? 'Mengunggah...' : 'Ganti Berkas'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, media.key)}
                      className="hidden"
                    />
                  </label>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL YouTube</label>
                <input
                  value={form.socialMedia?.youtube || ''}
                  onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, youtube: e.target.value } })}
                  placeholder="https://youtube.com/@..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL Facebook</label>
                <input
                  value={form.socialMedia?.facebook || ''}
                  onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, facebook: e.target.value } })}
                  placeholder="https://facebook.com/..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL Instagram</label>
                <input
                  value={form.socialMedia?.instagram || ''}
                  onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, instagram: e.target.value } })}
                  placeholder="https://instagram.com/..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL WhatsApp Resmi</label>
                <input
                  value={form.socialMedia?.whatsapp || ''}
                  onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, whatsapp: e.target.value } })}
                  placeholder="https://wa.me/62..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Hero Slides */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0A3D8F]">Slider Hero Beranda (Maksimal 5 Slide)</h3>
              <button
                type="button"
                disabled={slides.length >= 5}
                onClick={() =>
                  setForm({
                    ...form,
                    heroSlides: [...slides, { title: 'MIS DARUSSALAM WANASARI', subtitle: form.slogan, imageUrl: form.bannerUrl || '' }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0A3D8F] disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
                Tambah Slide
              </button>
            </div>
            <div className="space-y-3">
              {slides.map((slide, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-4">
                    <input
                      value={slide.title}
                      onChange={(e) => {
                        const next = [...slides];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm({ ...form, heroSlides: next });
                      }}
                      placeholder="Judul Slide"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <input
                      value={slide.subtitle}
                      onChange={(e) => {
                        const next = [...slides];
                        next[idx] = { ...next[idx], subtitle: e.target.value };
                        setForm({ ...form, heroSlides: next });
                      }}
                      placeholder="Subjudul"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div className="md:col-span-3 flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingField === `slide-${idx}` ? 'Proses...' : 'Foto'}
                      <input type="file" accept="image/*" onChange={(e) => handleSlideUpload(e, idx)} className="hidden" />
                    </label>
                    {slide.imageUrl && (
                      <img src={slide.imageUrl} alt={slide.title} className="w-12 h-8 object-cover rounded border border-slate-200" />
                    )}
                  </div>
                  <div className="md:col-span-1 text-right">
                    <button
                      type="button"
                      disabled={slides.length <= 1}
                      onClick={() => setForm({ ...form, heroSlides: slides.filter((_, i) => i !== idx) })}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0C6B37] hover:bg-[#09532A] disabled:opacity-60 text-white text-sm font-bold shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan Website'}
            </button>
          </div>
        </form>
      )}

      {tab === 'ppdb' && (
        <form onSubmit={handleSave} className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tahun Ajaran Aktif PPDB</label>
                <input
                  required
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  placeholder="2026/2027"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kuota Penerimaan Siswa Baru</label>
                <input
                  type="number"
                  min={0}
                  value={form.ppdbQuota}
                  onChange={(e) => setForm({ ...form, ppdbQuota: Number(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.ppdbOpen}
                    onChange={(e) => setForm({ ...form, ppdbOpen: e.target.checked })}
                  />
                  Pendaftaran PPDB Online Dibuka
                </label>
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">Jadwal Pelaksanaan PPDB</label>
                <input
                  value={form.ppdbSchedule || ''}
                  onChange={(e) => setForm({ ...form, ppdbSchedule: e.target.value })}
                  placeholder="Gelombang I: Januari – Maret | Gelombang II: April – Juni"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-[#0A3D8F] uppercase">Persyaratan Pendaftaran</h4>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, ppdbRequirements: [...requirements, ''] })}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0A3D8F]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Syarat
                  </button>
                </div>
                {requirements.map((req, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      value={req}
                      onChange={(e) => {
                        const next = [...requirements];
                        next[idx] = e.target.value;
                        setForm({ ...form, ppdbRequirements: next });
                      }}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, ppdbRequirements: requirements.filter((_, i) => i !== idx) })}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-[#0C6B37] uppercase">Alur Pendaftaran</h4>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, ppdbFlow: [...flows, ''] })}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0C6B37]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Tahap
                  </button>
                </div>
                {flows.map((step, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      value={step}
                      onChange={(e) => {
                        const next = [...flows];
                        next[idx] = e.target.value;
                        setForm({ ...form, ppdbFlow: next });
                      }}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, ppdbFlow: flows.filter((_, i) => i !== idx) })}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0C6B37] hover:bg-[#09532A] disabled:opacity-60 text-white text-sm font-bold shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan PPDB'}
            </button>
          </div>
        </form>
      )}

      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#0A3D8F]">Manajemen Pengguna & Hak Akses (RBAC)</h3>
              <p className="text-xs text-slate-500">
                Pengguna yang login menggunakan akun Google dapat diberikan hak akses Admin atau Super Admin.
              </p>
            </div>
            {!isSuperAdmin && (
              <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                Mode Baca: Hanya Super Admin yang dapat mengubah peran
              </span>
            )}
          </div>

          {loadingUsers ? (
            <p className="py-8 text-center text-sm text-slate-500">Memuat daftar pengguna...</p>
          ) : users.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Belum ada pengguna terdaftar.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="px-4 py-3">Pengguna</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Peran</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td className="px-4 py-3 font-bold text-slate-900">{u.displayName}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{u.email}</td>
                      <td className="px-4 py-3">
                        <select
                          disabled={!isSuperAdmin || updatingUid === u.uid}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u, e.target.value as UserRole, u.status)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-white disabled:opacity-60"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="admin">Admin</option>
                          <option value="operator">Operator (Non-Admin)</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={!isSuperAdmin || updatingUid === u.uid}
                          value={u.status}
                          onChange={(e) => handleRoleChange(u, u.role, e.target.value as 'active' | 'inactive')}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-white disabled:opacity-60"
                        >
                          <option value="active">Aktif</option>
                          <option value="inactive">Nonaktif</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
