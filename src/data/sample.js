import avatarUrl from '../assets/avatar.jpg';
import { todayISO, uid } from '../lib/helpers';

export const STORAGE_KEY = 'lamarin-data-v1';
export const BANNER_KEY = 'lamarin-banner-v1';

export const ACCENTS = [
  { name: 'Navy', hex: '#1E3A5F' },
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Teal', hex: '#0F766E' },
  { name: 'Burgundy', hex: '#8C2F39' },
  { name: 'Hijau Hutan', hex: '#2F5D50' },
  { name: 'Charcoal', hex: '#2B2D42' },
];

export const TEMPLATES = [
  {
    id: 'profesional',
    name: 'Profesional',
    tagline: 'Dua kolom dengan sidebar tegas. Cocok untuk lamaran korporat dan industri.',
    swatch: 'linear-gradient(100deg, #1E3A5F 0 34%, #ffffff 34% 100%)',
    accent: '#1E3A5F',
    short: 'Dua kolom, sidebar tegas',
    badge: 'Terpopuler',
  },
  {
    id: 'modern',
    name: 'Modern',
    tagline: 'Satu kolom bersih dengan aksen warna. Ramah untuk startup dan posisi kreatif.',
    swatch: 'linear-gradient(180deg, #4F46E5 0 8%, #ffffff 8% 100%)',
    accent: '#4F46E5',
    short: 'Satu kolom, aksen warna',
    badge: '',
  },
  {
    id: 'minimalis',
    name: 'Minimalis',
    tagline: 'Tanpa foto dan ikon, satu kolom. Paling aman untuk sistem ATS.',
    swatch: 'linear-gradient(180deg, #2B2D42 0 3%, #ffffff 3% 100%)',
    accent: '#2B2D42',
    short: 'Satu kolom, tanpa foto',
    badge: 'ATS-friendly',
  },
  {
    id: 'kreatif',
    name: 'Kreatif',
    tagline: 'Foto besar dan warna lembut. Bikin profil terlihat lebih hidup.',
    swatch: 'linear-gradient(100deg, #DDEBE7 0 36%, #FCFBF8 36% 100%)',
    accent: '#0F766E',
    short: 'Foto besar, warna lembut',
    badge: '',
  },
  {
    id: 'generik',
    name: 'Generik',
    tagline: 'Format resmi Indonesia: hitam-putih, serif, daftar riwayat hidup bernomor. Mirip lamaran kerja SMK dan instansi.',
    swatch: 'linear-gradient(180deg, #ffffff 0 28%, #1F2937 28% 34%, #ffffff 34% 100%)',
    accent: '#1F2937',
    short: 'Format resmi Indonesia, hitam-putih',
    font: 'serif',
    badge: 'Format Indonesia',
  },
  {
    id: 'eksekutif',
    name: 'Eksekutif',
    tagline: 'Satu kolom formal dengan garis aksen dan tanggal di kolom kiri. Cocok untuk posisi manajerial, admin, dan instansi.',
    swatch: 'linear-gradient(180deg, #8C2F39 0 5%, #ffffff 5% 100%)',
    accent: '#8C2F39',
    short: 'Satu kolom formal, garis aksen',
    font: 'serif',
    badge: '',
  },
  {
    id: 'klasik',
    name: 'Klasik',
    tagline: 'Gaya surat resmi klasik dengan emblem inisial, garis ganda, dan serif hangat. Cocok untuk instansi, sekolah, dan perusahaan formal.',
    swatch: 'linear-gradient(180deg, #ffffff 0 26%, #7A5C2E 26% 31%, #ffffff 31% 100%)',
    accent: '#7A5C2E',
    short: 'Klasik serif, emblem & garis ganda',
    font: 'serif',
    badge: 'Formal',
  },
  {
    id: 'karir',
    name: 'Karir',
    tagline: 'Satu kolom tegas dengan bilah aksen samping dan nama besar. Cocok untuk profesional, teknisi, dan posisi lapangan.',
    swatch: 'linear-gradient(100deg, #0F3D3E 0 6%, #ffffff 6% 100%)',
    accent: '#0F3D3E',
    short: 'Bilah samping, nama besar',
    badge: '',
  },
];

