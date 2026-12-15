import React from 'react';
import { STORE_LISTINGS, STORE_PLAYERS } from '../data/players';
import { SaveState } from '../types/game';
import { soundEngine } from '../utils/audio';
import { PlayerCardGraphic } from './PlayerCardGraphic';
import { CheckCircle2, Crown, Sparkles } from 'lucide-react';

interface StoreScreenProps {
  saveState: SaveState;
  onBuyPlayer: (playerId: string, cost: number) => void;
  onGoToSquad: () => void;
}

export const StoreScreen: React.FC<StoreScreenProps> = ({
  saveState,
  onBuyPlayer,
  onGoToSquad,
}) => {
  const starListings = STORE_LISTINGS.filter((l) => l.category === 'star');
  const legendListings = STORE_LISTINGS.filter((l) => l.category === 'legend');

  const renderGrid = (listings: typeof STORE_LISTINGS) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {listings.map((listing) => {
        const player = STORE_PLAYERS.find((p) => p.id === listing.playerId);
        if (!player) return null;
        const owned = Boolean(saveState.ownedPlayers[player.id]);
        const canAfford = saveState.goldChocolate >= listing.costGoldChocolate;

        return (
          <div
            key={player.id}
            className="fc-card flex flex-col justify-between rounded-3xl p-4"
          >
            <div className="flex items-start gap-4">
              <PlayerCardGraphic player={player} size="sm" />
              <div className="flex-1">
                <div className="text-xs font-bold text-amber-300">
                  {player.position} · {player.gen} GEN
                  {player.rarity === 'legend' ? ' (136 GEN’e Yükseltilebilir)' : ''}
                </div>
                <h3 className="mt-0.5 font-display text-lg font-black text-white">
                  {player.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-purple-100/75">
                  {listing.tagline}
                </p>
              </div>
            </div>

            <div className="mt-4">
              {owned ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onGoToSquad();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-950/60 px-4 py-2.5 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-900/60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Kadroda Mevcut · İlk 11’e Git</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyPlayer(player.id, listing.costGoldChocolate)}
                  className={`fc-gloss-btn flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 font-display text-sm font-black shadow-lg ${
                    canAfford
                      ? listing.category === 'legend'
                        ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 text-white'
                        : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                      : 'cursor-not-allowed border border-white/10 bg-white/5 text-white/45'
                  }`}
                >
                  <Crown className="h-4 w-4" />
                  <span>{listing.costGoldChocolate} Altın Çikolata ile Al</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black text-white sm:text-3xl">
            Çikolata Ligi Transfer Mağazası
          </h1>
          <p className="mt-1 text-sm text-purple-100/80">
            Turnuva ve maçlardan kazandığın Yenilebilir Altın Çikolata ile süper yıldızları kadrona kat.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-yellow-300/45 bg-yellow-950/50 px-4 py-2">
          <Crown className="h-5 w-5 text-yellow-300" />
          <span className="font-mono-num text-xl font-black text-yellow-200">
            {saveState.goldChocolate}
          </span>
          <span className="text-xs font-bold text-yellow-100/80">Altın Çikolata</span>
        </div>
      </div>

      {/* Category 1: 120 GEN Stars */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-black text-amber-300">
            120 GEN Yıldızlar · 10 Altın Çikolata
          </h2>
        </div>
        {renderGrid(starListings)}
      </section>

      {/* Category 2: 126 GEN Rare Legends */}
      <section className="mt-8">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-pink-300" />
          <h2 className="font-display text-xl font-black text-pink-200">
            126 GEN Nadir Efsaneler (136 GEN’e Yükseltilebilir) · 25 Altın Çikolata
          </h2>
        </div>
        {renderGrid(legendListings)}
      </section>
    </div>
  );
};
