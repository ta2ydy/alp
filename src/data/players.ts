import { DraftOpponent, PlayerCardData, StoreListing, TournamentOpponent, ZoneRole } from '../types/game';

export const TEAM_GEN_CAP = 130;

export const FORMATION_SLOTS: Array<{
  slotIndex: number;
  label: string;
  preferredPos: string;
  role: ZoneRole;
  xPct: number;
  yPct: number;
}> = [
  { slotIndex: 0, label: 'KL', preferredPos: 'KL', role: 'GK', xPct: 50, yPct: 86 },
  { slotIndex: 1, label: 'SL-STP', preferredPos: 'STP', role: 'DEF', xPct: 24, yPct: 68 },
  { slotIndex: 2, label: 'STP', preferredPos: 'STP', role: 'DEF', xPct: 50, yPct: 71 },
  { slotIndex: 3, label: 'SĞ-STP', preferredPos: 'STP', role: 'DEF', xPct: 76, yPct: 68 },
  { slotIndex: 4, label: 'SL-MO', preferredPos: 'MO', role: 'MID', xPct: 18, yPct: 47 },
  { slotIndex: 5, label: 'MO', preferredPos: 'MO', role: 'MID', xPct: 39, yPct: 50 },
  { slotIndex: 6, label: 'MO', preferredPos: 'MO', role: 'MID', xPct: 61, yPct: 50 },
  { slotIndex: 7, label: 'MOO', preferredPos: 'MOO', role: 'MID', xPct: 82, yPct: 47 },
  { slotIndex: 8, label: 'SLK', preferredPos: 'SLK', role: 'FWD', xPct: 22, yPct: 22 },
  { slotIndex: 9, label: 'SNT', preferredPos: 'SNT', role: 'FWD', xPct: 50, yPct: 16 },
  { slotIndex: 10, label: 'SĞK', preferredPos: 'SĞK', role: 'FWD', xPct: 78, yPct: 22 },
];

