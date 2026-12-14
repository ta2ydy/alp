export type ScreenId = 'hub' | 'squad' | 'store' | 'tournament' | 'match';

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

export interface MatchConfig {
  mode: 'quick' | 'tournament';
  roundIndex?: 0 | 1 | 2;
  opponentName: string;
  opponentClubColor: string;
  opponentKitPrimary: string;
  opponentKitSecondary: string;
  opponentGen: number;
  aiDifficulty: number;
  opponentPlayerNames: string[];
}

export interface MatchResult {
  playerScore: number;
  opponentScore: number;
  won: boolean;
  wafersEarned: number;
  waferBlocksBroken: number;
  goldChocolateEarned: number;
  mode: 'quick' | 'tournament';
  tournamentChampion: boolean;
}

export interface SaveState {
  wafers: number;
  goldChocolate: number;
  muted: boolean;
  ownedPlayers: Record<string, PlayerCardData>;
  starting11Ids: string[];
  featuredPlayerId: string;
  tournament: TournamentState;
  matchesPlayed: number;
  matchesWon: number;
  goalsScored: number;
}