export const FONTS = [
  { id: 'jakarta', name: 'Plus Jakarta Sans', short: 'Jakarta', desc: 'Modern & bersih' },
  { id: 'inter', name: 'Inter', short: 'Inter', desc: 'Netral & mudah dibaca' },
  { id: 'serif', name: 'Source Serif 4', short: 'Serif', desc: 'Formal & klasik' },
];

export const DENSITIES = [
  { id: 'rapat', name: 'Rapat', desc: 'Untuk isi yang panjang' },
  { id: 'normal', name: 'Normal', desc: 'Seimbang dan nyaman dibaca' },
  { id: 'lega', name: 'Lega', desc: 'Lebih lapang, untuk isi singkat' },
];

export const CLOSING_ALIGNS = [
  { id: 'left', name: 'Kiri' },
  { id: 'center', name: 'Tengah' },
  { id: 'right', name: 'Kanan' },
];

export const SECTION_FONTS = [
  { id: 'inherit', name: 'Ikuti dokumen' },
  { id: 'jakarta', name: 'Plus Jakarta Sans' },
  { id: 'inter', name: 'Inter' },
  { id: 'serif', name: 'Source Serif 4' },
  { id: 'arial', name: 'Arial' },
  { id: 'times', name: 'Times New Roman' },
];

export const TYPO_SECTIONS = [
  { key: 'name', label: 'Nama' },
  { key: 'heading', label: 'Judul & subjudul' },
  { key: 'body', label: 'Isi CV' },
  { key: 'letter', label: 'Isi surat lamaran' },
  { key: 'signature', label: 'Salam penutup & tanda tangan' },
];

export const DEFAULT_TYPOGRAPHY = Object.fromEntries(
  TYPO_SECTIONS.map(({ key }) => [key, { font: 'inherit', size: '' }])
);

export const DEFAULT_SETTINGS = {
  template: 'profesional',
  accent: '#1E3A5F',
  font: 'jakarta',
  density: 'normal',
  closingAlign: 'right',
  typography: { ...DEFAULT_TYPOGRAPHY },
};

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

export function createNewItem(type) {
  if (type === 'education') {
    return {
      id: uid(),
      degree: 'S1',
      major: '',
      school: '',
      startYear: '',
      endYear: '',
      grade: '',
      description: '',
    };
  }
  if (type === 'experience') {
    return {
      id: uid(),
      role: '',
      company: '',
      location: '',
      startMonth: '',
      endMonth: '',
      current: false,
      description: '',
    };
  }
  if (type === 'certification') {
    return { id: uid(), name: '', issuer: '', year: '' };
  }
  if (type === 'language') {
    return { id: uid(), name: '', level: 'Menengah' };
  }
  return { id: uid() };
}

