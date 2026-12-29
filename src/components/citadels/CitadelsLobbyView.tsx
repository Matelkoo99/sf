import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Crown, RefreshCw, Sparkles, Users } from 'lucide-react';
import {
  CITADELS_CHARACTERS,
  CITADELS_COLOR_META,
  CitadelsRoomSummary,
  CitadelsSettings,
  DEFAULT_CITADELS_SETTINGS,
} from '../../../shared/citadelsTypes';
import { PWAInstallButton } from '../PWAInstallButton';

interface CitadelsLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: CitadelsRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: CitadelsSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: CitadelsSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: () => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

export const CitadelsLobbyView: React.FC<CitadelsLobbyViewProps> = ({
  playerName,
  onPlayerNameChange,
  publicRooms,
  onRefreshRooms,
  onCreateRoom,
  onQuickBots,
  onJoinRoom,
  onOpenRules,
  onBackToHub,
  error,
  busy,
}) => {
  const [settings, setSettings] = useState<CitadelsSettings>({ ...DEFAULT_CITADELS_SETTINGS });
  const [joinCode, setJoinCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinRoom(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#150d15] text-[#f5ece4]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-6 border-b border-[#e5b349]/16 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#d7c6d0] transition-colors hover:bg-white/8 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Wybór gry</span>
          </button>
          <span className="text-[#5d4257]">|</span>
          <span className="flex items-center gap-2 font-display text-xl font-bold text-[#fcf6ec] whitespace-nowrap shrink-0">
            <Crown className="h-5 w-5 text-[#f0c365]" />
            <span>Cytadela</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5b349]/30 bg-[#241522] px-3.5 py-2 text-xs font-semibold text-[#f0c365] transition-colors hover:border-[#d9a43c]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Instrukcja i zasady</span>
          </button>
          <PWAInstallButton />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[#e5b349]/24 bg-[#20131e] shadow-2xl">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#2b1829]">
                <img
                  src="/src/assets/images/citadels_hero_city_1798538462221.jpg"
                  alt="Średniowieczna cytadela o zmierzchu z tajnymi kartami postaci i złotem"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#20131e] via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-xs font-semibold tracking-wide text-[#f0c365]">
                    2–7 graczy · 8 tajnych postaci · 65 kart dzielnic · Blef i budowa miasta
                  </p>
                  <h1
                    className="mt-1 font-display text-3xl font-bold text-[#fcf6ec] sm:text-4xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Intrygi dworskie i budowa Cytadeli
                  </h1>
                </div>
              </div>

              <div className="p-6 pt-4">
                <p className="text-sm leading-relaxed text-[#dfd1cb]">
                  Co rundę potajemnie wcielaj się w Zabójcę, Złodzieja, Magika, Króla, Biskupa,
                  Kupca, Architekta albo Kondotiera. Przewiduj ruchy rywali, chroń swoje złoto i
                  wznoś wspaniałe dzielnice — aż do ukończenia miasta!
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(5, { ...settings, maxPlayers: 5, isPublic: false })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#d9a43c] px-5 py-2.5 text-sm font-bold text-[#1a1106] shadow-lg transition-colors hover:bg-[#e8b44e] disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Szybka gra (ja + 4 boty)</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(4, { ...settings, maxPlayers: 4, isPublic: false })
                    }
                    className="rounded-xl border border-[#e5b349]/30 bg-[#2d1a2a] px-4 py-2.5 text-sm font-semibold text-[#f5ece4] transition-colors hover:border-[#d9a43c] disabled:opacity-60"
                  >
                    Klasyczna (4 os.)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(7, { ...settings, maxPlayers: 7, targetDistricts: 7, isPublic: false })
                    }
                    className="rounded-xl border border-[#e5b349]/30 bg-[#2d1a2a] px-4 py-2.5 text-sm font-semibold text-[#f5ece4] transition-colors hover:border-[#d9a43c] disabled:opacity-60"
                  >
                    Wielki dwór (7 os.)
                  </button>
                </div>
              </div>
            </div>

            <section className="rounded-2xl border border-[#e5b349]/18 bg-[#1d111b] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#fcf6ec]">
                    8 klasycznych postaci (kolejność wywoływania)
                  </h2>
                  <p className="text-xs text-[#cbb8c2]">
                    Każda postać ma własny moment w rundzie i unikalną zdolność dworską.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenRules}
                  className="text-xs font-semibold text-[#f0c365] hover:underline whitespace-nowrap shrink-0"
                >
                  Pełna instrukcja →
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {CITADELS_CHARACTERS.map((ch) => {
                  const meta = ch.color ? CITADELS_COLOR_META[ch.color] : null;
                  return (
                    <div
                      key={ch.id}
                      style={{ borderColor: meta ? `${meta.borderHex}55` : 'rgba(229,179,73,0.22)' }}
                      className="rounded-xl border bg-[#261724] p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          style={{
                            backgroundColor: meta ? meta.bgHex : '#342232',
                            color: meta ? meta.hex : '#fde08d',
                          }}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-black"
                        >
                          {ch.rank}
                        </span>
                        <span className="truncate text-xs font-bold text-[#fcf6ec]">{ch.name}</span>
                      </div>
                      <p className="mt-1 text-[10px] leading-snug text-[#cdb9c3]">
                        {ch.shortAbility}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-5">
            {error && (
              <div className="rounded-xl border border-[#ef4444]/50 bg-[#4b161b] px-4 py-3 text-sm text-[#fde8e8]">
                {error}
              </div>
            )}

            <section className="rounded-2xl border border-[#e5b349]/22 bg-[#20131e] p-6 shadow-xl">
              <h2 className="font-display text-xl font-bold text-[#fcf6ec]">
                Załóż stół Cytadeli
              </h2>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="cit-player-name"
                    className="mb-1 block text-xs font-semibold text-[#e2d2da]"
                  >
                    Twoje imię / tytuł
                  </label>
                  <input
                    id="cit-player-name"
                    type="text"
                    maxLength={22}
                    value={playerName}
                    onChange={(e) => onPlayerNameChange(e.target.value)}
                    placeholder="np. Architekt"
                    className="w-full rounded-xl border border-[#e5b349]/25 bg-[#120b12] px-3.5 py-2.5 text-sm font-medium text-[#fcf6ec] placeholder-[#7f6977] outline-none focus:border-[#d9a43c]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="cit-max-players"
                      className="mb-1 block text-xs font-semibold text-[#e2d2da]"
                    >
                      Liczba graczy
                    </label>
                    <select
                      id="cit-max-players"
                      value={settings.maxPlayers}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, maxPlayers: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#e5b349]/25 bg-[#120b12] px-3 py-2.5 text-sm text-[#fcf6ec] outline-none focus:border-[#d9a43c]"
                    >
                      {[2, 3, 4, 5, 6, 7].map((n) => (
                        <option key={n} value={n}>
                          {n} graczy
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="cit-target-dist"
                      className="mb-1 block text-xs font-semibold text-[#e2d2da]"
                    >
                      Koniec gry
                    </label>
                    <select
                      id="cit-target-dist"
                      value={settings.targetDistricts}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, targetDistricts: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#e5b349]/25 bg-[#120b12] px-3 py-2.5 text-sm text-[#fcf6ec] outline-none focus:border-[#d9a43c]"
                    >
                      <option value={7}>7 dzielnic (szybka)</option>
                      <option value={8}>8 dzielnic (klasyczna)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cit-turn-time"
                    className="mb-1 block text-xs font-semibold text-[#e2d2da]"
                  >
                    Czas na turę
                  </label>
                  <select
                    id="cit-turn-time"
                    value={settings.turnTimeSeconds}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, turnTimeSeconds: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-[#e5b349]/25 bg-[#120b12] px-3 py-2.5 text-sm text-[#fcf6ec] outline-none focus:border-[#d9a43c]"
                  >
                    <option value={0}>Bez limitu</option>
                    <option value={60}>60 sekund</option>
                    <option value={90}>90 sekund</option>
                    <option value={120}>120 sekund</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e5b349]/16 bg-[#170e16] px-4 py-2.5 text-sm">
                  <span className="text-[#e6d9e0]">Widoczny na liście otwartych stołów</span>
                  <input
                    type="checkbox"
                    checked={settings.isPublic}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, isPublic: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#d9a43c]"
                  />
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onCreateRoom(settings)}
                  className="w-full rounded-xl bg-[#d9a43c] py-3 text-sm font-bold text-[#1a1106] shadow-lg transition-colors hover:bg-[#e8b44e] disabled:opacity-60"
                >
                  Utwórz pokój Cytadeli
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-[#e5b349]/18 bg-[#20131e] p-6">
              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="KOD POKOJU"
                  className="min-w-0 flex-1 rounded-xl border border-[#e5b349]/25 bg-[#120b12] px-3.5 py-2.5 font-mono text-sm font-bold uppercase tracking-widest text-[#fcf6ec] placeholder-[#7f6977] outline-none focus:border-[#d9a43c]"
                />
                <button
                  type="submit"
                  disabled={busy || joinCode.trim().length < 3}
                  className="rounded-xl bg-[#38bdf8] px-4 py-2.5 text-sm font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50"
                >
                  Dołącz
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-[#e5b349]/12 pt-4">
                <h3 className="text-sm font-bold text-[#fcf6ec]">
                  Otwarte stoły ({publicRooms.length})
                </h3>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#d6c4ce] hover:bg-white/8"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Odśwież
                </button>
              </div>

              {publicRooms.length === 0 ? (
                <p className="py-5 text-center text-xs text-[#aa94a0]">
                  Brak otwartych stołów. Załóż pierwszy lub uruchom szybką grę z botami!
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between rounded-xl border border-[#e5b349]/16 bg-[#160d15] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <span className="font-mono text-[#f0c365]">{r.code}</span>
                          <span className="truncate text-[#fcf6ec]">{r.hostName}</span>
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-[#cbb8c2] tabular-nums">
                          <Users className="h-3 w-3" />
                          <span>
                            {r.playerCount}/{r.maxPlayers} · {r.targetDistricts} dzielnic
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="rounded-lg bg-[#d9a43c] px-3 py-1.5 text-xs font-bold text-[#1a1106] hover:bg-[#e8b44e]"
                      >
                        {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
