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
  MONOPOLY_MAPS,
  MONOPOLY_PLAYER_COLORS,
  MONOPOLY_PLAYER_TOKENS,
  MonopolyMapId,
  MonopolyRoomState,
  MonopolySettings,
} from '../../../shared/monopolyTypes';
import { MonopolyPawn } from './MonopolyPawn';
import { MONOPOLY_MAP_IMAGES } from './monopolyMapImages';

interface MonopolyWaitingRoomProps {
  room: MonopolyRoomState;
  youId: string;
  onUpdateSettings: (s: Partial<MonopolySettings>) => void;
  onCustomize: (opts: { tokenId?: string; color?: string }) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
  onTransferHost: (playerId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onOpenRules: (mode?: 'simple' | 'full') => void;
}

const MAP_IDS: MonopolyMapId[] = ['polska', 'europa', 'rick_and_morty'];

export const MonopolyWaitingRoom: React.FC<MonopolyWaitingRoomProps> = ({
  room,
  youId,
  onUpdateSettings,
  onCustomize,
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
  const map = MONOPOLY_MAPS[room.settings.mapId];
  const canStart = room.players.length >= 2;

  return (
    <div className="min-h-screen bg-[#0f1f1b] text-[#f5efe2]">
      <header className="mx-auto flex max-w-4xl items-center justify-between border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{map.badge}</span>
          <div>
            <h1 className="font-display text-xl font-bold text-white">
              Poczekalnia Monopoly · {map.name}
            </h1>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(room.code)}
              className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300 hover:text-emerald-200"
            >
              Kod pokoju: {room.code}
              <Copy className="h-3 w-3" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenRules('simple')}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-950/60 px-2.5 py-1.5 text-xs font-semibold text-amber-200"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Dla debili
          </button>
          <button
            type="button"
            onClick={() => onOpenRules('full')}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-950/60 px-2.5 py-1.5 text-xs font-semibold text-emerald-200"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Instrukcja
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Wyjdź
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-6">
        {/* Highlighted Map Switcher with real illustrations */}
        <section className="rounded-2xl border border-white/15 bg-[#12241f] p-5 shadow-xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-emerald-300">
              1. Wybrana plansza
            </h2>
            <span className="text-xs text-[#c7d4cd]">
              Gotówka: <strong className="text-white">{room.settings.startCash} {map.currency}</strong> · Maks.{' '}
              <strong className="text-white">{room.settings.maxPlayers} os.</strong> · Timer:{' '}
              <strong className="text-white">
                {room.settings.turnTimerSeconds ? `${room.settings.turnTimerSeconds}s` : 'brak'}
              </strong>
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {MAP_IDS.map((id) => {
              const m = MONOPOLY_MAPS[id];
              const active = room.settings.mapId === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ mapId: id })}
                  className={`group relative flex h-28 items-end overflow-hidden rounded-xl border-2 text-left transition-all ${
                    active
                      ? 'border-emerald-400 shadow-lg shadow-emerald-950/60 ring-2 ring-emerald-400/35'
                      : 'border-white/12 hover:border-white/30'
                  } ${!isHost ? 'cursor-default opacity-85' : ''}`}
                >
                  <img
                    src={MONOPOLY_MAP_IMAGES[id]}
                    alt={`Plansza ${m.name}`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
                  <div className="relative z-10 flex w-full items-end justify-between p-3">
                    <div>
                      <div className="text-lg font-black text-white drop-shadow">
                        {m.badge} {m.name}
                      </div>
                      <div className="text-[11px] font-semibold text-white/85">
                        Waluta: {m.currency}
                      </div>
                    </div>
                    {active && (
                      <span className="rounded-md bg-emerald-400 px-2 py-0.5 text-[10px] font-black uppercase text-[#052e16]">
                        Wybrana
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* BIG Pawn & Color Selector right before start */}
        {me && (
          <section className="rounded-2xl border-2 border-emerald-400/45 bg-[#12241f] p-6 shadow-2xl">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-emerald-300">
                  2. Wybierz swój pionek i kolor przed startem
                </h2>
                <p className="mt-0.5 text-sm text-[#c7d4cd]">
                  Twój pionek będzie płynnie przesuwać się po planszy pole po polu w wybranym kolorze.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border-2 border-white/20 bg-black/35 px-4 py-2.5">
                <MonopolyPawn color={me.color} emoji={me.tokenEmoji} size="lg" active />
                <div>
                  <div className="text-sm font-extrabold text-white">{me.name}</div>
                  <div className="text-xs font-bold text-emerald-300">{me.tokenLabel}</div>
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-bold uppercase text-white/80">Pionek</div>
                <div className="grid grid-cols-4 gap-2.5">
                  {MONOPOLY_PLAYER_TOKENS.map((tok) => {
                    const selected = me.tokenEmoji === tok.emoji;
                    const taken = room.players.some(
                      (p) => p.id !== me.id && p.tokenEmoji === tok.emoji,
                    );
                    return (
                      <button
                        key={tok.id}
                        type="button"
                        disabled={taken}
                        onClick={() => onCustomize({ tokenId: tok.id })}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-xs font-bold transition-all ${
                          selected
                            ? 'border-emerald-400 bg-emerald-500/25 text-white shadow-lg'
                            : taken
                            ? 'cursor-not-allowed border-white/5 bg-black/20 opacity-30'
                            : 'border-white/12 bg-black/25 text-white/90 hover:border-white/35 hover:bg-white/10'
                        }`}
                      >
                        <span className="text-3xl">{tok.emoji}</span>
                        <span className="truncate">{tok.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold uppercase text-white/80">Kolor pionka</div>
                <div className="grid grid-cols-4 gap-2.5">
                  {MONOPOLY_PLAYER_COLORS.map((col) => {
                    const selected = me.color.toLowerCase() === col.hex.toLowerCase();
                    const taken = room.players.some(
                      (p) => p.id !== me.id && p.color.toLowerCase() === col.hex.toLowerCase(),
                    );
                    return (
                      <button
                        key={col.hex}
                        type="button"
                        disabled={taken}
                        onClick={() => onCustomize({ color: col.hex })}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-[11px] font-bold transition-all ${
                          selected
                            ? 'border-white bg-white/18 text-white shadow-lg'
                            : taken
                            ? 'cursor-not-allowed border-white/5 bg-black/20 opacity-25'
                            : 'border-white/12 bg-black/25 text-white/85 hover:border-white/40'
                        }`}
                      >
                        <span
                          className="h-9 w-9 rounded-full border-2 border-white/85 shadow-md"
                          style={{ backgroundColor: col.hex }}
                        />
                        <span className="truncate">{col.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Players list */}
        <section className="rounded-2xl border border-white/12 bg-[#12241f] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">
              Gracze przy stole ({room.players.length}/{room.settings.maxPlayers})
            </h2>
            {isHost && room.players.length < room.settings.maxPlayers && (
              <button
                type="button"
                onClick={onAddBot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
              >
                <Bot className="h-3.5 w-3.5" />
                Dodaj bota
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {room.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-white/12 bg-black/25 px-4 py-3"
                style={{ borderLeftWidth: 4, borderLeftColor: p.color }}
              >
                <div className="flex items-center gap-3">
                  <MonopolyPawn color={p.color} emoji={p.tokenEmoji} size="md" />
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <span>{p.name}</span>
                      {p.isHost && <Crown className="h-3.5 w-3.5 text-amber-400" />}
                      {p.id === youId && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          Ty
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#9cb0a5]">
                      {p.tokenLabel} · {p.isBot ? 'Bot' : p.connected ? 'Online' : 'Rozłączony'}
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
            <p className="text-xs text-[#adc0b6]">
              {isHost
                ? canStart
                  ? 'Wszystko gotowe — możesz rozpocząć rozgrywkę!'
                  : 'Dodaj bota lub poczekaj na przynajmniej jednego gracza.'
                : 'Oczekiwanie na rozpoczęcie gry przez gospodarza...'}
            </p>
            {isHost && (
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-sm font-bold text-[#052e16] transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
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
