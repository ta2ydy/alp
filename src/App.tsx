import { useEffect, useMemo, useState } from 'react';
import { AccountScreen } from './components/AccountScreen';
import { DraftScreen } from './components/DraftScreen';
import { HomeHubScreen } from './components/HomeHubScreen';
import { KitsScreen } from './components/KitsScreen';
import { MatchArena3D } from './components/MatchArena3D';
import { RankingScreen } from './components/RankingScreen';
import { SquadScreen } from './components/SquadScreen';
import { StoreScreen } from './components/StoreScreen';
import { TopBar } from './components/TopBar';
import { TournamentScreen } from './components/TournamentScreen';
import { DEFAULT_TEAM_KIT } from './data/kits';
import {
  calculateDraftStats,
  calculateTeamGen,
  generateDraftOptionsForSlot,
  getQuickMatchOpponent,
  getUpgradeCost,
  STORE_PLAYERS,
} from './data/players';
import {
  AccountSummary,
  DraftOpponent,
  MatchConfig,
  MatchResult,
  PlayerCardData,
  PlayerProfile,
  RankingEntry,
  SaveState,
  ScreenId,
  TeamKitConfig,
  TournamentOpponent,
} from './types/game';
import { soundEngine } from './utils/audio';
import {
  createInitialDraftState,
  getActiveAccountSummary,
  loadSaveState,
  loginWithPin,
  logoutAccount,
  registerAccount,
  saveGameState,
  updateAccountProfileRecord,
} from './utils/storage';

