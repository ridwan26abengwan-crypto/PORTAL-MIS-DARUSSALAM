# Security Specification — Portal Resmi MIS Darussalam Wanasari

## 1. Data Invariants
1. **Default Deny**: Semua path yang tidak diizinkan secara eksplisit ditolak (`allow read, write: if false`).
2. **Verified Admin Gate**: Akses tulis ke profil madrasah, berita, pengumuman, agenda, galeri, dokumen, siswa, GTK, pengaturan, dan pengelolaan status PPDB hanya diizinkan untuk admin terverifikasi (`request.auth.token.email_verified == true` dan terdaftar di `/admins/{uid}` atau email super-admin runtime `rdwanwannn@gmail.com`).
3. **PII Isolation**:
   - Koleksi `students`, `users`, `ppdb_registrations`, dan `activity_logs` tidak pernah dapat di-`list` atau dibaca oleh pengguna anonim/publik.
   - Pendaftar PPDB publik hanya dapat membaca status non-PII melalui dokumen tunggal `/ppdb_status/{registrationNumber}` (`allow get` tanpa `allow list`).
4. **Publication Gate (Query Enforcer)**:
   - Koleksi publik (`news`, `announcements`) hanya mengizinkan `get`/`list` untuk dokumen berstatus `published` (atau `isAdmin()`).
   - Koleksi `events`, `gallery_albums`, `gallery`, `documents`, `teachers` hanya mengizinkan `get`/`list` jika `isPublic == true` (atau `isAdmin()`).
5. **Atomicity & Terminal Integrity**:
   - Pembuatan `ppdb_registrations/{regId}` mewajibkan `status == 'pending'`, `rejectionReason == ''`, dan keberadaan atomik `/ppdb_status/{registrationNumber}` dalam batch yang sama (`existsAfter` / `getAfter`).
   - Timestamp `createdAt` dan `updatedAt` harus menggunakan `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on News**: `POST /news/{id}` dengan tambahan field `isVerified: true` -> ditolak oleh `keys().hasOnly(...)`.
2. **Email Spoofing (`email_verified == false`)**: Admin email dengan token belum terverifikasi menulis ke `website_settings/main` -> ditolak oleh `request.auth.token.email_verified == true`.
3. **Self-Role Escalation**: User biasa membuat `users/{uid}` dengan `role: 'super_admin'` -> ditolak karena hanya `isAdmin()` atau `role == 'operator'` yang diizinkan tanpa akses admin.
4. **PII Scraping on Students**: Request `list` ke `/students` oleh user non-admin -> ditolak.
5. **PII Scraping on PPDB**: Request `get` atau `list` ke `/ppdb_registrations` oleh user publik -> ditolak.
6. **PPDB Status Bypass on Create**: Pengunjung mengirim pendaftaran PPDB dengan `status: 'accepted'` -> ditolak karena wajib `status == 'pending'`.
7. **Orphan PPDB Registration (Missing Status Lookup)**: Membuat `/ppdb_registrations/{id}` tanpa `/ppdb_status/{registrationNumber}` dalam satu batch -> ditolak oleh `existsAfter(...)`.
8. **Draft News Leak**: Query `list` pada `/news` tanpa filter `where('status', '==', 'published')` oleh user publik -> ditolak oleh `resource.data.status == 'published'`.
9. **Path ID Poisoning**: Membuat dokumen dengan ID sepanjang 500 karakter atau karakter ilegal `@#$` -> ditolak oleh `isValidId()`.
10. **Client Timestamp Tampering**: Mengirim `createdAt` palsu di masa lalu saat create dokumen -> ditolak oleh `createdAt == request.time`.
11. **Value Poisoning on Update**: Admin/user mengirim `title` sepanjang 100.000 karakter atau tipe boolean saat update -> ditolak oleh `isValidNews(incoming())`.
12. **Immutable Field Mutation**: Mengubah `createdAt` atau `registrationNumber` saat update -> ditolak oleh `incoming().createdAt == existing().createdAt`.
