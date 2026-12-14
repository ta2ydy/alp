import React from 'react';
import { PlayerCardData } from '../types/game';

interface PlayerCardGraphicProps {
  player: PlayerCardData;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  onClick?: () => void;
  footerLabel?: string;
}

export const PlayerCardGraphic: React.FC<PlayerCardGraphicProps> = ({
  player,
  size = 'md',
  selected = false,
  onClick,
  footerLabel,
}) => {
  const cardClass =
    player.rarity === 'legend'
      ? 'fc-card-legend'
      : player.rarity === 'star'
        ? 'fc-card-gold'
        : 'fc-card';

  const sizeClasses =
    size === 'sm'
      ? 'w-24 p-2 rounded-xl'
      : size === 'lg'
        ? 'w-56 p-4 rounded-2xl'
        : 'w-40 p-3 rounded-2xl';

  const genTextSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  const nameTextSize =
    size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-base' : 'text-xs';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${cardClass} ${sizeClasses} relative flex flex-col items-center text-left transition-transform duration-150 hover:-translate-y-0.5 ${
        selected ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-[#120b1e]' : ''
      } ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {/* Top Row: GEN & Position */}
      <div className="flex w-full items-start justify-between">
        <div className="leading-none">
          <div
            className={`font-mono-num font-black ${genTextSize} ${
              player.rarity === 'legend'
                ? 'text-pink-200'
                : player.rarity === 'star'
                  ? 'text-amber-300'
                  : 'text-white'
            }`}
          >
            {player.gen}
          </div>
          <div className="mt-0.5 font-display text-[10px] font-extrabold tracking-wide text-amber-200">
            {player.position}
          </div>
        </div>
        <div className="font-mono-num text-[11px] font-bold text-white/70">
          #{player.jerseyNumber}
        </div>
      </div>

      {/* Stylized Candy Soccer Player SVG Avatar */}
      <div className={size === 'sm' ? 'my-1 h-12 w-12' : size === 'lg' ? 'my-3 h-28 w-28' : 'my-2 h-20 w-20'}>
        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" aria-hidden="true">
          {/* Glow ring behind head */}
          <circle cx="50" cy="50" r="42" fill={player.accentColor} fillOpacity="0.16" />
          {/* Shoulders / Jersey */}
          <path
            d="M22 92 C22 68, 34 62, 50 62 C66 62, 78 68, 78 92 Z"
            fill={player.role === 'GK' ? '#10b981' : '#e11d48'}
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <rect x="44" y="62" width="12" height="30" fill="#facc15" opacity="0.85" />
          {/* Neck */}
          <rect x="43" y="52" width="14" height="12" rx="4" fill={player.skinTone} />
          {/* Head */}
          <circle cx="50" cy="39" r="19" fill={player.skinTone} stroke="#1f1235" strokeWidth="2" />
          {/* Hair */}
          <path
            d="M31 35 C31 20, 69 20, 69 35 C63 29, 37 29, 31 35 Z"
            fill={player.hairColor}
          />
          {player.hairStyle === 'spiky' && (
            <path d="M36 24 L42 13 L50 22 L58 12 L64 24 Z" fill={player.hairColor} />
          )}
          {player.hairStyle === 'sweatband' && (
            <rect x="31" y="28" width="38" height="6" rx="3" fill="#f43f5e" />
          )}
          {player.hairStyle === 'bun' && (
            <circle cx="50" cy="17" r="7" fill={player.hairColor} />
          )}
          {/* Eyes & Smile */}
          <circle cx="43" cy="39" r="2.4" fill="#111827" />
          <circle cx="57" cy="39" r="2.4" fill="#111827" />
          <path
            d="M44 46 Q50 51 56 46"
            fill="none"
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Player Name */}
      <div className="w-full border-t border-white/15 pt-1.5 text-center">
        <div className={`truncate font-display font-extrabold text-white ${nameTextSize}`}>
          {player.name}
        </div>
        {size !== 'sm' && (
          <div className="mt-0.5 truncate text-[10px] font-medium text-purple-200/80">
            {player.rarity === 'legend'
              ? 'Nadir Efsane'
              : player.rarity === 'star'
                ? 'Süper Yıldız'
                : player.dessertTheme}
          </div>
        )}
        {footerLabel && (
          <div className="mt-1 font-mono-num text-[10px] font-bold text-amber-300">
            {footerLabel}
          </div>
        )}
      </div>
    </button>
  );
};