export default function App() {
  const [activeAccount, setActiveAccount] = useState<AccountSummary | null>(() =>
    getActiveAccountSummary()
  );
  const [saveState, setSaveState] = useState<SaveState>(() =>
    loadSaveState(getActiveAccountSummary()?.id ?? null)
  );
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('hub');
  const [activeMatchConfig, setActiveMatchConfig] = useState<MatchConfig | null>(null);

  useEffect(() => {
    soundEngine.setMuted(saveState.muted);
    saveGameState(saveState, activeAccount?.id ?? null);
  }, [saveState, activeAccount]);

  const teamGen = useMemo(
    () => calculateTeamGen(saveState.ownedPlayers, saveState.starting11Ids),
    [saveState.ownedPlayers, saveState.starting11Ids]
  );

  const starting11 = useMemo(
    () =>
      saveState.starting11Ids
        .map((id) => saveState.ownedPlayers[id])
        .filter(Boolean),
    [saveState.ownedPlayers, saveState.starting11Ids]
  );

  const featuredPlayer = useMemo(() => {
    return (
      saveState.ownedPlayers[saveState.featuredPlayerId] ||
      starting11[9] ||
      starting11[0]
    );
  }, [saveState.ownedPlayers, saveState.featuredPlayerId, starting11]);

  const handleToggleMute = () => {
    setSaveState((prev) => ({
      ...prev,
      muted: !prev.muted,
    }));
  };

  const handleUpgradePlayer = (playerId: string) => {
    setSaveState((prev) => {
      const player = prev.ownedPlayers[playerId];
      if (!player || player.gen >= player.maxGen) return prev;
      const cost = getUpgradeCost(player);
      if (prev.wafers < cost) return prev;

      soundEngine.playUpgrade();
      return {
        ...prev,
        wafers: prev.wafers - cost,
        ownedPlayers: {
          ...prev.ownedPlayers,
          [playerId]: {
            ...player,
            gen: player.gen + 1,
          },
        },
      };
    });
  };

  const handleAssignPlayerToSlot = (slotIndex: number, newPlayerId: string) => {
    setSaveState((prev) => {
      if (!prev.ownedPlayers[newPlayerId]) return prev;
      const nextIds = [...prev.starting11Ids];
      const existingSlot = nextIds.indexOf(newPlayerId);
      if (existingSlot !== -1) {
        const temp = nextIds[slotIndex];
        nextIds[slotIndex] = newPlayerId;
        nextIds[existingSlot] = temp;
      } else {
        nextIds[slotIndex] = newPlayerId;
      }
      return {
        ...prev,
        starting11Ids: nextIds,
      };
    });
  };

  const handleSetFeaturedPlayer = (playerId: string) => {
    setSaveState((prev) => ({
      ...prev,
      featuredPlayerId: playerId,
    }));
  };

  const handleBuyPlayer = (playerId: string, cost: number) => {
    const storePlayer = STORE_PLAYERS.find((p) => p.id === playerId);
    if (!storePlayer) return;

    setSaveState((prev) => {
      if (prev.ownedPlayers[playerId] || prev.goldChocolate < cost) return prev;
      soundEngine.playPurchase();

      // Auto-slot into best matching position if higher GEN
      const nextStarting11 = [...prev.starting11Ids];
      let replaceIdx = nextStarting11.findIndex((id) => {
        const p = prev.ownedPlayers[id];
        return p && p.role === storePlayer.role && p.gen < storePlayer.gen;
      });
      if (replaceIdx === -1) {
        // Check lowest GEN player in same role
        let lowestGen = Infinity;
        nextStarting11.forEach((id, idx) => {
          const p = prev.ownedPlayers[id];
          if (p && p.role === storePlayer.role && p.gen < lowestGen) {
            lowestGen = p.gen;
            replaceIdx = idx;
          }
        });
      }
      if (replaceIdx !== -1) {
        nextStarting11[replaceIdx] = storePlayer.id;
      }

      return {
        ...prev,
        goldChocolate: prev.goldChocolate - cost,
        ownedPlayers: {
          ...prev.ownedPlayers,
          [storePlayer.id]: { ...storePlayer },
        },
        starting11Ids: nextStarting11,
      };
    });
  };

  const handleStartQuickMatch = () => {
    const quick = getQuickMatchOpponent(teamGen);
    setActiveMatchConfig({
      mode: 'quick',
      ...quick,
    });
    setCurrentScreen('match');
  };

  const handleStartTournamentMatch = (opp: TournamentOpponent) => {
    setActiveMatchConfig({
      mode: 'tournament',
      roundIndex: opp.roundIndex,
      opponentName: opp.clubName,
      opponentClubColor: opp.clubBadgeColor,
      opponentKitPrimary: opp.kitPrimary,
      opponentKitSecondary: opp.kitSecondary,
      opponentGen: opp.teamGen,
      aiDifficulty: opp.aiDifficulty,
      opponentPlayerNames: opp.rosterNames,
    });
    setCurrentScreen('match');
  };

  const handleResetTournament = () => {
    setSaveState((prev) => ({
      ...prev,
      tournament: {
        ...prev.tournament,
        active: true,
        currentRound: 0,
        completedRounds: [false, false, false],
      },
    }));
  };

  const handlePickDraftCard = (card: PlayerCardData) => {
    soundEngine.playUpgrade();
    setSaveState((prev) => {
      const slotIdx = prev.draft.currentPickSlot;
      if (slotIdx >= 11) return prev;
      const nextSlots = [...prev.draft.slots];
      nextSlots[slotIdx] = card;
      const nextPickSlot = slotIdx + 1;
      const pickedNames = nextSlots.filter((p): p is PlayerCardData => Boolean(p)).map((p) => p.name);
      const nextOptions =
        nextPickSlot < 11 ? generateDraftOptionsForSlot(nextPickSlot, pickedNames) : [];

      return {
        ...prev,
        draft: {
          ...prev.draft,
          slots: nextSlots,
          currentPickSlot: nextPickSlot,
          currentOptions: nextOptions,
        },
      };
    });
  };

  const handleResetDraft = () => {
    setSaveState((prev) => ({
      ...prev,
      draft: createInitialDraftState(prev.draft.draftWins),
    }));
  };

  const handleStartDraftMatch = (opp: DraftOpponent) => {
    const draftedSquad = saveState.draft.slots.filter((p): p is PlayerCardData => Boolean(p));
    if (draftedSquad.length < 11) return;
    setActiveMatchConfig({
      mode: 'draft',
      draftStageIndex: opp.stageIndex,
      draftSquad: draftedSquad,
      opponentName: opp.clubName,
      opponentClubColor: opp.clubBadgeColor,
      opponentKitPrimary: opp.kitPrimary,
      opponentKitSecondary: opp.kitSecondary,
      opponentGen: opp.teamGen,
      aiDifficulty: opp.aiDifficulty,
      opponentPlayerNames: opp.rosterNames,
    });
    setCurrentScreen('match');
  };

  const handleMatchFinish = (result: MatchResult) => {
    setSaveState((prev) => {
      const nextTournament = {
        ...prev.tournament,
        completedRounds: [...prev.tournament.completedRounds],
      };

      if (result.mode === 'tournament' && activeMatchConfig?.roundIndex !== undefined) {
        const rIdx = activeMatchConfig.roundIndex;
        if (result.won) {
          nextTournament.completedRounds[rIdx] = true;
          if (rIdx === 2) {
            nextTournament.championCount += 1;
            nextTournament.active = false;
          } else {
            nextTournament.currentRound = (rIdx + 1) as 0 | 1 | 2;
            nextTournament.active = true;
          }
        }
      }

      const nextDraft = {
        ...prev.draft,
        completedStages: [...prev.draft.completedStages],
      };

      if (result.mode === 'draft' && activeMatchConfig?.draftStageIndex !== undefined) {
        const sIdx = activeMatchConfig.draftStageIndex;
        if (result.won) {
          nextDraft.completedStages[sIdx] = true;
          if (sIdx === 1) {
            nextDraft.draftWins += 1;
          } else {
            nextDraft.challengeStage = 1;
          }
        }
      }

      return {
        ...prev,
        wafers: prev.wafers + result.wafersEarned,
        goldChocolate: prev.goldChocolate + result.goldChocolateEarned,
        matchesPlayed: prev.matchesPlayed + 1,
        matchesWon: prev.matchesWon + (result.won ? 1 : 0),
        goalsScored: prev.goalsScored + result.playerScore,
        tournament: nextTournament,
        draft: nextDraft,
      };
    });

    const mode = result.mode;
    setActiveMatchConfig(null);
    setCurrentScreen(mode === 'tournament' ? 'tournament' : mode === 'draft' ? 'draft' : 'hub');
  };

  const handleAbortMatch = () => {
    const mode = activeMatchConfig?.mode;
    setActiveMatchConfig(null);
    setCurrentScreen(mode === 'tournament' ? 'tournament' : mode === 'draft' ? 'draft' : 'hub');
  };

  const handleUpdateProfile = (
    profile: PlayerProfile
  ): { ok: true } | { ok: false; error: string } => {
    if (activeAccount) {
      const res = updateAccountProfileRecord(activeAccount.id, profile);
      if (!res.ok) return res;
      setActiveAccount(res.account);
    }
    setSaveState((prev) => ({
      ...prev,
      profile,
    }));
    return { ok: true };
  };

  const handleLogin = async (
    playerName: string,
    pin: string
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    saveGameState(saveState, activeAccount?.id ?? null);
    const res = await loginWithPin(playerName, pin);
    if (!res.ok) return res;
    setActiveAccount(res.account);
    setSaveState(res.saveState);
    return { ok: true };
  };

  const handleRegister = async (params: {
    playerName: string;
    pin: string;
    city: string;
    schoolOrGroup?: string;
    importGuestProgress?: boolean;
  }): Promise<{ ok: true } | { ok: false; error: string }> => {
    saveGameState(saveState, activeAccount?.id ?? null);
    const res = await registerAccount(params);
    if (!res.ok) return res;
    setActiveAccount(res.account);
    setSaveState(res.saveState);
    return { ok: true };
  };

  const handleLogout = () => {
    saveGameState(saveState, activeAccount?.id ?? null);
    const guestState = logoutAccount();
    setActiveAccount(null);
    setSaveState(guestState);
  };

  const handleAddCustomRival = (entry: RankingEntry) => {
    setSaveState((prev) => ({
      ...prev,
      customRivals: [entry, ...prev.customRivals],
    }));
  };

  const handleRemoveCustomRival = (id: string) => {
    setSaveState((prev) => ({
      ...prev,
      customRivals: prev.customRivals.filter((rival) => rival.id !== id),
    }));
  };

  const handleUpdateKit = (kit: TeamKitConfig) => {
    setSaveState((prev) => ({
      ...prev,
      kit,
    }));
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#2e1354_0%,_#160b26_55%,_#0d0717_100%)] text-white">
      {currentScreen !== 'match' && (
        <TopBar
          currentScreen={currentScreen}
          onNavigate={setCurrentScreen}
          teamGen={teamGen}
          wafers={saveState.wafers}
          goldChocolate={saveState.goldChocolate}
          muted={saveState.muted}
          onToggleMute={handleToggleMute}
          activePlayerName={activeAccount?.playerName || saveState.profile.playerName}
          isLoggedIn={Boolean(activeAccount)}
        />
      )}

      {currentScreen === 'hub' && featuredPlayer && (
        <HomeHubScreen
          saveState={saveState}
          teamGen={teamGen}
          featuredPlayer={featuredPlayer}
          onStartQuickMatch={handleStartQuickMatch}
          onNavigate={setCurrentScreen}
        />
      )}

      {currentScreen === 'squad' && (
        <SquadScreen
          saveState={saveState}
          teamGen={teamGen}
          onUpgradePlayer={handleUpgradePlayer}
          onAssignPlayerToSlot={handleAssignPlayerToSlot}
          onSetFeaturedPlayer={handleSetFeaturedPlayer}
        />
      )}

      {currentScreen === 'store' && (
        <StoreScreen
          saveState={saveState}
          onBuyPlayer={handleBuyPlayer}
          onGoToSquad={() => setCurrentScreen('squad')}
        />
      )}

      {currentScreen === 'draft' && (
        <DraftScreen
          draftState={saveState.draft}
          onPickCard={handlePickDraftCard}
          onStartDraftMatch={handleStartDraftMatch}
          onResetDraft={handleResetDraft}
        />
      )}

      {currentScreen === 'tournament' && (
        <TournamentScreen
          saveState={saveState}
          teamGen={teamGen}
          onStartTournamentMatch={handleStartTournamentMatch}
          onResetTournament={handleResetTournament}
        />
      )}

      {currentScreen === 'ranking' && (
        <RankingScreen
          activeAccount={activeAccount}
          saveState={saveState}
          teamGen={teamGen}
          onUpdateProfile={handleUpdateProfile}
          onAddCustomRival={handleAddCustomRival}
          onRemoveCustomRival={handleRemoveCustomRival}
          onGoToAccount={() => setCurrentScreen('account')}
        />
      )}

      {currentScreen === 'kits' && featuredPlayer && (
        <KitsScreen
          kit={saveState.kit}
          featuredPlayer={featuredPlayer}
          onUpdateKit={handleUpdateKit}
          onResetKit={() => handleUpdateKit({ ...DEFAULT_TEAM_KIT })}
        />
      )}

      {currentScreen === 'account' && (
        <AccountScreen
          activeAccount={activeAccount}
          saveState={saveState}
          teamGen={teamGen}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onLogout={handleLogout}
          onUpdateProfile={handleUpdateProfile}
          onGoToRanking={() => setCurrentScreen('ranking')}
        />
      )}

      {currentScreen === 'match' && activeMatchConfig && (
        <MatchArena3D
          matchConfig={activeMatchConfig}
          starting11={starting11}
          teamGen={
            activeMatchConfig.mode === 'draft'
              ? calculateDraftStats(saveState.draft.slots).draftGen
              : teamGen
          }
          playerKit={saveState.kit}
          muted={saveState.muted}
          onToggleMute={handleToggleMute}
          onMatchFinish={handleMatchFinish}
          onAbortMatch={handleAbortMatch}
        />
      )}
    </div>
  );
}
