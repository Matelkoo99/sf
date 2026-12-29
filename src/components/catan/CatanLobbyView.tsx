import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Plus, RefreshCw, Users } from 'lucide-react';
import {
  CatanRoomSummary,
  CatanSettings,
  DEFAULT_CATAN_SETTINGS,
} from '../../../shared/catanTypes';
import { PWAInstallButton } from '../PWAInstallButton';

interface CatanLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: CatanRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: CatanSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: CatanSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: () => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

export const CatanLobbyView: React.FC<CatanLobbyViewProps> = ({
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
  const [settings, setSettings] = useState<CatanSettings>({ ...DEFAULT_CATAN_SETTINGS });

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinRoom(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#0f2233] text-[#f4efe4]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 border-b border-[#b6cbe0]/15 px-6 py-4">
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#b9cce0] transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Wybór gry
          </button>
          <span className="font-display text-xl font-bold tracking-tight text-[#fbf6ea] whitespace-nowrap shrink-0">
            Osadnicy z Catanu
          </span>
        </div>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#cedbe8] md:flex">
          <a href="#stworz-catan" className="transition-colors hover:text-white whitespace-nowrap shrink-0">
            Nowy stół
          </a>
          <a href="#pokoje-catan" className="transition-colors hover:text-white whitespace-nowrap shrink-0">
            Otwarte wyspy
          </a>
          <button
            type="button"
            onClick={onOpenRules}
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Zasady gry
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
              2–6 graczy · Porty 2:1 i 3:1 · Karty rozwoju · Złodziej
            </p>
            <h1
              className="mt-3 font-display text-4xl font-bold leading-[1.08] text-[#fcf7ec] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Zbuduj drogi, osady i miasta na wyspie Catan
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#c6d3df]">
              Pełne zasady klasycznej planszówki: rozstawianie wężowe, produkcja surowców z
              zasadą braku w banku, złodziej i odrzucanie przy 7, handel z graczami i portami,
              Najdłuższa Droga oraz Największa Armia.
            </p>

            <div className="mt-6 max-w-md">
              <label
                htmlFor="catan-name"
                className="mb-1.5 block text-xs font-semibold text-[#d9e5f0]"
              >
                Twoja nazwa osadnika
              </label>
              <input
                id="catan-name"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                placeholder="np. Tomek"
                className="w-full rounded-lg border border-[#8fb2d1]/35 bg-[#091724] px-4 py-2.5 text-sm font-medium text-[#fcf7ec] placeholder-[#7c92a6] outline-none focus:border-[#d4922a]"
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
                className="rounded-lg border border-[#b6cbe0]/30 bg-[#18334d] px-4 py-2.5 text-sm font-semibold text-[#f4efe4] transition-colors hover:border-[#d4922a]/70 disabled:opacity-60"
              >
                Stół 3 osoby
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="inline-flex items-center gap-1.5 px-2.5 py-2.5 text-sm font-medium text-[#cedbe8] underline-offset-4 hover:text-white hover:underline"
              >
                <BookOpen className="h-4 w-4" />
                Zasady
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="wood-frame h-full overflow-hidden rounded-2xl p-2.5">
              <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl">
                <img
                  src="/src/assets/images/catan_hero_island_1798418279230.jpg"
                  alt="Drewniana heksagonalna wyspa Catan z osadami, drogami i portami"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-5 pb-4 pt-12">
                  <span className="text-xs font-medium text-[#f5e7c6]">
                    Klasyczna wyspa 19 pól lub powiększona 30 pól dla 5–6 graczy
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="stworz-catan" className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="parchment-card rounded-2xl border border-[#8c6642]/45 p-6 lg:col-span-7">
            <div className="border-b border-[#d7c6a9] pb-3">
              <h2 className="font-display text-2xl font-bold text-[#241911]">
                Stwórz własną wyspę online
              </h2>
              <p className="mt-0.5 text-sm text-[#614e3d]">
                Ustaw liczbę graczy, punkty do zwycięstwa, układ mapy oraz zegar tury.
              </p>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#473628]">
                  <Users className="h-3.5 w-3.5" />
                  Liczba graczy
                </label>
                <div className="grid grid-cols-5 gap-1.5 rounded-lg bg-[#e6dac3] p-1">
                  {[2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, maxPlayers: n }))}
                      className={`rounded-md py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                        settings.maxPlayers === n
                          ? 'bg-[#193b5c] text-[#faf4e8]'
                          : 'text-[#4e3b2b] hover:bg-[#faf4e8]/60'
                      }`}
                    >
                      {n} os.
                    </button>
                  ))}
                </div>
                {settings.maxPlayers > 4 && (
                  <p className="mt-1 text-[11px] text-[#6d5946]">
                    Automatycznie włącza rozszerzoną wyspę (30 pól, 11 portów, 34 karty rozwoju).
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#473628]">
                  Punkty do zwycięstwa (PZ)
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#e6dac3] p-1">
                  {[8, 10, 12].map((vp) => (
                    <button
                      key={vp}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, targetVP: vp }))}
                      className={`rounded-md py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                        settings.targetVP === vp
                          ? 'bg-[#193b5c] text-[#faf4e8]'
                          : 'text-[#4e3b2b] hover:bg-[#faf4e8]/60'
                      }`}
                    >
                      {vp} PZ
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#473628]">
                  Układ wyspy
                </label>
                <select
                  value={settings.mapLayout}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      mapLayout: e.target.value as CatanSettings['mapLayout'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 text-sm font-medium text-[#241911] outline-none focus:border-[#193b5c]"
                >
                  <option value="balanced">Zbalansowany (klasyczny rozkład)</option>
                  <option value="random">Losowy (6 i 8 nigdy obok siebie)</option>
                </select>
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
                  className="w-full rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 text-sm font-medium text-[#241911] outline-none focus:border-[#193b5c]"
                >
                  <option value={0}>Bez limitu</option>
                  <option value={60}>60 sekund</option>
                  <option value={90}>90 sekund</option>
                  <option value={120}>120 sekund</option>
                </select>
              </div>
            </div>

            <div className="mt-5 grid gap-2.5 border-t border-[#ded0b8] pt-4 text-sm text-[#35261a] sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={settings.friendlyRobber}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, friendlyRobber: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#193b5c]"
                />
                <span>Przyjazny złodziej (chroni graczy z 2 PZ)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={settings.isPublic}
                  onChange={(e) => setSettings((s) => ({ ...s, isPublic: e.target.checked }))}
                  className="h-4 w-4 rounded accent-[#193b5c]"
                />
                <span>Pokój widoczny na liście otwartych wysp</span>
              </label>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-xs text-[#695645]">
                Otrzymasz 5-znakowy kod i link do wysłania znajomym.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onCreateRoom(settings)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#193b5c] px-5 py-2.5 text-sm font-semibold text-[#fcf8ef] transition-colors hover:bg-[#132d47] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Stwórz pokój
              </button>
            </div>
          </div>

          <div id="pokoje-catan" className="flex flex-col gap-6 lg:col-span-5">
            <form
              onSubmit={handleJoinSubmit}
              className="rounded-2xl border border-[#8fb2d1]/20 bg-[#142a40] p-6"
            >
              <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                Dołącz kodem pokoju
              </h2>
              <p className="mt-1 text-xs text-[#b9c8d6]">
                Wpisz kod stołu Catan od znajomego.
              </p>
              <div className="mt-4 flex gap-2.5">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="NP. C7F2K"
                  className="min-w-0 flex-1 rounded-lg border border-[#8fb2d1]/35 bg-[#091724] px-3.5 py-2.5 font-mono text-sm font-semibold uppercase tracking-widest text-[#fcf7ec] placeholder-[#718699] outline-none focus:border-[#d4922a]"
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

            <div className="flex-1 rounded-2xl border border-[#8fb2d1]/20 bg-[#142a40] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                  Otwarte wyspy
                </h2>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#c5d4e2] hover:bg-white/10 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Odśwież
                </button>
              </div>

              <div className="farm-scroll mt-4 max-h-[260px] space-y-2 overflow-y-auto pr-1">
                {publicRooms.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#8fb2d1]/25 px-4 py-6 text-center text-sm text-[#b2c2d1]">
                    Brak otwartych stołów Catan. Załóż pierwszy obok lub uruchom szybką grę.
                  </p>
                ) : (
                  publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#8fb2d1]/15 bg-[#193550] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
                          <span className="font-mono text-[#e9ba62]">{r.code}</span>
                          <span className="text-[#8099b0]">·</span>
                          <span className="truncate">{r.hostName}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#b8c8d8] tabular-nums">
                          {r.playerCount}/{r.maxPlayers} graczy · {r.targetVP} PZ ·{' '}
                          {r.mapLayout === 'balanced' ? 'Zbalansowana' : 'Losowa'}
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