export const STARTER_PLAYERS: PlayerCardData[] = [
  {
    id: 'starter_tulumba',
    name: 'Tulumba Ter Stegen',
    position: 'KL',
    role: 'GK',
    jerseyNumber: 1,
    baseGen: 106,
    gen: 106,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Çıtır Şerbetli Kaleci',
    skinTone: '#f4c7a1',
    hairColor: '#5c3a21',
    hairStyle: 'short',
    accentColor: '#f59e0b',
    speedStat: 92,
    shootStat: 84,
    passStat: 98,
  },
  {
    id: 'starter_sekerpare',
    name: 'Şekerpare Silva',
    position: 'SLB',
    role: 'DEF',
    jerseyNumber: 6,
    baseGen: 103,
    gen: 103,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Bademli Sol Duvar',
    skinTone: '#e8b38c',
    hairColor: '#241a16',
    hairStyle: 'sweatband',
    accentColor: '#fbbf24',
    speedStat: 104,
    shootStat: 88,
    passStat: 102,
  },
  {
    id: 'starter_revani',
    name: 'Revani Ramos',
    position: 'STP',
    role: 'DEF',
    jerseyNumber: 4,
    baseGen: 109,
    gen: 109,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Limonlu Savunma Lideri',
    skinTone: '#eab996',
    hairColor: '#2c1e16',
    hairStyle: 'spiky',
    accentColor: '#f97316',
    speedStat: 102,
    shootStat: 95,
    passStat: 100,
  },
  {
    id: 'starter_asure',
    name: 'Aşure Alaba',
    position: 'STP',
    role: 'DEF',
    jerseyNumber: 27,
    baseGen: 105,
    gen: 105,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Narlı Süper Stoper',
    skinTone: '#8d583b',
    hairColor: '#1b1412',
    hairStyle: 'curly',
    accentColor: '#ec4899',
    speedStat: 106,
    shootStat: 92,
    passStat: 104,
  },
  {
    id: 'starter_kazandibi',
    name: 'Kazandibi Kante',
    position: 'MO',
    role: 'MID',
    jerseyNumber: 7,
    baseGen: 108,
    gen: 108,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Karamelli Dinamik Motor',
    skinTone: '#7a4b31',
    hairColor: '#181210',
    hairStyle: 'short',
    accentColor: '#38bdf8',
    speedStat: 110,
    shootStat: 94,
    passStat: 109,
  },
  {
    id: 'starter_kunefe',
    name: 'Künefe Kroos',
    position: 'MO',
    role: 'MID',
    jerseyNumber: 8,
    baseGen: 110,
    gen: 110,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Fıstıklı Pas Maestrosu',
    skinTone: '#f8d2b6',
    hairColor: '#c79248',
    hairStyle: 'short',
    accentColor: '#22c55e',
    speedStat: 98,
    shootStat: 107,
    passStat: 116,
  },
  {
    id: 'starter_gullac',
    name: 'Güllaç Gavi',
    position: 'MO',
    role: 'MID',
    jerseyNumber: 30,
    baseGen: 102,
    gen: 102,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Gül Sulu Genç Yetenek',
    skinTone: '#f2c6a5',
    hairColor: '#3b281e',
    hairStyle: 'spiky',
    accentColor: '#fb7185',
    speedStat: 105,
    shootStat: 96,
    passStat: 106,
  },
  {
    id: 'starter_baklava',
    name: 'Baklava Benzema',
    position: 'MOO',
    role: 'MID',
    jerseyNumber: 9,
    baseGen: 111,
    gen: 111,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: '40 Kat Altın Oyun Kurucu',
    skinTone: '#dfb08c',
    hairColor: '#241a15',
    hairStyle: 'short',
    accentColor: '#facc15',
    speedStat: 108,
    shootStat: 114,
    passStat: 110,
  },
  {
    id: 'starter_sutlac',
    name: 'Sütlaç Son',
    position: 'SLK',
    role: 'FWD',
    jerseyNumber: 77,
    baseGen: 108,
    gen: 108,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Fırınlanmış Hızlı Kanat',
    skinTone: '#f1c69e',
    hairColor: '#1b1817',
    hairStyle: 'sweatband',
    accentColor: '#a855f7',
    speedStat: 115,
    shootStat: 110,
    passStat: 104,
  },
  {
    id: 'starter_helva',
    name: 'Helva Haaland',
    position: 'SNT',
    role: 'FWD',
    jerseyNumber: 11,
    baseGen: 112,
    gen: 112,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'İrmikli Güçlü Golcü',
    skinTone: '#fae0cb',
    hairColor: '#e9c46a',
    hairStyle: 'bun',
    accentColor: '#f43f5e',
    speedStat: 114,
    shootStat: 118,
    passStat: 98,
  },
  {
    id: 'starter_lokum',
    name: 'Lokum Lukaku',
    position: 'SĞK',
    role: 'FWD',
    jerseyNumber: 90,
    baseGen: 104,
    gen: 104,
    maxGen: 126,
    rarity: 'standard',
    dessertTheme: 'Pudra Şekerli Fırtına',
    skinTone: '#6f422b',
    hairColor: '#17110f',
    hairStyle: 'curly',
    accentColor: '#14b8a6',
    speedStat: 106,
    shootStat: 110,
    passStat: 96,
  },
];

