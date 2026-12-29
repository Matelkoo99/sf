import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  Play,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { TtrRoomState, TtrSettings } from '../../../shared/ttrTypes';

interface TtrWaitingRoomProps {
  room: TtrRoomState;
  youId: string;
  onUpdateSettings: (settings: Partial<TtrSettings>) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
  onTransferHost: (playerId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onOpenRules: () => void;
}

export const TtrWaitingRoom: React.FC<TtrWaitingRoomProps> = ({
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
  const [copied, setCopied] = useState(false);
  const me = room.players.find((p) => p.id === youId);
  const isHost = Boolean(me?.isHost);
  const canStart = room.players.length >= 2;

  const shareUrl = `${window.location.origin}${window.location.pathname}?room=${room.code}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1f1217] text-[#f4efe4]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-6 border-b border-[#e5cbb3]/15 px-6 py-4">
        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e0ccd1] hover:text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          Opuść stół
        </button>

        <div className="flex items-center gap-2 font-mono text-sm font-bold tracking-widest text-[#f0c775]">
          <span>KOD: {room.code}</span>
        </div>

        <button
          type="button"
          onClick={onOpenRules}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e0ccd1] hover:text-white whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-4 w-4" />
          Instrukcja
        </button>
      </header>

      <main className="mx-auto grid max-w-6xl gap-7 px-4 py-8 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#e5cbb3]/20 bg-[#2b1820] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5cbb3]/15 pb-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#fcf7ec]">
                Poczekalnia — Wsiąść do Pociągu: Europa
              </h1>
              <p className="mt-0.5 text-xs text-[#cfb9be] tabular-nums">
                Miejsca zajęte: {room.players.length}/{room.settings.maxPlayers} ·{' '}
                {room.settings.maxPlayers <= 3 ? 'pojedyncze tory' : 'podwójne tory aktywne'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5cbb3]/30 bg-[#361e27] px-3 py-2 text-xs font-semibold text-[#f4efe4] hover:border-[#d4922a]/70"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#5fd18d]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Skopiowano link' : 'Kopiuj zaproszenie'}
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {room.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e5cbb3]/15 bg-[#361e27] px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-black/30"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="truncate font-semibold text-[#fcf7ec]">{p.name}</span>
                  {p.id === youId && (
                    <span className="text-xs font-medium text-[#f0c775]">(Ty)</span>
                  )}
                  {p.isHost && <Crown className="h-4 w-4 text-[#f0c775]" />}
                  {p.isBot && <Bot className="h-4 w-4 text-[#cdb5bc]" />}
                </div>

                {isHost && p.id !== youId && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!p.isBot && (
                      <button
                        type="button"
                        title="Przekaż gospodarza"
                        onClick={() => onTransferHost(p.id)}
                        className="rounded-lg p-1.5 text-[#d7c294] hover:bg-white/10"
                      >
                        <Crown className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Usuń"
                      onClick={() => (p.isBot ? onRemoveBot(p.id) : onKickPlayer(p.id))}
                      className="rounded-lg p-1.5 text-[#f09b8d] hover:bg-white/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}

            {isHost && room.players.length < room.settings.maxPlayers && (
              <button
                type="button"
                onClick={onAddBot}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#e5cbb3]/35 py-3 text-sm font-semibold text-[#e0ccd1] transition-colors hover:border-[#d4922a] hover:text-white"
              >
                <UserPlus className="h-4 w-4" />
                Dodaj bota
              </button>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5cbb3]/15 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#cfb9be]">
              <Users className="h-3.5 w-3.5" />
              {canStart
                ? 'Pociąg gotowy do odjazdu.'
                : 'Dodaj bota lub poczekaj na drugiego gracza.'}
            </span>
            {isHost ? (
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className="inline-flex items-center gap-2 rounded-lg bg-[#d4922a] px-6 py-2.5 text-sm font-bold text-[#1d1307] hover:bg-[#e5a238] disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                Rozpocznij grę
              </button>
            ) : (
              <span className="text-xs font-medium text-[#f0c775]">
                Oczekiwanie na start gospodarza...
              </span>
            )}
          </div>
        </section>

        <section className="parchment-card rounded-2xl border border-[#8c6642]/45 p-6 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-[#241911]">Ustawienia trasy</h2>
          <div className="mt-4 space-y-4 text-sm text-[#3a2a1d]">
            <div>
              <label className="mb-1 block text-xs font-semibold">Limit miejsc przy stole</label>
              <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-[#e6dac3] p-1">
                {[2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateSettings({ maxPlayers: n })}
                    className={`rounded-md py-1.5 text-xs font-semibold tabular-nums ${
                      room.settings.maxPlayers === n
                        ? 'bg-[#611f2c] text-[#faf4e8]'
                        : 'text-[#4e3b2b]'
                    }`}
                  >
                    {n} os.
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Czas na turę</label>
              <select
                disabled={!isHost}
                value={room.settings.turnTimeSeconds}
                onChange={(e) => onUpdateSettings({ turnTimeSeconds: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 text-sm font-medium outline-none"
              >
                <option value={0}>Bez limitu</option>
                <option value={60}>60 sekund</option>
                <option value={90}>90 sekund</option>
                <option value={120}>120 sekund</option>
              </select>
            </div>

            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                disabled={!isHost}
                checked={room.settings.isPublic}
                onChange={(e) => onUpdateSettings({ isPublic: e.target.checked })}
                className="h-4 w-4 accent-[#611f2c]"
              />
              <span>Pokój widoczny na liście otwartych stołów</span>
            </label>
          </div>
        </section>
      </main>
    </div>
  );
};
