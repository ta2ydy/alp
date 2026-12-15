import React, { useState } from 'react';
import {
  KIT_COLOR_SWATCHES,
  KIT_PATTERNS,
  KIT_PRESETS,
} from '../data/kits';
import { KitPatternId, PlayerCardData, TeamKitConfig } from '../types/game';
import { soundEngine } from '../utils/audio';
import { KitPreview3D } from './KitPreview3D';
import {
  Box,
  Check,
  Palette,
  RotateCcw,
  Shirt,
  Shuffle,
  Sparkles,
} from 'lucide-react';

interface KitsScreenProps {
  kit: TeamKitConfig;
  featuredPlayer: PlayerCardData;
  onUpdateKit: (kit: TeamKitConfig) => void;
  onResetKit: () => void;
}

type ColorSlotKey = 'primaryColor' | 'secondaryColor' | 'shortsColor' | 'socksColor';

const COLOR_SLOTS: Array<{ key: ColorSlotKey; label: string; hint: string }> = [
  { key: 'primaryColor', label: 'Forma Ana Rengi', hint: 'Gövde ve kolların temel rengi' },
  { key: 'secondaryColor', label: 'Desen ve Şerit Rengi', hint: 'Çubuk, kuşak, yaka ve manşetler' },
  { key: 'shortsColor', label: 'Şort Rengi', hint: '3D maçlarda oyuncu şort rengi' },
  { key: 'socksColor', label: 'Çorap Rengi', hint: 'Konç ve çorap detayı' },
];

function renderPatternSvgElements(
  pattern: KitPatternId,
  secondaryColor: string,
  clipId: string
): React.ReactNode {
  switch (pattern) {
    case 'striped':
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x="40" y="16" width="16" height="122" fill={secondaryColor} />
          <rect x="72" y="16" width="16" height="122" fill={secondaryColor} />
          <rect x="104" y="16" width="16" height="122" fill={secondaryColor} />
        </g>
      );
    case 'halved':
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x="80" y="16" width="80" height="122" fill={secondaryColor} />
        </g>
      );
    case 'hoops':
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x="12" y="42" width="136" height="16" fill={secondaryColor} />
          <rect x="12" y="74" width="136" height="16" fill={secondaryColor} />
          <rect x="12" y="106" width="136" height="16" fill={secondaryColor} />
        </g>
      );
    case 'sash':
      return (
        <g clipPath={`url(#${clipId})`}>
          <polygon points="34,16 56,16 126,138 104,138" fill={secondaryColor} />
        </g>
      );
    case 'chevron':
      return (
        <g clipPath={`url(#${clipId})`}>
          <polygon points="36,42 80,74 124,42 124,62 80,94 36,62" fill={secondaryColor} />
        </g>
      );
    case 'classic':
    default:
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x="44" y="128" width="72" height="10" fill={secondaryColor} />
        </g>
      );
  }
}

