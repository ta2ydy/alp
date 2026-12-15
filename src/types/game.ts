export type ScreenId = 'hub' | 'squad' | 'store' | 'draft' | 'tournament' | 'ranking' | 'kits' | 'account' | 'match';

export type PositionCode = 'KL' | 'STP' | 'SLB' | 'SĞB' | 'MO' | 'MOO' | 'SLK' | 'SĞK' | 'SNT';

export type ZoneRole = 'GK' | 'DEF' | 'MID' | 'FWD';

export type PlayerRarity = 'standard' | 'star' | 'legend';

export interface PlayerCardData {
  id: string;
  name: string;
  position: PositionCode;
  role: ZoneRole;
  jerseyNumber: number;
  baseGen: number;
  gen: number;
  maxGen: number;
  rarity: PlayerRarity;
  dessertTheme: string;
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'spiky' | 'curly' | 'sweatband' | 'bun';
  accentColor: string;
  speedStat: number;
  shootStat: number;
  passStat: number;
}

export interface StoreListing {
  playerId: string;
  costGoldChocolate: number;
  category: 'star' | 'legend';
  tagline: string;
}

export interface TournamentOpponent {
  roundIndex: 0 | 1 | 2;
  roundName: string;
  clubName: string;
  clubBadgeColor: string;
  kitPrimary: string;
  kitSecondary: string;
  teamGen: number;
  aiDifficulty: number;
  rosterNames: string[];
}

export interface TournamentState {
  active: boolean;
  currentRound: 0 | 1 | 2;
  completedRounds: boolean[];
  championCount: number;
  lastOpponentName?: string;
}

export interface DraftOpponent {
  stageIndex: 0 | 1;
  stageName: string;
  clubName: string;
  clubBadgeColor: string;
  kitPrimary: string;
  kitSecondary: string;
  teamGen: number;
  aiDifficulty: number;
  rosterNames: string[];
  waferReward: number;
  goldReward: number;
}

export interface DraftState {
  slots: Array<PlayerCardData | null>;
  currentPickSlot: number;
  currentOptions: PlayerCardData[];
  challengeStage: 0 | 1;
  completedStages: boolean[];
  draftWins: number;
}

export interface MatchConfig {
  mode: 'quick' | 'tournament' | 'draft';
  roundIndex?: 0 | 1 | 2;
  draftStageIndex?: 0 | 1;
  draftSquad?: PlayerCardData[];
  opponentName: string;
  opponentClubColor: string;
  opponentKitPrimary: string;
  opponentKitSecondary: string;
  opponentGen: number;
  aiDifficulty: number;
  opponentPlayerNames: string[];
}

export interface MatchStarAward {
  name: string;
  gen: number;
  team: 'player' | 'ai';
  teamName: string;
  contribution: string;
  dessertTheme?: string;
  rarity?: PlayerRarity;
  card?: PlayerCardData;
}

export interface MatchResult {
  playerScore: number;
  opponentScore: number;
  won: boolean;
  wafersEarned: number;
  waferBlocksBroken: number;
  goldChocolateEarned: number;
  mode: 'quick' | 'tournament' | 'draft';
  tournamentChampion: boolean;
  draftChampion?: boolean;
  starPlayer?: MatchStarAward;
}

export interface PlayerProfile {
  playerName: string;
  city: string;
  schoolOrGroup: string;
}

export interface AccountSummary {
  id: string;
  playerName: string;
  city: string;
  schoolOrGroup: string;
  createdAt: number;
  lastLoginAt: number;
}

export interface RankingEntry {
  id: string;
  playerName: string;
  city: string;
  schoolOrGroup: string;
  teamGen: number;
  highestGen: number;
  tournamentCups: number;
  wafers: number;
  goldChocolate: number;
  isSelf?: boolean;
  isFriend?: boolean;
  isDeviceAccount?: boolean;
}

export type KitPatternId = 'classic' | 'striped' | 'halved' | 'hoops' | 'sash' | 'chevron';

export interface TeamKitConfig {
  primaryColor: string;
  secondaryColor: string;
  shortsColor: string;
  socksColor: string;
  pattern: KitPatternId;
}

export interface SaveState {
  wafers: number;
  goldChocolate: number;
  muted: boolean;
  ownedPlayers: Record<string, PlayerCardData>;
  starting11Ids: string[];
  featuredPlayerId: string;
  tournament: TournamentState;
  draft: DraftState;
  profile: PlayerProfile;
  kit: TeamKitConfig;
  customRivals: RankingEntry[];
  matchesPlayed: number;
  matchesWon: number;
  goalsScored: number;
}
