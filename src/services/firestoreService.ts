import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from '../firebase/config';
import { OperationType, handleFirestoreError } from '../firebase/errors';
import { ASSETS, DEFAULT_SCHOOL_PROFILE, DEFAULT_WEBSITE_SETTINGS } from '../data/defaults';
import { optimizeImageForUpload } from '../utils/mediaUpload';
import {
  generatePpdbRegistrationNumber,
  maskStudentName,
  sanitizeId,
  slugify,
  truncateText,
} from '../utils/portalLogic';
import type {
  ActivityLogItem,
  AnnouncementItem,
  DocumentItem,
  EventItem,
  GalleryAlbum,
  GalleryItem,
  NewsItem,
  PpdbRegistration,
  PpdbStatusLookup,
  SchoolProfile,
  StudentItem,
  TeacherItem,
  UserProfile,
  UserRole,
  WebsiteSettings,
} from '../types/models';

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function logAdminActivity(
  action: string,
  module: string,
  description: string,
  actorUid?: string,
  actorName?: string,
): Promise<void> {
  const uid = actorUid || auth.currentUser?.uid;
  if (!uid) return;
  const name = actorName || auth.currentUser?.displayName || 'Administrator';
  const id = makeDocId('log');
  try {
    await setDoc(doc(db, 'activity_logs', id), {
      action: truncateText(action, 120),
      module: truncateText(module, 60),
      description: truncateText(description, 300),
      actorUid: uid,
      actorName: truncateText(name, 120),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Activity log skipped:', err);
  }
}

// --- Upload Service (Express /api/upload primary, optional Firebase Storage fallback only when server route is absent) ---
export async function uploadMediaFile(
  file: File,
  scope: 'admin' | 'ppdb',
): Promise<{ url: string; fileName: string; fileType: 'pdf' | 'docx' | 'xlsx' | 'other'; fileSize: number }> {
  const preparedFile = await optimizeImageForUpload(file);
  const ext = preparedFile.name.split('.').pop()?.toLowerCase() || '';
  const fileType: 'pdf' | 'docx' | 'xlsx' | 'other' =
    ext === 'pdf' ? 'pdf' : ext === 'docx' ? 'docx' : ext === 'xlsx' ? 'xlsx' : 'other';

  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
    reader.readAsDataURL(preparedFile);
  });

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (scope === 'admin' && auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }

  let canFallbackToFirebaseStorage = false;
  try {
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fileName: preparedFile.name,
        mimeType: preparedFile.type,
        base64Data,
        scope,
      }),
    });

    if (response.ok) {
      return (await response.json()) as {
        url: string;
        fileName: string;
        fileType: 'pdf' | 'docx' | 'xlsx' | 'other';
        fileSize: number;
      };
    }

    const errJson = (await response.json().catch(() => ({}))) as { error?: string };
    if (response.status === 404) {
      canFallbackToFirebaseStorage = true;
    } else {
      throw new Error(errJson.error || `Gagal mengunggah berkas (HTTP ${response.status}).`);
    }
  } catch (serverErr) {
    if (serverErr instanceof Error && !serverErr.message.toLowerCase().includes('fetch')) {
      throw serverErr;
    }
    canFallbackToFirebaseStorage = true;
  }

  if (!canFallbackToFirebaseStorage) {
    throw new Error('Gagal mengunggah berkas ke server.');
  }

  try {
    const safeName = `${scope}-${Date.now()}-${sanitizeId(preparedFile.name.replace(/\.[^.]+$/, ''), 40)}.${ext}`;
    const storageRef = ref(storage, `${scope}/${safeName}`);
    await uploadBytes(storageRef, preparedFile);
    const url = await getDownloadURL(storageRef);
    return { url, fileName: preparedFile.name, fileType, fileSize: preparedFile.size };
  } catch (storageErr) {
    const code =
      storageErr && typeof storageErr === 'object' && 'code' in storageErr
        ? String((storageErr as { code?: unknown }).code)
        : '';
    if (
      code === 'storage/unknown' ||
      code === 'storage/bucket-not-found' ||
      code === 'storage/project-not-found'
    ) {
      throw new Error(
        'Server unggahan tidak tersedia dan bucket Firebase Storage belum diaktifkan pada proyek Firebase ini. Aktifkan Firebase Storage di Firebase Console atau jalankan melalui server aplikasi resmi.',
      );
    }
    if (code === 'storage/unauthorized') {
      throw new Error('Izin unggahan Firebase Storage ditolak. Periksa aturan Storage Rules pada Firebase Console.');
    }
    throw new Error(
      storageErr instanceof Error
        ? storageErr.message
        : 'Gagal mengunggah berkas ke Firebase Storage.',
    );
  }
}

