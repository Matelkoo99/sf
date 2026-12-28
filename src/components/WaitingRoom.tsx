import React, { useState } from 'react';
import { Bot, Check, Copy, Crown, LogOut, Play, Trash2, BookOpen } from 'lucide-react';
import { RoomSettings, RoomState } from '../../shared/gameTypes';
import { AnimalToken } from './AnimalToken';

interface WaitingRoomProps {
  room: RoomState;
  youId: string;
  onUpdateSettings: (settings: Partial<RoomSettings>) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
  onTransferHost: (playerId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onOpenRules: () => void;
}

export const WaitingRoom: React.FC<WaitingRoomProps> = ({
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
  const full = room.players.length >= room.settings.maxPlayers;

  const shareUrl = `${window.location.origin}/?room=${room.code}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      try {
        await navigator.clipboard.writeText(room.code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // ignore clipboard denial
      }
    }
  };

  return (
    <div className="felt-surface min-h-screen text-[#f5efe2]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-8 border-b border-[#e5d5b5]/15 px-6 py-4">
        <span className="font-display text-xl font-bold tracking-tight text-[#fbf6ea] whitespace-nowrap shrink-0">
          Superfarmer
        </span>
        <nav className="flex items-center gap-6 text-sm font-medium text-[#e0d4bc]">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-4 w-4" />
            <span>Zasady</span>
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            <LogOut className="h-4 w-4" />
            <span>Wyjdź</span>
          </button>
        </nav>
        <div className="text-sm font-semibold tabular-nums text-[#e8b861] whitespace-nowrap shrink-0">
          Pokój {room.code}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Players List */}
          <div className="parchment-card rounded-2xl border border-[#8e6742]/50 p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d6c5a9] pb-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#241911]">
                  Poczekalnia stołu {room.code}
                </h1>
                <p className="mt-0.5 text-sm text-[#614e3d] tabular-nums">
                  {room.players.length} z {room.settings.maxPlayers} graczy gotowych
                </p>
              </div>

              <button
                type="button"
                onClick={() => void copyCode()}
                className="inline-flex items-center gap-2 rounded-lg border border-[#b99d73] bg-[#f9f3e6] px-3.5 py-2 text-xs font-semibold text-[#2d2015] transition-colors hover:bg-[#efe4cf] whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="h-4 w-4 text-[#1d6e43]" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Skopiowano link!' : 'Kopiuj link zaproszenia'}</span>
              </button>
            </div>

            {/* Player seats */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {room.players.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#d6c5a9] bg-[#fcf8f0] px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-xs"
                      style={{ backgroundColor: p.color }}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-[#241911]">
                        <span className="truncate">{p.name}</span>
                        {p.isHost && (
                          <Crown className="h-3.5 w-3.5 shrink-0 text-[#c07918]" />
                        )}
                        {p.isBot && <Bot className="h-3.5 w-3.5 shrink-0 text-[#5b665d]" />}
                      </div>
                      <div className="text-xs text-[#695645]">
                        {p.id === youId
                          ? 'To Ty'
                          : p.isBot
                          ? 'Gracz komputerowy'
                          : p.connected
                          ? 'Połączony'
                          : 'Rozłączony'}
                      </div>
                    </div>
                  </div>
                  {isHost && p.id !== youId && (
                    <div className="flex items-center gap-1 shrink-0">
                      {!p.isBot && p.connected && (
                        <button
                          type="button"
                          onClick={() => onTransferHost(p.id)}
                          className="rounded-md p-1.5 text-[#9a7b45] transition-colors hover:bg-[#f2e5c9] hover:text-[#78510d]"
                          title={`Przekaż rolę gospodarza: ${p.name}`}
                          aria-label={`Przekaż gospodarza ${p.name}`}
                        >
                          <Crown className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => (p.isBot ? onRemoveBot(p.id) : onKickPlayer(p.id))}
                        className="rounded-md p-1.5 text-[#8a7059] transition-colors hover:bg-[#f2ded9] hover:text-[#9c2d1f]"
                        aria-label={`Usuń ${p.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {/* Empty seat placeholders */}
              {Array.from({ length: Math.max(0, room.settings.maxPlayers - room.players.length) }).map(
                (_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="flex items-center justify-between rounded-xl border border-dashed border-[#c9b492] bg-[#f4ede0]/60 px-4 py-3 text-sm text-[#8a7760]"
                  >
                    <span>Wolne miejsce {room.players.length + i + 1}</span>
                    {isHost && i === 0 && (
                      <button
                        type="button"
                        onClick={onAddBot}
                        className="rounded-md bg-[#e5d8be] px-2.5 py-1 text-xs font-semibold text-[#332417] transition-colors hover:bg-[#d8c7a7]"
                      >
                        + Bot
                      </button>
                    )}
                  </div>
                ),
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#d6c5a9] pt-5">
              {isHost ? (
                <>
                  <button
                    type="button"
                    disabled={full}
                    onClick={onAddBot}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#b99d73] bg-[#f4ebda] px-4 py-2.5 text-sm font-semibold text-[#2d2015] transition-colors hover:bg-[#e8dac0] disabled:opacity-50"
                  >
                    <Bot className="h-4 w-4" />
                    <span>Dodaj bota</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={onStartGame}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1d4d35] px-6 py-2.5 text-sm font-semibold text-[#fcf8ef] transition-colors hover:bg-[#153b28] disabled:opacity-50"
                  >
                    <Play className="h-4 w-4" />
                    <span>Rozpocznij grę</span>
                  </button>
                </>
              ) : (
                <p className="text-sm font-medium text-[#5c4938]">
                  Czekamy, aż gospodarz rozpocznie rozgrywkę...
                </p>
              )}
            </div>
          </div>

          {/* Live Settings Panel */}
          <div className="rounded-2xl border border-[#e3d2b0]/20 bg-[#10291e]/90 p-6 lg:col-span-5">
            <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
              Ustawienia partii
            </h2>
            <p className="mt-1 text-xs text-[#cbbda4]">
              {isHost
                ? 'Możesz zmienić reguły przed startem gry.'
                : 'Ustawienia wybrane przez gospodarza stołu.'}
            </p>

            <div className="mt-5 space-y-4 text-sm">
              <div className="flex items-center justify-between border-b border-[#e3d2b0]/10 pb-3">
                <span className="text-[#cbbda4]">Maks. graczy</span>
                {isHost ? (
                  <select
                    value={room.settings.maxPlayers}
                    onChange={(e) => onUpdateSettings({ maxPlayers: Number(e.target.value) })}
                    className="rounded-md border border-[#b99b6c]/40 bg-[#0a1c14] px-2.5 py-1 text-sm font-medium text-[#fcf7ec]"
                  >
                    {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n} disabled={n < room.players.length}>
                        {n} graczy
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="font-semibold tabular-nums">{room.settings.maxPlayers} graczy</span>
                )}
              </div>

              <div className="flex items-center justify-between border-b border-[#e3d2b0]/10 pb-3">
                <span className="text-[#cbbda4]">Tryb</span>
                {isHost ? (
                  <select
                    value={room.settings.mode}
                    onChange={(e) =>
                      onUpdateSettings({ mode: e.target.value as RoomSettings['mode'] })
                    }
                    className="rounded-md border border-[#b99b6c]/40 bg-[#0a1c14] px-2.5 py-1 text-sm font-medium text-[#fcf7ec]"
                  >
                    <option value="classic_extended">Klasyczny rozszerzony</option>
                    <option value="rancho">Rancho (kostka K6 + pastwiska)</option>
                  </select>
                ) : (
                  <span className="font-semibold">
                    {room.settings.mode === 'rancho' ? 'Rancho (K6)' : 'Klasyk rozszerzony'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-b border-[#e3d2b0]/10 pb-3">
                <span className="text-[#cbbda4]">Wymiana między graczami</span>
                {isHost ? (
                  <input
                    type="checkbox"
                    checked={room.settings.allowPlayerTrades}
                    onChange={(e) => onUpdateSettings({ allowPlayerTrades: e.target.checked })}
                    className="h-4 w-4 accent-[#d4922a]"
                  />
                ) : (
                  <span className="font-semibold">
                    {room.settings.allowPlayerTrades ? 'Dozwolona' : 'Wyłączona'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-b border-[#e3d2b0]/10 pb-3">
                <span className="text-[#cbbda4]">Dokończ rundę po czasie</span>
                {isHost ? (
                  <input
                    type="checkbox"
                    checked={room.settings.finishFullRoundOnTimeout}
                    onChange={(e) =>
                      onUpdateSettings({ finishFullRoundOnTimeout: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#d4922a]"
                  />
                ) : (
                  <span className="font-semibold">
                    {room.settings.finishFullRoundOnTimeout ? 'Tak' : 'Nie'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-b border-[#e3d2b0]/10 pb-3">
                <span className="text-[#cbbda4]">Ostatnia szansa po wygranej</span>
                {isHost ? (
                  <input
                    type="checkbox"
                    checked={room.settings.lastChanceRound}
                    onChange={(e) => onUpdateSettings({ lastChanceRound: e.target.checked })}
                    className="h-4 w-4 accent-[#d4922a]"
                  />
                ) : (
                  <span className="font-semibold">
                    {room.settings.lastChanceRound ? 'Włączona' : 'Wyłączona'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-b border-[#e3d2b0]/10 pb-3">
                <span className="text-[#cbbda4]">Dodatek Borsuk</span>
                {isHost ? (
                  <input
                    type="checkbox"
                    checked={room.settings.useBadger}
                    onChange={(e) => onUpdateSettings({ useBadger: e.target.checked })}
                    className="h-4 w-4 accent-[#d4922a]"
                  />
                ) : (
                  <span className="font-semibold">{room.settings.useBadger ? 'Włączony' : 'Wyłączony'}</span>
                )}
              </div>

              <div className="flex items-center justify-between border-b border-[#e3d2b0]/10 pb-3">
                <span className="text-[#cbbda4]">Limit czasu gry</span>
                {isHost ? (
                  <select
                    value={room.settings.gameDurationMinutes}
                    onChange={(e) =>
                      onUpdateSettings({ gameDurationMinutes: Number(e.target.value) })
                    }
                    className="rounded-md border border-[#b99b6c]/40 bg-[#0a1c14] px-2.5 py-1 text-sm font-medium text-[#fcf7ec]"
                  >
                    <option value={0}>Bez limitu</option>
                    <option value={5}>5 min</option>
                    <option value={10}>10 min</option>
                    <option value={15}>15 min</option>
                    <option value={20}>20 min</option>
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                  </select>
                ) : (
                  <span className="font-semibold tabular-nums">
                    {room.settings.gameDurationMinutes > 0
                      ? `${room.settings.gameDurationMinutes} min`
                      : 'Bez limitu'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-b border-[#e3d2b0]/10 pb-3">
                <span className="text-[#cbbda4]">Limit czasu tury</span>
                {isHost ? (
                  <select
                    value={room.settings.turnTimeSeconds}
                    onChange={(e) =>
                      onUpdateSettings({ turnTimeSeconds: Number(e.target.value) })
                    }
                    className="rounded-md border border-[#b99b6c]/40 bg-[#0a1c14] px-2.5 py-1 text-sm font-medium text-[#fcf7ec]"
                  >
                    <option value={0}>Bez limitu</option>
                    <option value={30}>30 s</option>
                    <option value={60}>60 s</option>
                    <option value={90}>90 s</option>
                    <option value={120}>120 s</option>
                  </select>
                ) : (
                  <span className="font-semibold tabular-nums">
                    {room.settings.turnTimeSeconds > 0
                      ? `${room.settings.turnTimeSeconds} s`
                      : 'Bez limitu'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pb-1">
                <span className="text-[#cbbda4]">Bank (stado główne)</span>
                <span className="font-semibold">
                  {room.settings.bankScaling === 'scaled'
                    ? 'Skalowany'
                    : '128 żetonów'}
                </span>
              </div>
            </div>

            {/* Preview bank counts */}
            <div className="mt-5 rounded-xl border border-[#e3d2b0]/15 bg-[#0a1c14]/70 p-4">
              <div className="mb-2.5 text-xs font-semibold text-[#e6d5b2]">
                Zawartość stada głównego
              </div>
              <div className="flex flex-wrap gap-3">
                {(['rabbit', 'sheep', 'pig', 'cow', 'horse', 'smallDog', 'bigDog'] as const).map(
                  (k) => (
                    <div key={k} className="flex items-center gap-1.5">
                      <AnimalToken kind={k} size={28} />
                      <span className="text-xs font-bold tabular-nums text-[#f5efe2]">
                        {room.bank[k]}
                      </span>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
