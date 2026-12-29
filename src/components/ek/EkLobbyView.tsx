import React, { useState } from 'react';
import { ArrowLeft, BookOpen, RefreshCw, Sparkles, Users } from 'lucide-react';
import {
  DEFAULT_EK_SETTINGS,
  EK_ALL_CARD_TYPES,
  EK_CARD_META,
  EkRoomSummary,
  EkSettings,
} from '../../../shared/ekTypes';
import { EkCardArt } from './EkCardArt';
import { PWAInstallButton } from '../PWAInstallButton';

interface EkLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: EkRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: EkSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: EkSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: () => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

export const EkLobbyView: React.FC<EkLobbyViewProps> = ({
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
  const [settings, setSettings] = useState<EkSettings>({ ...DEFAULT_EK_SETTINGS });
  const [joinCode, setJoinCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinRoom(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#160f12] text-[#f7eee8]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-6 border-b border-[#e5a888]/12 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#d8c3bc] transition-colors hover:bg-white/8 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Wybór gry</span>
          </button>
          <span className="text-[#5e444a]">|</span>
          <span className="font-display text-xl font-bold text-[#fcf7ec] whitespace-nowrap shrink-0">
            Wybuchające Kotki
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5a888]/25 bg-[#24161a] px-3.5 py-2 text-xs font-semibold text-[#f9c97a] transition-colors hover:border-[#e85d2a]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Katalog kart i zasady</span>
          </button>
          <PWAInstallButton />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Hero + Quick Start + Card Gallery */}
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[#e5a888]/20 bg-[#221418] shadow-2xl">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#2b171b]">
                <img
                  src="/src/assets/images/ek_hero_kittens_1798462616871.jpg"
                  alt="Koty wokół karcianego stołu z bombą z włóczki i laserem w grze Wybuchające Kotki"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#221418] via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-xs font-semibold tracking-wide text-[#f9c97a]">
                    2–5 graczy · 56 kart · Kontra „Nie, nie, nie!” · Kociaki &amp; Rozbrojenie
                  </p>
                  <h1
                    className="mt-1 font-display text-3xl font-bold text-[#fcf7ec] sm:text-4xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Rosyjska ruletka w kocim wydaniu
                  </h1>
                </div>
              </div>

              <div className="p-6 pt-4">
                <p className="text-sm leading-relaxed text-[#dbc9c2]">
                  Dobieraj karty, podglądaj przyszłość, atakuj rywali, tasuj talię i zatrzymuj
                  zagranie kartą <strong>„Nie, nie, nie!”</strong>. Jeśli wyciągniesz{' '}
                  <strong>Wybuchającego Kotka</strong> bez karty <strong>Rozbrojenia</strong> —
                  odpadasz z wielkim hukiem!
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(4, { ...settings, maxPlayers: 4, isPublic: false })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#e85d2a] px-5 py-2.5 text-sm font-bold text-[#fff8f4] shadow-lg transition-colors hover:bg-[#f26b39] disabled:opacity-60"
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
                    className="rounded-xl border border-[#e5a888]/30 bg-[#2d1a20] px-4 py-2.5 text-sm font-semibold text-[#f7eee8] transition-colors hover:border-[#e85d2a]/70 disabled:opacity-60"
                  >
                    Szybka gra (3 os.)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onQuickBots(5, { ...settings, maxPlayers: 5, isPublic: false })
                    }
                    className="rounded-xl border border-[#e5a888]/30 bg-[#2d1a20] px-4 py-2.5 text-sm font-semibold text-[#f7eee8] transition-colors hover:border-[#e85d2a]/70 disabled:opacity-60"
                  >
                    Pełny stół (5 os.)
                  </button>
                </div>
              </div>
            </div>

            {/* Preview of all 13 cards with icons */}
            <section className="rounded-2xl border border-[#e5a888]/15 bg-[#1e1216] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#fcf7ec]">
                    Talia 13 rodzajów kart
                  </h2>
                  <p className="text-xs text-[#c7b3ad]">
                    Kliknij „Katalog kart i zasady”, aby obejrzeć pełny opis i kombinacje.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenRules}
                  className="text-xs font-semibold text-[#f08c4b] hover:underline"
                >
                  Pełna instrukcja →
                </button>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {EK_ALL_CARD_TYPES.map((type) => {
                  const meta = EK_CARD_META[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={onOpenRules}
                      style={{ backgroundColor: meta.bgHex, borderColor: `${meta.borderHex}55` }}
                      className="flex flex-col items-center rounded-xl border p-2 text-center transition-transform hover:-translate-y-0.5"
                    >
                      <EkCardArt type={type} className="h-10 w-10" />
                      <span className="mt-1 text-[11px] font-bold leading-tight text-[#fcf7ec]">
                        {meta.shortLabel}
                      </span>
                      <span style={{ color: meta.accentHex }} className="text-[10px] font-mono">
                        {meta.countInDeck}×
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Player Name + Create Room + Join + Public Rooms */}
          <div className="space-y-6 lg:col-span-5">
            {error && (
              <div className="rounded-xl border border-[#ef4444]/50 bg-[#4b161b] px-4 py-3 text-sm text-[#fde8e8]">
                {error}
              </div>
            )}

            <section className="rounded-2xl border border-[#e5a888]/18 bg-[#1f1317] p-6 shadow-xl">
              <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                Załóż stół ze znajomymi
              </h2>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="ek-player-name"
                    className="mb-1 block text-xs font-semibold text-[#dfd0c8]"
                  >
                    Twoja nazwa gracza
                  </label>
                  <input
                    id="ek-player-name"
                    type="text"
                    maxLength={22}
                    value={playerName}
                    onChange={(e) => onPlayerNameChange(e.target.value)}
                    placeholder="np. Mruczek"
                    className="w-full rounded-xl border border-[#e5a888]/25 bg-[#120b0d] px-3.5 py-2.5 text-sm font-medium text-[#fcf7ec] placeholder-[#7c6965] outline-none focus:border-[#e85d2a]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ek-max-players"
                      className="mb-1 block text-xs font-semibold text-[#dfd0c8]"
                    >
                      Maks. graczy
                    </label>
                    <select
                      id="ek-max-players"
                      value={settings.maxPlayers}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, maxPlayers: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#e5a888]/25 bg-[#120b0d] px-3 py-2.5 text-sm text-[#fcf7ec] outline-none focus:border-[#e85d2a]"
                    >
                      {[2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} graczy ({n - 1} {n - 1 === 1 ? 'kotek' : 'kotki'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ek-turn-time"
                      className="mb-1 block text-xs font-semibold text-[#dfd0c8]"
                    >
                      Czas na turę
                    </label>
                    <select
                      id="ek-turn-time"
                      value={settings.turnTimeSeconds}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, turnTimeSeconds: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-[#e5a888]/25 bg-[#120b0d] px-3 py-2.5 text-sm text-[#fcf7ec] outline-none focus:border-[#e85d2a]"
                    >
                      <option value={0}>Bez limitu</option>
                      <option value={45}>45 sekund</option>
                      <option value={60}>60 sekund</option>
                      <option value={90}>90 sekund</option>
                    </select>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e5a888]/15 bg-[#140c0e] px-4 py-2.5 text-sm">
                  <span className="text-[#e6d7d1]">Widoczny na liście otwartych stołów</span>
                  <input
                    type="checkbox"
                    checked={settings.isPublic}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, isPublic: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#e85d2a]"
                  />
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onCreateRoom(settings)}
                  className="w-full rounded-xl bg-[#e85d2a] py-3 text-sm font-bold text-[#fff8f4] shadow-lg transition-colors hover:bg-[#f26b39] disabled:opacity-60"
                >
                  Utwórz pokój Wybuchających Kotków
                </button>
              </div>
            </section>

            {/* Join by Code & Public Rooms */}
            <section className="rounded-2xl border border-[#e5a888]/18 bg-[#1f1317] p-6">
              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="KOD POKOJU"
                  className="min-w-0 flex-1 rounded-xl border border-[#e5a888]/25 bg-[#120b0d] px-3.5 py-2.5 font-mono text-sm font-bold uppercase tracking-widest text-[#fcf7ec] placeholder-[#7c6965] outline-none focus:border-[#e85d2a]"
                />
                <button
                  type="submit"
                  disabled={busy || joinCode.trim().length < 3}
                  className="rounded-xl bg-[#d9a436] px-4 py-2.5 text-sm font-bold text-[#1d1307] hover:bg-[#eab648] disabled:opacity-50"
                >
                  Dołącz
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-[#e5a888]/12 pt-4">
                <h3 className="text-sm font-bold text-[#fcf7ec]">
                  Otwarte stoły ({publicRooms.length})
                </h3>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#d6c2bc] hover:bg-white/8"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Odśwież
                </button>
              </div>

              {publicRooms.length === 0 ? (
                <p className="py-5 text-center text-xs text-[#a8928c]">
                  Brak otwartych stołów. Załóż pierwszy lub uruchom szybką grę z botami!
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between rounded-xl border border-[#e5a888]/15 bg-[#140c0f] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <span className="font-mono text-[#f9c97a]">{r.code}</span>
                          <span className="truncate text-[#f7eee8]">{r.hostName}</span>
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-[#bea7a0] tabular-nums">
                          <Users className="h-3 w-3" />
                          <span>
                            {r.playerCount}/{r.maxPlayers} graczy
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="rounded-lg bg-[#e85d2a] px-3 py-1.5 text-xs font-bold text-[#fff8f4] hover:bg-[#f26b39]"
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
