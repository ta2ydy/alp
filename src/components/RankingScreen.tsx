import React, { useEffect, useMemo, useState } from 'react';
import { TURKISH_CITIES, TURKIYE_RIVALS } from '../data/ranking';
import { AccountSummary, PlayerProfile, RankingEntry, SaveState } from '../types/game';
import { soundEngine } from '../utils/audio';
import { getDeviceAccountRankings } from '../utils/storage';
import {
  Check,
  Copy,
  Cookie,
  Crown,
  MapPin,
  Medal,
  Plus,
  Save,
  Trash2,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';

interface RankingScreenProps {
  activeAccount: AccountSummary | null;
  saveState: SaveState;
  teamGen: number;
  onUpdateProfile: (profile: PlayerProfile) => { ok: true } | { ok: false; error: string };
  onAddCustomRival: (entry: RankingEntry) => void;
  onRemoveCustomRival: (id: string) => void;
  onGoToAccount: () => void;
}

type SortKey = 'teamGen' | 'highestGen' | 'tournamentCups' | 'resources';
type ScopeFilter = 'all' | 'city' | 'group';

export const RankingScreen: React.FC<RankingScreenProps> = ({
  activeAccount,
  saveState,
  teamGen,
  onUpdateProfile,
  onAddCustomRival,
  onRemoveCustomRival,
  onGoToAccount,
}) => {
  const [nameInput, setNameInput] = useState(saveState.profile.playerName);
  const [cityInput, setCityInput] = useState(saveState.profile.city);
  const [groupInput, setGroupInput] = useState(saveState.profile.schoolOrGroup);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    setNameInput(saveState.profile.playerName);
    setCityInput(saveState.profile.city);
    setGroupInput(saveState.profile.schoolOrGroup);
  }, [saveState.profile]);

  const [sortBy, setSortBy] = useState<SortKey>('teamGen');
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [cityFilter, setCityFilter] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // Optional friend comparison form state
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [friendCity, setFriendCity] = useState(saveState.profile.city);
  const [friendGroup, setFriendGroup] = useState(saveState.profile.schoolOrGroup);
  const [friendTeamGen, setFriendTeamGen] = useState(112);
  const [friendHighestGen, setFriendHighestGen] = useState(124);
  const [friendCups, setFriendCups] = useState(1);
  const [friendWafers, setFriendWafers] = useState(320);
  const [friendGold, setFriendGold] = useState(10);

  const highestGen = useMemo(() => {
    const owned = Object.values(saveState.ownedPlayers);
    if (owned.length === 0) return 100;
    return owned.reduce((max, p) => Math.max(max, p.gen), 100);
  }, [saveState.ownedPlayers]);

  const selfEntry: RankingEntry = useMemo(
    () => ({
      id: 'self_player',
      playerName: saveState.profile.playerName,
      city: saveState.profile.city,
      schoolOrGroup: saveState.profile.schoolOrGroup,
      teamGen,
      highestGen,
      tournamentCups: saveState.tournament.championCount,
      wafers: saveState.wafers,
      goldChocolate: saveState.goldChocolate,
      isSelf: true,
    }),
    [saveState, teamGen, highestGen]
  );

  const rivalrySummaryText = useMemo(() => {
    const groupLabel = saveState.profile.schoolOrGroup.trim() || 'Bağımsız Kulüp';
    return [
      'ÇİKOLATA LİGİ 3D - TÜRKİYE SIRALAMASI ÖZETİ',
      `Oyuncu: ${saveState.profile.playerName}`,
      `Şehir / Okul-Grup: ${saveState.profile.city} · ${groupLabel}`,
      `Takım GEN: ${teamGen} | En Yüksek Oyuncu GEN: ${highestGen}/136`,
      `Turnuva Kupası: ${saveState.tournament.championCount} | Gofret Parçası: ${saveState.wafers} | Altın Çikolata: ${saveState.goldChocolate}`,
      'Tatlı İmparatorluk kadromla rekabete hazırım, beni geçebilir misin?',
    ].join('\n');
  }, [saveState, teamGen, highestGen]);

  const deviceAccountRows = useMemo(
    () => getDeviceAccountRankings(activeAccount?.id ?? null),
    [activeAccount?.id, saveState.profile]
  );

  const sortedRows = useMemo(() => {
    const combined: RankingEntry[] = [
      selfEntry,
      ...deviceAccountRows,
      ...saveState.customRivals,
      ...TURKIYE_RIVALS,
    ];

    const filtered = combined.filter((entry) => {
      if (scope === 'city') {
        const targetCity = cityFilter || saveState.profile.city;
        return entry.city.toLocaleLowerCase('tr-TR') === targetCity.toLocaleLowerCase('tr-TR');
      }
      if (scope === 'group') {
        return (
          entry.schoolOrGroup.trim().toLocaleLowerCase('tr-TR') ===
          saveState.profile.schoolOrGroup.trim().toLocaleLowerCase('tr-TR')
        );
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'teamGen') {
        if (b.teamGen !== a.teamGen) return b.teamGen - a.teamGen;
        if (b.highestGen !== a.highestGen) return b.highestGen - a.highestGen;
      } else if (sortBy === 'highestGen') {
        if (b.highestGen !== a.highestGen) return b.highestGen - a.highestGen;
        if (b.teamGen !== a.teamGen) return b.teamGen - a.teamGen;
      } else if (sortBy === 'tournamentCups') {
        if (b.tournamentCups !== a.tournamentCups) return b.tournamentCups - a.tournamentCups;
        if (b.teamGen !== a.teamGen) return b.teamGen - a.teamGen;
      } else {
        const resA = a.goldChocolate * 25 + a.wafers;
        const resB = b.goldChocolate * 25 + b.wafers;
        if (resB !== resA) return resB - resA;
      }
      return b.wafers - a.wafers;
    });
  }, [selfEntry, deviceAccountRows, saveState.customRivals, saveState.profile, scope, cityFilter, sortBy]);

  const selfRank = useMemo(() => {
    const idx = sortedRows.findIndex((r) => r.isSelf);
    return idx >= 0 ? idx + 1 : null;
  }, [sortedRows]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    const res = onUpdateProfile({
      playerName: nameInput.trim() || 'Tatlı Kaptan',
      city: cityInput,
      schoolOrGroup: groupInput.trim() || 'Şeker Tayfa',
    });
    if (!res.ok) {
      setProfileError(res.error);
      return;
    }
    soundEngine.playUpgrade();
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2200);
  };

  const handleCopySummary = async () => {
    soundEngine.playUiClick();
    try {
      await navigator.clipboard.writeText(rivalrySummaryText);
      setCopied(true);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = rivalrySummaryText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
    }
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleCreateFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    soundEngine.playUiClick();
    onAddCustomRival({
      id: `friend_${Date.now()}`,
      playerName: friendName.trim(),
      city: friendCity,
      schoolOrGroup: friendGroup.trim() || 'Arkadaş Grubu',
      teamGen: Math.max(90, Math.min(130, Number(friendTeamGen) || 100)),
      highestGen: Math.max(95, Math.min(136, Number(friendHighestGen) || 105)),
      tournamentCups: Math.max(0, Number(friendCups) || 0),
      wafers: Math.max(0, Number(friendWafers) || 0),
      goldChocolate: Math.max(0, Number(friendGold) || 0),
      isFriend: true,
    });
    setFriendName('');
    setShowAddFriend(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-amber-300">
            <Medal className="h-4 w-4" />
            <span>ŞEHİR VE OKUL REKABETİ · ÇİKOLATA LİGİ</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-black text-white sm:text-3xl">
            Türkiye Sıralaması
          </h1>
          <p className="mt-1 text-sm text-purple-100/80">
            Oyuncu adını, şehrini ve okul/grup etiketini kaydet; Türkiye genelindeki rakiplerle GEN, Kupa ve tatlı kaynaklarını karşılaştır.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-amber-300/40 bg-black/35 px-4 py-2">
          <div className="text-xs font-bold text-amber-200">SIRAN</div>
          <div className="font-mono-num text-2xl font-black text-amber-300">
            {selfRank !== null ? `#${selfRank}` : '—'}{' '}
            <span className="text-xs font-bold text-white/60">/ {sortedRows.length}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Profile Form + Shareable Rivalry Summary + Add Friend */}
        <div className="space-y-6 lg:col-span-4">
          <form onSubmit={handleSaveProfile} className="fc-card rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-black text-white">Oyuncu Kimliği</h2>
              {activeAccount ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                  <UserCheck className="h-3 w-3" />
                  <span>Hesap Senkron</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onGoToAccount();
                  }}
                  className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-black text-amber-200 hover:bg-amber-400/25"
                >
                  Hesap Aç / Giriş Yap
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs text-purple-200/75">
              {activeAccount
                ? `${activeAccount.playerName} hesabındaki kadro, kupa ve kaynaklar burada otomatik senkronize edilir.`
                : 'Misafir modundasın. Hesabım sekmesinden PIN ile kalıcı hesap açabilirsin.'}
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-amber-200" htmlFor="playerNameInput">
                  Oyuncu Adı
                </label>
                <input
                  id="playerNameInput"
                  type="text"
                  maxLength={24}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Örn: Tatlı Kaptan"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-200" htmlFor="citySelect">
                  Şehir
                </label>
                <select
                  id="citySelect"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#190c2e] px-3 py-2 text-sm font-semibold text-white outline-none focus:border-amber-400"
                >
                  {TURKISH_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-200" htmlFor="groupInput">
                  Okul / Grup Etiketi
                </label>
                <input
                  id="groupInput"
                  type="text"
                  maxLength={30}
                  value={groupInput}
                  onChange={(e) => setGroupInput(e.target.value)}
                  placeholder="Örn: Atatürk İlkokulu veya 6-B"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {profileError && (
              <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200">
                {profileError}
              </div>
            )}

            <button
              type="submit"
              className="fc-gloss-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-3 font-display text-sm font-black text-slate-950 shadow-lg"
            >
              {profileSaved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              <span>{profileSaved ? 'Profil Kaydedildi!' : 'Profili Kaydet'}</span>
            </button>
          </form>

          {/* Ready-to-Share Turkish Rivalry Summary */}
          <div className="fc-card-gold rounded-3xl p-5">
            <h2 className="font-display text-lg font-black text-amber-200">
              Rekabet Özetini Paylaş
            </h2>
            <p className="mt-0.5 text-xs text-amber-100/80">
              Okul arkadaşlarına veya grubuna gönder, kimin kadrosu daha güçlü gör!
            </p>

            <pre className="mt-3 whitespace-pre-wrap rounded-2xl border border-amber-300/25 bg-black/40 p-3 font-sans text-xs leading-relaxed text-amber-50">
              {rivalrySummaryText}
            </pre>

            <button
              type="button"
              onClick={handleCopySummary}
              className="fc-gloss-btn mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/50 bg-amber-400/20 px-4 py-2.5 text-xs font-black text-amber-200 transition hover:bg-amber-400/30"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Panoya Kopyalandı!' : 'Rekabet Özetini Kopyala'}</span>
            </button>
          </div>

          {/* Optional Add Friend Score */}
          <div className="fc-card rounded-3xl p-5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShowAddFriend((v) => !v);
              }}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="flex items-center gap-2 font-display text-base font-black text-white">
                <Users className="h-4 w-4 text-sky-300" />
                <span>Arkadaş Skoru Ekle</span>
              </span>
              <Plus className={`h-4 w-4 text-amber-300 transition ${showAddFriend ? 'rotate-45' : ''}`} />
            </button>

            {showAddFriend && (
              <form onSubmit={handleCreateFriend} className="mt-4 space-y-2.5 border-t border-white/10 pt-3">
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  placeholder="Arkadaş Adı"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-sky-400"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={friendCity}
                    onChange={(e) => setFriendCity(e.target.value)}
                    className="rounded-xl border border-white/15 bg-[#190c2e] px-2.5 py-2 text-xs font-semibold text-white"
                  >
                    {TURKISH_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={24}
                    value={friendGroup}
                    onChange={(e) => setFriendGroup(e.target.value)}
                    placeholder="Okul / Grup"
                    className="rounded-xl border border-white/15 bg-black/35 px-2.5 py-2 text-xs font-semibold text-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-purple-200">Takım GEN</span>
                    <input
                      type="number"
                      min={90}
                      max={130}
                      value={friendTeamGen}
                      onChange={(e) => setFriendTeamGen(Number(e.target.value))}
                      className="mt-0.5 w-full rounded-lg border border-white/15 bg-black/35 px-2 py-1.5 font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-purple-200">En Yük. GEN</span>
                    <input
                      type="number"
                      min={95}
                      max={136}
                      value={friendHighestGen}
                      onChange={(e) => setFriendHighestGen(Number(e.target.value))}
                      className="mt-0.5 w-full rounded-lg border border-white/15 bg-black/35 px-2 py-1.5 font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-purple-200">Kupa</span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={friendCups}
                      onChange={(e) => setFriendCups(Number(e.target.value))}
                      className="mt-0.5 w-full rounded-lg border border-white/15 bg-black/35 px-2 py-1.5 font-mono-num text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-purple-200">Gofret Parçası</span>
                    <input
                      type="number"
                      min={0}
                      value={friendWafers}
                      onChange={(e) => setFriendWafers(Number(e.target.value))}
                      className="mt-0.5 w-full rounded-lg border border-white/15 bg-black/35 px-2 py-1.5 font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-purple-200">Altın Çikolata</span>
                    <input
                      type="number"
                      min={0}
                      value={friendGold}
                      onChange={(e) => setFriendGold(Number(e.target.value))}
                      className="mt-0.5 w-full rounded-lg border border-white/15 bg-black/35 px-2 py-1.5 font-mono-num text-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-sky-400 py-2 font-display text-xs font-black text-slate-950 hover:bg-sky-300"
                >
                  Tabloya Ekle
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Live Stats Strip + Filters + Ranking Table */}
        <div className="space-y-4 lg:col-span-8">
          {/* Your Live Comparison Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="fc-card rounded-2xl p-3.5">
              <div className="text-[11px] font-bold text-purple-200/80">Takım GEN</div>
              <div className="mt-1 font-mono-num text-2xl font-black text-white">
                {teamGen} <span className="text-xs font-bold text-white/50">/ 130</span>
              </div>
            </div>
            <div className="fc-card rounded-2xl p-3.5">
              <div className="text-[11px] font-bold text-pink-200/85">En Yüksek GEN</div>
              <div className="mt-1 font-mono-num text-2xl font-black text-pink-300">
                {highestGen} <span className="text-xs font-bold text-white/50">/ 136</span>
              </div>
            </div>
            <div className="fc-card rounded-2xl p-3.5">
              <div className="text-[11px] font-bold text-amber-200/85">Turnuva Kupası</div>
              <div className="mt-1 flex items-center gap-1.5 font-mono-num text-2xl font-black text-amber-300">
                <Trophy className="h-5 w-5" />
                <span>{saveState.tournament.championCount}</span>
              </div>
            </div>
            <div className="fc-card rounded-2xl p-3.5">
              <div className="text-[11px] font-bold text-yellow-200/85">Gofret / Çikolata</div>
              <div className="mt-1 flex items-center gap-2 font-mono-num text-base font-black">
                <span className="text-amber-300">{saveState.wafers}</span>
                <span className="text-white/40">/</span>
                <span className="text-yellow-300">{saveState.goldChocolate}</span>
              </div>
            </div>
          </div>

          {/* Filter & Sort Controls */}
          <div className="fc-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-black/30 p-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setScope('all');
                    setCityFilter('');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    scope === 'all' ? 'bg-amber-400 text-slate-950' : 'text-purple-100/80 hover:text-white'
                  }`}
                >
                  Tüm Türkiye
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setScope('city');
                    setCityFilter(saveState.profile.city);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    scope === 'city' && (!cityFilter || cityFilter === saveState.profile.city)
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-purple-100/80 hover:text-white'
                  }`}
                >
                  Şehrim ({saveState.profile.city})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setScope('group');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    scope === 'group' ? 'bg-amber-400 text-slate-950' : 'text-purple-100/80 hover:text-white'
                  }`}
                >
                  Okul / Grubum
                </button>
              </div>

              <select
                aria-label="İl Seçerek Filtrele"
                value={scope === 'city' ? cityFilter || saveState.profile.city : ''}
                onChange={(e) => {
                  soundEngine.playUiClick();
                  const val = e.target.value;
                  if (!val) {
                    setScope('all');
                    setCityFilter('');
                  } else {
                    setScope('city');
                    setCityFilter(val);
                  }
                }}
                className="rounded-xl border border-white/15 bg-[#190c2e] px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-amber-400"
              >
                <option value="">Tüm İller (81 İl)</option>
                {TURKISH_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  ['teamGen', 'Takım GEN'],
                  ['highestGen', 'En Yüksek GEN'],
                  ['tournamentCups', 'Kupa'],
                  ['resources', 'Gofret / Çikolata'],
                ] as Array<[SortKey, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setSortBy(key);
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 font-bold transition ${
                    sortBy === key
                      ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                      : 'border-white/10 bg-white/5 text-white/75 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Ranking Table */}
          <div className="fc-card overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-black/35 text-[11px] font-extrabold tracking-wide text-purple-200/80">
                    <th className="px-4 py-3">SIRA</th>
                    <th className="px-4 py-3">OYUNCU VE ŞEHİR / GRUP</th>
                    <th className="px-3 py-3 text-right">TAKIM GEN</th>
                    <th className="px-3 py-3 text-right">EN YÜKSEK GEN</th>
                    <th className="px-3 py-3 text-right">KUPA</th>
                    <th className="px-4 py-3 text-right">GOFRET / ÇİKOLATA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {sortedRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm font-semibold text-purple-200/80">
                        Seçilen şehir veya grupta henüz kayıtlı oyuncu görünmüyor.
                      </td>
                    </tr>
                  ) : (
                    sortedRows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={
                        row.isSelf
                          ? 'bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-transparent'
                          : 'hover:bg-white/5'
                      }
                    >
                      <td className="px-4 py-3 font-mono-num text-sm font-black text-amber-300">
                        {idx + 1}.
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-extrabold text-white">
                            {row.playerName}
                          </span>
                          {row.isSelf && (
                            <span className="text-[10px] font-black text-amber-300">· SEN</span>
                          )}
                          {row.isDeviceAccount && (
                            <span className="text-[10px] font-black text-emerald-300">· Bu Cihaz</span>
                          )}
                          {row.isFriend && (
                            <button
                              type="button"
                              onClick={() => onRemoveCustomRival(row.id)}
                              title="Arkadaşı Kaldır"
                              className="text-rose-300 hover:text-rose-200"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-purple-200/75">
                          <MapPin className="h-3 w-3 text-amber-300/80" />
                          <span>{row.city}</span>
                          <span aria-hidden="true">·</span>
                          <span>{row.schoolOrGroup}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono-num font-black text-white">
                        {row.teamGen}
                      </td>
                      <td className="px-3 py-3 text-right font-mono-num font-black text-pink-300">
                        {row.highestGen}
                      </td>
                      <td className="px-3 py-3 text-right font-mono-num font-black text-amber-300">
                        {row.tournamentCups}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-xs font-extrabold">
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Cookie className="h-3.5 w-3.5" />
                          {row.wafers}
                        </span>
                        <span className="mx-1.5 text-white/30">/</span>
                        <span className="inline-flex items-center gap-1 text-yellow-300">
                          <Crown className="h-3.5 w-3.5" />
                          {row.goldChocolate}
                        </span>
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
