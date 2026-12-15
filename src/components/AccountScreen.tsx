import React, { useEffect, useMemo, useState } from 'react';
import { TURKISH_CITIES } from '../data/ranking';
import { AccountSummary, PlayerProfile, SaveState } from '../types/game';
import { soundEngine } from '../utils/audio';
import {
  changeAccountPin,
  DeviceAccountPreview,
  getDeviceAccountPreviews,
  hasMeaningfulGuestProgress,
} from '../utils/storage';
import {
  ArrowRightLeft,
  Check,
  Cookie,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Shield,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';

interface AccountScreenProps {
  activeAccount: AccountSummary | null;
  saveState: SaveState;
  teamGen: number;
  onLogin: (
    playerName: string,
    pin: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onRegister: (params: {
    playerName: string;
    pin: string;
    city: string;
    schoolOrGroup?: string;
    importGuestProgress?: boolean;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  onLogout: () => void;
  onUpdateProfile: (profile: PlayerProfile) => { ok: true } | { ok: false; error: string };
  onGoToRanking: () => void;
}

export const AccountScreen: React.FC<AccountScreenProps> = ({
  activeAccount,
  saveState,
  teamGen,
  onLogin,
  onRegister,
  onLogout,
  onUpdateProfile,
  onGoToRanking,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [deviceAccounts, setDeviceAccounts] = useState<DeviceAccountPreview[]>(() =>
    getDeviceAccountPreviews()
  );

  // Login form state
  const [loginName, setLoginName] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [showLoginPin, setShowLoginPin] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regPin, setRegPin] = useState('');
  const [showRegPin, setShowRegPin] = useState(false);
  const [regCity, setRegCity] = useState('İstanbul');
  const [regGroup, setRegGroup] = useState('');
  const [importGuest, setImportGuest] = useState(false);
  const [regError, setRegError] = useState('');

  // Logged-in profile edit state
  const [editName, setEditName] = useState(saveState.profile.playerName);
  const [editCity, setEditCity] = useState(saveState.profile.city);
  const [editGroup, setEditGroup] = useState(saveState.profile.schoolOrGroup);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Quick account switch PIN state (while logged in)
  const [switchTargetName, setSwitchTargetName] = useState<string | null>(null);
  const [switchPin, setSwitchPin] = useState('');
  const [switchError, setSwitchError] = useState('');

  // Change PIN state
  const [showPinForm, setShowPinForm] = useState(false);
  const [curPin, setCurPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const guestHasProgress = useMemo(() => hasMeaningfulGuestProgress(), [activeAccount, saveState]);

  useEffect(() => {
    setDeviceAccounts(getDeviceAccountPreviews());
  }, [activeAccount, saveState.profile, saveState.wafers, saveState.goldChocolate]);

  useEffect(() => {
    setEditName(saveState.profile.playerName);
    setEditCity(saveState.profile.city);
    setEditGroup(saveState.profile.schoolOrGroup);
  }, [saveState.profile]);

  useEffect(() => {
    if (!activeAccount) {
      const previews = getDeviceAccountPreviews();
      if (previews.length === 0) {
        setAuthMode('register');
        setImportGuest(hasMeaningfulGuestProgress());
      } else {
        setImportGuest(false);
      }
    }
  }, [activeAccount]);

  const highestGen = useMemo(() => {
    const owned = Object.values(saveState.ownedPlayers);
    if (owned.length === 0) return 100;
    return owned.reduce((max, p) => Math.max(max, p.gen), 100);
  }, [saveState.ownedPlayers]);

  const sanitizePinInput = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    const res = await onLogin(loginName, loginPin);
    setSubmitting(false);
    if (!res.ok) {
      setLoginError(res.error);
      return;
    }
    soundEngine.playUpgrade();
    setLoginPin('');
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setSubmitting(true);
    const res = await onRegister({
      playerName: regName,
      pin: regPin,
      city: regCity,
      schoolOrGroup: regGroup,
      importGuestProgress: guestHasProgress ? importGuest : false,
    });
    setSubmitting(false);
    if (!res.ok) {
      setRegError(res.error);
      return;
    }
    soundEngine.playPurchase();
    setRegPin('');
    setRegName('');
    setRegGroup('');
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onUpdateProfile({
      playerName: editName.trim() || 'Tatlı Kaptan',
      city: editCity,
      schoolOrGroup: editGroup.trim() || 'Şeker Tayfa',
    });
    if (!res.ok) {
      setProfileMsg({ type: 'err', text: res.error });
      return;
    }
    soundEngine.playUpgrade();
    setProfileMsg({
      type: 'ok',
      text: 'Bilgilerin güncellendi ve Türkiye Sıralaması ile senkronize edildi!',
    });
    window.setTimeout(() => setProfileMsg(null), 2600);
  };

  const handleSwitchAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!switchTargetName) return;
    setSwitchError('');
    const res = await onLogin(switchTargetName, switchPin);
    if (!res.ok) {
      setSwitchError(res.error);
      return;
    }
    soundEngine.playUpgrade();
    setSwitchTargetName(null);
    setSwitchPin('');
  };

  const handlePinChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAccount) return;
    const res = await changeAccountPin(activeAccount.id, curPin, newPin);
    if (!res.ok) {
      setPinMsg({ type: 'err', text: res.error });
      return;
    }
    soundEngine.playUpgrade();
    setCurPin('');
    setNewPin('');
    setPinMsg({ type: 'ok', text: 'PIN başarıyla güncellendi!' });
    window.setTimeout(() => {
      setPinMsg(null);
      setShowPinForm(false);
    }, 2000);
  };

  if (activeAccount) {
    const otherAccounts = deviceAccounts.filter((d) => d.account.id !== activeAccount.id);

    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Active Account Header */}
        <div className="fc-card-gold mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-400 to-rose-500 font-display text-2xl font-black text-slate-950 shadow-lg">
              {activeAccount.playerName.slice(0, 1).toLocaleUpperCase('tr-TR')}
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider text-emerald-300 uppercase">
                <UserCheck className="h-4 w-4" />
                <span>AKTİF OYUNCU HESABI</span>
              </div>
              <h1 className="mt-0.5 font-display text-2xl font-black text-white sm:text-3xl">
                {activeAccount.playerName}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-100/90">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-amber-300" />
                  {activeAccount.city}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeAccount.schoolOrGroup}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onGoToRanking();
              }}
              className="fc-gloss-btn flex items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-400/20 px-4 py-2.5 text-xs font-black text-amber-200 transition hover:bg-amber-400/30"
            >
              <Trophy className="h-4 w-4" />
              <span>Türkiye Sıralamasını Gör</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onLogout();
              }}
              className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-950/70 px-4 py-2.5 text-xs font-black text-rose-200 transition hover:bg-rose-900/80"
            >
              <LogOut className="h-4 w-4" />
              <span>Çıkış Yap</span>
            </button>
          </div>
        </div>

        {/* Account Stats Cards */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="fc-card rounded-2xl p-3.5">
            <div className="text-[11px] font-bold text-purple-200/80">Takım GEN</div>
            <div className="mt-1 font-mono-num text-2xl font-black text-white">{teamGen}</div>
          </div>
          <div className="fc-card rounded-2xl p-3.5">
            <div className="text-[11px] font-bold text-pink-200/85">En Yüksek GEN</div>
            <div className="mt-1 font-mono-num text-2xl font-black text-pink-300">
              {highestGen} <span className="text-xs text-white/50">/ 136</span>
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
            <div className="text-[11px] font-bold text-amber-200/85">Gofret Parçası</div>
            <div className="mt-1 flex items-center gap-1.5 font-mono-num text-2xl font-black text-amber-300">
              <Cookie className="h-5 w-5" />
              <span>{saveState.wafers}</span>
            </div>
          </div>
          <div className="fc-card rounded-2xl p-3.5">
            <div className="text-[11px] font-bold text-yellow-200/85">Altın Çikolata</div>
            <div className="mt-1 flex items-center gap-1.5 font-mono-num text-2xl font-black text-yellow-300">
              <Crown className="h-5 w-5" />
              <span>{saveState.goldChocolate}</span>
            </div>
          </div>
          <div className="fc-card rounded-2xl p-3.5">
            <div className="text-[11px] font-bold text-emerald-200/85">Maç / Galibiyet</div>
            <div className="mt-1 font-mono-num text-2xl font-black text-emerald-300">
              {saveState.matchesPlayed} <span className="text-sm text-white/60">/ {saveState.matchesWon}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Edit Profile + PIN Update */}
          <div className="space-y-6 lg:col-span-5">
            <form onSubmit={handleProfileSave} className="fc-card rounded-3xl p-5">
              <h2 className="font-display text-lg font-black text-white">Hesap Bilgilerini Düzenle</h2>
              <p className="mt-0.5 text-xs text-purple-200/75">
                Değişiklikler kadronu korur ve Türkiye Sıralamasına anında yansır.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-amber-200" htmlFor="acctEditName">
                    Oyuncu Adı
                  </label>
                  <input
                    id="acctEditName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-200" htmlFor="acctEditCity">
                    Şehir
                  </label>
                  <select
                    id="acctEditCity"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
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
                  <label className="block text-xs font-bold text-amber-200" htmlFor="acctEditGroup">
                    Sınıf / Grup Etiketi (İsteğe Bağlı)
                  </label>
                  <input
                    id="acctEditGroup"
                    type="text"
                    maxLength={30}
                    value={editGroup}
                    onChange={(e) => setEditGroup(e.target.value)}
                    placeholder="Örn: 5-B veya Yıldızlar Kulübü"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {profileMsg && (
                <div
                  className={`mt-3 rounded-xl px-3 py-2 text-xs font-bold ${
                    profileMsg.type === 'ok'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-rose-500/20 text-rose-200'
                  }`}
                >
                  {profileMsg.text}
                </div>
              )}

              <button
                type="submit"
                className="fc-gloss-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-3 font-display text-sm font-black text-slate-950 shadow-lg"
              >
                <Check className="h-4 w-4" />
                <span>Bilgileri Güncelle</span>
              </button>
            </form>

            {/* Change PIN card */}
            <div className="fc-card rounded-3xl p-5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setShowPinForm((v) => !v);
                }}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="flex items-center gap-2 font-display text-base font-black text-white">
                  <KeyRound className="h-4 w-4 text-amber-300" />
                  <span>PIN Kodunu Değiştir</span>
                </span>
                <span className="text-xs font-bold text-amber-300">
                  {showPinForm ? 'Kapat' : 'Düzenle'}
                </span>
              </button>

              {showPinForm && (
                <form onSubmit={handlePinChangeSubmit} className="mt-4 space-y-3 border-t border-white/10 pt-3">
                  <div>
                    <label className="block text-xs font-bold text-purple-200">Mevcut PIN</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={curPin}
                      onChange={(e) => setCurPin(sanitizePinInput(e.target.value))}
                      placeholder="4–6 rakam"
                      className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 font-mono-num text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-purple-200">Yeni 4–6 Haneli PIN</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={newPin}
                      onChange={(e) => setNewPin(sanitizePinInput(e.target.value))}
                      placeholder="Yeni 4–6 rakam"
                      className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 font-mono-num text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  {pinMsg && (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs font-bold ${
                        pinMsg.type === 'ok'
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-rose-500/20 text-rose-200'
                      }`}
                    >
                      {pinMsg.text}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-amber-400 py-2.5 font-display text-xs font-black text-slate-950"
                  >
                    Yeni PIN’i Kaydet
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Other Accounts on Device & Quick Switch */}
          <div className="fc-card rounded-3xl p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-black text-white">
                  <Users className="h-5 w-5 text-sky-300" />
                  <span>Bu Cihazdaki Hesaplar</span>
                </h2>
                <p className="mt-0.5 text-xs text-purple-200/75">
                  Her hesabın kadrosu, GEN puanı, gofret ve çikolataları birbirinden ayrı saklanır.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onLogout();
                  setAuthMode('register');
                }}
                className="flex items-center gap-1.5 rounded-xl border border-sky-300/40 bg-sky-500/15 px-3 py-2 text-xs font-black text-sky-200 transition hover:bg-sky-500/25"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Yeni Hesap Ekle</span>
              </button>
            </div>

            {otherAccounts.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-black/20 p-6 text-center">
                <Shield className="mx-auto h-8 w-8 text-purple-300/70" />
                <p className="mt-2 text-sm font-bold text-white">
                  Bu cihazda başka kayıtlı oyuncu hesabı yok.
                </p>
                <p className="mt-1 text-xs text-purple-200/75">
                  Kardeşin veya arkadaşın kendi Oyuncu Adı ve 4–6 haneli PIN’i ile ayrı bir kulüp açabilir!
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {otherAccounts.map((item) => {
                  const isSwitchingThis = switchTargetName === item.account.playerName;
                  return (
                    <div
                      key={item.account.id}
                      className="rounded-2xl border border-white/12 bg-black/30 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="font-display text-base font-black text-white">
                            {item.account.playerName}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-purple-200/75">
                            <span>{item.account.city}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.account.schoolOrGroup}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num font-bold text-amber-300">
                              {item.teamGen} GEN
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num font-bold text-yellow-300">
                              {item.tournamentCups} Kupa
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            setSwitchTargetName(isSwitchingThis ? null : item.account.playerName);
                            setSwitchPin('');
                            setSwitchError('');
                          }}
                          className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 font-display text-xs font-black text-slate-950 shadow transition hover:bg-amber-300"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          <span>{isSwitchingThis ? 'İptal' : 'PIN ile Geç'}</span>
                        </button>
                      </div>

                      {isSwitchingThis && (
                        <form
                          onSubmit={handleSwitchAccountSubmit}
                          className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3"
                        >
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={switchPin}
                            onChange={(e) => setSwitchPin(sanitizePinInput(e.target.value))}
                            placeholder={`${item.account.playerName} için 4–6 haneli PIN`}
                            className="min-w-[190px] flex-1 rounded-xl border border-white/15 bg-black/45 px-3 py-2 font-mono-num text-xs text-white outline-none focus:border-amber-400"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-emerald-400 px-4 py-2 font-display text-xs font-black text-slate-950"
                          >
                            Hesaba Geç
                          </button>
                          {switchError && (
                            <div className="w-full text-xs font-bold text-rose-300">{switchError}</div>
                          )}
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Logged-Out / Guest View: Login or Register with Nickname + 4-6 Digit PIN
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold tracking-wider text-amber-300">
            KOLAY OYUNCU HESABI · E-POSTASIZ VE GÜVENLİ
          </div>
          <h1 className="mt-1 font-display text-2xl font-black text-white sm:text-3xl">
            Hesabım
          </h1>
          <p className="mt-1 text-sm text-purple-100/80">
            Yalnızca Oyuncu Adı ve 4–6 haneli PIN kodu ile kendi kulübünü aç, kadronu ve kupalarını ayrı kaydet.
          </p>
        </div>

        <div className="rounded-2xl border border-white/15 bg-black/35 px-4 py-2 text-xs font-bold text-purple-200">
          Şu anki durum: <span className="text-amber-300">Misafir Modu ({teamGen} GEN)</span>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-black/35 p-1.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            setAuthMode('login');
            setLoginError('');
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-black transition ${
            authMode === 'login'
              ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
              : 'text-purple-100/80 hover:text-white'
          }`}
        >
          <LogIn className="h-4 w-4" />
          <span>Giriş Yap</span>
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            setAuthMode('register');
            setRegError('');
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-black transition ${
            authMode === 'register'
              ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow'
              : 'text-purple-100/80 hover:text-white'
          }`}
        >
          <UserPlus className="h-4 w-4" />
          <span>Yeni Hesap Oluştur</span>
        </button>
      </div>

      {authMode === 'login' ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <form onSubmit={handleLoginSubmit} className="fc-card rounded-3xl p-6 md:col-span-7">
            <h2 className="font-display text-xl font-black text-white">Hesabına Giriş Yap</h2>
            <p className="mt-1 text-xs text-purple-200/75">
              Oyuncu adını ve 4–6 haneli PIN kodunu girerek kaldığın yerden devam et.
            </p>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-amber-200" htmlFor="loginNameInput">
                  Oyuncu Adı
                </label>
                <input
                  id="loginNameInput"
                  type="text"
                  required
                  maxLength={24}
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder="Örn: ŞekerKaptan"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-200" htmlFor="loginPinInput">
                  4–6 Haneli PIN
                </label>
                <div className="relative mt-1">
                  <input
                    id="loginPinInput"
                    type={showLoginPin ? 'text' : 'password'}
                    inputMode="numeric"
                    required
                    minLength={4}
                    maxLength={6}
                    value={loginPin}
                    onChange={(e) => setLoginPin(sanitizePinInput(e.target.value))}
                    placeholder="Örn: 1234"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 pr-10 font-mono-num text-sm font-bold tracking-widest text-white outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPin((v) => !v)}
                    aria-label={showLoginPin ? 'PIN Gizle' : 'PIN Göster'}
                    className="absolute inset-y-0 right-2.5 flex items-center text-purple-200/70 hover:text-white"
                  >
                    {showLoginPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {loginError && (
              <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="fc-gloss-btn mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3.5 font-display text-sm font-black text-slate-950 shadow-xl disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>Giriş Yap ve Kulübü Yükle</span>
            </button>
          </form>

          {/* Quick-Select Device Accounts */}
          <div className="fc-card rounded-3xl p-5 md:col-span-5">
            <h3 className="font-display text-base font-black text-white">Kayıtlı Hesap Seç</h3>
            <p className="mt-0.5 text-xs text-purple-200/75">
              Adına dokun, sonra yalnızca PIN kodunu gir.
            </p>

            {deviceAccounts.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-black/20 p-5 text-center text-xs text-purple-200/80">
                Bu cihazda henüz kayıtlı hesap yok. Sağdaki &ldquo;Yeni Hesap Oluştur&rdquo; sekmesinden hemen hesap açabilirsin!
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {deviceAccounts.map((item) => {
                  const selected = loginName.trim().toLocaleLowerCase('tr-TR') === item.account.playerName.toLocaleLowerCase('tr-TR');
                  return (
                    <button
                      key={item.account.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setLoginName(item.account.playerName);
                        setLoginError('');
                      }}
                      className={`w-full rounded-2xl border p-3 text-left transition ${
                        selected
                          ? 'border-amber-300 bg-amber-400/20'
                          : 'border-white/10 bg-black/25 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-black text-white">
                          {item.account.playerName}
                        </span>
                        <span className="font-mono-num text-xs font-black text-amber-300">
                          {item.teamGen} GEN
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-purple-200/75">
                        {item.account.city} · {item.account.schoolOrGroup}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleRegisterSubmit} className="fc-card rounded-3xl p-6">
          <h2 className="font-display text-xl font-black text-white">Yeni Oyuncu Hesabı Aç</h2>
          <p className="mt-1 text-xs text-purple-200/75">
            E-posta gerekmez! Sadece Oyuncu Adı ve hatırlaması kolay 4–6 rakamlı bir PIN belirle.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-amber-200" htmlFor="regNameInput">
                Oyuncu Adı *
              </label>
              <input
                id="regNameInput"
                type="text"
                required
                minLength={2}
                maxLength={24}
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Örn: KaramelEge"
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-200" htmlFor="regPinInput">
                4–6 Haneli PIN *
              </label>
              <div className="relative mt-1">
                <input
                  id="regPinInput"
                  type={showRegPin ? 'text' : 'password'}
                  inputMode="numeric"
                  required
                  minLength={4}
                  maxLength={6}
                  value={regPin}
                  onChange={(e) => setRegPin(sanitizePinInput(e.target.value))}
                  placeholder="4–6 rakam (örn: 2025)"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 pr-10 font-mono-num text-sm font-bold tracking-widest text-white outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPin((v) => !v)}
                  aria-label={showRegPin ? 'PIN Gizle' : 'PIN Göster'}
                  className="absolute inset-y-0 right-2.5 flex items-center text-purple-200/70 hover:text-white"
                >
                  {showRegPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-200" htmlFor="regCitySelect">
                Şehir
              </label>
              <select
                id="regCitySelect"
                value={regCity}
                onChange={(e) => setRegCity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#190c2e] px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-400"
              >
                {TURKISH_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-200" htmlFor="regGroupInput">
                Sınıf / Grup Etiketi (İsteğe Bağlı)
              </label>
              <input
                id="regGroupInput"
                type="text"
                maxLength={30}
                value={regGroup}
                onChange={(e) => setRegGroup(e.target.value)}
                placeholder="Örn: 5-A veya Şeker Tayfa"
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {guestHasProgress && (
            <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-3 text-xs font-bold text-amber-100">
              <input
                type="checkbox"
                checked={importGuest}
                onChange={(e) => setImportGuest(e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
              <span>
                Mevcut misafir modundaki kadroyu, gofretleri ve kupaları bu yeni hesaba aktar
              </span>
            </label>
          )}

          {regError && (
            <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200">
              {regError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="fc-gloss-btn mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3.5 font-display text-sm font-black text-slate-950 shadow-xl disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            <span>Hesabı Oluştur ve Kulübü Başlat</span>
          </button>
        </form>
      )}
    </div>
  );
};
