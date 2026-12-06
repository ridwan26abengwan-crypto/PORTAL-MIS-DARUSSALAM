import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SCHOOL_PROFILE, DEFAULT_WEBSITE_SETTINGS } from '../data/defaults';
import { getSchoolProfile, getWebsiteSettings } from '../services/firestoreService';
import type { SchoolProfile, WebsiteSettings } from '../types/models';

interface PortalDataContextValue {
  settings: WebsiteSettings;
  profile: SchoolProfile;
  loading: boolean;
  refreshPortalData: () => Promise<void>;
}

const PortalDataContext = createContext<PortalDataContextValue>({
  settings: DEFAULT_WEBSITE_SETTINGS,
  profile: DEFAULT_SCHOOL_PROFILE,
  loading: true,
  refreshPortalData: async () => {},
});

export function PortalDataProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [profile, setProfile] = useState<SchoolProfile>(DEFAULT_SCHOOL_PROFILE);
  const [loading, setLoading] = useState(true);

  const refreshPortalData = useCallback(async () => {
    try {
      const [s, p] = await Promise.all([getWebsiteSettings(), getSchoolProfile()]);
      setSettings(s);
      setProfile(p);
      if (s.siteName) {
        document.title = `${s.siteName} – ${s.slogan || s.fullName}`;
      }
      if (s.faviconUrl) {
        const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
        if (iconLink) iconLink.href = s.faviconUrl;
      }
    } catch (err) {
      console.warn('Memuat konfigurasi bawaan madrasah:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPortalData();
  }, [refreshPortalData]);

  return (
    <PortalDataContext.Provider value={{ settings, profile, loading, refreshPortalData }}>
      {children}
    </PortalDataContext.Provider>
  );
}

export function usePortalData() {
  return useContext(PortalDataContext);
}