export const STORE_PLAYERS: PlayerCardData[] = [
  // 120 GEN Stars (10 Gold Chocolate)
  {
    id: 'star_karamel_ronaldo',
    name: 'Karamel Ronaldo',
    position: 'SNT',
    role: 'FWD',
    jerseyNumber: 7,
    baseGen: 120,
    gen: 120,
    maxGen: 126,
    rarity: 'star',
    dessertTheme: 'Altın Soslu Süper Golcü',
    skinTone: '#e7b18a',
    hairColor: '#261a14',
    hairStyle: 'spiky',
    accentColor: '#f59e0b',
    speedStat: 123,
    shootStat: 126,
    passStat: 114,
  },
  {
    id: 'star_fistikli_messi',
    name: 'Fıstıklı Messi',
    position: 'SĞK',
    role: 'FWD',
    jerseyNumber: 10,
    baseGen: 120,
    gen: 120,
    maxGen: 126,
    rarity: 'star',
    dessertTheme: 'Antep Fıstıklı Çalım Ustası',
    skinTone: '#f2c9aa',
    hairColor: '#3a281e',
    hairStyle: 'short',
    accentColor: '#22c55e',
    speedStat: 122,
    shootStat: 124,
    passStat: 126,
  },
  {
    id: 'star_gofretinho',
    name: 'Gofretinho',
    position: 'MOO',
    role: 'MID',
    jerseyNumber: 20,
    baseGen: 120,
    gen: 120,
    maxGen: 126,
    rarity: 'star',
    dessertTheme: 'Çıtır Çikolatalı Sambacı',
    skinTone: '#9a6241',
    hairColor: '#1a120f',
    hairStyle: 'sweatband',
    accentColor: '#fb923c',
    speedStat: 124,
    shootStat: 118,
    passStat: 123,
  },
  {
    id: 'star_dondurmar',
    name: 'Dondurmar',
    position: 'SLK',
    role: 'FWD',
    jerseyNumber: 11,
    baseGen: 120,
    gen: 120,
    maxGen: 126,
    rarity: 'star',
    dessertTheme: 'Buz Gibi Hızlı Kanat',
    skinTone: '#c68b65',
    hairColor: '#221814',
    hairStyle: 'curly',
    accentColor: '#38bdf8',
    speedStat: 126,
    shootStat: 119,
    passStat: 120,
  },
  {
    id: 'star_bonibon_buffon',
    name: 'Bonibon Buffon',
    position: 'KL',
    role: 'GK',
    jerseyNumber: 1,
    baseGen: 120,
    gen: 120,
    maxGen: 126,
    rarity: 'star',
    dessertTheme: 'Renkli Şekerli Kale Devi',
    skinTone: '#f0c4a3',
    hairColor: '#3b2c25',
    hairStyle: 'short',
    accentColor: '#ec4899',
    speedStat: 108,
    shootStat: 96,
    passStat: 115,
  },
  // 126 GEN Rare Legends (25 Gold Chocolate, upgradeable up to 136 GEN)
  {
    id: 'legend_kral_krokan',
    name: 'Kral Krokan',
    position: 'SNT',
    role: 'FWD',
    jerseyNumber: 99,
    baseGen: 126,
    gen: 126,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Efsanevi Fındıklı Kral',
    skinTone: '#e8b691',
    hairColor: '#d4a348',
    hairStyle: 'spiky',
    accentColor: '#f43f5e',
    speedStat: 130,
    shootStat: 135,
    passStat: 122,
  },
  {
    id: 'legend_kakaolu_zidane',
    name: 'Kakaolu Zidane',
    position: 'MO',
    role: 'MID',
    jerseyNumber: 5,
    baseGen: 126,
    gen: 126,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Bitter Çikolata Orkestra Şefi',
    skinTone: '#e4b796',
    hairColor: '#231915',
    hairStyle: 'short',
    accentColor: '#a855f7',
    speedStat: 125,
    shootStat: 128,
    passStat: 136,
  },
  {
    id: 'legend_vanilyali_vandijk',
    name: 'Vanilyalı Van Dijk',
    position: 'STP',
    role: 'DEF',
    jerseyNumber: 4,
    baseGen: 126,
    gen: 126,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Beyaz Çikolatalı Geçilmez Kule',
    skinTone: '#b07957',
    hairColor: '#1f1613',
    hairStyle: 'bun',
    accentColor: '#38bdf8',
    speedStat: 126,
    shootStat: 118,
    passStat: 127,
  },
  {
    id: 'legend_sufle_salah',
    name: 'Sufle Salah',
    position: 'SĞK',
    role: 'FWD',
    jerseyNumber: 11,
    baseGen: 126,
    gen: 126,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Sıcak Akışkan Çikolatalı Roket',
    skinTone: '#c98e68',
    hairColor: '#1d1512',
    hairStyle: 'curly',
    accentColor: '#f59e0b',
    speedStat: 134,
    shootStat: 131,
    passStat: 125,
  },
  {
    id: 'legend_puding_puyol',
    name: 'Puding Puyol',
    position: 'STP',
    role: 'DEF',
    jerseyNumber: 5,
    baseGen: 126,
    gen: 126,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Karamelli Aslan Yürekli Kaptan',
    skinTone: '#eab892',
    hairColor: '#3b2416',
    hairStyle: 'curly',
    accentColor: '#ef4444',
    speedStat: 124,
    shootStat: 115,
    passStat: 124,
  },
];

