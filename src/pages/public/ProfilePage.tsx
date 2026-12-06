import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  Network,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';
import { usePortalData } from '../../hooks/usePortalData';
import { useRouter } from '../../hooks/useRouter';
import { listTeachers } from '../../services/firestoreService';
import type { TeacherItem } from '../../types/models';
import { ASSETS } from '../../data/defaults';
import { Breadcrumb } from '../../components/Breadcrumb';
import { ImageWithFallback } from '../../components/ImageWithFallback';

type ProfileTab = 'sejarah' | 'visi-misi' | 'tujuan' | 'struktur' | 'kepala' | 'gtk' | 'fasilitas';

export function ProfilePage() {
  const { search, navigate } = useRouter();
  const { settings, profile } = usePortalData();
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loadingGtk, setLoadingGtk] = useState(true);

  const urlTab = (new URLSearchParams(search).get('tab') as ProfileTab) || 'sejarah';
  const validTabs: ProfileTab[] = ['sejarah', 'visi-misi', 'tujuan', 'struktur', 'kepala', 'gtk', 'fasilitas'];
  const activeTab: ProfileTab = validTabs.includes(urlTab) ? urlTab : 'sejarah';

  useEffect(() => {
    let active = true;
    listTeachers(true, 100)
      .then((res) => {
        if (active) {
          setTeachers(res);
          setLoadingGtk(false);
        }
      })
      .catch(() => {
        if (active) setLoadingGtk(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const tabs: { key: ProfileTab; label: string; icon: React.ReactNode }[] = [
    { key: 'sejarah', label: 'Sejarah Madrasah', icon: <BookOpen className="w-4 h-4" /> },
    { key: 'visi-misi', label: 'Visi & Misi', icon: <Target className="w-4 h-4" /> },
    { key: 'tujuan', label: 'Tujuan Madrasah', icon: <Award className="w-4 h-4" /> },
    { key: 'struktur', label: 'Struktur Organisasi', icon: <Network className="w-4 h-4" /> },
    { key: 'kepala', label: 'Kepala Madrasah', icon: <UserCheck className="w-4 h-4" /> },
    { key: 'gtk', label: 'Tenaga Pendidik & GTK', icon: <Users className="w-4 h-4" /> },
    { key: 'fasilitas', label: 'Fasilitas Madrasah', icon: <Building2 className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Profil Madrasah' }]} />

      <div className="bg-gradient-to-r from-[#0A3D8F] to-[#0C6B37] rounded-2xl p-6 sm:p-8 text-white shadow-sm">
        <p className="text-xs font-bold text-amber-300">{settings.foundationName}</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
          Profil {settings.siteName} Wanasari
        </h1>
        <p className="text-sm text-blue-100 mt-1.5 max-w-2xl">
          {settings.fullName} · {settings.address}
        </p>
        {(profile.npsn || profile.nsm || profile.accreditation) && (
          <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-blue-50">
            {profile.npsn && <span>NPSN: {profile.npsn}</span>}
            {profile.nsm && <span>NSM: {profile.nsm}</span>}
            {profile.accreditation && <span>Akreditasi: {profile.accreditation}</span>}
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => navigate(`/profil?tab=${tab.key}`)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.key
                ? 'bg-[#0A3D8F] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 animate-fade-in">
        {activeTab === 'sejarah' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#0A3D8F]">Sejarah Madrasah</h2>
            <div className="prose prose-slate max-w-none text-sm sm:text-base leading-relaxed whitespace-pre-line text-slate-700">
              {profile.history}
            </div>
          </div>
        )}

        {activeTab === 'visi-misi' && (
          <div className="space-y-8">
            <div className="p-6 rounded-2xl bg-blue-50 border border-blue-100">
              <h2 className="text-lg font-extrabold text-[#0A3D8F]">Visi Madrasah</h2>
              <p className="mt-2 text-base sm:text-lg font-semibold text-slate-800 italic leading-relaxed">
                “{profile.vision}”
              </p>
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0C6B37] mb-3">Misi Madrasah</h2>
              <ul className="space-y-3">
                {(profile.mission || []).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm sm:text-base text-slate-700">
                    <CheckCircle2 className="w-5 h-5 text-[#0C6B37] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'tujuan' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#0A3D8F]">Tujuan Madrasah</h2>
            <ul className="space-y-3">
              {(profile.goals || []).map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm sm:text-base text-slate-700"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#0A3D8F] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {activeTab === 'struktur' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#0A3D8F]">Struktur Organisasi</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(profile.organizationStructure || []).map((member, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <p className="text-xs font-bold text-[#0C6B37]">{member.role}</p>
                  <p className="text-base font-bold text-slate-900 mt-1">{member.name}</p>
                  {member.nip && <p className="text-xs text-slate-500 mt-0.5">NIP/NUPTK: {member.nip}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'kepala' && (
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <div className="w-48 h-56 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 shadow-sm">
              <ImageWithFallback
                src={profile.principalPhotoUrl || ASSETS.principalPortrait}
                alt={profile.principalName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#0C6B37]">Kepala Madrasah</p>
              <h2 className="text-2xl font-extrabold text-[#0A3D8F]">{profile.principalName}</h2>
              <p className="text-sm font-medium text-slate-500">{profile.principalTitle}</p>
              <div className="pt-2 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {profile.principalGreeting}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'gtk' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold text-[#0A3D8F]">Tenaga Pendidik & Kependidikan (GTK)</h2>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">{teachers.length} Personel</span>
            </div>

            {loadingGtk ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-28 rounded-xl skeleton-shimmer" />
                ))}
              </div>
            ) : teachers.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Data Guru dan Tenaga Kependidikan belum dipublikasikan oleh administrator.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {teachers.map((t) => (
                  <div key={t.id} className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-white border border-slate-200 shrink-0">
                      <ImageWithFallback
                        src={t.photoUrl || ASSETS.principalPortrait}
                        alt={t.fullName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{t.fullName}</h3>
                      <p className="text-xs font-semibold text-[#0C6B37] truncate">{t.position}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {t.subject || t.employmentStatus} {t.education ? `· ${t.education}` : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'fasilitas' && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#0A3D8F]">Fasilitas Madrasah</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(profile.facilities || []).map((fac, idx) => (
                <div key={idx} className="p-5 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#0A3D8F]">{fac.name}</h3>
                    <span className="text-xs font-semibold text-emerald-700">{fac.count} · {fac.condition}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1.5">{fac.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
