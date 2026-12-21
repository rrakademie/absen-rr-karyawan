export const BRANCH_OPTIONS = [
  { code: 'BDG', name: 'Bandung', timezone: 'Asia/Jakarta' },
  { code: 'BDL', name: 'Bandar Lampung', timezone: 'Asia/Jakarta' },
  { code: 'KRW', name: 'Karawang', timezone: 'Asia/Jakarta' },
  { code: 'YOG', name: 'Yogyakarta', timezone: 'Asia/Jakarta' },
  { code: 'DPS', name: 'Bali', timezone: 'Asia/Makassar' },
]

export const DAY_OPTIONS = [
  { value: 1, label: 'Senin', short: 'Sen' },
  { value: 2, label: 'Selasa', short: 'Sel' },
  { value: 3, label: 'Rabu', short: 'Rab' },
  { value: 4, label: 'Kamis', short: 'Kam' },
  { value: 5, label: 'Jumat', short: 'Jum' },
  { value: 6, label: 'Sabtu', short: 'Sab' },
  { value: 7, label: 'Minggu', short: 'Min' },
]

export const ROLE_CONFIG = {
  // === 4 ROLE KARYAWAN (WAJIB ABSEN) ===
  guru: {
    key: 'guru',
    kind: 'employee',
    label: 'Guru',
    portalLabel: 'Portal Guru',
    basePath: '/guru',
    allowWfh: false, // Full WFO wajib WiFi kantor
    canManageWifi: false,
    supervisorLabel: 'mstr-guru',
    defaultBranch: 'BDG',
    defaultWorkMode: 'WFO',
    sampleUser: {
      name: 'Nadia Putri, S.Pd',
      initial: 'N',
      email: 'guru@rra.co.id',
      position: 'Pengajar Bahasa Jerman',
    },
  },
  fo: {
    key: 'fo',
    kind: 'employee',
    label: 'Front Office (FO)',
    portalLabel: 'Portal Front Office',
    basePath: '/fo',
    allowWfh: true,
    canManageWifi: false,
    supervisorLabel: 'mstr-aff-fo',
    defaultBranch: 'BDG',
    defaultWorkMode: 'WFO',
    wfhPlaceholder:
      'Contoh: Menghandle rekap pendaftaran siswa baru, follow up WhatsApp calon peserta, dan update jadwal front desk...',
    sampleUser: {
      name: 'Clara Salsabila',
      initial: 'C',
      email: 'fo@rra.co.id',
      position: 'Front Office Cabang',
    },
  },
  it_dev: {
    key: 'it_dev',
    kind: 'employee',
    label: 'IT / Developer',
    portalLabel: 'Portal IT / Dev',
    basePath: '/it-dev',
    allowWfh: true,
    canManageWifi: true, // Eksklusif pengatur IP WiFi cabang
    supervisorLabel: 'mstr-aff-fo',
    defaultBranch: 'BDG',
    defaultWorkMode: 'HYBRID',
    wfhPlaceholder:
      'Contoh: Menyelesaikan API absensi, migrasi database cabang, dan perbaikan bug frontend...',
    sampleUser: {
      name: 'Azizan Artiandi',
      initial: 'A',
      email: 'it_dev@rra.co.id',
      position: 'Software Engineer · Network Admin',
    },
  },
  media: {
    key: 'media',
    kind: 'employee',
    label: 'Media & Kreatif',
    portalLabel: 'Portal Media',
    basePath: '/media',
    allowWfh: true,
    canManageWifi: false,
    supervisorLabel: 'mstr-aff-fo',
    defaultBranch: 'YOG',
    defaultWorkMode: 'WFH',
    wfhPlaceholder:
      'Contoh: Editing video reels testimoni alumni, desain poster promo angkatan baru, dan penjadwalan konten...',
    sampleUser: {
      name: 'Dimas Prakoso',
      initial: 'D',
      email: 'media@rra.co.id',
      position: 'Social Media & Content',
    },
  },

  // === 5 ROLE PEMANTAU / ATASAN (TIDAK ABSEN) ===
  'mstr-guru': {
    key: 'mstr-guru',
    kind: 'management',
    label: 'Master Guru',
    portalLabel: 'Master Guru',
    shortCode: 'MG',
    basePath: '/master-guru',
    scopeRoles: ['guru'],
    scopeLabel: 'Khusus Guru',
    supportsWfh: false, // Guru hanya WFO
    sampleUser: {
      name: 'Koordinator Pengajar',
      email: 'mstr-guru@rra.co.id',
    },
  },
  'mstr-aff-fo': {
    key: 'mstr-aff-fo',
    kind: 'management',
    label: 'Master Aff-FO',
    portalLabel: 'Master Aff-FO',
    shortCode: 'MA',
    basePath: '/master-aff-fo',
    scopeRoles: ['fo', 'it_dev', 'media'],
    scopeLabel: 'FO · IT Dev · Media',
    supportsWfh: true,
    sampleUser: {
      name: 'Koordinator Operasional',
      email: 'mstr-aff-fo@rra.co.id',
    },
  },
  finance: {
    key: 'finance',
    kind: 'management',
    label: 'Finance',
    portalLabel: 'Portal Finance',
    shortCode: 'FN',
    basePath: '/finance',
    scopeRoles: ['guru', 'fo', 'it_dev', 'media'],
    scopeLabel: 'Semua Karyawan (Full Akses)',
    supportsWfh: true,
    sampleUser: {
      name: 'Finance Pusat',
      email: 'finance@rra.co.id',
    },
  },
  'gen-man': {
    key: 'gen-man',
    kind: 'management',
    label: 'General Manager',
    portalLabel: 'Portal Gen-Man',
    shortCode: 'GM',
    basePath: '/gen-man',
    scopeRoles: ['guru', 'fo', 'it_dev', 'media'],
    scopeLabel: 'Semua Karyawan (Full Akses)',
    supportsWfh: true,
    sampleUser: {
      name: 'General Manager',
      email: 'gen-man@rra.co.id',
    },
  },
  direktur: {
    key: 'direktur',
    kind: 'management',
    label: 'Direktur',
    portalLabel: 'Portal Direktur',
    shortCode: 'DR',
    basePath: '/direktur',
    scopeRoles: ['guru', 'fo', 'it_dev', 'media'],
    scopeLabel: 'Semua Karyawan (Full Akses)',
    supportsWfh: true,
    sampleUser: {
      name: 'Direktur Utama',
      email: 'direktur@rra.co.id',
    },
  },
}

