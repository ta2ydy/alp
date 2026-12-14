import React from 'react';
import { PlayerCardData, SaveState, ScreenId } from '../types/game';
import { soundEngine } from '../utils/audio';
import { PlayerCardGraphic } from './PlayerCardGraphic';
import { Play, Shield, ShoppingBag, Trophy, Flame, Cookie } from 'lucide-react';

interface HomeHubScreenProps {
  saveState: SaveState;
  teamGen: number;
  featuredPlayer: PlayerCardData;
  onStartQuickMatch: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const HomeHubScreen: React.FC<HomeHubScreenProps> = ({
  saveState,
  teamGen,
  featuredPlayer,
  onStartQuickMatch,
  onNavigate,
}) => {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Main Hero Grid: Active Club Card + Featured Star + Big MAÇA BAŞLA */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Active Club Card ("TATLI İMPARATORLUK") & Quick Match CTA */}
        <div className="fc-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold tracking-wider text-amber-300">
                  AKTİF KULÜP · ŞEKER STADYUMU
                </div>
                <h1 className="mt-1 font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
                  TATLI İMPARATORLUK
                </h1>
              </div>
              <div className="rounded-2xl border border-amber-300/40 bg-black/35 px-4 py-2 text-center">
                <div className="text-[11px] font-bold text-amber-200">TAKIM GEN</div>
                <div className="font-mono-num text-3xl font-black text-amber-300">{teamGen}</div>
              </div>
            </div>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-purple-100/85">
              Çıtır gofret sahada yıldızlarınla sahaya çık! Sert şutlarla rakip gofret kalelerini parçala,
              dondurma topu çikolata nehrine düşür ve 1.5x hız büyüsünü kap.
            </p>

            {/* Club Stats Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="text-xs font-semibold text-purple-200/75">Oynanan Maç</div>
                <div className="mt-1 font-mono-num text-xl font-black text-white">
                  {saveState.matchesPlayed}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="text-xs font-semibold text-purple-200/75">Galibiyet</div>
                <div className="mt-1 font-mono-num text-xl font-black text-emerald-300">
                  {saveState.matchesWon}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="text-xs font-semibold text-purple-200/75">Atılan Gol</div>
                <div className="mt-1 font-mono-num text-xl font-black text-amber-300">
                  {saveState.goalsScored}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="text-xs font-semibold text-purple-200/75">Turnuva Kupası</div>
                <div className="mt-1 font-mono-num text-xl font-black text-yellow-300">
                  {saveState.tournament.championCount}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Play Action */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onStartQuickMatch();
              }}
              className="fc-gloss-btn flex flex-1 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 px-8 py-4 font-display text-xl font-black tracking-wide text-slate-950 shadow-xl hover:brightness-105"
            >
              <Play className="h-6 w-6 fill-slate-950" />
              <span>MAÇA BAŞLA</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onNavigate('tournament');
              }}
              className="fc-gloss-btn flex items-center justify-center gap-2 rounded-2xl border border-amber-300/40 bg-white/10 px-6 py-4 font-display text-base font-extrabold text-white hover:bg-white/15 whitespace-nowrap"
            >
              <Trophy className="h-5 w-5 text-amber-300" />
              <span>Turnuvaya Gir</span>
            </button>
          </div>
        </div>

        {/* Right: Featured Star Player Card */}
        <div className="fc-card-gold flex flex-col items-center justify-between rounded-3xl p-6 lg:col-span-4">
          <div className="w-full text-center">
            <div className="text-xs font-bold tracking-wider text-amber-200">TAKIMIN YILDIZI</div>
            <div className="mt-0.5 text-sm font-semibold text-white/80">İlk 11 Kaptanı</div>
          </div>

          <div className="my-3">
            <PlayerCardGraphic
              player={featuredPlayer}
              size="lg"
              onClick={() => {
                soundEngine.playUiClick();
                onNavigate('squad');
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onNavigate('squad');
            }}
            className="w-full rounded-xl border border-amber-300/40 bg-black/35 px-4 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-black/50"
          >
            Oyuncuyu Yükselt veya Değiştir
          </button>
        </div>
      </div>

      {/* Mode Cards Row: Turnuva, Kadro, Mağaza */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onNavigate('tournament');
          }}
          className="fc-card group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
              <Trophy className="h-6 w-6" />
            </span>
            <span className="font-mono-num text-xs font-extrabold text-amber-300">
              +15 Altın Çikolata
            </span>
          </div>
          <div className="mt-4">
            <h2 className="font-display text-xl font-black text-white group-hover:text-amber-300">
              Turnuva
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-purple-100/75">
              Çeyrek Final, Yarı Final ve Büyük Final eleme turlarını kazan, büyük çikolata ödülünü kap.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onNavigate('squad');
          }}
          className="fc-card group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
              <Shield className="h-6 w-6" />
            </span>
            <span className="font-mono-num text-xs font-extrabold text-rose-200">
              İlk 11 · {teamGen} GEN
            </span>
          </div>
          <div className="mt-4">
            <h2 className="font-display text-xl font-black text-white group-hover:text-rose-300">
              Kadro
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-purple-100/75">
              11 tatlı oyuncunu Gofret Parçası ile 126 GEN seviyesine, Efsaneleri ise 136 GEN’e çıkar.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onNavigate('store');
          }}
          className="fc-card group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-400/20 text-sky-300">
              <ShoppingBag className="h-6 w-6" />
            </span>
            <span className="font-mono-num text-xs font-extrabold text-sky-200">
              120 & 126 GEN Yıldızlar
            </span>
          </div>
          <div className="mt-4">
            <h2 className="font-display text-xl font-black text-white group-hover:text-sky-300">
              Mağaza
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-purple-100/75">
              Yenilebilir Altın Çikolatalarınla Karamel Ronaldo, Fıstıklı Messi ve Kral Krokan’ı transfer et.
            </p>
          </div>
        </button>
      </div>

      {/* Quick Gameplay Tips Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <Cookie className="mt-0.5 h-5 w-5 text-amber-300 shrink-0" />
          <div>
            <div className="text-sm font-bold text-white">Gofret Kale Parçalama</div>
            <p className="mt-0.5 text-xs text-purple-100/75">
              Maçta Shift tuşu veya SERT ŞUT düğmesiyle kaleyi vurduğunda gofret blokları patlar ve ekstra Gofret Parçası toplarsın!
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Flame className="mt-0.5 h-5 w-5 text-orange-400 shrink-0" />
          <div>
            <div className="text-sm font-bold text-white">Çikolata Nehri Güçlendirmesi</div>
            <p className="mt-0.5 text-xs text-purple-100/75">
              Dondurma topu kenardaki Çikolata Nehrine düşerse 8 saniye boyunca 1.5x hız ve ateşli çikolata izi kazanırsın.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
