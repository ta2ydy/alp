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
  { hex: '#1d4ed8', name: 'Lacivert / Mavi' },
  { hex: '#111827', name: 'Bitter Siyah' },
  { hex: '#ffffff', name: 'Vanilya Beyazı' },
  { hex: '#f97316', name: 'Mandalina' },
  { hex: '#10b981', name: 'Fıstık Yeşili' },
  { hex: '#7c3aed', name: 'Böğürtlen Moru' },
  { hex: '#ec4899', name: 'Pamuk Şeker' },
  { hex: '#0ea5e9', name: 'Buz Mavisi' },
  { hex: '#6b2d14', name: 'Sütlü Çikolata' },
  { hex: '#7f1d1d', name: 'Vişne Bordo' },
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
    name: 'Yaban Mersini & Limon',
    kit: {
      primaryColor: '#1d4ed8',
      secondaryColor: '#facc15',
      shortsColor: '#0f172a',
      socksColor: '#facc15',
      pattern: 'striped',
    },
  },
  {
    id: 'preset_bitter',
    name: 'Bitter & Vanilya',
    kit: {
      primaryColor: '#111827',
      secondaryColor: '#ffffff',
      shortsColor: '#111827',
      socksColor: '#ffffff',
      pattern: 'hoops',
    },
  },
  {
    id: 'preset_cikolata',
    name: 'Sütlü Çikolata & Altın',
    kit: {
      primaryColor: '#6b2d14',
      secondaryColor: '#f59e0b',
      shortsColor: '#3b1708',
      socksColor: '#f59e0b',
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
];
