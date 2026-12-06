import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import { usePortalData } from '../../hooks/usePortalData';
import { useToast } from '../../components/ToastContext';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { saveSchoolProfile, uploadMediaFile } from '../../services/firestoreService';
import type { FacilityItem, OrganizationMember, SchoolProfile } from '../../types/models';
import { validateUploadFile } from '../../utils/portalLogic';
import { ASSETS } from '../../data/defaults';

export function AdminProfilePage() {
  const { profile, refreshPortalData } = usePortalData();
  const { showToast } = useToast();

  const [form, setForm] = useState<SchoolProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file, ['.jpg', '.jpeg', '.png', '.webp']);
    if (!check.valid) {
      showToast(check.error || 'Format foto tidak didukung.', 'error');
      return;
    }
    setUploadingPhoto(true);
    try {
      const res = await uploadMediaFile(file, 'admin');
      setForm((prev) => ({ ...prev, principalPhotoUrl: res.url }));
      showToast('Foto kepala madrasah berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah foto.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSchoolProfile(form);
      await refreshPortalData();
      showToast('Profil madrasah berhasil disimpan dan diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan profil madrasah.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateList = (field: 'mission' | 'goals', idx: number, value: string) => {
    setForm((prev) => {
      const next = [...(prev[field] || [])];
      next[idx] = value;
      return { ...prev, [field]: next };
    });
  };

  const updateOrg = (idx: number, key: keyof OrganizationMember, val: string) => {
    setForm((prev) => {
      const next = [...(prev.organizationStructure || [])];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, organizationStructure: next };
    });
  };

  const updateFacility = (idx: number, key: keyof FacilityItem, val: string) => {
    setForm((prev) => {
      const next = [...(prev.facilities || [])];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, facilities: next };
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Identitas Legalitas */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#0A3D8F]">Identitas & Legalitas Madrasah</h2>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A3D8F] hover:bg-[#083072] disabled:opacity-60 text-white text-xs sm:text-sm font-bold"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">NPSN</label>
            <input
              value={form.npsn || ''}
              onChange={(e) => setForm((p) => ({ ...p, npsn: e.target.value }))}
              placeholder="Nomor NPSN"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">NSM</label>
            <input
              value={form.nsm || ''}
              onChange={(e) => setForm((p) => ({ ...p, nsm: e.target.value }))}
              placeholder="Nomor Statistik Madrasah"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Akreditasi</label>
            <input
              value={form.accreditation || ''}
              onChange={(e) => setForm((p) => ({ ...p, accreditation: e.target.value }))}
              placeholder="Contoh: A / B"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Sejarah & Visi Misi */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <h2 className="text-lg font-extrabold text-[#0A3D8F]">Sejarah, Visi, Misi & Tujuan</h2>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Sejarah Madrasah</label>
          <textarea
            rows={5}
            value={form.history}
            onChange={(e) => setForm((p) => ({ ...p, history: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Visi Madrasah</label>
          <textarea
            rows={2}
            value={form.vision}
            onChange={(e) => setForm((p) => ({ ...p, vision: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">Misi Madrasah</label>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, mission: [...(p.mission || []), ''] }))}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0A3D8F]"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Butir
            </button>
          </div>
          {(form.mission || []).map((m, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                value={m}
                onChange={(e) => updateList('mission', idx, e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, mission: p.mission.filter((_, i) => i !== idx) }))}
                aria-label="Hapus butir misi"
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">Tujuan Madrasah</label>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, goals: [...(p.goals || []), ''] }))}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0A3D8F]"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Butir
            </button>
          </div>
          {(form.goals || []).map((g, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                value={g}
                onChange={(e) => updateList('goals', idx, e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, goals: p.goals.filter((_, i) => i !== idx) }))}
                aria-label="Hapus butir tujuan"
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Kepala Madrasah & Sambutan */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[#0A3D8F]">Kepala Madrasah & Sambutan</h2>
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <div className="space-y-2 shrink-0">
            <div className="w-32 h-36 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
              <ImageWithFallback
                src={form.principalPhotoUrl || ASSETS.principalPortrait}
                alt={form.principalName}
                className="w-full h-full object-cover"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingPhoto ? 'Mengunggah...' : 'Ganti Foto'}</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <div className="flex-1 w-full space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Kepala Madrasah</label>
                <input
                  value={form.principalName}
                  onChange={(e) => setForm((p) => ({ ...p, principalName: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jabatan / Gelar</label>
                <input
                  value={form.principalTitle || ''}
                  onChange={(e) => setForm((p) => ({ ...p, principalTitle: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teks Sambutan</label>
              <textarea
                rows={4}
                value={form.principalGreeting}
                onChange={(e) => setForm((p) => ({ ...p, principalGreeting: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Struktur Organisasi & Fasilitas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#0A3D8F]">Struktur Organisasi</h2>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  organizationStructure: [...(p.organizationStructure || []), { role: '', name: '', nip: '' }],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0A3D8F]"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah
            </button>
          </div>
          {(form.organizationStructure || []).map((org, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex gap-2">
                <input
                  placeholder="Jabatan"
                  value={org.role}
                  onChange={(e) => updateOrg(idx, 'role', e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      organizationStructure: (p.organizationStructure || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-1.5 text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Nama Pejabat"
                  value={org.name}
                  onChange={(e) => updateOrg(idx, 'name', e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <input
                  placeholder="NIP / NUPTK (opsional)"
                  value={org.nip || ''}
                  onChange={(e) => updateOrg(idx, 'nip', e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#0A3D8F]">Fasilitas Madrasah</h2>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  facilities: [...(p.facilities || []), { name: '', count: '1 Unit', condition: 'Baik', description: '' }],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0A3D8F]"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah
            </button>
          </div>
          {(form.facilities || []).map((fac, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex gap-2">
                <input
                  placeholder="Nama Fasilitas"
                  value={fac.name}
                  onChange={(e) => updateFacility(idx, 'name', e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                />
                <input
                  placeholder="Jumlah"
                  value={fac.count}
                  onChange={(e) => updateFacility(idx, 'count', e.target.value)}
                  className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      facilities: (p.facilities || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-1.5 text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <input
                placeholder="Deskripsi singkat"
                value={fac.description}
                onChange={(e) => updateFacility(idx, 'description', e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