const MiniJerseyIcon: React.FC<{
  primary: string;
  secondary: string;
  pattern: KitPatternId;
  uid: string;
}> = ({ primary, secondary, pattern, uid }) => {
  const clipId = `mini-jersey-${uid}`;
  return (
    <svg viewBox="0 0 160 150" className="h-12 w-12 shrink-0 drop-shadow">
      <defs>
        <clipPath id={clipId}>
          <path d="M48 20 L64 16 Q80 28 96 16 L112 20 L144 46 L130 70 L114 60 L114 134 L46 134 L46 60 L30 70 L16 46 Z" />
        </clipPath>
      </defs>
      <path
        d="M48 20 L64 16 Q80 28 96 16 L112 20 L144 46 L130 70 L114 60 L114 134 L46 134 L46 60 L30 70 L16 46 Z"
        fill={primary}
        stroke="rgba(255,255,255,0.4)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {renderPatternSvgElements(pattern, secondary, clipId)}
      <path
        d="M64 16 Q80 30 96 16"
        fill="none"
        stroke={secondary}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const KitsScreen: React.FC<KitsScreenProps> = ({
  kit,
  featuredPlayer,
  onUpdateKit,
  onResetKit,
}) => {
  const [previewMode, setPreviewMode] = useState<'3d' | '2d'>('3d');
  const [viewSide, setViewSide] = useState<'front' | 'back'>('front');
  const [activeSlot, setActiveSlot] = useState<ColorSlotKey>('primaryColor');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const triggerSavedBanner = (message: string) => {
    setSavedFeedback(message);
  };

  const handlePatternChange = (pattern: KitPatternId) => {
    soundEngine.playUiClick();
    onUpdateKit({ ...kit, pattern });
    const label = KIT_PATTERNS.find((p) => p.id === pattern)?.label || pattern;
    triggerSavedBanner(`"${label}" deseni formana uygulandı!`);
  };

  const handleColorChange = (slot: ColorSlotKey, hex: string) => {
    onUpdateKit({ ...kit, [slot]: hex });
    const slotLabel = COLOR_SLOTS.find((s) => s.key === slot)?.label || 'Renk';
    triggerSavedBanner(`${slotLabel} güncellendi ve 3D sahaya kaydedildi.`);
  };

  const handleApplyPreset = (presetKit: TeamKitConfig, presetName: string) => {
    soundEngine.playUpgrade();
    onUpdateKit({ ...presetKit });
    triggerSavedBanner(`"${presetName}" teması aktif edildi!`);
  };

  const handleRandomize = () => {
    soundEngine.playUpgrade();
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const p1 = pick(KIT_COLOR_SWATCHES).hex;
    const candidates2 = KIT_COLOR_SWATCHES.filter((c) => c.hex.toLowerCase() !== p1.toLowerCase());
    const p2 = pick(candidates2).hex;
    const shorts = pick(KIT_COLOR_SWATCHES).hex;
    const socks = Math.random() > 0.4 ? p2 : p1;
    const pattern = pick(KIT_PATTERNS).id;
    onUpdateKit({
      primaryColor: p1,
      secondaryColor: p2,
      shortsColor: shorts,
      socksColor: socks,
      pattern,
    });
    triggerSavedBanner('Rastgele tatlı forma tasarlandı!');
  };

  const handleReset = () => {
    soundEngine.playUiClick();
    onResetKit();
    triggerSavedBanner('Varsayılan Tatlı İmparatorluk formasına dönüldü.');
  };

  const activePatternMeta = KIT_PATTERNS.find((p) => p.id === kit.pattern) || KIT_PATTERNS[0];
  const shortPlayerSurname = featuredPlayer.name.split(' ').slice(-1)[0].toUpperCase();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="fc-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-400 text-slate-950 shadow-lg">
            <Shirt className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-extrabold tracking-wider text-amber-300 uppercase">
              TAKIM KİMLİĞİ · 3D SAHA GÖRÜNÜMÜ
            </div>
            <h1 className="font-display text-2xl font-black text-white sm:text-3xl">
              Formalar Atölyesi
            </h1>
            <p className="mt-0.5 text-xs text-purple-100/80 sm:text-sm">
              Takım renklerini ve forma desenini seç; tüm 3D maçlarda oyuncuların bu formayla sahaya çıksın.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRandomize}
            className="fc-gloss-btn flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 font-display text-xs font-black text-slate-950 shadow-lg"
          >
            <Shuffle className="h-4 w-4" />
            <span>Rastgele Tasarla</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
            <span>Varsayılana Dön</span>
          </button>
        </div>
      </div>

      {savedFeedback && (
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-emerald-400/50 bg-emerald-950/60 px-4 py-2.5 text-xs font-bold text-emerald-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-300 shrink-0" />
            <span>{savedFeedback}</span>
          </div>
          <span className="hidden text-[11px] text-emerald-300/85 sm:inline">
            Otomatik Kaydedildi
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Live 3D Player & 2D Kit Preview */}
        <div className="fc-card-gold flex flex-col items-center justify-between rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="mb-3 flex w-full flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-black tracking-wider text-amber-300 uppercase">
                ANLIK FORMA ÖNİZLEME
              </div>
              <div className="font-display text-lg font-black text-white">
                {activePatternMeta.label}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex rounded-xl border border-white/15 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setPreviewMode('3d');
                  }}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                    previewMode === '3d'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-purple-100/80 hover:text-white'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>3D Oyuncu</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setPreviewMode('2d');
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                    previewMode === '2d'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-purple-100/80 hover:text-white'
                  }`}
                >
                  2D Şema
                </button>
              </div>
            </div>
          </div>

          {previewMode === '3d' ? (
            <div className="my-1 w-full">
              <KitPreview3D kit={kit} player={featuredPlayer} />
            </div>
          ) : (
            <div className="my-2 flex w-full flex-col items-center justify-center rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_50%_35%,_rgba(255,255,255,0.12),_rgba(14,7,26,0.85))] py-5">
              <div className="mb-2 flex rounded-xl border border-white/15 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setViewSide('front');
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-extrabold transition ${
                    viewSide === 'front'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-purple-100/80 hover:text-white'
                  }`}
                >
                  Ön
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setViewSide('back');
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-extrabold transition ${
                    viewSide === 'back'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-purple-100/80 hover:text-white'
                  }`}
                >
                  Arka
                </button>
              </div>
              {/* Jersey SVG */}
              <svg viewBox="0 0 160 148" className="h-48 w-48 drop-shadow-2xl">
              <defs>
                <clipPath id="main-kit-clip">
                  <path d="M46 20 L64 15 Q80 28 96 15 L114 20 L146 47 L132 72 L114 61 L114 138 L46 138 L46 61 L28 72 L14 47 Z" />
                </clipPath>
              </defs>

              {/* Base Jersey Shape */}
              <path
                d="M46 20 L64 15 Q80 28 96 15 L114 20 L146 47 L132 72 L114 61 L114 138 L46 138 L46 61 L28 72 L14 47 Z"
                fill={kit.primaryColor}
                stroke="rgba(255,255,255,0.35)"
                strokeWidth="2"
                strokeLinejoin="round"
              />

              {/* Pattern Layer */}
              {renderPatternSvgElements(kit.pattern, kit.secondaryColor, 'main-kit-clip')}

              {/* Sleeve Cuffs & Collar */}
              <path
                d="M14 47 L28 72"
                stroke={kit.secondaryColor}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M146 47 L132 72"
                stroke={kit.secondaryColor}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M64 15 Q80 30 96 15"
                fill="none"
                stroke={kit.secondaryColor}
                strokeWidth="5"
                strokeLinecap="round"
              />

              {viewSide === 'front' ? (
                <>
                  {/* Club Crest */}
                  <circle
                    cx="96"
                    cy="50"
                    r="8.5"
                    fill="#180d29"
                    stroke={kit.secondaryColor}
                    strokeWidth="2"
                  />
                  <text
                    x="96"
                    y="53.5"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#facc15"
                  >
                    T
                  </text>
                  {/* Chest Badge / Mini Number */}
                  <rect
                    x="56"
                    y="43"
                    width="18"
                    height="14"
                    rx="4"
                    fill="rgba(17,24,39,0.75)"
                    stroke="rgba(255,255,255,0.4)"
                    strokeWidth="1"
                  />
                  <text
                    x="65"
                    y="53.5"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="900"
                    fill="#ffffff"
                  >
                    {featuredPlayer.jerseyNumber}
                  </text>
                  {/* Candy Sponsor Emblem */}
                  <rect
                    x="55"
                    y="78"
                    width="50"
                    height="16"
                    rx="4"
                    fill="rgba(15,23,42,0.72)"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="1"
                  />
                  <text
                    x="80"
                    y="89"
                    textAnchor="middle"
                    fontSize="7.5"
                    fontWeight="900"
                    fill="#fde047"
                  >
                    ÇİKOLATA
                  </text>
                </>
              ) : (
                <>
                  {/* Back Player Nameplate & Large Number */}
                  <rect
                    x="50"
                    y="38"
                    width="60"
                    height="15"
                    rx="4"
                    fill="rgba(15,23,42,0.8)"
                  />
                  <text
                    x="80"
                    y="48.5"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#ffffff"
                  >
                    {shortPlayerSurname}
                  </text>
                  <rect
                    x="57"
                    y="61"
                    width="46"
                    height="46"
                    rx="9"
                    fill="rgba(15,23,42,0.72)"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="1.2"
                  />
                  <text
                    x="80"
                    y="96"
                    textAnchor="middle"
                    fontSize="32"
                    fontWeight="900"
                    fill="#ffffff"
                  >
                    {featuredPlayer.jerseyNumber}
                  </text>
                </>
              )}
            </svg>

            {/* Shorts & Socks Preview */}
            <div className="mt-1 flex items-center gap-6">
              <div className="flex flex-col items-center">
                <svg viewBox="0 0 100 56" className="h-14 w-24 drop-shadow-lg">
                  <path
                    d="M16 6 L84 6 L92 48 L56 48 L50 26 L44 48 L8 48 Z"
                    fill={kit.shortsColor}
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="15"
                    y1="11"
                    x2="85"
                    y2="11"
                    stroke={kit.secondaryColor}
                    strokeWidth="2.5"
                  />
                </svg>
                <span className="text-[10px] font-bold text-purple-200/80">Şort</span>
              </div>

              <div className="flex flex-col items-center">
                <svg viewBox="0 0 80 56" className="h-14 w-20 drop-shadow-lg">
                  <rect
                    x="14"
                    y="6"
                    width="18"
                    height="36"
                    rx="4"
                    fill={kit.socksColor}
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="1.5"
                  />
                  <rect x="14" y="12" width="18" height="4" fill={kit.primaryColor} />
                  <rect
                    x="48"
                    y="6"
                    width="18"
                    height="36"
                    rx="4"
                    fill={kit.socksColor}
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="1.5"
                  />
                  <rect x="48" y="12" width="18" height="4" fill={kit.primaryColor} />
                  <rect x="11" y="42" width="24" height="8" rx="3" fill="#0f172a" />
                  <rect x="45" y="42" width="24" height="8" rx="3" fill="#0f172a" />
                </svg>
                <span className="text-[10px] font-bold text-purple-200/80">Çoraplar</span>
              </div>
            </div>
          </div>
          )}

          <div className="mt-3 w-full rounded-2xl border border-white/10 bg-black/35 p-3.5 text-center">
            <div className="text-xs font-bold text-amber-200">
              Model Oyuncu: {featuredPlayer.name} (#{featuredPlayer.jerseyNumber})
            </div>
            <div className="mt-0.5 text-[11px] text-purple-200/75">
              Kaleci özel yeşil/sarı eldiven ve kaleci formasıyla ayrışır; saha içi 4 oyuncun bu formayı giyer.
            </div>
          </div>
        </div>

        {/* Right: Pattern, Presets, and Color Controls */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* 1. Pattern Selector */}
          <div className="fc-card rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shirt className="h-4 w-4 text-amber-300" />
                <h2 className="font-display text-lg font-black text-white">
                  Forma Deseni Seç
                </h2>
              </div>
              <span className="text-xs font-bold text-amber-300">{activePatternMeta.label}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {KIT_PATTERNS.map((pat) => {
                const selected = kit.pattern === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => handlePatternChange(pat.id)}
                    className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-amber-300 bg-amber-400/15 shadow-lg'
                        : 'border-white/10 bg-black/30 hover:border-white/25 hover:bg-white/5'
                    }`}
                  >
                    <MiniJerseyIcon
                      primary={kit.primaryColor}
                      secondary={kit.secondaryColor}
                      pattern={pat.id}
                      uid={pat.id}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 font-display text-xs font-black text-white">
                        <span className="truncate">{pat.label}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-amber-300 shrink-0" />}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-purple-200/75">
                        {pat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Color Picker Studio */}
          <div className="fc-card rounded-3xl p-5">
            <div className="mb-3 flex items-center gap-2">
              <Palette className="h-4 w-4 text-rose-300" />
              <h2 className="font-display text-lg font-black text-white">
                Takım Renkleri
              </h2>
            </div>

            {/* Slot Tabs */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {COLOR_SLOTS.map((slot) => {
                const isActive = activeSlot === slot.key;
                const currentHex = kit[slot.key];
                return (
                  <button
                    key={slot.key}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setActiveSlot(slot.key);
                    }}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition ${
                      isActive
                        ? 'border-amber-300 bg-amber-400/15'
                        : 'border-white/10 bg-black/30 hover:bg-white/5'
                    }`}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-lg border border-white/40 shadow"
                      style={{ backgroundColor: currentHex }}
                    />
                    <span className="truncate text-xs font-extrabold text-white">
                      {slot.label.replace('Forma ', '').replace(' Rengi', '')}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Slot Swatches + Native Color Picker */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-white">
                    {COLOR_SLOTS.find((s) => s.key === activeSlot)?.label}
                  </div>
                  <div className="text-[11px] text-purple-200/75">
                    {COLOR_SLOTS.find((s) => s.key === activeSlot)?.hint}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20">
                  <input
                    type="color"
                    value={kit[activeSlot]}
                    onChange={(e) => handleColorChange(activeSlot, e.target.value)}
                    className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    aria-label="Özel renk seç"
                  />
                  <span>Özel Renk</span>
                </label>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {KIT_COLOR_SWATCHES.map((swatch) => {
                  const isSelected = kit[activeSlot].toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      onClick={() => {
                        soundEngine.playUiClick();
                        handleColorChange(activeSlot, swatch.hex);
                      }}
                      className={`group flex flex-col items-center gap-1 rounded-xl border p-2 transition ${
                        isSelected
                          ? 'border-amber-300 bg-amber-400/20'
                          : 'border-white/10 bg-black/25 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-white/40 shadow"
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {isSelected && (
                          <Check
                            className={`h-4 w-4 ${
                              swatch.hex.toLowerCase() === '#ffffff' ||
                              swatch.hex.toLowerCase() === '#facc15'
                                ? 'text-slate-950'
                                : 'text-white'
                            }`}
                          />
                        )}
                      </span>
                      <span className="w-full truncate text-center text-[10px] font-semibold text-purple-100/85">
                        {swatch.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. One-Tap Ready Presets */}
          <div className="fc-card rounded-3xl p-5">
            <h2 className="mb-3 font-display text-lg font-black text-white">
              Hazır Şampiyon Temaları
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {KIT_PRESETS.map((preset) => {
                const isSame =
                  kit.primaryColor.toLowerCase() === preset.kit.primaryColor.toLowerCase() &&
                  kit.secondaryColor.toLowerCase() === preset.kit.secondaryColor.toLowerCase() &&
                  kit.pattern === preset.kit.pattern;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.kit, preset.name)}
                    className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
                      isSame
                        ? 'border-amber-300 bg-amber-400/15'
                        : 'border-white/10 bg-black/30 hover:border-white/25 hover:bg-white/5'
                    }`}
                  >
                    <MiniJerseyIcon
                      primary={preset.kit.primaryColor}
                      secondary={preset.kit.secondaryColor}
                      pattern={preset.kit.pattern}
                      uid={preset.id}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-display text-xs font-black text-white">
                        {preset.name}
                      </div>
                      <div className="text-[10px] font-semibold text-amber-200/80">
                        {KIT_PATTERNS.find((p) => p.id === preset.kit.pattern)?.label}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
