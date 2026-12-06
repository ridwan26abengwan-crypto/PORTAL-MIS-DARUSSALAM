import type { SchoolProfile, WebsiteSettings } from '../types/models';

export const ASSETS = {
  logo: '/src/assets/images/madrasah_emblem_logo_1796565489169.jpg',
  heroBanner: '/src/assets/images/hero_madrasah_banner_1796565492479.jpg',
  principalPortrait: '/src/assets/images/kepala_madrasah_portrait_1796565490185.jpg',
  newsCeremony: '/src/assets/images/news_upacara_guru_1796565491171.jpg',
  newsDigital: '/src/assets/images/news_pembelajaran_digital_1796565489502.jpg',
  newsMaulid: '/src/assets/images/news_maulid_nabi_1796565490122.jpg',
};

export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'rdwanwannn@gmail.com';

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  siteName: 'MIS DARUSSALAM',
  foundationName: 'YPI-DTQ',
  fullName: 'Madrasah Ibtidaiyah Darussalam',
  slogan: 'Berakhlak Mulia, Cerdas dan Berprestasi',
  address: 'Jl. Wanasari RT.003 RW.003 Desa Pinangsari Kecamatan Ciasem Kabupaten Subang',
  phone: '',
  email: '',
  logoUrl: ASSETS.logo,
  faviconUrl: ASSETS.logo,
  bannerUrl: ASSETS.heroBanner,
  heroSlides: [
    {
      title: 'MIS DARUSSALAM',
      subtitle: 'Berakhlak Mulia, Cerdas dan Berprestasi',
      imageUrl: ASSETS.heroBanner,
    },
    {
      title: 'Pembelajaran Aktif & Digital',
      subtitle: 'Membekali peserta didik dengan literasi keislaman, sains, dan teknologi masa depan.',
      imageUrl: ASSETS.newsDigital,
    },
    {
      title: 'Pembinaan Karakter Islami',
      subtitle: 'Lingkungan madrasah yang aman, religius, dan ramah anak di Wanasari, Subang.',
      imageUrl: ASSETS.newsMaulid,
    },
  ],
  socialMedia: {
    youtube: '',
    facebook: '',
    instagram: '',
    whatsapp: '',
  },
  footerTagline: 'Pendidikan Berkualitas, Madrasah Bermartabat',
  copyrightText: '© 2026 MIS Darussalam Wanasari. All Rights Reserved.',
  academicYear: '2026/2027',
  ppdbOpen: true,
  ppdbQuota: 60,
  ppdbSchedule: 'Pendaftaran dibuka setiap hari kerja pukul 07.30 – 13.00 WIB atau secara daring 24 jam melalui portal resmi.',
  ppdbRequirements: [
    'Mengisi formulir pendaftaran peserta didik baru secara daring atau langsung di sekretariat madrasah.',
    'Fotokopi Akta Kelahiran calon peserta didik (usia minimal 6 tahun pada bulan Juli tahun ajaran berjalan).',
    'Fotokopi Kartu Keluarga (KK) terbaru dan KTP orang tua/wali.',
    'Pas foto berwarna ukuran 3x4 terbaru sebanyak 2 lembar.',
    'Surat Keterangan Lulus / Ijazah TK/RA (apabila telah menempuh pendidikan prasekolah).',
  ],
  ppdbFlow: [
    'Lengkapi formulir pendaftaran PPDB online pada portal ini.',
    'Unggah berkas persyaratan dalam format PDF atau gambar (maksimal 5 MB).',
    'Simpan Nomor Pendaftaran otomatis yang muncul setelah pengiriman formulir.',
    'Panitia PPDB melakukan verifikasi data dan dokumen calon peserta didik.',
    'Pantau hasil seleksi secara berkala melalui menu Cek Status Pendaftaran.',
  ],
  statsSummary: {
    totalStudents: 0,
    totalTeachers: 0,
    activeEvents: 0,
    totalDocuments: 0,
  },
  navMenu: [
    { label: 'Beranda', path: '/', visible: true },
    { label: 'Profil', path: '/profil', visible: true },
    { label: 'Informasi', path: '/berita', visible: true },
    { label: 'Kegiatan', path: '/agenda', visible: true },
    { label: 'Galeri', path: '/galeri', visible: true },
    { label: 'Dokumen', path: '/dokumen', visible: true },
    { label: 'PPDB', path: '/ppdb', visible: true },
  ],
};

