import { DEFAULT_TEAM_KIT } from '../data/kits';
import { calculateTeamGen, generateDraftOptionsForSlot, STARTER_PLAYERS } from '../data/players';
import {
  AccountSummary,
  DraftState,
  KitPatternId,
  PlayerCardData,
  PlayerProfile,
  RankingEntry,
  SaveState,
  TeamKitConfig,
} from '../types/game';

const GUEST_STORAGE_KEY = 'seker_ligi_fc_3d_save_v1';
const ACCOUNTS_INDEX_KEY = 'seker_ligi_fc_3d_accounts_v1';
const ACTIVE_ACCOUNT_KEY = 'seker_ligi_fc_3d_active_account_v1';
const ACCOUNT_SAVE_PREFIX = 'seker_ligi_fc_3d_save_acct_';

interface StoredAccountRecord extends AccountSummary {
  normalizedName: string;
  pinSalt: string;
  pinHash: string;
}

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

export function createInitialSaveState(profileOverride?: Partial<PlayerProfile>): SaveState {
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
      playerName: profileOverride?.playerName?.trim() || 'Tatlı Kaptan',
      city: profileOverride?.city?.trim() || 'İstanbul',
      schoolOrGroup: profileOverride?.schoolOrGroup?.trim() || 'Şeker Tayfa',
    },
    kit: { ...DEFAULT_TEAM_KIT },
    customRivals: [],
    matchesPlayed: 0,
    matchesWon: 0,
    goalsScored: 0,
  };
}

export function normalizeNickname(name: string): string {
  return name.trim().toLocaleLowerCase('tr-TR');
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

function generateSaltHex(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}_${Math.random().toString(16).slice(2, 12)}`;
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const input = `${salt}:${pin.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback FNV-1a mix when Web Crypto subtle is unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 3);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function readStoredAccounts(): StoredAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredAccountRecord =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.playerName === 'string' &&
            typeof item.pinSalt === 'string' &&
            typeof item.pinHash === 'string'
        )
    );
  } catch {
    return [];
  }
}

