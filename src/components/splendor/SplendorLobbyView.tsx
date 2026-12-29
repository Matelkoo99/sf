import React, { useState } from 'react';
import { ArrowLeft, BookOpen, RefreshCw, Sparkles, Users } from 'lucide-react';
import {
  DEFAULT_SPLENDOR_SETTINGS,
  SPLENDOR_GEM_META,
  SPLENDOR_TOKEN_COLORS,
  SplendorRoomSummary,
  SplendorSettings,
} from '../../../shared/splendorTypes';
import { GemIcon } from './SplendorVisuals';
import { PWAInstallButton } from '../PWAInstallButton';

interface SplendorLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: SplendorRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: SplendorSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: SplendorSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: () => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

export const SplendorLobbyView: React.FC<SplendorLobbyViewProps> = ({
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
  const [settings, setSettings] = useState<SplendorSettings>({ ...DEFAULT_SPLENDOR_SETTINGS });
  const [joinCode, setJoinCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinRoom(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#12111c] text-[#f4ede2]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-6 border-b border-[#d4af63]/14 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#d4cad8] transition-colors hover:bg-white/8 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Wybór gry</span>
          </button>
          <span className="text-[#544c63]">|</span>
          <span className="font-display text-xl font-bold text-[#fcf7ec] whitespace-nowrap shrink-0">
            Splendor
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af63]/30 bg-[#1e1a2b] px-3.5 py-2 text-xs font-semibold text-[#f0c775] transition-colors hover:border-[#d4a138]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Instrukcja i zasady</span>
          </button>
          <PWAInstallButton />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Hero + Quick Bots + Gems Overview */}
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[#d4af63]/22 bg-[#1a1726] shadow-2xl">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#241e33]">
                <img
                  src="/src/assets/images/splendor_hero_gems_1798474725992.jpg"
                  alt="Klejnoty, złote monety i karty renesansowych kupców w grze Splendor"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a1726] via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-xs font-semibold tracking-wide text-[#f0c775]">
                    2–4 graczy · 90 kart rozwoju · 10 arystokratów · Wyścig do 15 pkt
                  </p>
                  <h1
                    className="mt-1 font-display text-3xl font-bold text-[#fcf7ec] sm:text-4xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Renesansowy handel klejnotami
                  </h1>
                </div>
              </div>

              <div className="p-6 pt-4">
                <p className="text-sm leading-relaxed text-[#d7cfdc]">
                  Zbieraj żetony diamentów, szafirów, szmaragdów, rubinów i onyksów, rezerwuj
                  karty dla złota (jokerów), rozwijaj stałe zniżki i przyciągaj arystokratów
                  wartych po 3 punkty prestiżu. Kto osiągnie 15 punktów z największą finezją?
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(4, { ...settings, maxPlayers: 4, isPublic: false })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#d4a138] px-5 py-2.5 text-sm font-bold text-[#1a1305] shadow-lg transition-colors hover:bg-[#e5b349] disabled:opacity-60"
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
                    className="rounded-xl border border-[#d4af63]/30 bg-[#252036] px-4 py-2.5 text-sm font-semibold text-[#f4ede2] transition-colors hover:border-[#d4a138] disabled:opacity-60"
                  >
                    Pojedynek (2 os.)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(3, { ...settings, maxPlayers: 3, isPublic: false })
                    }
                    className="rounded-xl border border-[#d4af63]/30 bg-[#252036] px-4 py-2.5 text-sm font-semibold text-[#f4ede2] transition-colors hover:border-[#d4a138] disabled:opacity-60"
                  >
                    Stół 3-osobowy
                  </button>
                </div>
              </div>
            </div>

            {/* Gems Showcase */}
            <section className="rounded-2xl border border-[#d4af63]/16 bg-[#181623] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#fcf7ec]">
                    6 rodzajów żetonów klejnotów
                  </h2>
                  <p className="text-xs text-[#c5bbd0]">
                    Pobierz 3 różne lub 2 jednakowe (gdy w banku są co najmniej 4). Złoto tylko przez rezerwację!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenRules}
                  className="text-xs font-semibold text-[#f0c775] hover:underline whitespace-nowrap shrink-0"
                >
                  Pełna instrukcja →
                </button>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {SPLENDOR_TOKEN_COLORS.map((col) => {
                  const meta = SPLENDOR_GEM_META[col];
                  return (
                    <div
                      key={col}
                      style={{ borderColor: `${meta.borderHex}55` }}
                      className="flex flex-col items-center rounded-xl border bg-[#211d2f] p-2.5 text-center"
                    >
                      <GemIcon color={col} className="h-8 w-8" />
                      <span className="mt-1.5 text-[11px] font-bold text-[#fcf7ec]">
                        {meta.label.split(' ')[0]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Create Room + Join + Open Tables */}
          <div className="space-y-6 lg:col-span-5">
            {error && (
              <div className="rounded-xl border border-[#ef4444]/50 bg-[#4b161b] px-4 py-3 text-sm text-[#fde8e8]">
                {error}
              </div>
            )}

            <section className="rounded-2xl border border-[#d4af63]/20 bg-[#1a1726] p-6 shadow-xl">
              <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                Załóż stół Splendor
              </h2>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="sp-player-name"
                    className="mb-1 block text-xs font-semibold text-[#dcd3e0]"
                  >
                    Twoja nazwa kupca
                  </label>
                  <input
                    id="sp-player-name"
                    type="text"
                    maxLength={22}
                    value={playerName}
                    onChange={(e) => onPlayerNameChange(e.target.value)}
                    placeholder="np. Medyceusz"
                    className="w-full rounded-xl border border-[#d4af63]/25 bg-[#110f1a] px-3.5 py-2.5 text-sm font-medium text-[#fcf7ec] placeholder-[#797086] outline-none focus:border-[#d4a138]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="sp-max-players"
                      className="mb-1 block text-xs font-semibold text-[#dcd3e0]"
                    >
                      Liczba graczy
                    </label>
                    <select
                      id="sp-max-players"
                      value={settings.maxPlayers}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, maxPlayers: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#d4af63]/25 bg-[#110f1a] px-3 py-2.5 text-sm text-[#fcf7ec] outline-none focus:border-[#d4a138]"
                    >
                      <option value={2}>2 graczy (3 arystokr.)</option>
                      <option value={3}>3 graczy (4 arystokr.)</option>
                      <option value={4}>4 graczy (5 arystokr.)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="sp-target-pts"
                      className="mb-1 block text-xs font-semibold text-[#dcd3e0]"
                    >
                      Cel prestiżu
                    </label>
                    <select
                      id="sp-target-pts"
                      value={settings.targetPoints}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, targetPoints: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#d4af63]/25 bg-[#110f1a] px-3 py-2.5 text-sm text-[#fcf7ec] outline-none focus:border-[#d4a138]"
                    >
                      <option value={12}>12 pkt (szybka)</option>
                      <option value={15}>15 pkt (klasyczna)</option>
                      <option value={18}>18 pkt (długa)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sp-turn-time"
                    className="mb-1 block text-xs font-semibold text-[#dcd3e0]"
                  >
                    Czas na turę
                  </label>
                  <select
                    id="sp-turn-time"
                    value={settings.turnTimeSeconds}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, turnTimeSeconds: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-[#d4af63]/25 bg-[#110f1a] px-3 py-2.5 text-sm text-[#fcf7ec] outline-none focus:border-[#d4a138]"
                  >
                    <option value={0}>Bez limitu</option>
                    <option value={60}>60 sekund</option>
                    <option value={90}>90 sekund</option>
                    <option value={120}>120 sekund</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#d4af63]/16 bg-[#13111d] px-4 py-2.5 text-sm">
                  <span className="text-[#e2dae6]">Widoczny na liście otwartych stołów</span>
                  <input
                    type="checkbox"
                    checked={settings.isPublic}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, isPublic: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#d4a138]"
                  />
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onCreateRoom(settings)}
                  className="w-full rounded-xl bg-[#d4a138] py-3 text-sm font-bold text-[#1a1305] shadow-lg transition-colors hover:bg-[#e5b349] disabled:opacity-60"
                >
                  Utwórz pokój Splendor
                </button>
              </div>
            </section>

            {/* Join by Code & Public Rooms */}
            <section className="rounded-2xl border border-[#d4af63]/18 bg-[#1a1726] p-6">
              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="KOD POKOJU"
                  className="min-w-0 flex-1 rounded-xl border border-[#d4af63]/25 bg-[#110f1a] px-3.5 py-2.5 font-mono text-sm font-bold uppercase tracking-widest text-[#fcf7ec] placeholder-[#797086] outline-none focus:border-[#d4a138]"
                />
                <button
                  type="submit"
                  disabled={busy || joinCode.trim().length < 3}
                  className="rounded-xl bg-[#38bdf8] px-4 py-2.5 text-sm font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50"
                >
                  Dołącz
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-[#d4af63]/12 pt-4">
                <h3 className="text-sm font-bold text-[#fcf7ec]">
                  Otwarte stoły ({publicRooms.length})
                </h3>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#cec4d6] hover:bg-white/8"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Odśwież
                </button>
              </div>

              {publicRooms.length === 0 ? (
                <p className="py-5 text-center text-xs text-[#a196ad]">
                  Brak otwartych stołów. Załóż pierwszy lub uruchom szybką grę z botami!
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between rounded-xl border border-[#d4af63]/15 bg-[#13111d] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <span className="font-mono text-[#f0c775]">{r.code}</span>
                          <span className="truncate text-[#fcf7ec]">{r.hostName}</span>
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-[#bfb5c9] tabular-nums">
                          <Users className="h-3 w-3" />
                          <span>
                            {r.playerCount}/{r.maxPlayers} · {r.targetPoints} pkt
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="rounded-lg bg-[#d4a138] px-3 py-1.5 text-xs font-bold text-[#1a1305] hover:bg-[#e5b349]"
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
