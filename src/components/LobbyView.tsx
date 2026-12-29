import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Clock, Plus, RefreshCw, Trophy, Users, ArrowRight } from 'lucide-react';
import {
  DEFAULT_ROOM_SETTINGS,
  LeaderboardEntry,
  RoomSettings,
  RoomSummary,
} from '../../shared/gameTypes';
import { AnimalToken } from './AnimalToken';
import { PWAInstallButton } from './PWAInstallButton';

interface LobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: RoomSummary[];
  leaderboard: LeaderboardEntry[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: RoomSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: RoomSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: () => void;
  onBackToHub?: () => void;
  error: string | null;
  busy: boolean;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  playerName,
  onPlayerNameChange,
  publicRooms,
  leaderboard,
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
  const [settings, setSettings] = useState<RoomSettings>({
    ...DEFAULT_ROOM_SETTINGS,
    maxPlayers: 6,
  });

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinRoom(cleaned);
  };

  return (
    <div className="felt-surface min-h-screen text-[#f5efe2]">
      {/* Clean 3-zone top bar */}
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 border-b border-[#e5d5b5]/15 px-6 py-4">
        <div className="flex items-center gap-4 shrink-0">
          {onBackToHub && (
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#d2c6b0] transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              Wybór gry
            </button>
          )}
          <span className="font-display text-xl font-bold tracking-tight text-[#fbf6ea] whitespace-nowrap shrink-0">
            Superfarmer
          </span>
        </div>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#e0d4bc]/85 md:flex">
          <a href="#stworz" className="transition-colors hover:text-white whitespace-nowrap shrink-0">
            Nowy stół
          </a>
          <a href="#pokoje" className="transition-colors hover:text-white whitespace-nowrap shrink-0">
            Otwarte pokoje
          </a>
          <button
            type="button"
            onClick={onOpenRules}
            className="flex items-center gap-1.5 transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Zasady gry
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => void onQuickBots(4, settings)}
            disabled={busy}
            className="rounded-lg bg-[#d4922a] px-4 py-2 text-sm font-semibold text-[#1e1307] transition-colors hover:bg-[#e5a238] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            Szybka gra
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Hero Split */}
        <section className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-5">
            <p className="text-xs font-medium tracking-wide text-[#e8b861]">
              Wersja rozszerzona · 2–8 graczy · kostki K12 w 3D
            </p>
            <h1
              className="mt-3 font-display text-4xl font-bold leading-[1.08] text-[#fcf7ec] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Rozbuduj swoje stado i zostań Superfarmerem
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#d9ceb9]">
              Dokładne odwzorowanie kultowej gry prof. Karola Borsuka z dwiema
              dwunastościennymi kostkami 3D, obsługą do 8 osób online, dodatkiem
              Borsuk, trybem Rancho oraz limitem minut na partię.
            </p>

            {/* Player Name Input */}
            <div className="mt-6 max-w-md">
              <label
                htmlFor="farmer-name"
                className="mb-1.5 block text-xs font-semibold text-[#e6d9bf]"
              >
                Twoja nazwa przy stole
              </label>
              <input
                id="farmer-name"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                placeholder="np. Janek"
                className="w-full rounded-lg border border-[#b99b6c]/40 bg-[#0d2218]/80 px-4 py-2.5 text-sm font-medium text-[#fcf7ec] placeholder-[#9b917d] outline-none transition-colors focus:border-[#d4922a]"
              />
            </div>

            {error && (
              <div className="mt-3 max-w-md rounded-lg border border-[#dc6a58]/50 bg-[#5e1f17]/80 px-3.5 py-2.5 text-sm text-[#fde8e3]">
                {error}
              </div>
            )}

            {/* Quick Start Actions */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void onQuickBots(4, settings)}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-[#d4922a] px-5 py-2.5 text-sm font-semibold text-[#1d1307] transition-colors hover:bg-[#e5a238] disabled:opacity-60"
              >
                <span>Graj z botami (4 os.)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void onQuickBots(6, { ...settings, maxPlayers: 6 })}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg border border-[#e3d2b0]/35 bg-[#194230]/80 px-4 py-2.5 text-sm font-semibold text-[#f5efe2] transition-colors hover:border-[#d4922a]/70 hover:bg-[#1f503a] disabled:opacity-60"
              >
                <span>Stół 6 osób</span>
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="inline-flex items-center gap-1.5 px-2.5 py-2.5 text-sm font-medium text-[#e0d4bc] underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                <BookOpen className="h-4 w-4" />
                <span>Zasady</span>
              </button>
            </div>
          </div>

          {/* Hero Artwork */}
          <div className="lg:col-span-7">
            <div className="wood-frame h-full overflow-hidden rounded-2xl p-2.5">
              <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl">
                <img
                  src="/src/assets/images/lobby_hero_farm_1798415090967.jpg"
                  alt="Drewniana plansza gry Superfarmer z figurkami zwierząt i dwunastościennymi kostkami"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 pb-4 pt-12">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <AnimalToken kind="rabbit" size={32} />
                      <AnimalToken kind="sheep" size={32} />
                      <AnimalToken kind="pig" size={32} />
                      <AnimalToken kind="cow" size={32} />
                      <AnimalToken kind="horse" size={32} />
                    </div>
                    <span className="text-xs font-medium text-[#f5e7c6]">
                      Zbierz wszystkie 5 gatunków, zanim zrobią to inni
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Create Room + Join & Open Rooms */}
        <section id="stworz" className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Create Room Form */}
          <div className="parchment-card rounded-2xl border border-[#8c6642]/45 p-6 lg:col-span-7">
            <div className="border-b border-[#d7c6a9] pb-3">
              <h2 className="font-display text-2xl font-bold text-[#241911]">
                Stwórz własny stół online
              </h2>
              <p className="mt-0.5 text-sm text-[#614e3d]">
                Skonfiguruj liczbę graczy, tryb rozszerzony, dodatki oraz limity czasu.
              </p>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {/* Max players */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#473628]">
                  <Users className="h-3.5 w-3.5" />
                  Liczba miejsc przy stole
                </label>
                <div className="grid grid-cols-5 gap-1.5 rounded-lg bg-[#e6dac3] p-1">
                  {[2, 4, 5, 6, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, maxPlayers: n }))}
                      className={`rounded-md py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                        settings.maxPlayers === n
                          ? 'bg-[#1d4d35] text-[#faf4e8] shadow-xs'
                          : 'text-[#4e3b2b] hover:bg-[#faf4e8]/60'
                      }`}
                    >
                      {n} os.
                    </button>
                  ))}
                </div>
              </div>

              {/* Game Mode */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#473628]">
                  Tryb rozgrywki
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#e6dac3] p-1">
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, mode: 'classic_extended' }))}
                    className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      settings.mode === 'classic_extended'
                        ? 'bg-[#1d4d35] text-[#faf4e8] shadow-xs'
                        : 'text-[#4e3b2b] hover:bg-[#faf4e8]/60'
                    }`}
                  >
                    Klasyk rozszerzony
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, mode: 'rancho' }))}
                    className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      settings.mode === 'rancho'
                        ? 'bg-[#1d4d35] text-[#faf4e8] shadow-xs'
                        : 'text-[#4e3b2b] hover:bg-[#faf4e8]/60'
                    }`}
                  >
                    Rancho (K6)
                  </button>
                </div>
              </div>

              {/* Game duration (minutes) */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#473628]">
                  <Clock className="h-3.5 w-3.5" />
                  Limit czasu gry (minuty)
                </label>
                <select
                  value={settings.gameDurationMinutes}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, gameDurationMinutes: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 text-sm font-medium text-[#241911] outline-none focus:border-[#1d4d35]"
                >
                  <option value={0}>Bez limitu czasu</option>
                  <option value={5}>5 minut (ekspresowa)</option>
                  <option value={10}>10 minut</option>
                  <option value={15}>15 minut</option>
                  <option value={20}>20 minut</option>
                  <option value={30}>30 minut</option>
                  <option value={45}>45 minut</option>
                </select>
              </div>

              {/* Turn timer */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#473628]">
                  Limit czasu na turę
                </label>
                <select
                  value={settings.turnTimeSeconds}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, turnTimeSeconds: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 text-sm font-medium text-[#241911] outline-none focus:border-[#1d4d35]"
                >
                  <option value={0}>Bez limitu</option>
                  <option value={30}>30 sekund</option>
                  <option value={60}>60 sekund</option>
                  <option value={90}>90 sekund</option>
                  <option value={120}>120 sekund</option>
                </select>
              </div>

              {/* Bank scaling */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#473628]">
                  Wielkość stada głównego (bank)
                </label>
                <select
                  value={settings.bankScaling}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      bankScaling: e.target.value as RoomSettings['bankScaling'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 text-sm font-medium text-[#241911] outline-none focus:border-[#1d4d35]"
                >
                  <option value="scaled">Skalowany do liczby graczy (+50% / +100%)</option>
                  <option value="fixed_128">Klasyczne 128 żetonów (ostrzejsza gra)</option>
                </select>
              </div>

              {/* Fox rule */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#473628]">
                  Zasada ataku lisa
                </label>
                <select
                  value={settings.foxRule}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      foxRule: e.target.value as RoomSettings['foxRule'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 text-sm font-medium text-[#241911] outline-none focus:border-[#1d4d35]"
                >
                  <option value="keep_one">Zostaje 1 królik (oficjalna)</option>
                  <option value="lose_all">Utrata wszystkich królików (trudna)</option>
                </select>
              </div>
            </div>

            {/* Checkboxes */}
            <div className="mt-5 grid gap-x-6 gap-y-2.5 border-t border-[#ded0b8] pt-4 text-sm text-[#35261a] sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={settings.allowPlayerTrades}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, allowPlayerTrades: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#1d4d35]"
                />
                <span>Wymiana między graczami (oficjalna)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={settings.useBadger}
                  onChange={(e) => setSettings((s) => ({ ...s, useBadger: e.target.checked }))}
                  className="h-4 w-4 rounded accent-[#1d4d35]"
                />
                <span>Dodatek „Borsuk”</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={settings.finishFullRoundOnTimeout}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, finishFullRoundOnTimeout: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#1d4d35]"
                />
                <span>Dokończ rundę po końcu minut</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={settings.lastChanceRound}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, lastChanceRound: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#1d4d35]"
                />
                <span>Runda ostatniej szansy po wygranej</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium sm:col-span-2">
                <input
                  type="checkbox"
                  checked={settings.isPublic}
                  onChange={(e) => setSettings((s) => ({ ...s, isPublic: e.target.checked }))}
                  className="h-4 w-4 rounded accent-[#1d4d35]"
                />
                <span>Pokój widoczny na liście otwartych stołów</span>
              </label>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-xs text-[#695645]">
                Po utworzeniu pokoju dostaniesz kod zaproszenia dla znajomych.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onCreateRoom(settings)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1d4d35] px-5 py-2.5 text-sm font-semibold text-[#fcf8ef] transition-colors hover:bg-[#153b28] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Stwórz pokój</span>
              </button>
            </div>
          </div>

          {/* Join by Code & Public Rooms */}
          <div id="pokoje" className="flex flex-col gap-6 lg:col-span-5">
            {/* Join by Code */}
            <form
              onSubmit={handleJoinSubmit}
              className="rounded-2xl border border-[#e3d2b0]/20 bg-[#10291e]/85 p-6"
            >
              <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                Dołącz kodem pokoju
              </h2>
              <p className="mt-1 text-xs text-[#cbbda4]">
                Wpisz 5-znakowy kod od znajomego, aby usiąść przy jego stole.
              </p>
              <div className="mt-4 flex gap-2.5">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="NP. K7F4P"
                  className="min-w-0 flex-1 rounded-lg border border-[#b99b6c]/40 bg-[#0a1c14] px-3.5 py-2.5 font-mono text-sm font-semibold tracking-widest text-[#fcf7ec] uppercase placeholder-[#7f7a6d] outline-none focus:border-[#d4922a]"
                />
                <button
                  type="submit"
                  disabled={busy || joinCode.trim().length < 3}
                  className="rounded-lg bg-[#d4922a] px-4 py-2.5 text-sm font-semibold text-[#1d1307] transition-colors hover:bg-[#e5a238] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  Dołącz
                </button>
              </div>
            </form>

            {/* Open Public Rooms */}
            <div className="flex-1 rounded-2xl border border-[#e3d2b0]/20 bg-[#10291e]/85 p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                  Otwarte stoły
                </h2>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#d9cbb0] transition-colors hover:bg-[#1a402f] hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Odśwież
                </button>
              </div>

              <div className="farm-scroll mt-4 max-h-[260px] space-y-2 overflow-y-auto pr-1">
                {publicRooms.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#d9c8a5]/25 px-4 py-6 text-center text-sm text-[#c4b69b]">
                    Brak otwartych pokoi. Stwórz pierwszy stół obok lub uruchom szybką grę z botami.
                  </p>
                ) : (
                  publicRooms.map((room) => {
                    const canJoin =
                      room.status === 'lobby' && room.playerCount < room.maxPlayers;
                    return (
                      <div
                        key={room.code}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#e2d1ae]/15 bg-[#153628]/80 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
                            <span className="font-mono tracking-wider text-[#e9ba62]">
                              {room.code}
                            </span>
                            <span className="text-[#a9b3a7]">·</span>
                            <span className="truncate">{room.hostName}</span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#c7baa2] tabular-nums">
                            {room.playerCount}/{room.maxPlayers} graczy ·{' '}
                            {room.mode === 'rancho' ? 'Rancho' : 'Klasyk'}
                            {room.useBadger ? ' · Borsuk' : ''}
                            {room.gameDurationMinutes > 0
                              ? ` · ${room.gameDurationMinutes} min`
                              : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canJoin}
                          onClick={() => onJoinRoom(room.code)}
                          className="rounded-lg bg-[#d4922a] px-3 py-1.5 text-xs font-semibold text-[#1d1307] transition-colors hover:bg-[#e5a238] disabled:bg-[#3a4f44] disabled:text-[#a6b5ab] whitespace-nowrap shrink-0"
                        >
                          {room.status === 'lobby'
                            ? room.playerCount < room.maxPlayers
                              ? 'Wejdź'
                              : 'Obserwuj'
                            : 'Obserwuj'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Global Leaderboard */}
        {leaderboard.length > 0 && (
          <section className="mt-8 rounded-2xl border border-[#e3d2b0]/20 bg-[#10291e]/85 p-6">
            <div className="mb-4 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#e8b861]" />
              <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                Ranking najlepszych hodowców
              </h2>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {leaderboard.slice(0, 6).map((entry, idx) => (
                <div
                  key={`${entry.name}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-[#e3d2b0]/12 bg-[#143527]/75 px-4 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="w-5 font-bold tabular-nums text-[#e8b861]">
                      {idx + 1}.
                    </span>
                    <span className="truncate font-semibold text-[#fcf7ec]">
                      {entry.name}
                    </span>
                  </div>
                  <div className="text-xs font-medium tabular-nums text-[#c9bda4] shrink-0">
                    {entry.wins} zw. · {entry.games} gier · {entry.bestValue} kr.
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