export function createEmptyData() {
  return {
    cvTitle: 'CV Tanpa Judul',
    coverTitle: 'Surat Lamaran Tanpa Judul',
    profile: {
      fullName: '',
      headline: '',
      email: '',
      phone: '',
      city: '',
      address: '',
      birthDate: '',
      gender: '',
      maritalStatus: '',
      nationality: 'Indonesia',
      religion: '',
      postalCode: '',
      linkedin: '',
      photo: '',
      photoZoom: 1,
      photoRotate: 0,
      photoX: 0,
      photoY: 0,
    },
    summary: '',
    education: [],
    experience: [],
    skills: [],
    languages: [],
    certifications: [],
    cover: {
      company: '',
      position: '',
      recipientName: '',
      recipientTitle: '',
      companyAddress: '',
      city: '',
      date: todayISO(),
      subject: '',
      greeting: 'Dengan hormat,',
      body: '',
      closing: 'Hormat saya,',
    },
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createSampleData() {
  const base = createEmptyData();
  return {
    ...base,
    cvTitle: 'CV Lamaran Kerja',
    coverTitle: 'Surat Lamaran Kerja',
    profile: {
      ...base.profile,
      fullName: 'Rizky Pratama',
      headline: 'Teknisi Mesin & Operator Produksi',
      email: 'rizky.pratama@email.com',
      phone: '0812-3456-7890',
      city: 'Sidoarjo',
      address: 'Perum Griya Asri Blok C-12',
      birthDate: '1997-05-08',
      gender: 'Laki-laki',
      maritalStatus: 'Belum menikah',
      nationality: 'Indonesia',
      religion: 'Islam',
      postalCode: '61257',
      linkedin: 'linkedin.com/in/rizkypratama',
      photo: avatarUrl,
    },
    summary:
      'Teknisi mesin dengan pengalaman lebih dari 5 tahun di industri manufaktur. Terbiasa mengoperasikan mesin produksi, membaca gambar teknik, dan menjaga kualitas hasil kerja sesuai standar K3. Teliti, disiplin, dan siap bekerja dalam tim untuk mencapai target produksi.',
    education: [
      {
        id: 'edu-1',
        degree: 'SMK',
        major: 'Teknik Mesin',
        school: 'SMK YPM 1 Taman',
        startYear: '2013',
        endYear: '2016',
        grade: 'Nilai 84,5/100',
        description: '',
      },
      {
        id: 'edu-2',
        degree: 'SMP',
        major: '',
        school: 'SMP Negeri 1 Taman',
        startYear: '2010',
        endYear: '2013',
        grade: '',
        description: '',
      },
    ],
    experience: [
      {
        id: 'exp-1',
        role: 'Operator Cutting Machine',
        company: 'PT Mecco Inox Prima',
        location: 'Sidoarjo',
        startMonth: '2021-02',
        endMonth: '',
        current: true,
        description:
          '- Mengoperasikan mesin cutting dan bending sesuai spesifikasi gambar teknik.\n- Melakukan pengecekan dimensi produk sebelum masuk tahap perakitan.\n- Menjaga target produksi harian serta menerapkan prosedur K3 di area kerja.',
      },
      {
        id: 'exp-2',
        role: 'Quality Checker',
        company: 'PT Temprina Jawa Pos Grup',
        location: 'Sidoarjo',
        startMonth: '2018-08',
        endMonth: '2021-01',
        current: false,
        description:
          '- Memeriksa kualitas produk jadi berdasarkan standar perusahaan.\n- Mencatat temuan cacat produksi dan melaporkannya kepada supervisor.\n- Membantu tim packing saat permintaan pengiriman meningkat.',
      },
      {
        id: 'exp-3',
        role: 'Staf Packing',
        company: 'CV Rahmat Jaya',
        location: 'Sidoarjo',
        startMonth: '2016-06',
        endMonth: '2018-07',
        current: false,
        description:
          '- Mengemas produk sesuai standar pengiriman dan label perusahaan.\n- Menyusun barang di area gudang agar mudah didistribusikan.',
      },
    ],
    skills: [
      'Mesin Bubut & Milling',
      'Quality Control',
      'Pneumatik & Hidrolik',
      'Pembacaan Gambar Teknik',
      'K3 (Keselamatan Kerja)',
      'Microsoft Office',
    ],
    languages: [
      { id: 'lang-1', name: 'Bahasa Indonesia', level: 'Native' },
      { id: 'lang-2', name: 'Bahasa Inggris', level: 'Menengah' },
    ],
    certifications: [
      { id: 'cert-1', name: 'Sertifikat Kompetensi Teknisi Mesin', issuer: 'BNSP', year: '2017' },
      { id: 'cert-2', name: 'Pelatihan K3 Industri Manufaktur', issuer: 'Kemnaker RI', year: '2022' },
    ],
    cover: {
      ...base.cover,
      company: 'PT Sinar Teknologi Nusantara',
      position: 'Operator Produksi',
      recipientName: 'Bapak Hendra Wijaya',
      recipientTitle: 'Manajer HRD',
      companyAddress: 'Jl. Raya Industri No. 45, Sidoarjo, Jawa Timur 61252',
      city: 'Sidoarjo',
      subject: 'Permohonan Lamaran Pekerjaan sebagai Operator Produksi',
      greeting: 'Dengan hormat,',
      body: [
        'Berdasarkan informasi lowongan kerja yang saya peroleh, saya ingin mengajukan lamaran untuk posisi Operator Produksi di PT Sinar Teknologi Nusantara.',
        'Saya adalah lulusan SMK Teknik Mesin SMK YPM 1 Taman yang memiliki pengalaman sebagai Operator Cutting Machine di PT Mecco Inox Prima. Selama bekerja, saya terbiasa mengoperasikan mesin produksi, membaca gambar teknik, dan menjaga kualitas produk sesuai standar.',
        'Saya juga menguasai Quality Control, K3 (Keselamatan Kerja), dan kerja sama tim. Saya yakin pengalaman serta keterampilan tersebut dapat memberikan kontribusi positif bagi perusahaan Bapak/Ibu.',
        'Besar harapan saya untuk mendapatkan kesempatan wawancara dan menjelaskan kemampuan saya lebih lanjut. Terima kasih atas waktu dan perhatian Bapak/Ibu.',
      ].join('\n\n'),
      closing: 'Hormat saya,',
    },
  };
}

function normalizeList(value, type) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({ ...createNewItem(type), ...item, id: item.id || uid() }));
}