export const DEFAULT_SCHOOL_PROFILE: SchoolProfile = {
  npsn: '',
  nsm: '',
  accreditation: '',
  history:
    'Madrasah Ibtidaiyah Swasta (MIS) Darussalam Wanasari bernaung di bawah Yayasan Pendidikan Islam Darussalam Tarbiyatul Qur’an (YPI-DTQ) yang berlokasi di Jl. Wanasari RT.003 RW.003 Desa Pinangsari Kecamatan Ciasem Kabupaten Subang. Sejarah lengkap perjalanan madrasah dapat dilengkapi melalui Dashboard Admin pada menu Profil Madrasah.',
  vision:
    'Terwujudnya peserta didik MIS Darussalam Wanasari yang berakhlak mulia, cerdas dalam ilmu pengetahuan, terampil, dan berprestasi berdasarkan nilai-nilai Islam.',
  mission: [
    'Menanamkan keimanan, ketakwaan, dan akhlakul karimah dalam kehidupan sehari-hari di lingkungan madrasah dan masyarakat.',
    'Menyelenggarakan pembelajaran aktif, kreatif, dan inovatif berbasis kurikulum madrasah serta penguatan literasi dan numerasi.',
    'Mengembangkan potensi akademik, keagamaan, seni, dan olahraga peserta didik melalui pembinaan terarah.',
    'Mewujudkan tata kelola madrasah yang transparan, partisipatif, dan bersinergi dengan orang tua serta masyarakat.',
  ],
  goals: [
    'Membentuk lulusan yang hafal surat-surat pendek Al-Qur’an, tertib beribadah, dan santun dalam berperilaku.',
    'Meningkatkan capaian kompetensi literasi, numerasi, dan penguasaan teknologi dasar bagi seluruh peserta didik.',
    'Menciptakan lingkungan madrasah yang bersih, aman, ramah anak, dan kondusif untuk belajar.',
  ],
  principalName: 'Kepala Madrasah MIS Darussalam',
  principalTitle: 'Kepala Madrasah Ibtidaiyah Darussalam Wanasari',
  principalGreeting:
    'Assalamu’alaikum Warahmatullahi Wabarakatuh. Selamat datang di Portal Resmi MIS Darussalam Wanasari (YPI-DTQ). Kehadiran portal digital ini merupakan wujud komitmen kami dalam menghadirkan layanan informasi madrasah yang transparan, cepat, dan mudah diakses oleh orang tua, siswa, maupun masyarakat luas. Mari bersama mewujudkan generasi yang berakhlak mulia, cerdas, dan berprestasi.',
  principalPhotoUrl: ASSETS.principalPortrait,
  organizationStructure: [
    { role: 'Ketua Yayasan (YPI-DTQ)', name: 'Dapat diatur di Dashboard Admin' },
    { role: 'Kepala Madrasah', name: 'Dapat diatur di Dashboard Admin' },
    { role: 'Wakil Kepala Bidang Kurikulum', name: 'Dapat diatur di Dashboard Admin' },
    { role: 'Wakil Kepala Bidang Kesiswaan', name: 'Dapat diatur di Dashboard Admin' },
    { role: 'Kepala Tata Usaha / Operator', name: 'Dapat diatur di Dashboard Admin' },
  ],
  facilities: [
    { name: 'Ruang Kelas Belajar', count: '6 Ruang', condition: 'Baik', description: 'Ruang belajar nyaman dengan pencahayaan alami dan sarana pembelajaran aktif.' },
    { name: 'Mushola Madrasah', count: '1 Unit', condition: 'Baik', description: 'Sarana pembiasaan shalat berjamaah, tadarus Al-Qur’an, dan kegiatan keagamaan.' },
    { name: 'Perpustakaan & Pojok Baca', count: '1 Ruang', condition: 'Baik', description: 'Koleksi buku pelajaran, buku cerita Islami, dan referensi pengetahuan umum.' },
    { name: 'Lapangan Upacara & Olahraga', count: '1 Area', condition: 'Baik', description: 'Area terbuka untuk upacara bendera, senam pagi, pramuka, dan kegiatan olahraga.' },
  ],
  updatedBy: 'system',
};
