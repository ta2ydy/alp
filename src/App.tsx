import { useEffect, useMemo, useState } from 'react';
import { HomeHubScreen } from './components/HomeHubScreen';
import { MatchArena3D } from './components/MatchArena3D';
import { SquadScreen } from './components/SquadScreen';
import { StoreScreen } from './components/StoreScreen';
import { TopBar } from './components/TopBar';
import { TournamentScreen } from './components/TournamentScreen';
import {
  calculateTeamGen,
  getQuickMatchOpponent,
  getUpgradeCost,
  STORE_PLAYERS,
} from './data/players';
import { MatchConfig, MatchResult, SaveState, ScreenId, TournamentOpponent } from './types/game';
import { soundEngine } from './utils/audio';
import { loadSaveState, saveGameState } from './utils/storage';

export default function App() {
  const [saveState, setSaveState] = useState<SaveState>(() => loadSaveState());
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('hub');
  const [activeMatchConfig, setActiveMatchConfig] = useState<MatchConfig | null>(null);

  useEffect(() => {
    soundEngine.setMuted(saveState.muted);
    saveGameState(saveState);
  }, [saveState]);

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

      return {
        ...prev,
        wafers: prev.wafers + result.wafersEarned,
        goldChocolate: prev.goldChocolate + result.goldChocolateEarned,
        matchesPlayed: prev.matchesPlayed + 1,
        matchesWon: prev.matchesWon + (result.won ? 1 : 0),
        goalsScored: prev.goalsScored + result.playerScore,
        tournament: nextTournament,
      };
    });

    const wasTournament = result.mode === 'tournament';
    setActiveMatchConfig(null);
    setCurrentScreen(wasTournament ? 'tournament' : 'hub');
  };

  const handleAbortMatch = () => {
    const wasTournament = activeMatchConfig?.mode === 'tournament';
    setActiveMatchConfig(null);
    setCurrentScreen(wasTournament ? 'tournament' : 'hub');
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

      {currentScreen === 'tournament' && (
        <TournamentScreen
          saveState={saveState}
          teamGen={teamGen}
          onStartTournamentMatch={handleStartTournamentMatch}
          onResetTournament={handleResetTournament}
        />
      )}

      {currentScreen === 'match' && activeMatchConfig && (
        <MatchArena3D
          matchConfig={activeMatchConfig}
          starting11={starting11}
          teamGen={teamGen}
          muted={saveState.muted}
          onToggleMute={handleToggleMute}
          onMatchFinish={handleMatchFinish}
          onAbortMatch={handleAbortMatch}
        />
      )}
    </div>
  );
}
