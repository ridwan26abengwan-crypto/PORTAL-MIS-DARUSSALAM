import type { StudentGrade, StudentItem } from '../types/models';

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const MONTHS_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des',
];

const DAYS_ID = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu',
];

export function slugify(input: string, maxLength = 220): string {
  const clean = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength);
  return clean || `item-${Date.now()}`;
}

export function sanitizeId(input: string, maxLength = 120): string {
  const clean = input
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength);
  return clean || `doc-${Date.now()}`;
}

export function truncateText(input: string, maxLength: number): string {
  const trimmed = input.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return trimmed.slice(0, maxLength);
}

export function generatePpdbRegistrationNumber(academicYear: string, randomSuffix?: string): string {
  const yearDigits = (academicYear.match(/\d{4}/) || ['2026'])[0];
  const suffix = (randomSuffix || Math.random().toString(36).substring(2, 7)).toUpperCase().replace(/[^A-Z0-9]/g, 'X').slice(0, 6);
  return `PPDB-${yearDigits}-${suffix}`;
}

export function maskStudentName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Calon Peserta Didik';
  return parts
    .map((part) => {
      if (part.length <= 2) return `${part[0]}*`;
      return `${part[0]}${'*'.repeat(Math.min(part.length - 1, 4))}`;
    })
    .join(' ');
}

export function formatIndonesianDate(dateInput: string | Date): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatIndonesianShortDateParts(dateStr: string): { day: string; month: string; full: string } {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = Number(parts[0]);
    const monthIdx = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    if (!Number.isNaN(year) && monthIdx >= 0 && monthIdx < 12 && !Number.isNaN(day)) {
      return {
        day: String(day).padStart(2, '0'),
        month: MONTHS_SHORT_ID[monthIdx],
        full: `${day} ${MONTHS_ID[monthIdx]} ${year}`,
      };
    }
  }
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    return { day: '--', month: '---', full: dateStr };
  }
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: MONTHS_SHORT_ID[d.getMonth()],
    full: formatIndonesianDate(d),
  };
}

export function formatIndonesianFullDayDate(date: Date = new Date()): string {
  return `${DAYS_ID[date.getDay()]}, ${date.getDate()} ${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface GradeGenderStat {
  grade: StudentGrade;
  label: string;
  male: number;
  female: number;
  total: number;
}

export function computeStudentGradeStats(
  students: Pick<StudentItem, 'grade' | 'gender' | 'status' | 'academicYear'>[],
  academicYearFilter?: string,
): GradeGenderStat[] {
  const grades: StudentGrade[] = ['1', '2', '3', '4', '5', '6'];
  const map = new Map<StudentGrade, { male: number; female: number }>();
  for (const g of grades) {
    map.set(g, { male: 0, female: 0 });
  }

  for (const s of students) {
    if (s.status !== 'active') continue;
    if (academicYearFilter && academicYearFilter !== 'all' && s.academicYear !== academicYearFilter) continue;
    const bucket = map.get(s.grade);
    if (!bucket) continue;
    if (s.gender === 'L') bucket.male += 1;
    else if (s.gender === 'P') bucket.female += 1;
  }

  return grades.map((grade) => {
    const b = map.get(grade)!;
    return {
      grade,
      label: `Kelas ${grade}`,
      male: b.male,
      female: b.female,
      total: b.male + b.female,
    };
  });
}

export function validateUploadFile(
  file: { name: string; size: number; type: string },
  allowedExtensions: string[],
  maxBytes = 5 * 1024 * 1024,
): { valid: boolean; error?: string } {
  const lower = file.name.toLowerCase();
  const matchedExt = allowedExtensions.find((ext) => lower.endsWith(ext));
  if (!matchedExt) {
    return {
      valid: false,
      error: `Format berkas tidak didukung. Gunakan: ${allowedExtensions.join(', ').toUpperCase()}.`,
    };
  }
  if (file.size <= 0 || file.size > maxBytes) {
    return {
      valid: false,
      error: `Ukuran berkas maksimal ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }
  return { valid: true };
}

export function parseImportedStudentRow(
  row: Record<string, unknown>,
  defaultAcademicYear: string,
): { valid: boolean; error?: string; student?: Omit<StudentItem, 'id' | 'createdAt' | 'updatedAt'> } {
  const nis = String(row.nis ?? row.NIS ?? '').trim();
  const fullName = String(row.fullName ?? row.nama ?? row.Nama ?? row['Nama Lengkap'] ?? '').trim();
  const rawGender = String(row.gender ?? row.jk ?? row.JK ?? row['Jenis Kelamin'] ?? 'L').trim().toUpperCase();
  const rawGrade = String(row.grade ?? row.kelas ?? row.Kelas ?? '1').trim().replace(/[^1-6]/g, '') || '1';
  const className = String(row.className ?? row.rombel ?? row.Rombel ?? `Kelas ${rawGrade}A`).trim();
  const nisn = String(row.nisn ?? row.NISN ?? '').trim();
  const academicYear = String(row.academicYear ?? row['Tahun Ajaran'] ?? defaultAcademicYear).trim();

  if (!nis) return { valid: false, error: 'NIS kosong' };
  if (fullName.length < 2) return { valid: false, error: `Nama siswa tidak valid (${nis})` };

  const gender: 'L' | 'P' = rawGender.startsWith('P') || rawGender === 'PEREMPUAN' ? 'P' : 'L';
  const grade = (['1', '2', '3', '4', '5', '6'].includes(rawGrade) ? rawGrade : '1') as StudentGrade;

  return {
    valid: true,
    student: {
      nis: truncateText(nis, 40),
      nisn: truncateText(nisn, 40),
      fullName: truncateText(fullName, 140),
      gender,
      grade,
      className: truncateText(className, 30),
      academicYear: truncateText(academicYear, 30),
      status: 'active',
    },
  };
}

export function paginateItems<T>(items: T[], page: number, pageSize: number): {
  items: T[];
  totalPages: number;
  currentPage: number;
} {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    totalPages,
    currentPage,
  };
}

export function validateSafeExternalUrl(url: string): boolean {
  if (!url.trim()) return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