export const STORE_LISTINGS: StoreListing[] = [
  {
    playerId: 'star_karamel_ronaldo',
    costGoldChocolate: 10,
    category: 'star',
    tagline: 'Ceza sahasında durdurulamaz sert şutlar.',
  },
  {
    playerId: 'star_fistikli_messi',
    costGoldChocolate: 10,
    category: 'star',
    tagline: 'İpek gibi paslar ve kıvrak çalımlar.',
  },
  {
    playerId: 'star_gofretinho',
    costGoldChocolate: 10,
    category: 'star',
    tagline: 'Orta sahada şov yapan tatlı sihirbaz.',
  },
  {
    playerId: 'star_dondurmar',
    costGoldChocolate: 10,
    category: 'star',
    tagline: 'Sol kanattan buz gibi hızlı hücumlar.',
  },
  {
    playerId: 'star_bonibon_buffon',
    costGoldChocolate: 10,
    category: 'star',
    tagline: 'Her köşeye uzanan renkli kurtarışlar.',
  },
  {
    playerId: 'legend_kral_krokan',
    costGoldChocolate: 25,
    category: 'legend',
    tagline: '136 GEN seviyesine kadar yükseltilebilen gol makinesi.',
  },
  {
    playerId: 'legend_kakaolu_zidane',
    costGoldChocolate: 25,
    category: 'legend',
    tagline: '136 GEN kapasiteli orta saha efsanesi.',
  },
  {
    playerId: 'legend_vanilyali_vandijk',
    costGoldChocolate: 25,
    category: 'legend',
    tagline: '136 GEN kapasiteli geçilmez savunma kalesi.',
  },
  {
    playerId: 'legend_sufle_salah',
    costGoldChocolate: 25,
    category: 'legend',
    tagline: '136 GEN kapasiteli süper hızlı kanat yıldızı.',
  },
  {
    playerId: 'legend_puding_puyol',
    costGoldChocolate: 25,
    category: 'legend',
    tagline: '136 GEN kapasiteli korkusuz kaptan.',
  },
];

export const TOURNAMENT_OPPONENTS: TournamentOpponent[] = [
  {
    roundIndex: 0,
    roundName: 'Çeyrek Final',
    clubName: 'JELİBON UNITED',
    clubBadgeColor: '#22d3ee',
    kitPrimary: '#06b6d4',
    kitSecondary: '#fef08a',
    teamGen: 104,
    aiDifficulty: 0.72,
    rosterNames: [
      'Ayıcık Alisson',
      'Ekşi Pepe',
      'Frambuaz Foden',
      'Nane Neymar',
      'Kivi Kane',
    ],
  },
  {
    roundIndex: 1,
    roundName: 'Yarı Final',
    clubName: 'MAKARON MADRİD',
    clubBadgeColor: '#f472b6',
    kitPrimary: '#ec4899',
    kitSecondary: '#ffffff',
    teamGen: 114,
    aiDifficulty: 0.88,
    rosterNames: [
      'Krema Courtois',
      'Badem Bellingham',
      'Vanilya Vinicius',
      'Muz Modric',
      'Çilek Mbappe',
    ],
  },
  {
    roundIndex: 2,
    roundName: 'Büyük Final',
    clubName: 'KROKAN KRALLARI',
    clubBadgeColor: '#f59e0b',
    kitPrimary: '#7c3aed',
    kitSecondary: '#fbbf24',
    teamGen: 124,
    aiDifficulty: 1.05,
    rosterNames: [
      'Gofret Neuer',
      'Fındık Beckenbauer',
      'Karamel Cruyff',
      'Pralin Pele',
      'Marşmelov Maradona',
    ],
  },
];

export function getUpgradeCost(player: PlayerCardData): number {
  const stepsAboveBase = Math.max(0, player.gen - player.baseGen);
  if (player.rarity === 'legend') {
    return 45 + stepsAboveBase * 18;
  }
  if (player.rarity === 'star') {
    return 35 + stepsAboveBase * 15;
  }
  return 20 + stepsAboveBase * 10;
}

export function calculateTeamGen(
  ownedPlayers: Record<string, PlayerCardData>,
  starting11Ids: string[]
): number {
  if (starting11Ids.length === 0) return 100;
  const total = starting11Ids.reduce((sum, id) => {
    const p = ownedPlayers[id];
    return sum + (p ? p.gen : 100);
  }, 0);
  return Math.min(TEAM_GEN_CAP, Math.round(total / starting11Ids.length));
}

export function getQuickMatchOpponent(teamGen: number) {
  return {
    opponentName: 'BONİBON SK',
    opponentClubColor: '#38bdf8',
    opponentKitPrimary: '#0284c7',
    opponentKitSecondary: '#fde047',
    opponentGen: Math.max(98, Math.min(126, teamGen - 2)),
    aiDifficulty: 0.8,
    opponentPlayerNames: [
      'Şeker Oblak',
      'Karamel Carvajal',
      'Sakız Saka',
      'Pralin Pedri',
      'Lollipop Lautaro',
    ],
  };
}

