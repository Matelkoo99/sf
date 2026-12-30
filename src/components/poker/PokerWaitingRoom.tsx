import React from 'react';
import {
  BookOpen,
  Bot,
  Copy,
  Crown,
  Lightbulb,
  LogOut,
  Play,
  Trash2,
  UserX,
} from 'lucide-react';
import {
  POKER_THEME_META,
  PokerRoomState,
  PokerSettings,
  PokerTableTheme,
  formatChipsShort,
} from '../../../shared/pokerTypes';
import { POKER_ASSETS } from './pokerAssets';

interface PokerWaitingRoomProps {
  room: PokerRoomState;
  youId: string;
  onUpdateSettings: (s: Partial<PokerSettings>) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
  onTransferHost: (playerId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onOpenRules: (mode?: 'simple' | 'full') => void;
}

const THEMES: PokerTableTheme[] = ['emerald', 'crimson', 'navy'];

export const PokerWaitingRoom: React.FC<PokerWaitingRoomProps> = ({
  room,
  youId,
  onUpdateSettings,
  onAddBot,
  onRemoveBot,
  onKickPlayer,
  onTransferHost,
  onStartGame,
  onLeave,
  onOpenRules,
}) => {
  const me = room.players.find((p) => p.id === youId);
  const isHost = Boolean(me?.isHost);
  const canStart = room.players.length >= 2;

  return (
    <div className="min-h-screen bg-[#0c1411] text-[#f5efe2]">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-6 border-b border-amber-300/15 px-6 py-4">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-xl font-bold text-amber-200 whitespace-nowrap">
            Stół Poker VIP
          </h1>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(room.code)}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300 hover:text-emerald-200"
          >
            Kod: {room.code}
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            onClick={() => onOpenRules('simple')}
            className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-100 whitespace-nowrap"
          >
            <Lightbulb className="h-4 w-4" />
            Dla debili
          </button>
          <button
            type="button"
            onClick={() => onOpenRules('full')}
            className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-100 whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4" />
            Instrukcja
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/10 whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            Wyjdź
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {/* Dealer Welcome Card */}
        <section className="flex flex-col items-center gap-5 rounded-2xl border border-amber-400/25 bg-[#111f1a] p-6 sm:flex-row">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-amber-300/80 shadow-xl">
            <img
              src={POKER_ASSETS.dealer}
              alt="Liam — krupier stołu Poker VIP"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <div className="text-xs font-semibold text-amber-300">
              Liam · Twój krupier VIP
            </div>
            <p className="mt-1 font-display text-xl font-bold text-white">
              „{room.dealerMessage}”
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-[#c7d4cd] sm:justify-start tabular-nums">
              <span>
                Blindy: <strong className="text-white">{room.settings.smallBlind}/{room.settings.smallBlind * 2}</strong>
              </span>
              <span>·</span>
              <span>
                Stack: <strong className="text-white">{formatChipsShort(room.settings.startingStack)}</strong>
              </span>
              <span>·</span>
              <span>
                Limit czasu: <strong className="text-white">{room.settings.turnTimerSeconds ? `${room.settings.turnTimerSeconds}s` : 'brak'}</strong>
              </span>
            </div>
          </div>
        </section>

        {/* Felt Theme Selector */}
        <section className="rounded-2xl border border-white/12 bg-[#111f1a] p-5">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-amber-200">
            Wygląd sukna stołu
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {THEMES.map((th) => {
              const meta = POKER_THEME_META[th];
              const active = room.settings.tableTheme === th;
              return (
                <button
                  key={th}
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ tableTheme: th })}
                  className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all ${
                    active
                      ? 'border-amber-400 bg-black/45'
                      : 'border-white/10 bg-black/25 hover:border-white/25'
                  } ${!isHost ? 'cursor-default opacity-80' : ''}`}
                >
                  <span
                    className="h-8 w-8 shrink-0 rounded-full border-2 border-white/40 shadow"
                    style={{
                      backgroundColor:
                        th === 'emerald' ? '#0c6b48' : th === 'crimson' ? '#8b1e24' : '#1e3a8a',
                    }}
                  />
                  <div>
                    <div className="font-bold text-white">{meta.name}</div>
                    <div className="text-[11px] text-[#b7c7bf]">Drewniana banda + mosiądz</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Players List */}
        <section className="rounded-2xl border border-white/12 bg-[#111f1a] p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-white">
              Gracze przy stole ({room.players.length}/{room.settings.maxPlayers})
            </h2>
            {isHost && room.players.length < room.settings.maxPlayers && (
              <button
                type="button"
                onClick={onAddBot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
              >
                <Bot className="h-4 w-4" />
                Dodaj bota
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {room.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-white/12 bg-black/30 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-full border-2 text-xl shadow"
                    style={{ backgroundColor: `${p.color}30`, borderColor: p.color }}
                  >
                    {p.avatarEmoji}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <span>{p.name}</span>
                      {p.isHost && <Crown className="h-3.5 w-3.5 text-amber-400" />}
                      {p.id === youId && (
                        <span className="text-xs font-semibold text-emerald-300">(Ty)</span>
                      )}
                    </div>
                    <div className="text-xs text-[#9cb0a5] tabular-nums">
                      {formatChipsShort(p.chips)} żet. · {p.isBot ? 'Bot' : p.connected ? 'Online' : 'Rozłączony'}
                    </div>
                  </div>
                </div>
                {isHost && p.id !== youId && (
                  <div className="flex items-center gap-1">
                    {p.isBot ? (
                      <button
                        type="button"
                        onClick={() => onRemoveBot(p.id)}
                        className="rounded-lg p-1.5 text-red-300 hover:bg-red-500/20"
                        title="Usuń bota"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onTransferHost(p.id)}
                          className="rounded-lg p-1.5 text-amber-300 hover:bg-amber-500/20"
                          title="Przekaż hosta"
                        >
                          <Crown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onKickPlayer(p.id)}
                          className="rounded-lg p-1.5 text-red-300 hover:bg-red-500/20"
                          title="Wyrzuć gracza"
                        >
                          <UserX className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
            <p className="text-xs text-[#b7c7bf]">
              {isHost
                ? canStart
                  ? 'Stół gotowy — rozdajemy karty!'
                  : 'Dodaj bota lub poczekaj na przynajmniej drugiego gracza.'
                : 'Oczekiwanie na start rozdania przez gospodarza...'}
            </p>
            {isHost && (
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-[#1a1302] transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Play className="h-4 w-4" />
                Rozpocznij grę
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
