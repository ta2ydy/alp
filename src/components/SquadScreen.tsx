import React, { useState } from 'react';
import { FORMATION_SLOTS, getUpgradeCost, TEAM_GEN_CAP } from '../data/players';
import { PlayerCardData, SaveState } from '../types/game';
import { soundEngine } from '../utils/audio';
import { PlayerCardGraphic } from './PlayerCardGraphic';
import { ArrowUpCircle, Cookie, Repeat, Star } from 'lucide-react';

interface SquadScreenProps {
  saveState: SaveState;
  teamGen: number;
  onUpgradePlayer: (playerId: string) => void;
  onAssignPlayerToSlot: (slotIndex: number, playerId: string) => void;
  onSetFeaturedPlayer: (playerId: string) => void;
}

export const SquadScreen: React.FC<SquadScreenProps> = ({
  saveState,
  teamGen,
  onUpgradePlayer,
  onAssignPlayerToSlot,
  onSetFeaturedPlayer,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(9); // Striker default
  const [showBenchPicker, setShowBenchPicker] = useState<boolean>(false);

  const selectedPlayerId = saveState.starting11Ids[selectedSlot];
  const selectedPlayer: PlayerCardData = saveState.ownedPlayers[selectedPlayerId];
  const upgradeCost = selectedPlayer ? getUpgradeCost(selectedPlayer) : 0;
  const canUpgrade =
    selectedPlayer &&
    selectedPlayer.gen < selectedPlayer.maxGen &&
    saveState.wafers >= upgradeCost;

  const benchPlayers = Object.values(saveState.ownedPlayers).filter(
    (p) => !saveState.starting11Ids.includes(p.id)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black text-white sm:text-3xl">
            İlk 11 ve Kadro Yönetimi
          </h1>
          <p className="mt-1 text-sm text-purple-100/80">
            Bir oyuncu kartına dokun, Gofret Parçası harcayarak GEN puanını yükselt veya yedek yıldızlarla değiştir.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-amber-300/35 bg-black/35 px-4 py-2">
          <div className="text-xs font-bold text-amber-200">TAKIM GEN</div>
          <div className="font-mono-num text-2xl font-black text-amber-300">
            {teamGen} <span className="text-xs font-bold text-white/60">/ {TEAM_GEN_CAP}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive 3-4-3 Wafer Pitch */}
        <div className="relative min-h-[540px] overflow-hidden rounded-3xl border-2 border-amber-400/40 bg-gradient-to-b from-[#d99438] via-[#e5a84c] to-[#cd852f] p-4 shadow-2xl lg:col-span-7">
          {/* Icing Pitch Markings */}
          <div className="pointer-events-none absolute inset-4 rounded-2xl border-2 border-white/60">
            <div className="absolute inset-x-0 top-1/2 h-0.5 bg-white/55" />
            <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/55" />
            <div className="absolute left-1/2 top-0 h-16 w-44 -translate-x-1/2 border-x-2 border-b-2 border-white/55" />
            <div className="absolute bottom-0 left-1/2 h-16 w-44 -translate-x-1/2 border-x-2 border-t-2 border-white/55" />
          </div>

          {FORMATION_SLOTS.map((slot) => {
            const pId = saveState.starting11Ids[slot.slotIndex];
            const player = saveState.ownedPlayers[pId];
            if (!player) return null;
            return (
              <div
                key={slot.slotIndex}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${slot.xPct}%`, top: `${slot.yPct}%` }}
              >
                <PlayerCardGraphic
                  player={player}
                  size="sm"
                  selected={selectedSlot === slot.slotIndex}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setSelectedSlot(slot.slotIndex);
                    setShowBenchPicker(false);
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Selected Player Detail, Upgrade & Bench Swap Panel */}
        <div className="fc-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-5">
          {selectedPlayer && (
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <span className="text-xs font-bold text-amber-300">
                    BÖLGE: {FORMATION_SLOTS[selectedSlot].label}
                  </span>
                  <h2 className="font-display text-xl font-black text-white">
                    {selectedPlayer.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onSetFeaturedPlayer(selectedPlayer.id);
                  }}
                  className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    saveState.featuredPlayerId === selectedPlayer.id
                      ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                      : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                  }`}
                >
                  <Star className="h-3.5 w-3.5" />
                  <span>{saveState.featuredPlayerId === selectedPlayer.id ? 'Kaptan' : 'Kaptan Yap'}</span>
                </button>
              </div>

              <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
                <PlayerCardGraphic player={selectedPlayer} size="md" />
                <div className="w-full flex-1 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-purple-200">Mevcut GEN</span>
                      <span className="font-mono-num text-amber-300">
                        {selectedPlayer.gen} / {selectedPlayer.maxGen}
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500"
                        style={{
                          width: `${Math.min(100, ((selectedPlayer.gen - 90) / (selectedPlayer.maxGen - 90)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-black/30 p-2">
                      <div className="text-[10px] font-bold text-purple-200/75">HIZ</div>
                      <div className="font-mono-num text-sm font-black text-white">
                        {selectedPlayer.speedStat + (selectedPlayer.gen - selectedPlayer.baseGen)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-black/30 p-2">
                      <div className="text-[10px] font-bold text-purple-200/75">ŞUT</div>
                      <div className="font-mono-num text-sm font-black text-white">
                        {selectedPlayer.shootStat + (selectedPlayer.gen - selectedPlayer.baseGen)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-black/30 p-2">
                      <div className="text-[10px] font-bold text-purple-200/75">PAS</div>
                      <div className="font-mono-num text-sm font-black text-white">
                        {selectedPlayer.passStat + (selectedPlayer.gen - selectedPlayer.baseGen)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Upgrade CTA */}
              <div className="mt-5 space-y-2.5">
                {selectedPlayer.gen < selectedPlayer.maxGen ? (
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => onUpgradePlayer(selectedPlayer.id)}
                    className={`fc-gloss-btn flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-display text-sm font-black shadow-lg transition ${
                      canUpgrade
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:brightness-105'
                        : 'cursor-not-allowed border border-white/10 bg-white/5 text-white/45'
                    }`}
                  >
                    <ArrowUpCircle className="h-5 w-5" />
                    <span>+1 GEN Yükselt ({upgradeCost} Gofret Parçası)</span>
                    <Cookie className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="rounded-2xl border border-emerald-400/40 bg-emerald-950/50 py-3 text-center font-display text-sm font-black text-emerald-300">
                    Maksimum GEN Seviyesine Ulaşıldı ({selectedPlayer.maxGen} GEN)
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setShowBenchPicker((v) => !v);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-xs font-extrabold text-white transition hover:bg-white/15"
                >
                  <Repeat className="h-4 w-4 text-sky-300" />
                  <span>
                    {showBenchPicker
                      ? 'Yedek Listesini Gizle'
                      : `Yedeklerden Oyuncu Al (${benchPlayers.length} Oyuncu)`}
                  </span>
                </button>
              </div>

              {/* Bench Picker */}
              {showBenchPicker && (
                <div className="mt-4 max-h-60 space-y-2 overflow-y-auto rounded-2xl border border-white/10 bg-black/30 p-3">
                  {benchPlayers.length === 0 ? (
                    <div className="py-4 text-center text-xs text-purple-200/75">
                      Yedek kulübende henüz ekstra oyuncu yok. Mağaza’dan yeni yıldızlar ve efsaneler alabilirsin!
                    </div>
                  ) : (
                    benchPlayers.map((bp) => (
                      <div
                        key={bp.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-white">
                            {bp.name}
                          </div>
                          <div className="text-xs text-amber-300">
                            {bp.position} · {bp.gen} GEN
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            onAssignPlayerToSlot(selectedSlot, bp.id);
                            setShowBenchPicker(false);
                          }}
                          className="rounded-xl bg-sky-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-sky-300"
                        >
                          İlk 11’e Koy
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-5 rounded-xl border border-white/10 bg-black/25 p-3 text-xs text-purple-100/75">
            Standart tatlı oyuncular <span className="font-bold text-white">126 GEN</span>’e,
            Nadir Efsaneler ise <span className="font-bold text-pink-300">136 GEN</span>’e kadar yükseltilebilir.
          </div>
        </div>
      </div>
    </div>
  );
};
