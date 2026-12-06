export type UserRole = 'super_admin' | 'admin' | 'operator';

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  role: UserRole;
  status: 'active' | 'inactive';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrganizationMember {
  role: string;
  name: string;
  nip?: string;
}

export interface FacilityItem {
  name: string;
  count: string;
  condition: string;
  description: string;
}

export interface SchoolProfile {
  id?: string;
  npsn?: string;
  nsm?: string;
  accreditation?: string;
  history: string;
  vision: string;
  mission: string[];
  goals: string[];
  principalName: string;
  principalTitle?: string;
  principalGreeting: string;
  principalPhotoUrl?: string;
  organizationStructure?: OrganizationMember[];
  facilities?: FacilityItem[];
  updatedBy: string;
  updatedAt?: unknown;
}

export interface NewsItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  imageUrl: string;
  status: 'draft' | 'published';
  authorId: string;
  authorName: string;
  publishedAt: string;
  views: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  priority: 'normal' | 'important' | 'urgent';
  status: 'draft' | 'published';
  authorId: string;
  publishedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GalleryAlbum {
  id: string;
  title: string;
  category: string;
  description: string;
  coverUrl: string;
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GalleryItem {
  id: string;
  albumId: string;
  title: string;
  category: string;
  mediaType: 'photo' | 'video';
  mediaUrl: string;
  thumbnailUrl: string;
  featured: boolean;
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DocumentItem {
  id: string;
  title: string;
  category: string;
  description: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'xlsx' | 'other';
  fileSize: number;
  fileUrl: string;
  isPublic: boolean;
  uploadedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type StudentGrade = '1' | '2' | '3' | '4' | '5' | '6';

export interface StudentItem {
  id: string;
  nis: string;
  nisn?: string;
  fullName: string;
  gender: 'L' | 'P';
  grade: StudentGrade;
  className: string;
  academicYear: string;
  birthPlace?: string;
  birthDate?: string;
  parentName?: string;
  parentPhone?: string;
  address?: string;
  photoUrl?: string;
  status: 'active' | 'graduated' | 'transferred';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherItem {
  id: string;
  fullName: string;
  nip?: string;
  position: string;
  subject?: string;
  employmentStatus: 'PNS' | 'PPPK' | 'GTY' | 'GTT' | 'Tendik';
  education?: string;
  photoUrl?: string;
  isPublic: boolean;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PpdbDocumentAttachment {
  name: string;
  url: string;
}

export interface PpdbRegistration {
  id: string;
  registrationNumber: string;
  academicYear: string;
  studentName: string;
  nik: string;
  gender: 'L' | 'P';
  birthPlace: string;
  birthDate: string;
  previousSchool?: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  address: string;
  documents: PpdbDocumentAttachment[];
  status: 'pending' | 'verified' | 'accepted' | 'rejected';
  rejectionReason: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PpdbStatusLookup {
  registrationNumber: string;
  maskedName: string;
  academicYear: string;
  status: 'pending' | 'verified' | 'accepted' | 'rejected';
  rejectionReason: string;
  updatedAt?: unknown;
}

export interface HeroSlide {
  title: string;
  subtitle: string;
  imageUrl: string;
}

export interface NavMenuItem {
  label: string;
  path: string;
  visible: boolean;
}

export interface WebsiteSettings {
  id?: string;
  siteName: string;
  foundationName: string;
  fullName: string;
  slogan: string;
  address: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
  faviconUrl?: string;
  bannerUrl?: string;
  heroSlides?: HeroSlide[];
  socialMedia?: {
    youtube?: string;
    facebook?: string;
    instagram?: string;
    whatsapp?: string;
  };
  footerTagline?: string;
  copyrightText?: string;
  academicYear: string;
  ppdbOpen: boolean;
  ppdbQuota: number;
  ppdbSchedule?: string;
  ppdbRequirements?: string[];
  ppdbFlow?: string[];
  statsSummary?: {
    totalStudents: number;
    totalTeachers: number;
    activeEvents: number;
    totalDocuments: number;
  };
  navMenu?: NavMenuItem[];
  updatedAt?: unknown;
}

export interface ActivityLogItem {
  id: string;
  action: string;
  module: string;
  description: string;
  actorUid: string;
  actorName: string;
  createdAt?: unknown;
}
