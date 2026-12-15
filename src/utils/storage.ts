import { generateDraftOptionsForSlot, STARTER_PLAYERS } from '../data/players';
import { DraftState, PlayerCardData, PlayerProfile, RankingEntry, SaveState } from '../types/game';

const STORAGE_KEY = 'seker_ligi_fc_3d_save_v1';

export function createInitialDraftState(existingWins = 0): DraftState {
  return {
    slots: Array(11).fill(null),
    currentPickSlot: 0,
    currentOptions: generateDraftOptionsForSlot(0, []),
    challengeStage: 0,
    completedStages: [false, false],
    draftWins: existingWins,
  };
}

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
    draft: createInitialDraftState(0),
    profile: {
      playerName: 'Tatlı Kaptan',
      city: 'İstanbul',
      schoolOrGroup: 'Şeker Tayfa',
    },
    customRivals: [],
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

    const validDraft: DraftState =
      parsed.draft &&
      typeof parsed.draft === 'object' &&
      Array.isArray(parsed.draft.slots) &&
      parsed.draft.slots.length === 11
        ? {
            slots: parsed.draft.slots,
            currentPickSlot:
              typeof parsed.draft.currentPickSlot === 'number'
                ? Math.max(0, Math.min(11, parsed.draft.currentPickSlot))
                : 0,
            currentOptions: Array.isArray(parsed.draft.currentOptions)
              ? parsed.draft.currentOptions
              : generateDraftOptionsForSlot(0, []),
            challengeStage: parsed.draft.challengeStage === 1 ? 1 : 0,
            completedStages:
              Array.isArray(parsed.draft.completedStages) && parsed.draft.completedStages.length === 2
                ? parsed.draft.completedStages.map(Boolean)
                : [false, false],
            draftWins: typeof parsed.draft.draftWins === 'number' ? parsed.draft.draftWins : 0,
          }
        : fallback.draft;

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
      draft: validDraft,
      profile:
        parsed.profile && typeof parsed.profile === 'object'
          ? {
              playerName:
                typeof parsed.profile.playerName === 'string' && parsed.profile.playerName.trim()
                  ? parsed.profile.playerName
                  : fallback.profile.playerName,
              city:
                typeof parsed.profile.city === 'string' && parsed.profile.city.trim()
                  ? parsed.profile.city
                  : fallback.profile.city,
              schoolOrGroup:
                typeof parsed.profile.schoolOrGroup === 'string' && parsed.profile.schoolOrGroup.trim()
                  ? parsed.profile.schoolOrGroup
                  : fallback.profile.schoolOrGroup,
            }
          : fallback.profile,
      customRivals: Array.isArray(parsed.customRivals)
        ? (parsed.customRivals.filter(
            (r): r is RankingEntry => Boolean(r && typeof r.id === 'string' && typeof r.playerName === 'string')
          ))
        : [],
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
