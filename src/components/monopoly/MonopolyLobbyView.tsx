import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Lightbulb, Play, RefreshCw, Users } from 'lucide-react';
import {
  DEFAULT_MONOPOLY_SETTINGS,
  MONOPOLY_MAPS,
  MonopolyMapId,
  MonopolyRoomSummary,
  MonopolySettings,
} from '../../../shared/monopolyTypes';
import { MONOPOLY_MAP_IMAGES } from './monopolyMapImages';

interface MonopolyLobbyViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  publicRooms: MonopolyRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: MonopolySettings) => Promise<void>;
  onQuickBots: (botCount: number, settings: MonopolySettings) => Promise<void>;
  onJoinRoom: (code: string) => void;
  onOpenRules: (mode?: 'simple' | 'full') => void;
  onBackToHub: () => void;
  error: string | null;
  busy: boolean;
}

const MAP_IDS: MonopolyMapId[] = ['polska', 'europa', 'rick_and_morty'];

export const MonopolyLobbyView: React.FC<MonopolyLobbyViewProps> = ({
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
  const [settings, setSettings] = useState<MonopolySettings>(DEFAULT_MONOPOLY_SETTINGS);
  const [joinCode, setJoinCode] = useState('');

  const activeMap = MONOPOLY_MAPS[settings.mapId];

  return (
    <div className="min-h-screen bg-[#0f1f1b] text-[#f5efe2]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-medium text-[#e5e0d5] transition-colors hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          Wszystkie gry
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenRules('full')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-950/60 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:border-emerald-300"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Instrukcja
          </button>
          <button
            type="button"
            onClick={() => onOpenRules('simple')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-950/60 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:border-amber-300"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Dla debili
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Klasyczne zasady 1:1 · 2–6 graczy · Licytacje · Wymiany
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold text-[#fef9ef]">
              Monopoly Online
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#c7d4cd]">
              Wybierz jedną z 3 tematycznych plansz: klasyczną <strong>Polskę</strong>, kontynentalną{' '}
              <strong>Europę</strong> lub szalone multiwersum <strong>Rick and Morty</strong>.
            </p>
          </div>
          <div className="w-full max-w-xs">
            <label className="mb-1 block text-xs font-semibold text-[#e6d9bf]">
              Twoja nazwa gracza
            </label>
            <input
              type="text"
              maxLength={22}
              value={playerName}
              onChange={(e) => onPlayerNameChange(e.target.value)}
              placeholder="np. Janek"
              className="w-full rounded-lg border border-white/20 bg-[#081310] px-3.5 py-2.5 text-sm font-medium text-white outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-400/40 bg-red-950/70 px-4 py-3 text-sm text-red-100">
            {error}
          </div>
        )}

        {/* Map Selector */}
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-emerald-200/90">
            1. Wybierz mapę planszy
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {MAP_IDS.map((id) => {
              const m = MONOPOLY_MAPS[id];
              const selected = settings.mapId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, mapId: id }))}
                  className={`group flex flex-col overflow-hidden rounded-2xl border-2 text-left transition-all ${
                    selected
                      ? 'border-emerald-400 bg-[#173028] shadow-2xl shadow-emerald-950/60 ring-2 ring-emerald-400/40'
                      : 'border-white/12 bg-[#12241f] hover:border-white/30'
                  }`}
                >
                  <div className="relative h-44 w-full overflow-hidden">
                    <img
                      src={MONOPOLY_MAP_IMAGES[id]}
                      alt={`Plansza ${m.name}`}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                      <span className="rounded-lg bg-black/55 px-2 py-1 text-2xl backdrop-blur-sm">
                        {m.badge}
                      </span>
                      <span
                        className="rounded-md px-2.5 py-1 text-xs font-extrabold uppercase shadow"
                        style={{ background: m.theme.accent, color: '#fff' }}
                      >
                        {m.currency}
                      </span>
                    </div>
                    <h3 className="absolute bottom-2.5 left-3.5 font-display text-2xl font-black text-white drop-shadow-md">
                      {m.name}
                    </h3>
                  </div>
                  <div className="p-4">
                    <p className="text-xs leading-relaxed text-[#d2dfd8]">{m.subtitle}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      <span className="rounded bg-black/35 px-2 py-0.5 text-white/90">
                        {m.spaces[39].name}
                      </span>
                      <span className="rounded bg-black/35 px-2 py-0.5 text-white/90">
                        {m.spaces[37].name}
                      </span>
                      <span className="rounded bg-black/35 px-2 py-0.5 text-white/90">
                        {m.railroadLabel}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Room Configuration */}
          <section className="rounded-2xl border border-white/12 bg-[#12241f] p-6 lg:col-span-7">
            <h2 className="font-display text-xl font-bold text-white">
              2. Ustawienia stołu ({activeMap.badge} {activeMap.name})
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#cbd5d0]">
                  Liczba graczy
                </label>
                <div className="flex gap-1.5">
                  {[2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, maxPlayers: n }))}
                      className={`flex-1 rounded-lg border py-2 text-sm font-bold transition-colors ${
                        settings.maxPlayers === n
                          ? 'border-emerald-400 bg-emerald-500 text-[#052e16]'
                          : 'border-white/15 bg-black/25 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#cbd5d0]">
                  Gotówka startowa ({activeMap.currency})
                </label>
                <div className="flex gap-1.5">
                  {[1000, 1500, 2000, 2500].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, startCash: amt }))}
                      className={`flex-1 rounded-lg border py-2 text-xs font-bold tabular-nums transition-colors ${
                        settings.startCash === amt
                          ? 'border-amber-400 bg-amber-400 text-[#1a1403]'
                          : 'border-white/15 bg-black/25 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {amt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#cbd5d0]">
                  Limit czasu na turę
                </label>
                <select
                  value={settings.turnTimerSeconds}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, turnTimerSeconds: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#0a1613] px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
                >
                  <option value={0}>Bez limitu</option>
                  <option value={60}>60 sekund</option>
                  <option value={90}>90 sekund</option>
                  <option value={120}>120 sekund</option>
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-3 self-end rounded-lg border border-white/15 bg-black/20 px-3.5 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={settings.isPublic}
                  onChange={(e) => setSettings((s) => ({ ...s, isPublic: e.target.checked }))}
                  className="h-4 w-4 accent-emerald-400"
                />
                <span>Pokój publiczny (widoczny na liście)</span>
              </label>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onCreateRoom(settings)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-[#052e16] transition-colors hover:bg-emerald-300 disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                Utwórz pokój
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onQuickBots(Math.max(2, settings.maxPlayers), settings)}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/15 px-5 py-3 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-400/25 disabled:opacity-60"
              >
                Szybka gra z botami ({settings.maxPlayers} os.) · wybór pionka
              </button>
            </div>
          </section>

          {/* Join & Open Rooms */}
          <section className="flex flex-col gap-4 rounded-2xl border border-white/12 bg-[#12241f] p-6 lg:col-span-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Dołącz przez kod</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = joinCode.trim().toUpperCase();
                  if (clean.length >= 3) onJoinRoom(clean);
                }}
                className="mt-2 flex gap-2"
              >
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="np. M4K9Z"
                  className="flex-1 rounded-lg border border-white/20 bg-[#081310] px-3 py-2 font-mono text-sm uppercase text-white outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-white/10 px-4 py-2 text-sm font-bold text-white hover:bg-white/20"
                >
                  Wejdź
                </button>
              </form>
            </div>

            <div className="flex-1 border-t border-white/10 pt-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Otwarte stoły ({publicRooms.length})</h3>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-emerald-200 hover:bg-white/10"
                >
                  <RefreshCw className="h-3 w-3" />
                  Odśwież
                </button>
              </div>
              {publicRooms.length === 0 ? (
                <p className="rounded-lg border border-dashed border-white/15 p-4 text-center text-xs text-[#9cb0a5]">
                  Brak otwartych pokojów Monopoly. Utwórz pierwszy stół!
                </p>
              ) : (
                <div className="space-y-2">
                  {publicRooms.map((r) => {
                    const rm = MONOPOLY_MAPS[r.mapId];
                    return (
                      <div
                        key={r.code}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm font-semibold">
                            <span className="font-mono text-emerald-300">{r.code}</span>
                            <span className="text-white/40">·</span>
                            <span className="truncate">{rm.badge} {r.hostName}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-[#adc0b6]">
                            <Users className="h-3 w-3" />
                            <span>
                              {r.playerCount}/{r.maxPlayers} · {rm.name}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onJoinRoom(r.code)}
                          className="shrink-0 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-bold text-[#052e16] hover:bg-emerald-300"
                        >
                          {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