/**
 * Merge imported or stored data with a complete, safe shape.
 */
export function normalizeData(raw) {
  const base = createEmptyData();
  if (!raw || typeof raw !== 'object') return base;

  const rawProfile = raw.profile && typeof raw.profile === 'object' ? raw.profile : {};
  const rawCover = raw.cover && typeof raw.cover === 'object' ? raw.cover : {};
  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const settings = { ...base.settings, ...rawSettings, typography: base.settings.typography };

  if (!TEMPLATES.some((t) => t.id === settings.template)) settings.template = base.settings.template;
  if (!FONTS.some((f) => f.id === settings.font)) settings.font = base.settings.font;
  if (!DENSITIES.some((d) => d.id === settings.density)) settings.density = base.settings.density;
  if (!CLOSING_ALIGNS.some((a) => a.id === settings.closingAlign)) settings.closingAlign = base.settings.closingAlign;
  if (!ACCENTS.some((a) => a.hex.toLowerCase() === String(settings.accent).toLowerCase())) {
    settings.accent = getTemplate(settings.template).accent;
  }

  const rawTypo = rawSettings.typography && typeof rawSettings.typography === 'object' ? rawSettings.typography : {};
  const typography = {};
  TYPO_SECTIONS.forEach(({ key }) => {
    const item = rawTypo[key] && typeof rawTypo[key] === 'object' ? rawTypo[key] : {};
    const font = SECTION_FONTS.some((f) => f.id === item.font) ? item.font : 'inherit';
    const numeric = Number(item.size);
    const size = Number.isFinite(numeric) && numeric >= 6 && numeric <= 40 ? Math.round(numeric * 10) / 10 : '';
    typography[key] = { font, size };
  });
  settings.typography = typography;

  const photoZoom = Number(rawProfile.photoZoom);
  const photoRotate = Number(rawProfile.photoRotate);
  const photoX = Number(rawProfile.photoX);
  const photoY = Number(rawProfile.photoY);
  rawProfile.photoZoom = Number.isFinite(photoZoom) ? Math.min(3, Math.max(1, photoZoom)) : 1;
  rawProfile.photoRotate = Number.isFinite(photoRotate) ? Math.min(180, Math.max(-180, photoRotate)) : 0;
  rawProfile.photoX = Number.isFinite(photoX) ? Math.min(80, Math.max(-80, photoX)) : 0;
  rawProfile.photoY = Number.isFinite(photoY) ? Math.min(80, Math.max(-80, photoY)) : 0;

  return {
    ...base,
    ...raw,
    cvTitle: typeof raw.cvTitle === 'string' ? raw.cvTitle : base.cvTitle,
    coverTitle: typeof raw.coverTitle === 'string' ? raw.coverTitle : base.coverTitle,
    profile: { ...base.profile, ...rawProfile },
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    education: normalizeList(raw.education, 'education'),
    experience: normalizeList(raw.experience, 'experience'),
    certifications: normalizeList(raw.certifications, 'certification'),
    languages: normalizeList(raw.languages, 'language'),
    skills: Array.isArray(raw.skills) ? raw.skills.filter((s) => typeof s === 'string' && s.trim()) : [],
    cover: { ...base.cover, ...rawCover },
    settings,
  };
}

export function loadData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleData();
    return normalizeData(JSON.parse(raw));
  } catch {
    return createSampleData();
  }
}
