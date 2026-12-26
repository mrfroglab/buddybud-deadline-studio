import {
  BlockTemplate,
  DifficultyConfig,
  DifficultyKey,
  EmergencyActionConfig,
} from './types';

export const GRID_SIZE = 6;

export const DIFFICULTIES: Record<DifficultyKey, DifficultyConfig> = {
  SEM3: {
    key: 'SEM3',
    label: 'Semester 3',
    subtitle: 'Tugas Nirmana',
    projectCode: 'NRM-03',
    durationSec: 210, // 3.5 menit
    caffeineDecayPerSec: 1.45,
    passiveTempRisePerSec: 0.35,
    heatMultiplier: 0.78,
    crisisIntervalSec: 32,
    mentalCrisisPenalty: 8,
    badgeText: '3.5 Menit · Santai',
  },
  SEM5: {
    key: 'SEM5',
    label: 'Semester 5',
    subtitle: 'Studio Perancangan',
    projectCode: 'SPA-05',
    durationSec: 180, // 3 menit
    caffeineDecayPerSec: 1.9,
    passiveTempRisePerSec: 0.65,
    heatMultiplier: 1.0,
    crisisIntervalSec: 25,
    mentalCrisisPenalty: 12,
    badgeText: '3.0 Menit · Standar',
  },
  TA: {
    key: 'TA',
    label: 'Semester Akhir',
    subtitle: 'Tugas Akhir / Skripsi',
    projectCode: 'TA-01',
    durationSec: 150, // 2.5 menit
    caffeineDecayPerSec: 2.35,
    passiveTempRisePerSec: 0.95,
    heatMultiplier: 1.28,
    crisisIntervalSec: 20,
    mentalCrisisPenalty: 16,
    badgeText: '2.5 Menit · Brutal',
  },
};

export const BLOCK_TEMPLATES: BlockTemplate[] = [
  {
    type: 'massa',
    name: 'Massa Bangunan Utama',
    shortName: 'Massa',
    matrix: [
      [1, 1],
      [1, 1],
    ],
    progressValue: 15,
    heatCost: 8,
    mentalBonus: 0,
    fillClass: 'bg-amber-600',
    borderClass: 'border-amber-950',
    textClass: 'text-amber-950',
    accentHex: '#d97706',
    description: '+15% Progress',
  },
  {
    type: 'sirkulasi',
    name: 'Koridor & Sirkulasi',
    shortName: 'Koridor',
    matrix: [[1, 1, 1]],
    progressValue: 10,
    heatCost: 5,
    mentalBonus: 0,
    fillClass: 'bg-slate-300',
    borderClass: 'border-slate-900',
    textClass: 'text-slate-900',
    accentHex: '#cbd5e1',
    description: '+10% Progress',
  },
  {
    type: 'vegetasi',
    name: 'Ruang Terbuka Hijau',
    shortName: 'RTH',
    matrix: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
    progressValue: 12,
    heatCost: 4,
    mentalBonus: 8,
    fillClass: 'bg-emerald-500',
    borderClass: 'border-emerald-950',
    textClass: 'text-emerald-950',
    accentHex: '#10b981',
    description: '+12% · -Stres',
  },
  {
    type: 'atap',
    name: 'Atap Bentang Lebar',
    shortName: 'Atap',
    matrix: [
      [1, 1, 1],
      [0, 1, 0],
    ],
    progressValue: 15,
    heatCost: 9,
    mentalBonus: 0,
    fillClass: 'bg-sky-500',
    borderClass: 'border-sky-950',
    textClass: 'text-sky-950',
    accentHex: '#0ea5e9',
    description: '+15% Progress',
  },
  {
    type: 'furnitur',
    name: 'Skala Manusia & Furnitur',
    shortName: 'Skala',
    matrix: [[1]],
    progressValue: 5,
    heatCost: 2,
    mentalBonus: 2,
    fillClass: 'bg-rose-400',
    borderClass: 'border-rose-950',
    textClass: 'text-rose-950',
    accentHex: '#fb7185',
    description: '+5% · Celah 1x1',
  },
];