export const DRAFT_EXTRA_CANDIDATES: PlayerCardData[] = [
  {
    id: 'draft_kremsanti_casillas',
    name: 'Kremşanti Casillas',
    position: 'KL',
    role: 'GK',
    jerseyNumber: 1,
    baseGen: 124,
    gen: 124,
    maxGen: 136,
    rarity: 'star',
    dessertTheme: 'Kremalı Altın Eldiven',
    skinTone: '#f1c6a5',
    hairColor: '#2d1e17',
    hairStyle: 'short',
    accentColor: '#38bdf8',
    speedStat: 112,
    shootStat: 94,
    passStat: 118,
  },
  {
    id: 'draft_marsmelov_oblak',
    name: 'Marşmelov Oblak',
    position: 'KL',
    role: 'GK',
    jerseyNumber: 13,
    baseGen: 128,
    gen: 128,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Yumuşacık Geçilmez Duvar',
    skinTone: '#f5cfb2',
    hairColor: '#3a2a21',
    hairStyle: 'short',
    accentColor: '#f472b6',
    speedStat: 114,
    shootStat: 96,
    passStat: 122,
  },
  {
    id: 'draft_badem_beckenbauer',
    name: 'Badem Beckenbauer',
    position: 'STP',
    role: 'DEF',
    jerseyNumber: 5,
    baseGen: 134,
    gen: 134,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'İmparator Krokan Libero',
    skinTone: '#f4cba8',
    hairColor: '#4c3423',
    hairStyle: 'short',
    accentColor: '#facc15',
    speedStat: 127,
    shootStat: 122,
    passStat: 133,
  },
  {
    id: 'draft_karamel_cafu',
    name: 'Karamel Cafu',
    position: 'SLB',
    role: 'DEF',
    jerseyNumber: 2,
    baseGen: 123,
    gen: 123,
    maxGen: 126,
    rarity: 'star',
    dessertTheme: 'Sakız Gibi Hızlı Bek',
    skinTone: '#9c6241',
    hairColor: '#1a1210',
    hairStyle: 'sweatband',
    accentColor: '#fb923c',
    speedStat: 126,
    shootStat: 112,
    passStat: 121,
  },
  {
    id: 'draft_fistikli_pirlo',
    name: 'Fıstıklı Pirlo',
    position: 'MO',
    role: 'MID',
    jerseyNumber: 21,
    baseGen: 130,
    gen: 130,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Şerbetli Uzun Pas Dehası',
    skinTone: '#edc09d',
    hairColor: '#2a1d17',
    hairStyle: 'curly',
    accentColor: '#22c55e',
    speedStat: 120,
    shootStat: 126,
    passStat: 136,
  },
  {
    id: 'draft_visneli_bellingham',
    name: 'Vişneli Bellingham',
    position: 'MOO',
    role: 'MID',
    jerseyNumber: 5,
    baseGen: 125,
    gen: 125,
    maxGen: 136,
    rarity: 'star',
    dessertTheme: 'Vişne Soslu Orta Saha Yıldızı',
    skinTone: '#aa704d',
    hairColor: '#1c1411',
    hairStyle: 'curly',
    accentColor: '#f43f5e',
    speedStat: 124,
    shootStat: 124,
    passStat: 126,
  },
  {
    id: 'draft_cilekli_mbappe',
    name: 'Çilekli Mbappe',
    position: 'SLK',
    role: 'FWD',
    jerseyNumber: 7,
    baseGen: 131,
    gen: 131,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Süpersonik Çilekli Fırtına',
    skinTone: '#8b573b',
    hairColor: '#16110f',
    hairStyle: 'short',
    accentColor: '#ec4899',
    speedStat: 136,
    shootStat: 129,
    passStat: 122,
  },
  {
    id: 'draft_pralin_pele',
    name: 'Pralin Pele',
    position: 'SNT',
    role: 'FWD',
    jerseyNumber: 10,
    baseGen: 136,
    gen: 136,
    maxGen: 136,
    rarity: 'legend',
    dessertTheme: 'Efsanevi Çikolata Kralı',
    skinTone: '#7d4d32',
    hairColor: '#181210',
    hairStyle: 'short',
    accentColor: '#facc15',
    speedStat: 134,
    shootStat: 136,
    passStat: 131,
  },
];

