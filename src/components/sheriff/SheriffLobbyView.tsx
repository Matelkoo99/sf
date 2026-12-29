import React, { useState } from 'react';
import { ArrowLeft, BookOpen, RefreshCw, ShieldAlert, Sparkles, Users } from 'lucide-react';
import {
  DEFAULT_SHERIFF_SETTINGS,
  SHERIFF_GOODS,
  SHERIFF_LEGAL_GOODS,
  SheriffRoomSummary,
  SheriffSettings,
} from '../../../shared/sheriffTypes';
import { PWAInstallButton } from '../PWAInstallButton';

interface SheriffLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: SheriffRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: SheriffSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: SheriffSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: () => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

export const SheriffLobbyView: React.FC<SheriffLobbyViewProps> = ({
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
  const [settings, setSettings] = useState<SheriffSettings>({ ...DEFAULT_SHERIFF_SETTINGS });
  const [joinCode, setJoinCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinRoom(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#17100a] text-[#f6ede0]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-6 border-b border-[#d9a43c]/16 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#d9c8b4] transition-colors hover:bg-white/8 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Wybór gry</span>
          </button>
          <span className="text-[#5e4633]">|</span>
          <span className="flex items-center gap-2 font-display text-xl font-bold text-[#fcf6ec] whitespace-nowrap shrink-0">
            <ShieldAlert className="h-5 w-5 text-[#f0c365]" />
            <span>Szeryf z Nottingham</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9a43c]/30 bg-[#2a1d13] px-3.5 py-2 text-xs font-semibold text-[#f0c365] transition-colors hover:border-[#d9a43c]"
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
            <div className="overflow-hidden rounded-2xl border border-[#d9a43c]/24 bg-[#241810] shadow-2xl">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#332216]">
                <img
                  src="/src/assets/images/sheriff_hero_market_1798538437862.jpg"
                  alt="Targ w Nottingham z lakowanymi workami towarów, odznaką szeryfa i złotem"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#241810] via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-xs font-semibold tracking-wide text-[#f0c365]">
                    3–6 graczy · 204 karty towarów · Blef, negocjacje i łapówki
                  </p>
                  <h1
                    className="mt-1 font-display text-3xl font-bold text-[#fcf6ec] sm:text-4xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Blef i przemyt u bram Nottingham
                  </h1>
                </div>
              </div>

              <div className="p-6 pt-4">
                <p className="text-sm leading-relaxed text-[#e2d2be]">
                  Przewieź przez bramę jak najwięcej jabłek, serów, chleba, kurczaków — albo
                  ukryj w worku zakazany pieprz, miód, jedwab i kusze! Przekupuj Szeryfa złotem,
                  albo sam jako Szeryf wykrywaj kłamców.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(4, { ...settings, maxPlayers: 4, isPublic: false })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#d9a43c] px-5 py-2.5 text-sm font-bold text-[#1c1208] shadow-lg transition-colors hover:bg-[#e8b44e] disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Szybka gra (ja + 3 boty)</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(3, { ...settings, maxPlayers: 3, isPublic: false })
                    }
                    className="rounded-xl border border-[#d9a43c]/30 bg-[#322216] px-4 py-2.5 text-sm font-semibold text-[#f6ede0] hover:border-[#d9a43c] disabled:opacity-60"
                  >
                    Targ 3-osobowy
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(5, { ...settings, maxPlayers: 5, roundsPerPlayer: 1, isPublic: false })
                    }
                    className="rounded-xl border border-[#d9a43c]/30 bg-[#322216] px-4 py-2.5 text-sm font-semibold text-[#f6ede0] hover:border-[#d9a43c] disabled:opacity-60"
                  >
                    Szybki 5-osobowy (1 runda/os.)
                  </button>
                </div>
              </div>
            </div>

            <section className="rounded-2xl border border-[#d9a43c]/18 bg-[#21160e] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#fcf6ec]">
                    4 legalne towary i ich premie na koniec gry
                  </h2>
                  <p className="text-xs text-[#cbb8a3]">
                    Plus 4 rodzaje kontrabandy warte od 6g do aż 9g za sztukę!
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
                {SHERIFF_LEGAL_GOODS.map((id) => {
                  const g = SHERIFF_GOODS[id];
                  return (
                    <div
                      key={id}
                      style={{ borderColor: `${g.borderHex}66`, backgroundColor: g.bgHex }}
                      className="rounded-xl border p-3 text-center text-xs"
                    >
                      <p style={{ color: g.hex }} className="text-sm font-bold">{g.pluralName}</p>
                      <p className="mt-1 font-mono text-[#fde08d]">{g.value}g / szt.</p>
                      <p className="mt-0.5 text-[10px] text-[#eee3d5]/80">
                        Król +{g.kingBonus}g · Królowa +{g.queenBonus}g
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

            <section className="rounded-2xl border border-[#d9a43c]/22 bg-[#241810] p-6 shadow-xl">
              <h2 className="font-display text-xl font-bold text-[#fcf6ec]">
                Załóż stół w Nottingham
              </h2>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="shf-player-name"
                    className="mb-1 block text-xs font-semibold text-[#e3d2bd]"
                  >
                    Twoja nazwa kupca
                  </label>
                  <input
                    id="shf-player-name"
                    type="text"
                    maxLength={22}
                    value={playerName}
                    onChange={(e) => onPlayerNameChange(e.target.value)}
                    placeholder="np. Kupiec z Yorku"
                    className="w-full rounded-xl border border-[#d9a43c]/25 bg-[#140d08] px-3.5 py-2.5 text-sm font-medium text-[#fcf6ec] placeholder-[#826f5a] outline-none focus:border-[#d9a43c]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="shf-max-players"
                      className="mb-1 block text-xs font-semibold text-[#e3d2bd]"
                    >
                      Liczba graczy
                    </label>
                    <select
                      id="shf-max-players"
                      value={settings.maxPlayers}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, maxPlayers: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#d9a43c]/25 bg-[#140d08] px-3 py-2.5 text-sm text-[#fcf6ec] outline-none focus:border-[#d9a43c]"
                    >
                      {[3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} graczy
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="shf-rounds"
                      className="mb-1 block text-xs font-semibold text-[#e3d2bd]"
                    >
                      Rundy na Szeryfa
                    </label>
                    <select
                      id="shf-rounds"
                      value={settings.roundsPerPlayer}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, roundsPerPlayer: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#d9a43c]/25 bg-[#140d08] px-3 py-2.5 text-sm text-[#fcf6ec] outline-none focus:border-[#d9a43c]"
                    >
                      <option value={1}>1× każdy Szeryfem (szybka)</option>
                      <option value={2}>2× każdy Szeryfem (oficjalna)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="shf-turn-time"
                    className="mb-1 block text-xs font-semibold text-[#e3d2bd]"
                  >
                    Czas na fazę
                  </label>
                  <select
                    id="shf-turn-time"
                    value={settings.turnTimeSeconds}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, turnTimeSeconds: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-[#d9a43c]/25 bg-[#140d08] px-3 py-2.5 text-sm text-[#fcf6ec] outline-none focus:border-[#d9a43c]"
                  >
                    <option value={0}>Bez limitu</option>
                    <option value={60}>60 sekund</option>
                    <option value={90}>90 sekund</option>
                    <option value={120}>120 sekund</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#d9a43c]/16 bg-[#1b120c] px-4 py-2.5 text-sm">
                  <span className="text-[#eadbc9]">Widoczny na liście otwartych stołów</span>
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
                  className="w-full rounded-xl bg-[#d9a43c] py-3 text-sm font-bold text-[#1c1208] shadow-lg transition-colors hover:bg-[#e8b44e] disabled:opacity-60"
                >
                  Utwórz pokój Szeryfa
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-[#d9a43c]/18 bg-[#241810] p-6">
              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="KOD POKOJU"
                  className="min-w-0 flex-1 rounded-xl border border-[#d9a43c]/25 bg-[#140d08] px-3.5 py-2.5 font-mono text-sm font-bold uppercase tracking-widest text-[#fcf6ec] placeholder-[#826f5a] outline-none focus:border-[#d9a43c]"
                />
                <button
                  type="submit"
                  disabled={busy || joinCode.trim().length < 3}
                  className="rounded-xl bg-[#38bdf8] px-4 py-2.5 text-sm font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50"
                >
                  Dołącz
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-[#d9a43c]/12 pt-4">
                <h3 className="text-sm font-bold text-[#fcf6ec]">
                  Otwarte stoły ({publicRooms.length})
                </h3>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#d6c2ab] hover:bg-white/8"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Odśwież
                </button>
              </div>

              {publicRooms.length === 0 ? (
                <p className="py-5 text-center text-xs text-[#a6927c]">
                  Brak otwartych stołów. Załóż pierwszy lub uruchom szybką grę z botami!
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between rounded-xl border border-[#d9a43c]/16 bg-[#1a110b] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <span className="font-mono text-[#f0c365]">{r.code}</span>
                          <span className="truncate text-[#fcf6ec]">{r.hostName}</span>
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-[#cbb8a3] tabular-nums">
                          <Users className="h-3 w-3" />
                          <span>
                            {r.playerCount}/{r.maxPlayers} · {r.roundsPerPlayer}×/os.
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="rounded-lg bg-[#d9a43c] px-3 py-1.5 text-xs font-bold text-[#1c1208] hover:bg-[#e8b44e]"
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