// --- Settings & Profile ---
export async function getWebsiteSettings(): Promise<WebsiteSettings> {
  const path = 'website_settings/main';
  try {
    const snap = await getDoc(doc(db, 'website_settings', 'main'));
    if (snap.exists()) {
      return { ...DEFAULT_WEBSITE_SETTINGS, ...(snap.data() as WebsiteSettings), id: snap.id };
    }
    return DEFAULT_WEBSITE_SETTINGS;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveWebsiteSettings(settings: WebsiteSettings): Promise<void> {
  const path = 'website_settings/main';
  try {
    const payload = {
      siteName: truncateText(settings.siteName || 'MIS DARUSSALAM', 120),
      foundationName: truncateText(settings.foundationName || 'YPI-DTQ', 80),
      fullName: truncateText(settings.fullName || 'Madrasah Ibtidaiyah Darussalam', 160),
      slogan: truncateText(settings.slogan || 'Berakhlak Mulia, Cerdas dan Berprestasi', 200),
      address: truncateText(settings.address || '', 300),
      phone: truncateText(settings.phone || '', 40),
      email: truncateText(settings.email || '', 160),
      logoUrl: truncateText(settings.logoUrl || ASSETS.logo, 500),
      faviconUrl: truncateText(settings.faviconUrl || ASSETS.logo, 500),
      bannerUrl: truncateText(settings.bannerUrl || ASSETS.heroBanner, 500),
      heroSlides: (settings.heroSlides || []).slice(0, 5),
      socialMedia: {
        youtube: truncateText(settings.socialMedia?.youtube || '', 300),
        facebook: truncateText(settings.socialMedia?.facebook || '', 300),
        instagram: truncateText(settings.socialMedia?.instagram || '', 300),
        whatsapp: truncateText(settings.socialMedia?.whatsapp || '', 300),
      },
      footerTagline: truncateText(settings.footerTagline || '', 200),
      copyrightText: truncateText(settings.copyrightText || '', 160),
      academicYear: truncateText(settings.academicYear || '2026/2027', 30),
      ppdbOpen: Boolean(settings.ppdbOpen),
      ppdbQuota: Math.max(0, Number(settings.ppdbQuota) || 0),
      ppdbSchedule: truncateText(settings.ppdbSchedule || '', 300),
      ppdbRequirements: (settings.ppdbRequirements || []).slice(0, 15).map((r) => truncateText(r, 300)),
      ppdbFlow: (settings.ppdbFlow || []).slice(0, 10).map((f) => truncateText(f, 300)),
      statsSummary: {
        totalStudents: Math.max(0, Number(settings.statsSummary?.totalStudents) || 0),
        totalTeachers: Math.max(0, Number(settings.statsSummary?.totalTeachers) || 0),
        activeEvents: Math.max(0, Number(settings.statsSummary?.activeEvents) || 0),
        totalDocuments: Math.max(0, Number(settings.statsSummary?.totalDocuments) || 0),
      },
      navMenu: (settings.navMenu || DEFAULT_WEBSITE_SETTINGS.navMenu || []).slice(0, 10),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'website_settings', 'main'), payload);
    await logAdminActivity('Memperbarui pengaturan website', 'Pengaturan', `Mengubah konfigurasi portal ${payload.siteName}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getSchoolProfile(): Promise<SchoolProfile> {
  const path = 'school_profile/main';
  try {
    const snap = await getDoc(doc(db, 'school_profile', 'main'));
    if (snap.exists()) {
      return { ...DEFAULT_SCHOOL_PROFILE, ...(snap.data() as SchoolProfile), id: snap.id };
    }
    return DEFAULT_SCHOOL_PROFILE;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSchoolProfile(profile: SchoolProfile): Promise<void> {
  const path = 'school_profile/main';
  const uid = auth.currentUser?.uid || 'admin';
  try {
    const payload = {
      npsn: truncateText(profile.npsn || '', 32),
      nsm: truncateText(profile.nsm || '', 32),
      accreditation: truncateText(profile.accreditation || '', 32),
      history: truncateText(profile.history || '', 10000),
      vision: truncateText(profile.vision || '', 2000),
      mission: (profile.mission || []).slice(0, 20).map((m) => truncateText(m, 500)),
      goals: (profile.goals || []).slice(0, 20).map((g) => truncateText(g, 500)),
      principalName: truncateText(profile.principalName || '', 120),
      principalTitle: truncateText(profile.principalTitle || '', 120),
      principalGreeting: truncateText(profile.principalGreeting || '', 6000),
      principalPhotoUrl: truncateText(profile.principalPhotoUrl || ASSETS.principalPortrait, 500),
      organizationStructure: (profile.organizationStructure || []).slice(0, 25),
      facilities: (profile.facilities || []).slice(0, 25),
      updatedBy: truncateText(uid, 128),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'school_profile', 'main'), payload);
    await logAdminActivity('Memperbarui profil madrasah', 'Profil', 'Menyimpan pembaruan sejarah, visi misi, dan profil madrasah');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- News ---
export async function listNews(publishedOnly: boolean, maxItems = 50): Promise<NewsItem[]> {
  const path = 'news';
  try {
    const q = publishedOnly
      ? query(collection(db, path), where('status', '==', 'published'), limit(maxItems))
      : query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsItem, 'id'>) }));
    return rows.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getNewsById(newsId: string): Promise<NewsItem | null> {
  const path = `news/${newsId}`;
  try {
    const snap = await getDoc(doc(db, 'news', newsId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<NewsItem, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveNews(
  input: Omit<NewsItem, 'id' | 'slug' | 'authorId' | 'authorName' | 'views' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  const authorName = auth.currentUser?.displayName || 'Administrator';
  if (!uid) throw new Error('Autentikasi diperlukan.');
  const id = existingId || makeDocId('news');
  const path = `news/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'news', id), {
        title: truncateText(input.title, 220),
        slug: slugify(input.title, 240),
        excerpt: truncateText(input.excerpt || input.content.slice(0, 180), 500),
        content: truncateText(input.content, 30000),
        category: truncateText(input.category, 60),
        imageUrl: truncateText(input.imageUrl, 500),
        status: input.status,
        authorName: truncateText(authorName, 120),
        publishedAt: truncateText(input.publishedAt, 40),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Memperbarui berita', 'Berita', input.title);
    } else {
      await setDoc(doc(db, 'news', id), {
        title: truncateText(input.title, 220),
        slug: slugify(input.title, 240),
        excerpt: truncateText(input.excerpt || input.content.slice(0, 180), 500),
        content: truncateText(input.content, 30000),
        category: truncateText(input.category, 60),
        imageUrl: truncateText(input.imageUrl, 500),
        status: input.status,
        authorId: uid,
        authorName: truncateText(authorName, 120),
        publishedAt: truncateText(input.publishedAt, 40),
        views: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Menambahkan berita baru', 'Berita', input.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNews(id: string, title: string): Promise<void> {
  const path = `news/${id}`;
  try {
    await deleteDoc(doc(db, 'news', id));
    await logAdminActivity('Menghapus berita', 'Berita', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Announcements ---
export async function listAnnouncements(publishedOnly: boolean, maxItems = 30): Promise<AnnouncementItem[]> {
  const path = 'announcements';
  try {
    const q = publishedOnly
      ? query(collection(db, path), where('status', '==', 'published'), limit(maxItems))
      : query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementItem, 'id'>) }));
    return rows.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAnnouncement(
  input: Omit<AnnouncementItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi diperlukan.');
  const id = existingId || makeDocId('ann');
  const path = `announcements/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'announcements', id), {
        title: truncateText(input.title, 220),
        content: truncateText(input.content, 10000),
        priority: input.priority,
        status: input.status,
        publishedAt: truncateText(input.publishedAt, 40),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Memperbarui pengumuman', 'Pengumuman', input.title);
    } else {
      await setDoc(doc(db, 'announcements', id), {
        title: truncateText(input.title, 220),
        content: truncateText(input.content, 10000),
        priority: input.priority,
        status: input.status,
        authorId: uid,
        publishedAt: truncateText(input.publishedAt, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Menambahkan pengumuman', 'Pengumuman', input.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAnnouncement(id: string, title: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
    await logAdminActivity('Menghapus pengumuman', 'Pengumuman', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Events ---
export async function listEvents(publicOnly: boolean, maxItems = 50): Promise<EventItem[]> {
  const path = 'events';
  try {
    const q = publicOnly
      ? query(collection(db, path), where('isPublic', '==', true), limit(maxItems))
      : query(collection(db, path), orderBy('date', 'asc'), limit(maxItems));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventItem, 'id'>) }));
    return rows.sort((a, b) => a.date.localeCompare(b.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveEvent(
  input: Omit<EventItem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi diperlukan.');
  const id = existingId || makeDocId('evt');
  const path = `events/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'events', id), {
        title: truncateText(input.title, 200),
        description: truncateText(input.description, 5000),
        date: truncateText(input.date, 20),
        time: truncateText(input.time, 60),
        location: truncateText(input.location, 180),
        category: truncateText(input.category, 60),
        status: input.status,
        isPublic: Boolean(input.isPublic),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Memperbarui agenda kegiatan', 'Agenda', input.title);
    } else {
      await setDoc(doc(db, 'events', id), {
        title: truncateText(input.title, 200),
        description: truncateText(input.description, 5000),
        date: truncateText(input.date, 20),
        time: truncateText(input.time, 60),
        location: truncateText(input.location, 180),
        category: truncateText(input.category, 60),
        status: input.status,
        isPublic: Boolean(input.isPublic),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Menambahkan agenda kegiatan', 'Agenda', input.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteEvent(id: string, title: string): Promise<void> {
  const path = `events/${id}`;
  try {
    await deleteDoc(doc(db, 'events', id));
    await logAdminActivity('Menghapus agenda kegiatan', 'Agenda', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Gallery Albums & Items ---
export async function listGalleryAlbums(publicOnly: boolean): Promise<GalleryAlbum[]> {
  const path = 'gallery_albums';
  try {
    const q = publicOnly
      ? query(collection(db, path), where('isPublic', '==', true), limit(50))
      : query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryAlbum, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveGalleryAlbum(
  input: Omit<GalleryAlbum, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi diperlukan.');
  const id = existingId || makeDocId('alb');
  const path = `gallery_albums/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'gallery_albums', id), {
        title: truncateText(input.title, 160),
        category: truncateText(input.category, 60),
        description: truncateText(input.description, 1000),
        coverUrl: truncateText(input.coverUrl, 500),
        isPublic: Boolean(input.isPublic),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Memperbarui album galeri', 'Galeri', input.title);
    } else {
      await setDoc(doc(db, 'gallery_albums', id), {
        title: truncateText(input.title, 160),
        category: truncateText(input.category, 60),
        description: truncateText(input.description, 1000),
        coverUrl: truncateText(input.coverUrl, 500),
        isPublic: Boolean(input.isPublic),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Membuat album galeri', 'Galeri', input.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGalleryAlbum(id: string, title: string): Promise<void> {
  const path = `gallery_albums/${id}`;
  try {
    await deleteDoc(doc(db, 'gallery_albums', id));
    await logAdminActivity('Menghapus album galeri', 'Galeri', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listGalleryItems(publicOnly: boolean, maxItems = 100): Promise<GalleryItem[]> {
  const path = 'gallery';
  try {
    const q = publicOnly
      ? query(collection(db, path), where('isPublic', '==', true), limit(maxItems))
      : query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveGalleryItem(
  input: Omit<GalleryItem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi diperlukan.');
  const id = existingId || makeDocId('gal');
  const path = `gallery/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'gallery', id), {
        albumId: input.albumId,
        title: truncateText(input.title, 180),
        category: truncateText(input.category, 60),
        mediaType: input.mediaType,
        mediaUrl: truncateText(input.mediaUrl, 500),
        thumbnailUrl: truncateText(input.thumbnailUrl || input.mediaUrl, 500),
        featured: Boolean(input.featured),
        isPublic: Boolean(input.isPublic),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'gallery', id), {
        albumId: input.albumId,
        title: truncateText(input.title, 180),
        category: truncateText(input.category, 60),
        mediaType: input.mediaType,
        mediaUrl: truncateText(input.mediaUrl, 500),
        thumbnailUrl: truncateText(input.thumbnailUrl || input.mediaUrl, 500),
        featured: Boolean(input.featured),
        isPublic: Boolean(input.isPublic),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Menambahkan media galeri', 'Galeri', input.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGalleryItem(id: string, title: string): Promise<void> {
  const path = `gallery/${id}`;
  try {
    await deleteDoc(doc(db, 'gallery', id));
    await logAdminActivity('Menghapus item galeri', 'Galeri', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Documents ---
export async function listDocuments(publicOnly: boolean, maxItems = 100): Promise<DocumentItem[]> {
  const path = 'documents';
  try {
    const q = publicOnly
      ? query(collection(db, path), where('isPublic', '==', true), limit(maxItems))
      : query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DocumentItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDocument(
  input: Omit<DocumentItem, 'id' | 'uploadedBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi diperlukan.');
  const id = existingId || makeDocId('doc');
  const path = `documents/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'documents', id), {
        title: truncateText(input.title, 200),
        category: truncateText(input.category, 80),
        description: truncateText(input.description, 2000),
        fileName: truncateText(input.fileName, 200),
        fileType: input.fileType,
        fileSize: Math.max(0, Number(input.fileSize) || 0),
        fileUrl: truncateText(input.fileUrl, 500),
        isPublic: Boolean(input.isPublic),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Memperbarui dokumen', 'Dokumen', input.title);
    } else {
      await setDoc(doc(db, 'documents', id), {
        title: truncateText(input.title, 200),
        category: truncateText(input.category, 80),
        description: truncateText(input.description, 2000),
        fileName: truncateText(input.fileName, 200),
        fileType: input.fileType,
        fileSize: Math.max(0, Number(input.fileSize) || 0),
        fileUrl: truncateText(input.fileUrl, 500),
        isPublic: Boolean(input.isPublic),
        uploadedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Mengunggah dokumen baru', 'Dokumen', input.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDocument(id: string, title: string): Promise<void> {
  const path = `documents/${id}`;
  try {
    await deleteDoc(doc(db, 'documents', id));
    await logAdminActivity('Menghapus dokumen', 'Dokumen', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Students ---
export async function listStudents(maxItems = 500): Promise<StudentItem[]> {
  const path = 'students';
  try {
    const q = query(collection(db, path), orderBy('grade', 'asc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudent(
  input: Omit<StudentItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId || makeDocId('std');
  const path = `students/${id}`;
  try {
    const body = {
      nis: truncateText(input.nis, 40),
      nisn: truncateText(input.nisn || '', 40),
      fullName: truncateText(input.fullName, 140),
      gender: input.gender,
      grade: input.grade,
      className: truncateText(input.className, 30),
      academicYear: truncateText(input.academicYear, 30),
      birthPlace: truncateText(input.birthPlace || '', 100),
      birthDate: truncateText(input.birthDate || '', 20),
      parentName: truncateText(input.parentName || '', 140),
      parentPhone: truncateText(input.parentPhone || '', 30),
      address: truncateText(input.address || '', 400),
      photoUrl: truncateText(input.photoUrl || '', 500),
      status: input.status,
    };
    if (existingId) {
      await updateDoc(doc(db, 'students', id), { ...body, updatedAt: serverTimestamp() });
      await logAdminActivity('Memperbarui data siswa', 'Siswa', `${body.fullName} (${body.nis})`);
    } else {
      await setDoc(doc(db, 'students', id), { ...body, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      await logAdminActivity('Menambahkan data siswa', 'Siswa', `${body.fullName} (${body.nis})`);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function bulkImportStudents(items: Omit<StudentItem, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<number> {
  const path = 'students/bulk';
  try {
    const chunkSize = 200;
    let count = 0;
    for (let i = 0; i < items.length; i += chunkSize) {
      const batch = writeBatch(db);
      const slice = items.slice(i, i + chunkSize);
      for (const s of slice) {
        const id = makeDocId('std');
        batch.set(doc(db, 'students', id), {
          nis: truncateText(s.nis, 40),
          nisn: truncateText(s.nisn || '', 40),
          fullName: truncateText(s.fullName, 140),
          gender: s.gender,
          grade: s.grade,
          className: truncateText(s.className, 30),
          academicYear: truncateText(s.academicYear, 30),
          status: s.status || 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count += 1;
      }
      await batch.commit();
    }
    await logAdminActivity('Impor massal data siswa', 'Siswa', `Mengimpor ${count} data siswa dari Excel`);
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStudent(id: string, name: string): Promise<void> {
  const path = `students/${id}`;
  try {
    await deleteDoc(doc(db, 'students', id));
    await logAdminActivity('Menghapus data siswa', 'Siswa', name);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Teachers (GTK) ---
export async function listTeachers(publicOnly: boolean, maxItems = 100): Promise<TeacherItem[]> {
  const path = 'teachers';
  try {
    const q = publicOnly
      ? query(collection(db, path), where('isPublic', '==', true), limit(maxItems))
      : query(collection(db, path), orderBy('order', 'asc'), limit(maxItems));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeacherItem, 'id'>) }));
    return rows.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTeacher(
  input: Omit<TeacherItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId || makeDocId('gtk');
  const path = `teachers/${id}`;
  try {
    const body = {
      fullName: truncateText(input.fullName, 140),
      nip: truncateText(input.nip || '', 50),
      position: truncateText(input.position, 120),
      subject: truncateText(input.subject || '', 120),
      employmentStatus: input.employmentStatus,
      education: truncateText(input.education || '', 80),
      photoUrl: truncateText(input.photoUrl || '', 500),
      isPublic: Boolean(input.isPublic),
      order: Math.max(0, Number(input.order) || 1),
    };
    if (existingId) {
      await updateDoc(doc(db, 'teachers', id), { ...body, updatedAt: serverTimestamp() });
      await logAdminActivity('Memperbarui data GTK', 'GTK', body.fullName);
    } else {
      await setDoc(doc(db, 'teachers', id), { ...body, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      await logAdminActivity('Menambahkan data GTK', 'GTK', body.fullName);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTeacher(id: string, name: string): Promise<void> {
  const path = `teachers/${id}`;
  try {
    await deleteDoc(doc(db, 'teachers', id));
    await logAdminActivity('Menghapus data GTK', 'GTK', name);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- PPDB Registrations & Atomic Status Lookup ---
export async function submitPpdbRegistration(
  input: Omit<PpdbRegistration, 'id' | 'registrationNumber' | 'status' | 'rejectionReason' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const registrationNumber = generatePpdbRegistrationNumber(input.academicYear);
  const regId = makeDocId('ppdb');
  const path = `ppdb_registrations/${regId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'ppdb_registrations', regId), {
      registrationNumber,
      academicYear: truncateText(input.academicYear, 30),
      studentName: truncateText(input.studentName, 140),
      nik: truncateText(input.nik, 24),
      gender: input.gender,
      birthPlace: truncateText(input.birthPlace, 100),
      birthDate: truncateText(input.birthDate, 20),
      previousSchool: truncateText(input.previousSchool || '', 140),
      parentName: truncateText(input.parentName, 140),
      parentPhone: truncateText(input.parentPhone, 30),
      parentEmail: truncateText(input.parentEmail || '', 160),
      address: truncateText(input.address, 500),
      documents: (input.documents || []).slice(0, 6),
      status: 'pending',
      rejectionReason: '',
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'ppdb_status', registrationNumber), {
      registrationNumber,
      maskedName: maskStudentName(input.studentName),
      academicYear: truncateText(input.academicYear, 30),
      status: 'pending',
      rejectionReason: '',
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return registrationNumber;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function lookupPpdbStatus(registrationNumber: string): Promise<PpdbStatusLookup | null> {
  const normalized = registrationNumber.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!normalized) return null;
  const path = `ppdb_status/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'ppdb_status', normalized));
    if (!snap.exists()) return null;
    return snap.data() as PpdbStatusLookup;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listPpdbRegistrations(maxItems = 300): Promise<PpdbRegistration[]> {
  const path = 'ppdb_registrations';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PpdbRegistration, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updatePpdbStatus(
  reg: PpdbRegistration,
  newStatus: 'pending' | 'verified' | 'accepted' | 'rejected',
  rejectionReason = '',
  notes = '',
): Promise<void> {
  const path = `ppdb_registrations/${reg.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'ppdb_registrations', reg.id), {
      status: newStatus,
      rejectionReason: truncateText(rejectionReason, 500),
      notes: truncateText(notes, 500),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'ppdb_status', reg.registrationNumber), {
      status: newStatus,
      rejectionReason: truncateText(rejectionReason, 500),
      maskedName: maskStudentName(reg.studentName),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await logAdminActivity(
      `Status PPDB diubah menjadi ${newStatus}`,
      'PPDB',
      `${reg.registrationNumber} (${reg.studentName})`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePpdbRegistration(reg: PpdbRegistration): Promise<void> {
  const path = `ppdb_registrations/${reg.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'ppdb_registrations', reg.id));
    batch.delete(doc(db, 'ppdb_status', reg.registrationNumber));
    await batch.commit();
    await logAdminActivity('Menghapus data pendaftar PPDB', 'PPDB', reg.registrationNumber);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Users, Admins & Activity Logs ---
export async function listUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserProfile, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserRole(targetUser: UserProfile, role: UserRole, status: 'active' | 'inactive'): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', targetUser.uid), {
      role,
      status,
      updatedAt: serverTimestamp(),
    });
    if ((role === 'admin' || role === 'super_admin') && status === 'active') {
      batch.set(doc(db, 'admins', targetUser.uid), {
        uid: targetUser.uid,
        email: targetUser.email,
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.delete(doc(db, 'admins', targetUser.uid));
    }
    await batch.commit();
    await logAdminActivity('Mengubah hak akses pengguna', 'Pengguna', `${targetUser.email} -> ${role}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listActivityLogs(maxItems = 50): Promise<ActivityLogItem[]> {
  const path = 'activity_logs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLogItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Explicit One-Time Starter Content Initialization (Admin-only action) ---
export async function checkSystemInitialized(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'system', 'seeded'));
    return snap.exists() && Boolean(snap.data()?.initialized);
  } catch {
    return false;
  }
}

export async function initializeStarterMadrasahData(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi diperlukan.');
  const authorName = auth.currentUser?.displayName || 'Administrator';

  const already = await checkSystemInitialized();
  if (already) return;

  const batch = writeBatch(db);

  batch.set(doc(db, 'website_settings', 'main'), {
    ...DEFAULT_WEBSITE_SETTINGS,
    statsSummary: {
      totalStudents: 12,
      totalTeachers: 4,
      activeEvents: 3,
      totalDocuments: 2,
    },
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'school_profile', 'main'), {
    ...DEFAULT_SCHOOL_PROFILE,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });

  const newsSeeds = [
    {
      id: 'news-hari-guru-2026',
      title: 'Upacara Hari Guru Nasional di MIS Darussalam Wanasari',
      slug: 'upacara-hari-guru-nasional-di-mis-darussalam-wanasari',
      excerpt: 'Seluruh siswa dan dewan guru MIS Darussalam mengikuti upacara peringatan Hari Guru Nasional dengan khidmat di halaman madrasah.',
      content:
        'MIS Darussalam Wanasari melaksanakan upacara bendera dalam rangka memperingati Hari Guru Nasional bersama seluruh peserta didik kelas 1 hingga kelas 6 serta dewan guru YPI-DTQ. Kegiatan dilanjutkan dengan pemberian apresiasi kepada pendidik atas dedikasi mereka membina generasi berakhlak mulia, cerdas, dan berprestasi.',
      category: 'Kegiatan Madrasah',
      imageUrl: ASSETS.newsCeremony,
      publishedAt: '2026-12-03',
    },
    {
      id: 'news-pembelajaran-digital-2026',
      title: 'Pembelajaran Digital untuk Generasi Hebat Madrasah',
      slug: 'pembelajaran-digital-untuk-generasi-hebat-madrasah',
      excerpt: 'Penguatan literasi digital siswa kelas atas melalui praktik komputer dan eksplorasi materi pembelajaran interaktif.',
      content:
        'Dalam mendukung transformasi pendidikan madrasah, MIS Darussalam Wanasari menyelenggarakan sesi pembelajaran berbasis perangkat digital bagi peserta didik. Siswa dilatih menggunakan perangkat belajar dengan pendampingan langsung guru mata pelajaran untuk menumbuhkan kreativitas dan literasi teknologi secara aman.',
      category: 'Akademik',
      imageUrl: ASSETS.newsDigital,
      publishedAt: '2026-12-01',
    },
    {
      id: 'news-maulid-nabi-2026',
      title: 'Peringatan Maulid Nabi Muhammad SAW di MIS Darussalam',
      slug: 'peringatan-maulid-nabi-muhammad-saw-di-mis-darussalam',
      excerpt: 'Suasana penuh kekhidmatan mewarnai kegiatan pembinaan karakter Islami dan pembacaan sholawat bersama siswa.',
      content:
        'Kegiatan keagamaan bertema meneladani akhlak Rasulullah SAW digelar di aula MIS Darussalam Wanasari. Acara diisi dengan pembacaan ayat suci Al-Qur’an, sholawat bersama, serta tausiyah pendidikan karakter bagi seluruh siswa agar senantiasa berakhlak mulia di madrasah maupun di rumah.',
      category: 'Keagamaan',
      imageUrl: ASSETS.newsMaulid,
      publishedAt: '2026-11-28',
    },
  ];

  for (const n of newsSeeds) {
    batch.set(doc(db, 'news', n.id), {
      title: n.title,
      slug: n.slug,
      excerpt: n.excerpt,
      content: n.content,
      category: n.category,
      imageUrl: n.imageUrl,
      status: 'published',
      authorId: uid,
      authorName,
      publishedAt: n.publishedAt,
      views: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'announcements', 'ann-ppdb-2026'), {
    title: 'Pembukaan PPDB MIS Darussalam Wanasari Tahun Ajaran 2026/2027',
    content:
      'Pendaftaran Peserta Didik Baru (PPDB) MIS Darussalam Wanasari Tahun Ajaran 2026/2027 telah dibuka secara daring melalui menu PPDB atau langsung di sekretariat madrasah.',
    priority: 'important',
    status: 'published',
    authorId: uid,
    publishedAt: '2026-12-01',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const eventSeeds = [
    {
      id: 'evt-rapat-wali-2026',
      title: 'Rapat Wali Murid Kelas 1–6',
      description: 'Pertemuan koordinasi program pembelajaran semester dan persiapan evaluasi akhir semester bersama orang tua/wali siswa.',
      date: '2026-12-10',
      time: '08.00 WIB',
      location: 'Aula Madrasah',
      category: 'Rapat',
      status: 'upcoming',
    },
    {
      id: 'evt-raport-ganjil-2026',
      title: 'Penerimaan Raport Semester Ganjil',
      description: 'Pembagian buku laporan hasil belajar peserta didik Semester Ganjil Tahun Ajaran 2026/2027 kepada orang tua/wali.',
      date: '2026-12-15',
      time: '07.30 WIB',
      location: 'Kelas Masing-masing',
      category: 'Akademik',
      status: 'upcoming',
    },
    {
      id: 'evt-libur-semester-2026',
      title: 'Libur Semester Ganjil',
      description: 'Masa libur akhir semester ganjil hingga 5 Januari 2027 sesuai kalender pendidikan madrasah.',
      date: '2026-12-20',
      time: 'Sepanjang Hari',
      location: 'MIS Darussalam Wanasari',
      category: 'Kalender Pendidikan',
      status: 'upcoming',
    },
  ];

  for (const e of eventSeeds) {
    batch.set(doc(db, 'events', e.id), {
      ...e,
      isPublic: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'gallery_albums', 'alb-kegiatan-2026'), {
    title: 'Dokumentasi Kegiatan Madrasah 2026',
    category: 'Kegiatan',
    description: 'Kumpulan foto aktivitas upacara, pembelajaran digital, dan pembinaan keagamaan siswa MIS Darussalam Wanasari.',
    coverUrl: ASSETS.newsCeremony,
    isPublic: true,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const gallerySeeds = [
    { id: 'gal-1', title: 'Upacara Hari Guru Nasional', mediaUrl: ASSETS.newsCeremony, featured: true },
    { id: 'gal-2', title: 'Pembelajaran Berbasis Komputer', mediaUrl: ASSETS.newsDigital, featured: true },
    { id: 'gal-3', title: 'Kegiatan Peringatan Maulid Nabi', mediaUrl: ASSETS.newsMaulid, featured: true },
  ];

  for (const g of gallerySeeds) {
    batch.set(doc(db, 'gallery', g.id), {
      albumId: 'alb-kegiatan-2026',
      title: g.title,
      category: 'Kegiatan',
      mediaType: 'photo',
      mediaUrl: g.mediaUrl,
      thumbnailUrl: g.mediaUrl,
      featured: g.featured,
      isPublic: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const teacherSeeds = [
    { id: 'gtk-1', fullName: 'Kepala Madrasah MIS Darussalam', position: 'Kepala Madrasah', subject: 'Manajemen Madrasah', employmentStatus: 'GTY', education: 'S1 Pendidikan Islam', photoUrl: ASSETS.principalPortrait, order: 1 },
    { id: 'gtk-2', fullName: 'Wali Kelas I – Pendidikan Dasar', position: 'Guru Kelas 1', subject: 'Tematik & Baca Tulis Al-Qur’an', employmentStatus: 'GTY', education: 'S1 PGMI', photoUrl: '', order: 2 },
    { id: 'gtk-3', fullName: 'Guru Pendidikan Agama Islam', position: 'Guru PAI & Tahfidz', subject: 'Al-Qur’an Hadits & Akidah Akhlak', employmentStatus: 'GTY', education: 'S1 PAI', photoUrl: '', order: 3 },
    { id: 'gtk-4', fullName: 'Operator & Tata Usaha Madrasah', position: 'Tenaga Kependidikan', subject: 'Administrasi & EMIS', employmentStatus: 'Tendik', education: 'S1 Administrasi', photoUrl: '', order: 4 },
  ];

  for (const t of teacherSeeds) {
    batch.set(doc(db, 'teachers', t.id), {
      ...t,
      nip: '',
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'system', 'seeded'), {
    initialized: true,
    initializedBy: uid,
    initializedAt: serverTimestamp(),
  });

  await batch.commit();
  await logAdminActivity('Inisialisasi konten awal madrasah', 'Sistem', 'Menambahkan template resmi awal portal MIS Darussalam Wanasari', uid, authorName);
}