export const EMERGENCY_ACTIONS: EmergencyActionConfig[] = [
  {
    key: 'kopi',
    label: 'Kopi Sachet',
    hotkey: '1',
    cooldownSec: 12,
    effectText: '+30% Kafein',
    costText: '-5% Mental',
    accentClass: 'bg-amber-100 hover:bg-amber-200 border-amber-950',
  },
  {
    key: 'kipas',
    label: 'Kipas & Es',
    hotkey: '2',
    cooldownSec: 15,
    effectText: '-35% Suhu',
    costText: '-3 dtk waktu',
    accentClass: 'bg-sky-100 hover:bg-sky-200 border-sky-950',
  },
  {
    key: 'lem',
    label: 'Lem Korea',
    hotkey: '3',
    cooldownSec: 20,
    effectText: 'Tambal 2 Blok',
    costText: '-10% Mental',
    accentClass: 'bg-yellow-100 hover:bg-yellow-200 border-yellow-950',
  },
  {
    key: 'musik',
    label: 'Lo-Fi / Koplo',
    hotkey: '4',
    cooldownSec: 18,
    effectText: '+25% Mental',
    costText: 'Rem Kafein 8d',
    accentClass: 'bg-emerald-100 hover:bg-emerald-200 border-emerald-950',
  },
];

export const DOSBING_MESSAGES = [
  'Bisa revisi dikit? Coba gubahan massanya diputar 45 derajat biar lebih dinamis.',
  'Saya lihat-lihat kok kurang "berbicara dengan tapak" ya? Bongkar dua sisi dulu.',
  'Skala manusianya kok kayak melayang? Sekalian ubah orientasi bangunan ya.',
  'Konsepnya bagus, tapi tolong mulai dari denah lantai 1 lagi biar jujur secara struktur.',
  'Bisa ketemu jam 07:05? Saya mau cek ulang maket yang sudah dipotong ulang.',
  'Atapnya terasa "berat". Coba diganti metafora angin malam, ya. Semangat!',
];

export const STORAGE_KEY_CERTIFICATES = 'deadline_studio_certificates_v1';
export const STORAGE_KEY_MUTED = 'deadline_studio_muted_v1';

export const GAME_OVER_COPY = {
  BLACKOUT: {
    code: 'STATUS: 0% KAFEIN',
    title: 'Ketiduran di Meja Sidang',
    subtitle: 'Kepala mendarat mulus di atas pohon maket kering.',
    flavor:
      'Penguji sempat mengira pose tidurmu adalah instalasi seni kontemporer bertema "Manusia & Kelelahan Urban". Sayangnya sidang tetap dianggap gagal.',
    advice: 'Lain kali seruput Kopi Sachet atau setel Playlist Lo-Fi / Koplo lebih cepat!',
  },
  BSOD: {
    code: 'STOP_CODE: AUTOSAVE_NOT_FOUND_0x000H1',
    title: 'Laptop Blue Screen Sebelum Presentasi',
    subtitle: 'File TA_FINAL_FIX_REVISI_BENERAN_99.3dm corrupt total.',
    flavor:
      'Suhu laptop menembus 100°C sampai kipasnya bunyi kayak pesawat takeoff. Semua renderan 3 jam terakhir menguap bersama bau plastik gosong.',
    advice: 'Jangan terlalu nekat klik Render tanpa menyalakan Kipas & Es Batu!',
  },
  BURNOUT: {
    code: 'STATUS: 0% MENTAL',
    title: 'Menyerah & Banting Maket',
    subtitle: 'Penggaris skala melayang ke arah tumpukan kertas kalkir.',
    flavor:
      'Setelah jari lengket Lem Korea dan Dosbing chat "revisi dikit" untuk kesekian kalinya, kamu memutuskan membuka tab pencarian "Cara Daftar Jurusan Ilmu Komunikasi".',
    advice: 'Selipkan blok Vegetasi (RTH) dan dengarkan Playlist Lo-Fi / Koplo buat jaga kewarasan.',
  },
  TIMEOUT: {
    code: '07:00 WIB · SIDANG DIMULAI',
    title: 'Telat Masuk Ruang Sidang',
    subtitle: 'Nama kamu sudah dipanggil 3 kali oleh panitia.',
    flavor:
      'Tangan masih penuh serbuk gabus maket, lem belum kering, dan tukang print belum buka. Penguji menutup pintu ruangan dengan tatapan kecewa.',
    advice: 'Incar baris/kolom penuh (Approved +20%) dan Cross-Ventilation Combo (+5%)!',
  },
};
