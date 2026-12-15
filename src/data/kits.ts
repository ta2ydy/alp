import { KitPatternId, TeamKitConfig } from '../types/game';

export const DEFAULT_TEAM_KIT: TeamKitConfig = {
  primaryColor: '#e11d48',
  secondaryColor: '#facc15',
  shortsColor: '#1e1b4b',
  socksColor: '#facc15',
  pattern: 'striped',
};

export interface KitPatternMeta {
  id: KitPatternId;
  label: string;
  description: string;
}

export const KIT_PATTERNS: KitPatternMeta[] = [
  { id: 'striped', label: 'Çubuklu', description: 'Klasik dikey çubuklu efsane forma' },
  { id: 'halved', label: 'Parçalı', description: 'İki renkli klasik parçalı tasarım' },
  { id: 'hoops', label: 'Yatay Çizgili', description: 'Geniş yatay çember şeritler' },
  { id: 'sash', label: 'Çapraz Kuşak', description: 'Omuzdan bele uzanan şık kuşak' },
  { id: 'chevron', label: 'V Şevron', description: 'Göğüste dinamik V desen' },
  { id: 'classic', label: 'Düz Klasik', description: 'Sade ana renk ve kenar şeritleri' },
];

export interface KitColorSwatch {
  hex: string;
  name: string;
}

export const KIT_COLOR_SWATCHES: KitColorSwatch[] = [
  { hex: '#e11d48', name: 'Çilek Kırmızısı' },
  { hex: '#facc15', name: 'Limon Sarısı' },
  { hex: '#1d4ed8', name: 'Kraliyet Mavisi' },
  { hex: '#1e1b4b', name: 'Koyu Lacivert' },
  { hex: '#111827', name: 'Bitter Siyah' },
  { hex: '#ffffff', name: 'Vanilya Beyazı' },
  { hex: '#f97316', name: 'Mandalina Turuncusu' },
  { hex: '#d97706', name: 'Altın Karamel' },
  { hex: '#10b981', name: 'Fıstık Yeşili' },
  { hex: '#84cc16', name: 'Limonata Neon' },
  { hex: '#06b6d4', name: 'Turkuaz Şeker' },
  { hex: '#0ea5e9', name: 'Buz Mavisi' },
  { hex: '#7c3aed', name: 'Böğürtlen Moru' },
  { hex: '#a855f7', name: 'Lavanta Şekeri' },
  { hex: '#ec4899', name: 'Pamuk Şeker' },
  { hex: '#7f1d1d', name: 'Vişne Bordo' },
  { hex: '#6b2d14', name: 'Sütlü Çikolata' },
  { hex: '#fef3c7', name: 'Krem Şanti' },
];

export interface KitPreset {
  id: string;
  name: string;
  kit: TeamKitConfig;
}

export const KIT_PRESETS: KitPreset[] = [
  {
    id: 'preset_tatli',
    name: 'Tatlı İmparatorluk',
    kit: {
      primaryColor: '#e11d48',
      secondaryColor: '#facc15',
      shortsColor: '#1e1b4b',
      socksColor: '#facc15',
      pattern: 'striped',
    },
  },
  {
    id: 'preset_parcali',
    name: 'Karamel & Vişne Parçalı',
    kit: {
      primaryColor: '#991b1b',
      secondaryColor: '#facc15',
      shortsColor: '#ffffff',
      socksColor: '#991b1b',
      pattern: 'halved',
    },
  },
  {
    id: 'preset_lacivert',
    name: 'Sarı & Koyu Lacivert',
    kit: {
      primaryColor: '#facc15',
      secondaryColor: '#1e1b4b',
      shortsColor: '#1e1b4b',
      socksColor: '#facc15',
      pattern: 'striped',
    },
  },
  {
    id: 'preset_bordomavi',
    name: 'Vişne Bordo & Buz Mavisi',
    kit: {
      primaryColor: '#7f1d1d',
      secondaryColor: '#0ea5e9',
      shortsColor: '#7f1d1d',
      socksColor: '#0ea5e9',
      pattern: 'halved',
    },
  },
  {
    id: 'preset_kartal',
    name: 'Kırmızı & Vanilya Kuşak',
    kit: {
      primaryColor: '#e11d48',
      secondaryColor: '#ffffff',
      shortsColor: '#ffffff',
      socksColor: '#e11d48',
      pattern: 'sash',
    },
  },
  {
    id: 'preset_bitter',
    name: 'Bitter & Vanilya Çizgili',
    kit: {
      primaryColor: '#111827',
      secondaryColor: '#ffffff',
      shortsColor: '#111827',
      socksColor: '#ffffff',
      pattern: 'hoops',
    },
  },
  {
    id: 'preset_gece_pembe',
    name: 'Gece Siyahı & Pamuk Şeker',
    kit: {
      primaryColor: '#111827',
      secondaryColor: '#ec4899',
      shortsColor: '#111827',
      socksColor: '#ec4899',
      pattern: 'chevron',
    },
  },
  {
    id: 'preset_turkuaz',
    name: 'Turkuaz & Altın Karamel',
    kit: {
      primaryColor: '#06b6d4',
      secondaryColor: '#d97706',
      shortsColor: '#1e1b4b',
      socksColor: '#06b6d4',
      pattern: 'hoops',
    },
  },
  {
    id: 'preset_cikolata',
    name: 'Sütlü Çikolata & Altın',
    kit: {
      primaryColor: '#6b2d14',
      secondaryColor: '#facc15',
      shortsColor: '#3b1708',
      socksColor: '#facc15',
      pattern: 'sash',
    },
  },
  {
    id: 'preset_fistik',
    name: 'Antep Fıstığı & Buz',
    kit: {
      primaryColor: '#10b981',
      secondaryColor: '#0ea5e9',
      shortsColor: '#064e3b',
      socksColor: '#ffffff',
      pattern: 'chevron',
    },
  },
  {
    id: 'preset_bogurtlen',
    name: 'Böğürtlen & Limonata',
    kit: {
      primaryColor: '#7c3aed',
      secondaryColor: '#84cc16',
      shortsColor: '#1e1b4b',
      socksColor: '#84cc16',
      pattern: 'striped',
    },
  },
  {
    id: 'preset_krem',
    name: 'Krem Şanti & Mandalina',
    kit: {
      primaryColor: '#fef3c7',
      secondaryColor: '#f97316',
      shortsColor: '#6b2d14',
      socksColor: '#f97316',
      pattern: 'classic',
    },
  },
];