function writeStoredAccounts(accounts: StoredAccountRecord[]): void {
  try {
    localStorage.setItem(ACCOUNTS_INDEX_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function toAccountSummary(record: StoredAccountRecord): AccountSummary {
  return {
    id: record.id,
    playerName: record.playerName,
    city: record.city,
    schoolOrGroup: record.schoolOrGroup,
    createdAt: record.createdAt,
    lastLoginAt: record.lastLoginAt,
  };
}

export function listAccountSummaries(): AccountSummary[] {
  return readStoredAccounts()
    .map(toAccountSummary)
    .sort((a, b) => b.lastLoginAt - a.lastLoginAt);
}

export function getActiveAccountId(): string | null {
  try {
    const id = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
    if (!id) return null;
    const exists = readStoredAccounts().some((a) => a.id === id);
    if (!exists) {
      localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
      return null;
    }
    return id;
  } catch {
    return null;
  }
}

export function getActiveAccountSummary(accountId?: string | null): AccountSummary | null {
  const id = accountId === undefined ? getActiveAccountId() : accountId;
  if (!id) return null;
  const record = readStoredAccounts().find((a) => a.id === id);
  return record ? toAccountSummary(record) : null;
}

function resolveSaveKey(accountId?: string | null): string {
  const id = accountId === undefined ? getActiveAccountId() : accountId;
  return id ? `${ACCOUNT_SAVE_PREFIX}${id}` : GUEST_STORAGE_KEY;
}

const VALID_PATTERNS: KitPatternId[] = ['classic', 'striped', 'halved', 'hoops', 'sash', 'chevron'];

function isHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

function parseKitConfig(rawKit: unknown, fallback: TeamKitConfig): TeamKitConfig {
  if (!rawKit || typeof rawKit !== 'object') return fallback;
  const k = rawKit as Partial<TeamKitConfig>;
  return {
    primaryColor: isHexColor(k.primaryColor) ? k.primaryColor.trim() : fallback.primaryColor,
    secondaryColor: isHexColor(k.secondaryColor) ? k.secondaryColor.trim() : fallback.secondaryColor,
    shortsColor: isHexColor(k.shortsColor) ? k.shortsColor.trim() : fallback.shortsColor,
    socksColor: isHexColor(k.socksColor) ? k.socksColor.trim() : fallback.socksColor,
    pattern: VALID_PATTERNS.includes(k.pattern as KitPatternId)
      ? (k.pattern as KitPatternId)
      : fallback.pattern,
  };
}

export function parseSaveStateRaw(raw: string | null, profileOverride?: Partial<PlayerProfile>): SaveState {
  const fallback = createInitialSaveState(profileOverride);
  if (!raw) return fallback;

  try {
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
                typeof parsed.profile.schoolOrGroup === 'string'
                  ? parsed.profile.schoolOrGroup
                  : fallback.profile.schoolOrGroup,
            }
          : fallback.profile,
      kit: parseKitConfig(parsed.kit, fallback.kit),
      customRivals: Array.isArray(parsed.customRivals)
        ? parsed.customRivals.filter(
            (r): r is RankingEntry => Boolean(r && typeof r.id === 'string' && typeof r.playerName === 'string')
          )
        : [],
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? parsed.matchesPlayed : 0,
      matchesWon: typeof parsed.matchesWon === 'number' ? parsed.matchesWon : 0,
      goalsScored: typeof parsed.goalsScored === 'number' ? parsed.goalsScored : 0,
    };
  } catch {
    return fallback;
  }
}

export function loadSaveState(accountId?: string | null): SaveState {
  const id = accountId === undefined ? getActiveAccountId() : accountId;
  const account = id ? getActiveAccountSummary(id) : null;
  try {
    const raw = localStorage.getItem(resolveSaveKey(id));
    const loaded = parseSaveStateRaw(raw, account || undefined);
    if (account) {
      return {
        ...loaded,
        profile: {
          playerName: account.playerName,
          city: account.city,
          schoolOrGroup: account.schoolOrGroup,
        },
      };
    }
    return loaded;
  } catch {
    return createInitialSaveState(account || undefined);
  }
}

export function saveGameState(state: SaveState, accountId?: string | null): void {
  const id = accountId === undefined ? getActiveAccountId() : accountId;
  try {
    localStorage.setItem(resolveSaveKey(id), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function hasMeaningfulGuestProgress(): boolean {
  const guest = loadSaveState(null);
  const hasUpgradedStarter = Object.values(guest.ownedPlayers).some((p) => p.gen > p.baseGen);
  return (
    guest.matchesPlayed > 0 ||
    guest.wafers !== 160 ||
    guest.goldChocolate !== 6 ||
    Object.keys(guest.ownedPlayers).length > 11 ||
    guest.tournament.championCount > 0 ||
    hasUpgradedStarter
  );
}

export async function registerAccount(params: {
  playerName: string;
  pin: string;
  city: string;
  schoolOrGroup?: string;
  importGuestProgress?: boolean;
}): Promise<
  | { ok: true; account: AccountSummary; saveState: SaveState }
  | { ok: false; error: string }
> {
  const cleanName = params.playerName.trim();
  if (cleanName.length < 2 || cleanName.length > 24) {
    return { ok: false, error: 'Oyuncu adı 2 ile 24 karakter arasında olmalıdır.' };
  }
  if (!isValidPin(params.pin)) {
    return { ok: false, error: 'PIN yalnızca 4 ile 6 rakamdan oluşmalıdır.' };
  }

  const normalized = normalizeNickname(cleanName);
  const existing = readStoredAccounts();
  if (existing.some((a) => a.normalizedName === normalized)) {
    return {
      ok: false,
      error: 'Bu oyuncu adı bu cihazda zaten kayıtlı. Giriş Yap sekmesinden PIN ile girebilirsin.',
    };
  }

  const now = Date.now();
  const id = `acct_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const pinSalt = generateSaltHex();
  const pinHash = await hashPin(params.pin, pinSalt);
  const cleanGroup = (params.schoolOrGroup || '').trim() || 'Şeker Tayfa';

  const newRecord: StoredAccountRecord = {
    id,
    playerName: cleanName,
    normalizedName: normalized,
    city: params.city.trim() || 'İstanbul',
    schoolOrGroup: cleanGroup,
    pinSalt,
    pinHash,
    createdAt: now,
    lastLoginAt: now,
  };

  writeStoredAccounts([...existing, newRecord]);

  const baseState = params.importGuestProgress
    ? loadSaveState(null)
    : createInitialSaveState({
        playerName: cleanName,
        city: newRecord.city,
        schoolOrGroup: cleanGroup,
      });

  const nextState: SaveState = {
    ...baseState,
    profile: {
      playerName: cleanName,
      city: newRecord.city,
      schoolOrGroup: cleanGroup,
    },
  };

  saveGameState(nextState, id);
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, id);
  } catch {
    // Ignore storage error
  }

  return {
    ok: true,
    account: toAccountSummary(newRecord),
    saveState: nextState,
  };
}

export async function loginWithPin(
  playerName: string,
  pin: string
): Promise<
  | { ok: true; account: AccountSummary; saveState: SaveState }
  | { ok: false; error: string }
> {
  const cleanName = playerName.trim();
  if (!cleanName) {
    return { ok: false, error: 'Lütfen oyuncu adını yaz.' };
  }
  if (!isValidPin(pin)) {
    return { ok: false, error: 'PIN 4 ile 6 rakam arasında olmalıdır.' };
  }

  const normalized = normalizeNickname(cleanName);
  const accounts = readStoredAccounts();
  const idx = accounts.findIndex((a) => a.normalizedName === normalized);
  if (idx === -1) {
    return { ok: false, error: 'Bu oyuncu adına ait bir hesap bulunamadı.' };
  }

  const target = accounts[idx];
  const candidateHash = await hashPin(pin, target.pinSalt);
  if (candidateHash !== target.pinHash) {
    return { ok: false, error: 'Girdiğin PIN hatalı. Lütfen tekrar dene.' };
  }

  const updated: StoredAccountRecord = {
    ...target,
    lastLoginAt: Date.now(),
  };
  const nextAccounts = [...accounts];
  nextAccounts[idx] = updated;
  writeStoredAccounts(nextAccounts);

  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, updated.id);
  } catch {
    // Ignore storage error
  }

  return {
    ok: true,
    account: toAccountSummary(updated),
    saveState: loadSaveState(updated.id),
  };
}

export function logoutAccount(): SaveState {
  try {
    localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
  } catch {
    // Ignore
  }
  return loadSaveState(null);
}

export function updateAccountProfileRecord(
  accountId: string,
  profile: PlayerProfile
): { ok: true; account: AccountSummary } | { ok: false; error: string } {
  const cleanName = profile.playerName.trim();
  if (cleanName.length < 2 || cleanName.length > 24) {
    return { ok: false, error: 'Oyuncu adı 2 ile 24 karakter arasında olmalıdır.' };
  }
  const normalized = normalizeNickname(cleanName);
  const accounts = readStoredAccounts();
  const idx = accounts.findIndex((a) => a.id === accountId);
  if (idx === -1) {
    return { ok: false, error: 'Aktif hesap bulunamadı.' };
  }
  if (accounts.some((a) => a.id !== accountId && a.normalizedName === normalized)) {
    return { ok: false, error: 'Bu oyuncu adı bu cihazda başka bir hesaba ait.' };
  }

  const updated: StoredAccountRecord = {
    ...accounts[idx],
    playerName: cleanName,
    normalizedName: normalized,
    city: profile.city.trim() || 'İstanbul',
    schoolOrGroup: profile.schoolOrGroup.trim() || 'Şeker Tayfa',
  };
  const nextAccounts = [...accounts];
  nextAccounts[idx] = updated;
  writeStoredAccounts(nextAccounts);

  return { ok: true, account: toAccountSummary(updated) };
}

export async function changeAccountPin(
  accountId: string,
  currentPin: string,
  newPin: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isValidPin(newPin)) {
    return { ok: false, error: 'Yeni PIN yalnızca 4 ile 6 rakamdan oluşmalıdır.' };
  }
  const accounts = readStoredAccounts();
  const idx = accounts.findIndex((a) => a.id === accountId);
  if (idx === -1) {
    return { ok: false, error: 'Hesap bulunamadı.' };
  }
  const currentHash = await hashPin(currentPin, accounts[idx].pinSalt);
  if (currentHash !== accounts[idx].pinHash) {
    return { ok: false, error: 'Mevcut PIN hatalı.' };
  }
  const newSalt = generateSaltHex();
  const newHash = await hashPin(newPin, newSalt);
  const nextAccounts = [...accounts];
  nextAccounts[idx] = {
    ...accounts[idx],
    pinSalt: newSalt,
    pinHash: newHash,
  };
  writeStoredAccounts(nextAccounts);
  return { ok: true };
}

export interface DeviceAccountPreview {
  account: AccountSummary;
  teamGen: number;
  highestGen: number;
  tournamentCups: number;
  wafers: number;
  goldChocolate: number;
}

export function getDeviceAccountPreviews(): DeviceAccountPreview[] {
  const accounts = listAccountSummaries();
  return accounts.map((account) => {
    const state = loadSaveState(account.id);
    const teamGen = calculateTeamGen(state.ownedPlayers, state.starting11Ids);
    const highestGen = Object.values(state.ownedPlayers).reduce(
      (max, p) => Math.max(max, p.gen),
      100
    );
    return {
      account,
      teamGen,
      highestGen,
      tournamentCups: state.tournament.championCount,
      wafers: state.wafers,
      goldChocolate: state.goldChocolate,
    };
  });
}

export function getDeviceAccountRankings(excludeAccountId?: string | null): RankingEntry[] {
  return getDeviceAccountPreviews()
    .filter((item) => item.account.id !== excludeAccountId)
    .map((item) => ({
      id: `device_${item.account.id}`,
      playerName: item.account.playerName,
      city: item.account.city,
      schoolOrGroup: item.account.schoolOrGroup,
      teamGen: item.teamGen,
      highestGen: item.highestGen,
      tournamentCups: item.tournamentCups,
      wafers: item.wafers,
      goldChocolate: item.goldChocolate,
      isDeviceAccount: true,
    }));
}
