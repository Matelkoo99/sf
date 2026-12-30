import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Lightbulb, Play, RefreshCw, Users } from 'lucide-react';
import {
  DEFAULT_POKER_SETTINGS,
  POKER_THEME_META,
  PokerRoomSummary,
  PokerSettings,
  PokerTableTheme,
  formatChipsShort,
} from '../../../shared/pokerTypes';
import { POKER_ASSETS } from './pokerAssets';

interface PokerLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: PokerRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: PokerSettings) => Promise<void>;
  onQuickBots: (playerCount: number, settings: PokerSettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: (mode?: 'simple' | 'full') => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

const THEMES: PokerTableTheme[] = ['emerald', 'crimson', 'navy'];

export const PokerLobbyView: React.FC<PokerLobbyViewProps> = ({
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
  const [settings, setSettings] = useState<PokerSettings>(DEFAULT_POKER_SETTINGS);
  const [joinCode, setJoinCode] = useState('');

  return (
    <div className="min-h-screen bg-[#0c1411] text-[#f5efe2]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-8 border-b border-amber-300/15 px-6 py-4">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#e5e0d5] transition-colors hover:text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          Wszystkie gry
        </button>

        <nav className="flex items-center gap-4 text-sm">
          <button
            type="button"
            onClick={() => onOpenRules('full')}
            className="inline-flex items-center gap-1.5 text-amber-200 transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-4 w-4" />
            Instrukcja
          </button>
          <button
            type="button"
            onClick={() => onOpenRules('simple')}
            className="inline-flex items-center gap-1.5 text-amber-300 transition-colors hover:text-amber-100 whitespace-nowrap shrink-0"
          >
            <Lightbulb className="h-4 w-4" />
            Dla debili
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Hero Casino Banner */}
        <section className="relative mb-8 overflow-hidden rounded-2xl border border-amber-400/25 shadow-2xl">
          <img
            src={POKER_ASSETS.hero}
            alt="Luksusowy stół do Pokera VIP w kasynie na żywo"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover sm:h-72"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09110e]/95 via-[#09110e]/75 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-8 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-amber-300">
                No-Limit Texas Hold&apos;em · 2–8 graczy · Krupier na żywo · Pule boczne
              </p>
              <h1
                className="mt-2 font-display text-4xl font-bold text-[#fcf7ec] sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Poker VIP Casino
              </h1>
              <p className="mt-2 text-sm text-[#d4ddd7] sm:text-[15px]">
                Usiądź przy owalnym stole z krupierem Liamem. Realistyczne animacje kart 3D,
                latające żetony, odkrywanie kart na showdown i inteligentni rywale.
              </p>
            </div>

            <div className="mt-4 w-full max-w-xs lg:mt-0">
              <label
                htmlFor="poker-player-name"
                className="mb-1 block text-xs font-semibold text-amber-200"
              >
                Twoja nazwa przy stole
              </label>
              <input
                id="poker-player-name"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                placeholder="np. Janek"
                className="w-full rounded-lg border border-amber-300/35 bg-black/65 px-3.5 py-2.5 text-sm font-medium text-white outline-none backdrop-blur-sm focus:border-amber-300"
              />
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-6 rounded-xl border border-red-400/40 bg-red-950/70 px-4 py-3 text-sm text-red-100">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Table Settings */}
          <section className="rounded-2xl border border-white/12 bg-[#111e1a] p-6 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-white">Konfiguracja stołu</h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#cbd5d0]">
                  Liczba miejsc przy stole
                </label>
                <div className="flex gap-1.5">
                  {[2, 4, 6, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, maxPlayers: n }))}
                      className={`flex-1 rounded-lg border py-2 text-sm font-bold tabular-nums transition-colors ${
                        settings.maxPlayers === n
                          ? 'border-amber-400 bg-amber-400 text-[#1a1302]'
                          : 'border-white/15 bg-black/30 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#cbd5d0]">
                  Stack startowy (żetony)
                </label>
                <div className="flex gap-1.5">
                  {[1000, 2000, 5000, 10000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, startingStack: amt }))}
                      className={`flex-1 rounded-lg border py-2 text-xs font-bold tabular-nums transition-colors ${
                        settings.startingStack === amt
                          ? 'border-emerald-400 bg-emerald-500 text-[#052e16]'
                          : 'border-white/15 bg-black/30 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {amt >= 1000 ? `${amt / 1000}K` : amt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#cbd5d0]">
                  Blindy (Small / Big Blind)
                </label>
                <div className="flex gap-1.5">
                  {[10, 25, 50, 100].map((sb) => (
                    <button
                      key={sb}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, smallBlind: sb }))}
                      className={`flex-1 rounded-lg border py-2 text-xs font-bold tabular-nums transition-colors ${
                        settings.smallBlind === sb
                          ? 'border-amber-400 bg-amber-400/90 text-[#1a1302]'
                          : 'border-white/15 bg-black/30 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {sb}/{sb * 2}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#cbd5d0]">
                  Limit czasu na decyzję
                </label>
                <select
                  value={settings.turnTimerSeconds}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, turnTimerSeconds: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#09120f] px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                >
                  <option value={0}>Bez limitu</option>
                  <option value={20}>20 sekund</option>
                  <option value={30}>30 sekund</option>
                  <option value={45}>45 sekund</option>
                  <option value={60}>60 sekund</option>
                </select>
              </div>
            </div>

            {/* Felt theme selector */}
            <div className="mt-5">
              <div className="mb-2 text-xs font-semibold text-[#cbd5d0]">Styl sukna stołu</div>
              <div className="grid grid-cols-3 gap-2.5">
                {THEMES.map((th) => {
                  const meta = POKER_THEME_META[th];
                  const active = settings.tableTheme === th;
                  return (
                    <button
                      key={th}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, tableTheme: th }))}
                      className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 text-left text-xs font-bold transition-all ${
                        active
                          ? 'border-amber-400 bg-black/45 text-white'
                          : 'border-white/12 bg-black/25 text-white/75 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-white/40 shadow-inner"
                        style={{
                          backgroundColor:
                            th === 'emerald' ? '#0c6b48' : th === 'crimson' ? '#8b1e24' : '#1e3a8a',
                        }}
                      />
                      <span className="truncate">{meta.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm text-[#d4ddd7]">
              <input
                type="checkbox"
                checked={settings.isPublic}
                onChange={(e) => setSettings((s) => ({ ...s, isPublic: e.target.checked }))}
                className="h-4 w-4 accent-amber-400"
              />
              <span>Pokój publiczny (widoczny na liście stołów)</span>
            </label>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onCreateRoom(settings)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-[#1a1302] transition-colors hover:bg-amber-300 disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                Utwórz stół
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onQuickBots(Math.max(4, settings.maxPlayers), settings)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-5 py-3 text-sm font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:opacity-60"
              >
                Szybka gra z botami ({Math.max(4, settings.maxPlayers)} os.)
              </button>
            </div>
          </section>

          {/* Join & Open Tables */}
          <section className="flex flex-col gap-4 rounded-2xl border border-white/12 bg-[#111e1a] p-6 lg:col-span-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Dołącz przez kod</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = joinCode.trim().toUpperCase();
                  if (clean.length >= 3) onJoinRoom(clean);
                }}
                className="mt-2.5 flex gap-2"
              >
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="np. P7K2M"
                  className="flex-1 rounded-lg border border-white/20 bg-black/45 px-3 py-2 font-mono text-sm uppercase tracking-wider text-white outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-[#1a1302] hover:bg-amber-300"
                >
                  Wejdź
                </button>
              </form>
            </div>

            <div className="flex-1 border-t border-white/10 pt-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Otwarte stoły ({publicRooms.length})</h3>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-amber-200 hover:bg-white/10"
                >
                  <RefreshCw className="h-3 w-3" />
                  Odśwież
                </button>
              </div>
              {publicRooms.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 p-5 text-center text-xs text-[#9eb2a8]">
                  Brak otwartych stołów Poker. Otwórz pierwszy stół VIP!
                </p>
              ) : (
                <div className="space-y-2">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-semibold">
                          <span className="font-mono text-amber-300">{r.code}</span>
                          <span className="text-white/40">·</span>
                          <span className="truncate">{r.hostName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[#b7c7bf] tabular-nums">
                          <Users className="h-3 w-3" />
                          <span>
                            {r.playerCount}/{r.maxPlayers} · {r.smallBlind}/{r.smallBlind * 2} ·{' '}
                            {formatChipsShort(r.startingStack)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#1a1302] hover:bg-amber-300"
                      >
                        {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
