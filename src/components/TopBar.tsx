import React from 'react';
import { ScreenId } from '../types/game';
import { soundEngine } from '../utils/audio';
import { Cookie, Crown, Home, Layers, Medal, Shield, ShoppingBag, Trophy, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  teamGen: number;
  wafers: number;
  goldChocolate: number;
  muted: boolean;
  onToggleMute: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentScreen,
  onNavigate,
  teamGen,
  wafers,
  goldChocolate,
  muted,
  onToggleMute,
}) => {
  const navItems: Array<{ id: ScreenId; label: string; icon: React.ReactNode }> = [
    { id: 'hub', label: 'Ana Merkez', icon: <Home className="h-4 w-4" /> },
    { id: 'squad', label: 'Kadro', icon: <Shield className="h-4 w-4" /> },
    { id: 'store', label: 'Mağaza', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'draft', label: 'Draft', icon: <Layers className="h-4 w-4" /> },
    { id: 'tournament', label: 'Turnuva', icon: <Trophy className="h-4 w-4" /> },
    { id: 'ranking', label: 'Türkiye Sıralaması', icon: <Medal className="h-4 w-4" /> },
  ];

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#180d29]/95 px-4 py-3 shadow-lg sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onNavigate('hub');
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 font-display text-lg font-black text-slate-950 shadow">
            Ş
          </span>
          <span className="font-display text-lg font-black tracking-tight text-white sm:text-xl">
            Şeker Ligi FC 3D
          </span>
        </button>

        {/* Single-line Nav Tabs */}
        <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-black/30 p-1 lg:order-2 lg:w-auto">
          {navItems.map((item) => {
            const active = currentScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onNavigate(item.id);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors lg:flex-initial ${
                  active
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
                    : 'text-purple-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Persistent Resource & Rating Strip + Mute */}
        <div className="order-2 flex items-center gap-2.5 shrink-0 md:order-3">
          {/* Team Rating */}
          <div
            className="flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-950/60 px-2.5 py-1.5"
            title="Takım GEN Ortalaması"
          >
            <span className="text-[10px] font-bold tracking-wide text-rose-200 whitespace-nowrap">
              TAKIM GEN
            </span>
            <span className="font-mono-num text-sm font-black text-white">{teamGen}</span>
          </div>

          {/* Currency 1: Gofret Parçası */}
          <div
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-950/60 px-2.5 py-1.5"
            title="Gofret Parçası"
          >
            <Cookie className="h-4 w-4 text-amber-300 shrink-0" />
            <span className="font-mono-num text-sm font-black text-amber-200">{wafers}</span>
          </div>

          {/* Currency 2: Yenilebilir Altın Çikolata */}
          <div
            className="flex items-center gap-1.5 rounded-xl border border-yellow-300/45 bg-yellow-950/60 px-2.5 py-1.5"
            title="Yenilebilir Altın Çikolata"
          >
            <Crown className="h-4 w-4 text-yellow-300 shrink-0" />
            <span className="font-mono-num text-sm font-black text-yellow-200">{goldChocolate}</span>
          </div>

          {/* Mute / Unmute */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            title={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4 text-rose-400" />
                <span className="hidden sm:inline">Sesi Aç</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-emerald-400" />
                <span className="hidden sm:inline">Sesi Kapat</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
