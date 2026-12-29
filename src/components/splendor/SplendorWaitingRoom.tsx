import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  Play,
  Plus,
  Trash2,
  UserX,
} from 'lucide-react';
import { SplendorRoomState, SplendorSettings } from '../../../shared/splendorTypes';
import { PWAInstallButton } from '../PWAInstallButton';

interface SplendorWaitingRoomProps {
  room: SplendorRoomState;
  youId: string;
  onUpdateSettings: (settings: Partial<SplendorSettings>) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
  onTransferHost: (playerId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onOpenRules: () => void;
}

export const SplendorWaitingRoom: React.FC<SplendorWaitingRoomProps> = ({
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
  const you = room.players.find((p) => p.id === youId);
  const isHost = Boolean(you?.isHost);
  const canStart = room.players.length >= 2;
  const regularPerColor = room.players.length <= 2 ? 4 : room.players.length === 3 ? 5 : 7;

  const handleCopyInvite = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen bg-[#12111c] text-[#f4ede2]">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 border-b border-[#d4af63]/14 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#d4cad8] hover:bg-white/8 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Opuść pokój</span>
          </button>
          <span className="text-[#544c63]">|</span>
          <span className="font-display text-lg font-bold text-[#fcf7ec]">
            Splendor · Poczekalnia
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af63]/30 bg-[#1e1a2b] px-3 py-1.5 text-xs font-semibold text-[#f0c775]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Instrukcja</span>
          </button>
          <PWAInstallButton />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#d4af63]/20 bg-[#1a1726] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4af63]/12 pb-4">
              <div>
                <p className="text-xs font-medium text-[#f0c775]">Kod zaproszenia</p>
                <div className="mt-0.5 flex items-center gap-3">
                  <span className="font-mono text-3xl font-black tracking-widest text-[#fcf7ec]">
                    {room.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyInvite()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af63]/25 bg-[#252036] px-3 py-1.5 text-xs font-semibold text-[#f4ede2] hover:border-[#d4a138]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#4ade80]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Skopiowano link' : 'Kopiuj zaproszenie'}</span>
                  </button>
                </div>
              </div>

              <div className="text-right text-xs text-[#c7bdd0] tabular-nums">
                <p className="font-semibold text-[#fcf7ec]">
                  {room.players.length} / {room.settings.maxPlayers} kupców
                </p>
                <p>
                  {regularPerColor} klejnotów/kolor · {Math.max(3, room.players.length + 1)} arystokratów
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {room.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-[#d4af63]/16 bg-[#13111d] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      style={{ backgroundColor: p.color }}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-[#141008] shadow"
                    >
                      {p.isBot ? <Bot className="h-4 w-4" /> : p.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#fcf7ec]">
                        <span>{p.name}</span>
                        {p.id === youId && (
                          <span className="text-xs font-semibold text-[#f0c775]">(Ty)</span>
                        )}
                        {p.isHost && <Crown className="h-3.5 w-3.5 text-[#facc15]" />}
                      </div>
                      <p className="text-xs text-[#aba0b5]">
                        {p.isBot ? 'Bot kupiecki' : p.connected ? 'Gotowy przy stole' : 'Rozłączony'}
                      </p>
                    </div>
                  </div>

                  {isHost && p.id !== youId && (
                    <div className="flex items-center gap-1.5">
                      {!p.isBot && (
                        <button
                          type="button"
                          onClick={() => onTransferHost(p.id)}
                          title="Przekaż gospodarza"
                          className="rounded-lg p-1.5 text-[#cbc0d4] hover:bg-white/10 hover:text-[#facc15]"
                        >
                          <Crown className="h-4 w-4" />
                        </button>
                      )}
                      {p.isBot ? (
                        <button
                          type="button"
                          onClick={() => onRemoveBot(p.id)}
                          title="Usuń bota"
                          className="rounded-lg p-1.5 text-[#cbc0d4] hover:bg-white/10 hover:text-[#f87171]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onKickPlayer(p.id)}
                          title="Usuń gracza"
                          className="rounded-lg p-1.5 text-[#cbc0d4] hover:bg-white/10 hover:text-[#f87171]"
                        >
                          <UserX className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {isHost && room.players.length < room.settings.maxPlayers && (
              <button
                type="button"
                onClick={onAddBot}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed border-[#d4af63]/35 bg-[#161421] px-4 py-2.5 text-sm font-semibold text-[#f0c775] transition-colors hover:border-[#d4a138]"
              >
                <Plus className="h-4 w-4" />
                <span>Dodaj bota kupca</span>
              </button>
            )}
          </section>

          <section className="flex flex-col justify-between rounded-2xl border border-[#d4af63]/20 bg-[#1a1726] p-6 lg:col-span-5">
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#fcf7ec]">
                Ustawienia stołu
              </h2>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#d6cce0]">
                  Limit graczy (2–4)
                </label>
                <select
                  disabled={!isHost}
                  value={room.settings.maxPlayers}
                  onChange={(e) => onUpdateSettings({ maxPlayers: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#d4af63]/25 bg-[#110f1a] px-3 py-2.5 text-sm text-[#fcf7ec] disabled:opacity-60"
                >
                  {[2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} graczy
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#d6cce0]">
                  Próg zwycięstwa
                </label>
                <select
                  disabled={!isHost}
                  value={room.settings.targetPoints}
                  onChange={(e) => onUpdateSettings({ targetPoints: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#d4af63]/25 bg-[#110f1a] px-3 py-2.5 text-sm text-[#fcf7ec] disabled:opacity-60"
                >
                  <option value={12}>12 pkt prestiżu</option>
                  <option value={15}>15 pkt prestiżu (oficjalny)</option>
                  <option value={18}>18 pkt prestiżu</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#d6cce0]">
                  Czas na turę
                </label>
                <select
                  disabled={!isHost}
                  value={room.settings.turnTimeSeconds}
                  onChange={(e) => onUpdateSettings({ turnTimeSeconds: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#d4af63]/25 bg-[#110f1a] px-3 py-2.5 text-sm text-[#fcf7ec] disabled:opacity-60"
                >
                  <option value={0}>Bez limitu</option>
                  <option value={60}>60 sekund</option>
                  <option value={90}>90 sekund</option>
                  <option value={120}>120 sekund</option>
                </select>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-[#d4af63]/16 bg-[#13111d] px-3.5 py-2.5 text-sm">
                <span>Pokój publiczny</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={room.settings.isPublic}
                  onChange={(e) => onUpdateSettings({ isPublic: e.target.checked })}
                  className="h-4 w-4 accent-[#d4a138]"
                />
              </label>
            </div>

            <div className="mt-6">
              {isHost ? (
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={onStartGame}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4a138] py-3.5 text-sm font-bold text-[#1a1305] shadow-lg transition-colors hover:bg-[#e5b349] disabled:opacity-50"
                >
                  <Play className="h-4 w-4" />
                  <span>
                    {canStart
                      ? 'Rozłóż klejnoty i zacznij grę'
                      : 'Dodaj jeszcze min. 1 gracza lub bota'}
                  </span>
                </button>
              ) : (
                <p className="rounded-xl border border-[#d4af63]/15 bg-[#13111d] py-3 text-center text-sm text-[#c7bdd0]">
                  Oczekiwanie na start gospodarza...
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
