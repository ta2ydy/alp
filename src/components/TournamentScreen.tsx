import React from 'react';
import { TOURNAMENT_OPPONENTS } from '../data/players';
import { SaveState, TournamentOpponent } from '../types/game';
import { soundEngine } from '../utils/audio';
import { CheckCircle2, Crown, Lock, Play, RotateCcw, Trophy } from 'lucide-react';

interface TournamentScreenProps {
  saveState: SaveState;
  teamGen: number;
  onStartTournamentMatch: (opponent: TournamentOpponent) => void;
  onResetTournament: () => void;
}

export const TournamentScreen: React.FC<TournamentScreenProps> = ({
  saveState,
  teamGen,
  onStartTournamentMatch,
  onResetTournament,
}) => {
  const { tournament } = saveState;
  const allCompleted = tournament.completedRounds.every(Boolean);
  const activeRoundOpponent = TOURNAMENT_OPPONENTS[tournament.currentRound];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black text-white sm:text-3xl">
            Şeker Kupası Turnuvası
          </h1>
          <p className="mt-1 text-sm text-purple-100/80">
            3 eleme turunu geç ve Büyük Final şampiyonu olarak 15 Yenilebilir Altın Çikolata + 250 Gofret Parçası kazan!
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-amber-300/40 bg-black/35 px-4 py-2">
          <Trophy className="h-5 w-5 text-amber-300" />
          <span className="font-mono-num text-lg font-black text-white">
            {tournament.championCount}
          </span>
          <span className="text-xs font-bold text-amber-200">Kazanılan Kupa</span>
        </div>
      </div>

      {/* 3-Round Knockout Bracket */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {TOURNAMENT_OPPONENTS.map((opp, idx) => {
          const isCompleted = tournament.completedRounds[idx];
          const isCurrent = !allCompleted && tournament.currentRound === idx;
          const isLocked = !isCompleted && !isCurrent;

          return (
            <div
              key={opp.roundName}
              className={`flex flex-col justify-between rounded-3xl p-5 ${
                isCurrent ? 'fc-card-gold' : 'fc-card'
              } ${isLocked ? 'opacity-70' : ''}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-black tracking-wider text-amber-300">
                    {idx + 1}. TUR · {opp.roundName}
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : isLocked ? (
                    <Lock className="h-4 w-4 text-white/50" />
                  ) : (
                    <Trophy className="h-5 w-5 text-amber-300" />
                  )}
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl font-display text-lg font-black text-slate-950 shadow"
                    style={{ backgroundColor: opp.clubBadgeColor }}
                  >
                    {opp.clubName.slice(0, 2)}
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-black text-white">
                      {opp.clubName}
                    </h2>
                    <div className="text-xs font-bold text-purple-200">
                      Rakip Gücü: {opp.teamGen} GEN (Senin Takımın: {teamGen} GEN)
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-white/10 bg-black/25 p-3">
                  <div className="text-[11px] font-bold text-amber-200">Tur Ödülü</div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm font-black text-white">
                    <Crown className="h-4 w-4 text-yellow-300" />
                    <span>
                      {idx === 2
                        ? '15 Altın Çikolata + 250 Bonus Gofret Parçası'
                        : '4 Altın Çikolata + Gofret Parçası'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                {isCompleted ? (
                  <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/50 py-2.5 text-center text-xs font-black text-emerald-300">
                    Tur Geçildi
                  </div>
                ) : isCurrent ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onStartTournamentMatch(opp);
                    }}
                    className="fc-gloss-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-rose-500 px-5 py-3 font-display text-sm font-black text-slate-950 shadow-xl"
                  >
                    <Play className="h-4 w-4 fill-slate-950" />
                    <span>{opp.roundName} Maçını Başlat</span>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-white/10 bg-black/25 py-2.5 text-center text-xs font-bold text-white/50">
                    Önceki Turu Kazanmalısın
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tournament Champion Banner or Quick Action */}
      <div className="fc-card mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        {allCompleted ? (
          <>
            <div>
              <h2 className="font-display text-2xl font-black text-amber-300">
                Tebrikler, Şeker Kupası Şampiyonusun!
              </h2>
              <p className="mt-1 text-sm text-purple-100/80">
                Yeni bir turnuva başlatarak tekrar 15 Yenilebilir Altın Çikolata kazanabilirsin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onResetTournament();
              }}
              className="fc-gloss-btn flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 font-display text-sm font-black text-slate-950"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Yeni Turnuva Başlat</span>
            </button>
          </>
        ) : (
          <>
            <div>
              <div className="text-xs font-bold text-amber-300">SIRADAKİ RAKİP</div>
              <div className="font-display text-xl font-black text-white">
                {activeRoundOpponent.roundName}: {activeRoundOpponent.clubName}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {(tournament.currentRound > 0 || tournament.completedRounds.some(Boolean)) && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onResetTournament();
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white/80 hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Turnuvayı Sıfırla</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onStartTournamentMatch(activeRoundOpponent);
                }}
                className="fc-gloss-btn flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-rose-500 px-6 py-3 font-display text-sm font-black text-slate-950 shadow-lg"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>Sahaya Çık</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
