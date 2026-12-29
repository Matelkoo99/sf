import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Plus, RefreshCw, Users } from 'lucide-react';
import {
  DEFAULT_TTR_SETTINGS,
  TtrRoomSummary,
  TtrSettings,
} from '../../../shared/ttrTypes';
import { PWAInstallButton } from '../PWAInstallButton';

interface TtrLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: TtrRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: TtrSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: TtrSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: () => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

export const TtrLobbyView: React.FC<TtrLobbyViewProps> = ({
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
  const [joinCode, setJoinCode] = useState('');
  const [settings, setSettings] = useState<TtrSettings>({ ...DEFAULT_TTR_SETTINGS });

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinRoom(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#1f1217] text-[#f4efe4]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 border-b border-[#e5cbb3]/15 px-6 py-4">
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#d9c0c6] transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Wybór gry
          </button>
          <span className="font-display text-xl font-bold tracking-tight text-[#fbf6ea] whitespace-nowrap shrink-0">
            Wsiąść do Pociągu: Europa
          </span>
        </div>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#e0ccd1] md:flex">
          <a href="#stworz-ttr" className="transition-colors hover:text-white whitespace-nowrap shrink-0">
            Nowa trasa
          </a>
          <a href="#pokoje-ttr" className="transition-colors hover:text-white whitespace-nowrap shrink-0">
            Otwarte stoły
          </a>
          <button
            type="button"
            onClick={onOpenRules}
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Instrukcja
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            disabled={busy}
            onClick={() => void onQuickBots(4, settings)}
            className="rounded-lg bg-[#d4922a] px-4 py-2 text-sm font-semibold text-[#1e1307] transition-colors hover:bg-[#e5a238] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            Szybka gra
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        <section className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-5">
            <p className="text-xs font-medium tracking-wide text-[#f0c775]">
              2–5 graczy · 47 miast · Tunele · Promy · Dworce kolejowe
            </p>
            <h1
              className="mt-3 font-display text-4xl font-bold leading-[1.08] text-[#fcf7ec] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Połącz europejskie metropolie siecią linii kolejowych
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#d9c8cd]">
              Pełna adaptacja klasycznej planszówki: długie i zwykłe bilety tras, tunele z
              dobieraniem 3 kart, promy wymagające lokomotyw, budowa dworców, zasada 3 lokomotyw na
              stole oraz premia Europejski Ekspres.
            </p>

            <div className="mt-6 max-w-md">
              <label
                htmlFor="ttr-name"
                className="mb-1.5 block text-xs font-semibold text-[#ead9dd]"
              >
                Twoja nazwa kolejarza
              </label>
              <input
                id="ttr-name"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                placeholder="np. Kasia"
                className="w-full rounded-lg border border-[#d6b29a]/35 bg-[#120a0d] px-4 py-2.5 text-sm font-medium text-[#fcf7ec] placeholder-[#947d83] outline-none focus:border-[#d4922a]"
              />
            </div>

            {error && (
              <div className="mt-3 max-w-md rounded-lg border border-[#dc6a58]/50 bg-[#5e1f17]/80 px-3.5 py-2.5 text-sm text-[#fde8e3]">
                {error}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onQuickBots(4, { ...settings, maxPlayers: 4 })}
                className="inline-flex items-center gap-2 rounded-lg bg-[#d4922a] px-5 py-2.5 text-sm font-semibold text-[#1d1307] transition-colors hover:bg-[#e5a238] disabled:opacity-60"
              >
                <span>Graj z botami (4 os.)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onQuickBots(3, { ...settings, maxPlayers: 3 })}
                className="rounded-lg border border-[#e5cbb3]/30 bg-[#321b24] px-4 py-2.5 text-sm font-semibold text-[#f4efe4] transition-colors hover:border-[#d4922a]/70 disabled:opacity-60"
              >
                Stół 3 osoby
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="inline-flex items-center gap-1.5 px-2.5 py-2.5 text-sm font-medium text-[#e0ccd1] underline-offset-4 hover:text-white hover:underline"
              >
                <BookOpen className="h-4 w-4" />
                Instrukcja
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="wood-frame h-full overflow-hidden rounded-2xl p-2.5">
              <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl">
                <img
                  src="/src/assets/images/ttr_europe_hero_map_1798461036339.jpg"
                  alt="Zabytkowa mapa kolejowa Europy z miniaturowymi wagonikami i biletami tras"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-5 pb-4 pt-12">
                  <span className="text-xs font-medium text-[#f5e7c6]">
                    45 wagoników, 3 dworce i 46 oficjalnych biletów tras od Lizbony po Moskwę
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="stworz-ttr" className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="parchment-card rounded-2xl border border-[#8c6642]/45 p-6 lg:col-span-7">
            <div className="border-b border-[#d7c6a9] pb-3">
              <h2 className="font-display text-2xl font-bold text-[#241911]">
                Stwórz nowy pokój online
              </h2>
              <p className="mt-0.5 text-sm text-[#614e3d]">
                Ustaw liczbę graczy (2–5), limit czasu tury oraz widoczność stołu.
              </p>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#473628]">
                  <Users className="h-3.5 w-3.5" />
                  Liczba graczy
                </label>
                <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-[#e6dac3] p-1">
                  {[2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, maxPlayers: n }))}
                      className={`rounded-md py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                        settings.maxPlayers === n
                          ? 'bg-[#611f2c] text-[#faf4e8]'
                          : 'text-[#4e3b2b] hover:bg-[#faf4e8]/60'
                      }`}
                    >
                      {n} os.
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-[#6d5946]">
                  {settings.maxPlayers <= 3
                    ? 'Dla 2–3 graczy w trasach podwójnych dostępny jest tylko 1 tor.'
                    : 'Dla 4–5 graczy oba równoległe tory są aktywne dla różnych graczy.'}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#473628]">
                  Limit czasu na turę
                </label>
                <select
                  value={settings.turnTimeSeconds}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, turnTimeSeconds: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 text-sm font-medium text-[#241911] outline-none focus:border-[#611f2c]"
                >
                  <option value={0}>Bez limitu</option>
                  <option value={60}>60 sekund</option>
                  <option value={90}>90 sekund</option>
                  <option value={120}>120 sekund</option>
                </select>
              </div>
            </div>

            <div className="mt-5 border-t border-[#ded0b8] pt-4 text-sm text-[#35261a]">
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={settings.isPublic}
                  onChange={(e) => setSettings((s) => ({ ...s, isPublic: e.target.checked }))}
                  className="h-4 w-4 rounded accent-[#611f2c]"
                />
                <span>Pokój widoczny na liście otwartych stołów</span>
              </label>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-xs text-[#695645]">
                Otrzymasz 5-znakowy kod i bezpośredni link zaproszenia.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onCreateRoom(settings)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#611f2c] px-5 py-2.5 text-sm font-semibold text-[#fcf8ef] transition-colors hover:bg-[#4c1621] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Stwórz pokój
              </button>
            </div>
          </div>

          <div id="pokoje-ttr" className="flex flex-col gap-6 lg:col-span-5">
            <form
              onSubmit={handleJoinSubmit}
              className="rounded-2xl border border-[#e5cbb3]/20 bg-[#2b1820] p-6"
            >
              <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                Dołącz kodem pokoju
              </h2>
              <p className="mt-1 text-xs text-[#cfb9be]">
                Wpisz 5-znakowy kod stołu od znajomego (np. E7F2K).
              </p>
              <div className="mt-4 flex gap-2.5">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="NP. E7F2K"
                  className="min-w-0 flex-1 rounded-lg border border-[#e5cbb3]/30 bg-[#120a0d] px-3.5 py-2.5 font-mono text-sm font-semibold uppercase tracking-widest text-[#fcf7ec] placeholder-[#826c72] outline-none focus:border-[#d4922a]"
                />
                <button
                  type="submit"
                  disabled={busy || joinCode.trim().length < 3}
                  className="rounded-lg bg-[#d4922a] px-4 py-2.5 text-sm font-semibold text-[#1d1307] hover:bg-[#e5a238] disabled:opacity-50"
                >
                  Dołącz
                </button>
              </div>
            </form>

            <div className="flex-1 rounded-2xl border border-[#e5cbb3]/20 bg-[#2b1820] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                  Otwarte stoły Europy
                </h2>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#e0ccd1] hover:bg-white/10 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Odśwież
                </button>
              </div>

              <div className="farm-scroll mt-4 max-h-[260px] space-y-2 overflow-y-auto pr-1">
                {publicRooms.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#e5cbb3]/25 px-4 py-6 text-center text-sm text-[#c7b3b8]">
                    Brak otwartych stołów. Załóż pierwszy obok lub uruchom szybką grę z botami.
                  </p>
                ) : (
                  publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#e5cbb3]/15 bg-[#361e27] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
                          <span className="font-mono text-[#e9ba62]">{r.code}</span>
                          <span className="text-[#997e85]">·</span>
                          <span className="truncate">{r.hostName}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#cfb9be] tabular-nums">
                          {r.playerCount}/{r.maxPlayers} graczy · Europa
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="rounded-lg bg-[#d4922a] px-3 py-1.5 text-xs font-semibold text-[#1d1307] hover:bg-[#e5a238] whitespace-nowrap shrink-0"
                      >
                        {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
