import { STARTER_PLAYERS } from '../data/players';
import { PlayerCardData, SaveState } from '../types/game';

const STORAGE_KEY = 'seker_ligi_fc_3d_save_v1';

export function createInitialSaveState(): SaveState {
  const ownedPlayers: Record<string, PlayerCardData> = {};
  STARTER_PLAYERS.forEach((p) => {
    ownedPlayers[p.id] = { ...p };
  });

  return {
    wafers: 160,
    goldChocolate: 6,
    muted: false,
    ownedPlayers,
    starting11Ids: STARTER_PLAYERS.map((p) => p.id),
    featuredPlayerId: 'starter_helva',
    tournament: {
      active: false,
      currentRound: 0,
      completedRounds: [false, false, false],
      championCount: 0,
    },
    matchesPlayed: 0,
    matchesWon: 0,
    goalsScored: 0,
  };
}

export function loadSaveState(): SaveState {
  const fallback = createInitialSaveState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveState>;

    const mergedOwned: Record<string, PlayerCardData> = { ...fallback.ownedPlayers };
    if (parsed.ownedPlayers && typeof parsed.ownedPlayers === 'object') {
      for (const [key, val] of Object.entries(parsed.ownedPlayers)) {
        if (val && typeof val === 'object' && typeof val.id === 'string') {
          mergedOwned[key] = val;
        }
      }
    }

    const validStarting11 =
      Array.isArray(parsed.starting11Ids) &&
      parsed.starting11Ids.length === 11 &&
      parsed.starting11Ids.every((id) => Boolean(mergedOwned[id]))
        ? parsed.starting11Ids
        : fallback.starting11Ids;

    return {
      wafers: typeof parsed.wafers === 'number' && parsed.wafers >= 0 ? parsed.wafers : fallback.wafers,
      goldChocolate:
        typeof parsed.goldChocolate === 'number' && parsed.goldChocolate >= 0
          ? parsed.goldChocolate
          : fallback.goldChocolate,
      muted: Boolean(parsed.muted),
      ownedPlayers: mergedOwned,
      starting11Ids: validStarting11,
      featuredPlayerId:
        typeof parsed.featuredPlayerId === 'string' && mergedOwned[parsed.featuredPlayerId]
          ? parsed.featuredPlayerId
          : validStarting11[9] || fallback.featuredPlayerId,
      tournament:
        parsed.tournament && typeof parsed.tournament === 'object'
          ? {
              active: Boolean(parsed.tournament.active),
              currentRound:
                parsed.tournament.currentRound === 1 || parsed.tournament.currentRound === 2
                  ? parsed.tournament.currentRound
                  : 0,
              completedRounds:
                Array.isArray(parsed.tournament.completedRounds) &&
                parsed.tournament.completedRounds.length === 3
                  ? parsed.tournament.completedRounds.map(Boolean)
                  : [false, false, false],
              championCount:
                typeof parsed.tournament.championCount === 'number'
                  ? parsed.tournament.championCount
                  : 0,
            }
          : fallback.tournament,
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? parsed.matchesPlayed : 0,
      matchesWon: typeof parsed.matchesWon === 'number' ? parsed.matchesWon : 0,
      goalsScored: typeof parsed.goalsScored === 'number' ? parsed.goalsScored : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveGameState(state: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
