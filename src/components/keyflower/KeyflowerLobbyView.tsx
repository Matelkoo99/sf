import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Hexagon, RefreshCw, Sparkles, Users } from 'lucide-react';
import {
  DEFAULT_KEYFLOWER_SETTINGS,
  KEYFLOWER_SEASONS,
  KEYFLOWER_SEASON_META,
  KeyflowerRoomSummary,
  KeyflowerSettings,
} from '../../../shared/keyflowerTypes';
import { PWAInstallButton } from '../PWAInstallButton';

interface KeyflowerLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: KeyflowerRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: KeyflowerSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: KeyflowerSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: () => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

export const KeyflowerLobbyView: React.FC<KeyflowerLobbyViewProps> = ({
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
  const [settings, setSettings] = useState<KeyflowerSettings>({ ...DEFAULT_KEYFLOWER_SETTINGS });
  const [joinCode, setJoinCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinRoom(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#0f1813] text-[#eef5ef]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-6 border-b border-[#86efac]/16 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#c5d9ca] transition-colors hover:bg-white/8 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Wybór gry</span>
          </button>
          <span className="text-[#3d5747]">|</span>
          <span className="flex items-center gap-2 font-display text-xl font-bold text-[#f7fcf8] whitespace-nowrap shrink-0">
            <Hexagon className="h-5 w-5 text-[#86efac]" />
            <span>Keyflower</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#86efac]/30 bg-[#192920] px-3.5 py-2 text-xs font-semibold text-[#86efac] transition-colors hover:border-[#34d399]"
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
            <div className="overflow-hidden rounded-2xl border border-[#86efac]/22 bg-[#16231b] shadow-2xl">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#1e3326]">
                <img
                  src="/src/assets/images/keyflower_hero_village_1798538429882.jpg"
                  alt="Sześciokątna wioska Keyflower z łodziami i kolorowymi ludzikami przez cztery pory roku"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#16231b] via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-xs font-semibold tracking-wide text-[#86efac]">
                    2–6 graczy · Licytacje kolorów · Budowa wioski z heksów · 4 pory roku
                  </p>
                  <h1
                    className="mt-1 font-display text-3xl font-bold text-[#f7fcf8] sm:text-4xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Rozwijaj wioskę przez cztery pory roku
                  </h1>
                </div>
              </div>

              <div className="p-6 pt-4">
                <p className="text-sm leading-relaxed text-[#d4e3d8]">
                  Licytuj sześciokątne kafelki budynków, wysyłaj kolorowe ludziki do pracy u siebie
                  i u sąsiadów, gromadź surowce na ulepszenia i zbierz najwięcej punktów z kafli
                  zimowych!
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(4, { ...settings, maxPlayers: 4, isPublic: false })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#34d399] px-5 py-2.5 text-sm font-bold text-[#052e16] shadow-lg transition-colors hover:bg-[#6ee7b7] disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Szybka gra (ja + 3 boty)</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(2, { ...settings, maxPlayers: 2, isPublic: false })
                    }
                    className="rounded-xl border border-[#86efac]/30 bg-[#1e3326] px-4 py-2.5 text-sm font-semibold text-[#eef5ef] hover:border-[#34d399] disabled:opacity-60"
                  >
                    Pojedynek (2 os.)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(6, { ...settings, maxPlayers: 6, isPublic: false })
                    }
                    className="rounded-xl border border-[#86efac]/30 bg-[#1e3326] px-4 py-2.5 text-sm font-semibold text-[#eef5ef] hover:border-[#34d399] disabled:opacity-60"
                  >
                    Wielka osada (6 os.)
                  </button>
                </div>
              </div>
            </div>

            <section className="rounded-2xl border border-[#86efac]/18 bg-[#15221a] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#f7fcf8]">
                    Cykl 4 pór roku
                  </h2>
                  <p className="text-xs text-[#bdd1c2]">
                    Każdy sezon przynosi nowe kafle targowe i łodzie z kolejnymi osadnikami.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenRules}
                  className="text-xs font-semibold text-[#86efac] hover:underline whitespace-nowrap shrink-0"
                >
                  Pełna instrukcja →
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {KEYFLOWER_SEASONS.map((s) => {
                  const m = KEYFLOWER_SEASON_META[s];
                  return (
                    <div
                      key={s}
                      style={{ borderColor: `${m.borderHex}66`, backgroundColor: m.bgHex }}
                      className="rounded-xl border p-3 text-center text-xs"
                    >
                      <p style={{ color: m.hex }} className="font-display text-sm font-bold">
                        {m.label}
                      </p>
                      <p className="mt-1 text-[11px] text-[#eef5ef]/85">
                        {s === 'spring' && 'Surowce i start'}
                        {s === 'summer' && 'Zieloni i rozwój'}
                        {s === 'autumn' && 'Złoto i wielkie budynki'}
                        {s === 'winter' && 'Kafle punktujące!'}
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

            <section className="rounded-2xl border border-[#86efac]/22 bg-[#16231b] p-6 shadow-xl">
              <h2 className="font-display text-xl font-bold text-[#f7fcf8]">
                Załóż stół Keyflower
              </h2>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="kf-player-name"
                    className="mb-1 block text-xs font-semibold text-[#d2e2d6]"
                  >
                    Twoje imię osadnika
                  </label>
                  <input
                    id="kf-player-name"
                    type="text"
                    maxLength={22}
                    value={playerName}
                    onChange={(e) => onPlayerNameChange(e.target.value)}
                    placeholder="np. Osadnik"
                    className="w-full rounded-xl border border-[#86efac]/25 bg-[#0c140f] px-3.5 py-2.5 text-sm font-medium text-[#f7fcf8] placeholder-[#688070] outline-none focus:border-[#34d399]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="kf-max-players"
                      className="mb-1 block text-xs font-semibold text-[#d2e2d6]"
                    >
                      Liczba graczy
                    </label>
                    <select
                      id="kf-max-players"
                      value={settings.maxPlayers}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, maxPlayers: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#86efac]/25 bg-[#0c140f] px-3 py-2.5 text-sm text-[#f7fcf8] outline-none focus:border-[#34d399]"
                    >
                      {[2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} graczy
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="kf-turn-time"
                      className="mb-1 block text-xs font-semibold text-[#d2e2d6]"
                    >
                      Czas na turę
                    </label>
                    <select
                      id="kf-turn-time"
                      value={settings.turnTimeSeconds}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, turnTimeSeconds: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#86efac]/25 bg-[#0c140f] px-3 py-2.5 text-sm text-[#f7fcf8] outline-none focus:border-[#34d399]"
                    >
                      <option value={0}>Bez limitu</option>
                      <option value={60}>60 sekund</option>
                      <option value={90}>90 sekund</option>
                      <option value={120}>120 sekund</option>
                    </select>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#86efac]/16 bg-[#111c15] px-4 py-2.5 text-sm">
                  <span className="text-[#dce9df]">Widoczny na liście otwartych stołów</span>
                  <input
                    type="checkbox"
                    checked={settings.isPublic}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, isPublic: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#34d399]"
                  />
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onCreateRoom(settings)}
                  className="w-full rounded-xl bg-[#34d399] py-3 text-sm font-bold text-[#052e16] shadow-lg transition-colors hover:bg-[#6ee7b7] disabled:opacity-60"
                >
                  Utwórz pokój Keyflower
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-[#86efac]/18 bg-[#16231b] p-6">
              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="KOD POKOJU"
                  className="min-w-0 flex-1 rounded-xl border border-[#86efac]/25 bg-[#0c140f] px-3.5 py-2.5 font-mono text-sm font-bold uppercase tracking-widest text-[#f7fcf8] placeholder-[#688070] outline-none focus:border-[#34d399]"
                />
                <button
                  type="submit"
                  disabled={busy || joinCode.trim().length < 3}
                  className="rounded-xl bg-[#38bdf8] px-4 py-2.5 text-sm font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50"
                >
                  Dołącz
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-[#86efac]/12 pt-4">
                <h3 className="text-sm font-bold text-[#f7fcf8]">
                  Otwarte stoły ({publicRooms.length})
                </h3>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#c5d9ca] hover:bg-white/8"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Odśwież
                </button>
              </div>

              {publicRooms.length === 0 ? (
                <p className="py-5 text-center text-xs text-[#8ea695]">
                  Brak otwartych stołów. Załóż pierwszy lub uruchom szybką grę z botami!
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between rounded-xl border border-[#86efac]/16 bg-[#101a14] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <span className="font-mono text-[#86efac]">{r.code}</span>
                          <span className="truncate text-[#f7fcf8]">{r.hostName}</span>
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-[#bdd1c2] tabular-nums">
                          <Users className="h-3 w-3" />
                          <span>
                            {r.playerCount}/{r.maxPlayers} osadników
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="rounded-lg bg-[#34d399] px-3 py-1.5 text-xs font-bold text-[#052e16] hover:bg-[#6ee7b7]"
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
