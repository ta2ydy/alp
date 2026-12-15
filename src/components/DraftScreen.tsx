import React from 'react';
import { calculateDraftStats, DRAFT_OPPONENTS, FORMATION_SLOTS } from '../data/players';
import { DraftOpponent, DraftState, PlayerCardData } from '../types/game';
import { soundEngine } from '../utils/audio';
import { PlayerCardGraphic } from './PlayerCardGraphic';
import { CheckCircle2, Cookie, Crown, Lock, Play, RotateCcw, Sparkles, Trophy, Zap } from 'lucide-react';

interface DraftScreenProps {
  draftState: DraftState;
  onPickCard: (card: PlayerCardData) => void;
  onStartDraftMatch: (opponent: DraftOpponent) => void;
  onResetDraft: () => void;
}

export const DraftScreen: React.FC<DraftScreenProps> = ({
  draftState,
  onPickCard,
  onStartDraftMatch,
  onResetDraft,
}) => {
  const { draftGen, chemistry, filledCount } = calculateDraftStats(draftState.slots);
  const isDraftComplete = filledCount === 11;
  const allStagesWon = draftState.completedStages.every(Boolean);
  const activeStageOpponent = DRAFT_OPPONENTS[draftState.challengeStage];
  const activeSlotMeta = FORMATION_SLOTS[draftState.currentPickSlot];

  const getChemistryHint = (card: PlayerCardData, slotIdx: number) => {
    const slot = FORMATION_SLOTS[slotIdx];
    if (!slot) return '';
    if (card.position === slot.preferredPos) return 'Tam Pozisyon Uyumu';
    if (card.role === slot.role) return 'Bölge Uyumu';
    return 'Esnek Pozisyon';
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Header & Live Draft GEN + Chemistry Strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-amber-300">
            <Sparkles className="h-4 w-4" />
            <span>GEÇİCİ RÜYA KADRO · 2 MAÇLIK DRAFT MÜCADELESİ</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-black text-white sm:text-3xl">
            Çikolata Ligi Draft Modu
          </h1>
          <p className="mt-1 text-sm text-purple-100/80">
            11 pozisyon için 3 şeker yıldızı arasından seçim yap, Kimya ve GEN puanını zirveye taşı!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-2xl border border-amber-300/40 bg-black/35 px-4 py-2 text-center">
            <div className="text-[10px] font-bold text-amber-200">DRAFT TAKIM GEN</div>
            <div className="font-mono-num text-2xl font-black text-amber-300">{draftGen}</div>
          </div>
          <div className="rounded-2xl border border-emerald-400/40 bg-black/35 px-4 py-2 text-center">
            <div className="text-[10px] font-bold text-emerald-200">KİMYA</div>
            <div className="font-mono-num text-2xl font-black text-emerald-300">
              {chemistry}
              <span className="text-xs font-bold text-white/60"> / 100</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onResetDraft();
            }}
            className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4 text-amber-300" />
            <span>Yeni Draft</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 3-4-3 Draft Formation Pitch */}
        <div className="relative min-h-[540px] overflow-hidden rounded-3xl border-2 border-amber-400/40 bg-gradient-to-b from-[#d99438] via-[#e5a84c] to-[#cd852f] p-4 shadow-2xl lg:col-span-7">
          {/* Icing Pitch Markings */}
          <div className="pointer-events-none absolute inset-4 rounded-2xl border-2 border-white/60">
            <div className="absolute inset-x-0 top-1/2 h-0.5 bg-white/55" />
            <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/55" />
            <div className="absolute left-1/2 top-0 h-16 w-44 -translate-x-1/2 border-x-2 border-b-2 border-white/55" />
            <div className="absolute bottom-0 left-1/2 h-16 w-44 -translate-x-1/2 border-x-2 border-t-2 border-white/55" />
          </div>

          {FORMATION_SLOTS.map((slot) => {
            const drafted = draftState.slots[slot.slotIndex];
            const isPickingThis = !isDraftComplete && draftState.currentPickSlot === slot.slotIndex;

            return (
              <div
                key={slot.slotIndex}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${slot.xPct}%`, top: `${slot.yPct}%` }}
              >
                {drafted ? (
                  <PlayerCardGraphic player={drafted} size="sm" />
                ) : (
                  <div
                    className={`flex h-28 w-22 flex-col items-center justify-center rounded-xl border-2 text-center shadow-lg transition ${
                      isPickingThis
                        ? 'scale-105 border-amber-300 bg-[#1f1038]/95 ring-2 ring-amber-300/70'
                        : 'border-white/30 bg-[#1a0d2e]/75'
                    }`}
                  >
                    <span className="font-display text-sm font-black text-amber-300">
                      {slot.label}
                    </span>
                    <span className="mt-1 text-[10px] font-bold text-white/75">
                      {isPickingThis ? 'Seçiliyor' : 'Boş'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: 1-of-3 Card Picker OR 2-Match Draft Challenge */}
        <div className="fc-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-5">
          {!isDraftComplete && activeSlotMeta ? (
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <div className="text-xs font-bold text-amber-300">
                    POZİSYON {draftState.currentPickSlot + 1} / 11
                  </div>
                  <h2 className="font-display text-xl font-black text-white">
                    {activeSlotMeta.label} Seçimi Yap
                  </h2>
                </div>
                <span className="font-mono-num text-xs font-extrabold text-purple-200">
                  {filledCount}/11 Hazır
                </span>
              </div>

              <p className="mt-2.5 text-xs text-purple-100/80">
                Aşağıdaki 3 yıldız karttan birini seçerek geçici Draft kadrona ekle:
              </p>

              <div className="mt-4 space-y-3">
                {draftState.currentOptions.map((card) => {
                  const chemHint = getChemistryHint(card, draftState.currentPickSlot);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => onPickCard(card)}
                      className={`fc-gloss-btn flex w-full items-center gap-3.5 rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 ${
                        card.rarity === 'legend'
                          ? 'border-pink-400/55 bg-gradient-to-r from-[#581648]/90 to-[#240d35]/95 hover:border-pink-300'
                          : card.rarity === 'star'
                            ? 'border-amber-400/50 bg-gradient-to-r from-[#5c320d]/90 to-[#241309]/95 hover:border-amber-300'
                            : 'border-white/15 bg-white/5 hover:border-amber-300/60'
                      }`}
                    >
                      <PlayerCardGraphic player={card} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold text-amber-300">
                            {card.rarity === 'legend'
                              ? 'NADİR EFSANE'
                              : card.rarity === 'star'
                                ? 'SÜPER YILDIZ'
                                : 'TATLI YILDIZ'}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-300">
                            {chemHint}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-display text-base font-black text-white">
                          {card.name}
                        </div>
                        <div className="mt-1 flex items-center gap-3 font-mono-num text-xs font-bold text-purple-100/85">
                          <span>HIZ {card.speedStat}</span>
                          <span>ŞUT {card.shootStat}</span>
                          <span>PAS {card.passStat}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <div className="text-xs font-bold text-emerald-300">
                    KADRO TAMAMLANDI · 11 / 11
                  </div>
                  <h2 className="font-display text-xl font-black text-white">
                    Draft Mücadelesi (2 Maç)
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-1 text-xs font-black text-amber-300">
                  <Trophy className="h-4 w-4" />
                  <span>{draftState.draftWins} Zafer</span>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {DRAFT_OPPONENTS.map((opp, idx) => {
                  const isDone = draftState.completedStages[idx];
                  const isCurrent = !allStagesWon && draftState.challengeStage === idx;
                  const isLocked = !isDone && !isCurrent;

                  return (
                    <div
                      key={opp.stageName}
                      className={`rounded-2xl border p-4 ${
                        isCurrent
                          ? 'border-amber-300/60 bg-amber-950/35'
                          : isDone
                            ? 'border-emerald-400/40 bg-emerald-950/30'
                            : 'border-white/10 bg-black/25 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-xs font-black tracking-wide text-amber-300">
                          {idx + 1}. MAÇ · {opp.stageName}
                        </span>
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                        ) : isLocked ? (
                          <Lock className="h-4 w-4 text-white/50" />
                        ) : (
                          <Zap className="h-4 w-4 text-amber-300" />
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div>
                          <div className="font-display text-lg font-black text-white">
                            {opp.clubName}
                          </div>
                          <div className="text-xs font-semibold text-purple-200">
                            Rakip Gücü: {opp.teamGen} GEN
                          </div>
                        </div>
                        <div className="text-right text-xs font-bold">
                          <div className="flex items-center justify-end gap-1 text-amber-300">
                            <Cookie className="h-3.5 w-3.5" />
                            <span>+{opp.waferReward}</span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-end gap-1 text-yellow-300">
                            <Crown className="h-3.5 w-3.5" />
                            <span>+{opp.goldReward} Altın Çikolata</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5">
                {allStagesWon ? (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-emerald-400/45 bg-emerald-950/50 p-4 text-center">
                      <div className="font-display text-lg font-black text-emerald-300">
                        Draft Şampiyonu Oldun!
                      </div>
                      <p className="mt-1 text-xs text-emerald-100/85">
                        Büyük Gofret Parçası ve Altın Çikolata ödülleri kulübüne eklendi.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onResetDraft();
                      }}
                      className="fc-gloss-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3.5 font-display text-base font-black text-slate-950 shadow-xl"
                    >
                      <RotateCcw className="h-5 w-5" />
                      <span>Yeni Draft Başlat</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onStartDraftMatch(activeStageOpponent);
                    }}
                    className="fc-gloss-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 px-6 py-4 font-display text-base font-black text-slate-950 shadow-xl"
                  >
                    <Play className="h-5 w-5 fill-slate-950" />
                    <span>Draft Maçına Başla ({activeStageOpponent.stageName})</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="mt-5 rounded-xl border border-white/10 bg-black/25 p-3 text-xs text-purple-100/75">
            Draft kartları yalnızca bu mücadeleye özeldir; kazandığın <span className="font-bold text-amber-300">Gofret Parçası</span> ve{' '}
            <span className="font-bold text-yellow-300">Yenilebilir Altın Çikolata</span> kalıcı olarak kulübüne eklenir.
          </div>
        </div>
      </div>
    </div>
  );
};