function createDraftCardPool(): PlayerCardData[] {
  const boostedLegends = STORE_PLAYERS.map((p) => {
    if (p.rarity === 'legend') {
      const boost = Math.floor(Math.random() * 8) + 2; // 128 - 135 GEN in Draft!
      const gen = Math.min(136, p.baseGen + boost);
      return { ...p, id: `draft_${p.id}`, gen };
    }
    const boost = Math.floor(Math.random() * 6); // 120 - 125 GEN
    return { ...p, id: `draft_${p.id}`, gen: Math.min(126, p.baseGen + boost) };
  });

  const boostedStarters = STARTER_PLAYERS.map((p) => {
    const gen = Math.min(122, p.baseGen + 10);
    return { ...p, id: `draft_${p.id}`, gen };
  });

  return [...boostedLegends, ...DRAFT_EXTRA_CANDIDATES.map((p) => ({ ...p })), ...boostedStarters];
}

export function generateDraftOptionsForSlot(
  slotIndex: number,
  alreadySelectedNames: string[]
): PlayerCardData[] {
  const slot = FORMATION_SLOTS[slotIndex];
  if (!slot) return [];

  const pool = createDraftCardPool().filter((p) => !alreadySelectedNames.includes(p.name));
  const exactRolePool = pool.filter((p) => p.role === slot.role);
  const offRolePool = pool.filter((p) => p.role !== slot.role);

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Prioritize 2 exact-role stars/legends + 1 wild/star card (or all 3 matching role)
  const prioritizedExact = shuffle(exactRolePool);
  const picked: PlayerCardData[] = [];

  for (const cand of prioritizedExact) {
    if (picked.length < 2) picked.push(cand);
  }
  const thirdPool = shuffle([...prioritizedExact.slice(2), ...offRolePool]);
  for (const cand of thirdPool) {
    if (picked.length < 3 && !picked.some((x) => x.name === cand.name)) {
      picked.push(cand);
    }
  }

  return picked;
}

export function calculateDraftStats(slots: Array<PlayerCardData | null>): {
  draftGen: number;
  chemistry: number;
  filledCount: number;
} {
  const filled = slots.filter((s): s is PlayerCardData => Boolean(s));
  if (filled.length === 0) {
    return { draftGen: 0, chemistry: 0, filledCount: 0 };
  }

  const totalGen = filled.reduce((sum, p) => sum + p.gen, 0);
  const draftGen = Math.round(totalGen / filled.length);

  // Chemistry (out of 100): position match + adjacent line links
  let chem = 0;
  slots.forEach((p, idx) => {
    if (!p) return;
    const slot = FORMATION_SLOTS[idx];
    if (p.position === slot.preferredPos) chem += 7;
    else if (p.role === slot.role) chem += 5;
    else chem += 2;
  });

  // Bonus synergy for legends & stars linking lines
  const legendCount = filled.filter((p) => p.rarity === 'legend').length;
  const starCount = filled.filter((p) => p.rarity === 'star').length;
  chem += Math.min(23, legendCount * 4 + starCount * 2);

  return {
    draftGen,
    chemistry: Math.min(100, chem),
    filledCount: filled.length,
  };
}

export const DRAFT_OPPONENTS: DraftOpponent[] = [
  {
    stageIndex: 0,
    stageName: 'Draft Yarı Finali',
    clubName: 'ŞEKERLEME CİTY',
    clubBadgeColor: '#38bdf8',
    kitPrimary: '#0284c7',
    kitSecondary: '#fef08a',
    teamGen: 118,
    aiDifficulty: 0.9,
    rosterNames: [
      'Buz Ederson',
      'Jöle Ruben Dias',
      'Nane De Bruyne',
      'Pudra Foden',
      'Karamel Haaland',
    ],
    waferReward: 110,
    goldReward: 4,
  },
  {
    stageIndex: 1,
    stageName: 'Draft Büyük Finali',
    clubName: 'ÇİKOLATA BAYERN',
    clubBadgeColor: '#f59e0b',
    kitPrimary: '#881337',
    kitSecondary: '#fde047',
    teamGen: 127,
    aiDifficulty: 1.08,
    rosterNames: [
      'Gofret Neuer',
      'Krokan Kim',
      'Bitter Kimmich',
      'Sufle Musiala',
      'Kral Kane',
    ],
    waferReward: 240,
    goldReward: 12,
  },
];
