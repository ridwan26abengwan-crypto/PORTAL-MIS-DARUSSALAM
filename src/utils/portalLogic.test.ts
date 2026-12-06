import test from 'node:test';
import assert from 'node:assert/strict';
import {
  slugify,
  generatePpdbRegistrationNumber,
  maskStudentName,
  formatIndonesianShortDateParts,
  computeStudentGradeStats,
  validateUploadFile,
  parseImportedStudentRow,
  paginateItems,
  validateSafeExternalUrl,
} from './portalLogic';

test('slugify creates lowercase alphanumeric hyphenated slugs', () => {
  assert.equal(slugify('Upacara Hari Guru Nasional 2026!'), 'upacara-hari-guru-nasional-2026');
  assert.match(slugify('   '), /^item-/);
});

test('generatePpdbRegistrationNumber builds standardized year-prefixed number', () => {
  const reg = generatePpdbRegistrationNumber('2026/2027', 'AB12C');
  assert.equal(reg, 'PPDB-2026-AB12C');
  assert.match(reg, /^[A-Z0-9-]+$/);
});

test('maskStudentName protects PII while keeping initials identifiable', () => {
  assert.equal(maskStudentName('Ahmad Fauzi'), 'A**** F****');
  assert.equal(maskStudentName('Siti'), 'S***');
});

test('formatIndonesianShortDateParts parses YYYY-MM-DD accurately', () => {
  const res = formatIndonesianShortDateParts('2026-12-03');
  assert.equal(res.day, '03');
  assert.equal(res.month, 'Des');
  assert.equal(res.full, '3 Desember 2026');
});

test('computeStudentGradeStats aggregates active male & female counts per grade', () => {
  const stats = computeStudentGradeStats(
    [
      { grade: '1', gender: 'L', status: 'active', academicYear: '2026/2027' },
      { grade: '1', gender: 'P', status: 'active', academicYear: '2026/2027' },
      { grade: '1', gender: 'L', status: 'graduated', academicYear: '2026/2027' },
      { grade: '4', gender: 'P', status: 'active', academicYear: '2026/2027' },
    ],
    '2026/2027',
  );
  assert.equal(stats.length, 6);
  assert.deepEqual(stats[0], { grade: '1', label: 'Kelas 1', male: 1, female: 1, total: 2 });
  assert.deepEqual(stats[3], { grade: '4', label: 'Kelas 4', male: 0, female: 1, total: 1 });
});

test('validateUploadFile rejects unsupported extensions and oversized files', () => {
  assert.equal(validateUploadFile({ name: 'surat.pdf', size: 1024, type: 'application/pdf' }, ['.pdf']).valid, true);
  assert.equal(validateUploadFile({ name: 'script.exe', size: 1024, type: 'application/octet-stream' }, ['.pdf', '.jpg']).valid, false);
  assert.equal(validateUploadFile({ name: 'foto.jpg', size: 7 * 1024 * 1024, type: 'image/jpeg' }, ['.jpg']).valid, false);
});

test('parseImportedStudentRow parses valid Excel columns and catches missing NIS', () => {
  const good = parseImportedStudentRow({ NIS: '2026001', 'Nama Lengkap': 'Nadia Putri', JK: 'P', Kelas: '3', Rombel: '3A' }, '2026/2027');
  assert.equal(good.valid, true);
  assert.equal(good.student?.gender, 'P');
  assert.equal(good.student?.grade, '3');

  const bad = parseImportedStudentRow({ 'Nama Lengkap': 'Tanpa NIS' }, '2026/2027');
  assert.equal(bad.valid, false);
});

test('paginateItems slices array accurately and clamps page bounds', () => {
  const page2 = paginateItems([1, 2, 3, 4, 5], 2, 2);
  assert.deepEqual(page2.items, [3, 4]);
  assert.equal(page2.totalPages, 3);
  assert.equal(page2.currentPage, 2);
});

test('validateSafeExternalUrl blocks javascript: URIs', () => {
  assert.equal(validateSafeExternalUrl('https://youtube.com/@misdarussalam'), true);
  assert.equal(validateSafeExternalUrl('/uploads/doc.pdf'), true);
  assert.equal(validateSafeExternalUrl('javascript:alert(1)'), false);
});
