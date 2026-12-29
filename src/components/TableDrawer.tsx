import React, { useEffect, useState } from 'react';
import { MessageSquare, ScrollText, Send, X } from 'lucide-react';

export interface TableLogEntry {
  id: string;
  type: string;
  message: string;
  playerName?: string;
  playerColor?: string;
}

export interface TableReactionItem {
  id: string;
  emoji: string;
  label: string;
}

interface TableDrawerProps {
  open: boolean;
  onClose: () => void;
  entries: TableLogEntry[];
  reactions: TableReactionItem[];
  isSpectator: boolean;
  accentHex: string;
  panelBg: string;
  headerBg: string;
  borderColor: string;
  onSendChat: (text: string) => void;
  onReact: (reactionId: string) => void;
  getEntryClass?: (type: string) => string;
  initialTab?: 'log' | 'chat';
}

export const TableDrawer: React.FC<TableDrawerProps> = ({
  open,
  onClose,
  entries,
  reactions,
  isSpectator,
  accentHex,
  panelBg,
  headerBg,
  borderColor,
  onSendChat,
  onReact,
  getEntryClass,
  initialTab = 'log',
}) => {
  const [tab, setTab] = useState<'log' | 'chat'>(initialTab);
  const [chatText, setChatText] = useState('');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const filtered = entries
    .filter((l) => (tab === 'chat' ? l.type === 'chat' : l.type !== 'chat'))
    .slice(-80);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatText.trim();
    if (!cleaned) return;
    onSendChat(cleaned);
    setChatText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Zamknij panel"
        onClick={onClose}
        className="flex-1 bg-black/45 backdrop-blur-[2px]"
      />
      {/* Slide-over drawer */}
      <aside
        style={{ backgroundColor: panelBg, borderColor }}
        className="flex h-full w-full max-w-[360px] flex-col border-l shadow-2xl"
      >
        <div
          style={{ backgroundColor: headerBg, borderColor }}
          className="flex items-center justify-between border-b px-3 py-2"
        >
          <div className="flex flex-1 gap-1">
            <button
              type="button"
              onClick={() => setTab('log')}
              style={tab === 'log' ? { color: accentHex, borderColor: accentHex } : undefined}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2 text-xs font-bold transition ${
                tab === 'log' ? '' : 'border-transparent text-white/60 hover:text-white'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>Przebieg</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('chat')}
              style={tab === 'chat' ? { color: accentHex, borderColor: accentHex } : undefined}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2 text-xs font-bold transition ${
                tab === 'chat' ? '' : 'border-transparent text-white/60 hover:text-white'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Czat</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="ml-2 rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto p-3 text-xs">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-white/45">
              {tab === 'chat' ? 'Napisz pierwszą wiadomość do stołu!' : 'Brak wpisów w dzienniku.'}
            </p>
          ) : (
            filtered.map((entry) => (
              <div
                key={entry.id}
                className={
                  getEntryClass
                    ? getEntryClass(entry.type)
                    : 'rounded-lg bg-black/25 px-2.5 py-1.5 leading-snug text-white/90'
                }
              >
                {entry.playerName && (
                  <span
                    style={{ color: entry.playerColor ?? accentHex }}
                    className="mr-1 font-bold"
                  >
                    {entry.playerName}:
                  </span>
                )}
                <span>{entry.message}</span>
              </div>
            ))
          )}
        </div>

        {!isSpectator && (
          <div
            style={{ backgroundColor: headerBg, borderColor }}
            className="space-y-2 border-t p-3"
          >
            <div className="flex flex-wrap gap-1.5">
              {reactions.map((rx) => (
                <button
                  key={rx.id}
                  type="button"
                  onClick={() => onReact(rx.id)}
                  title={rx.label}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-base transition hover:bg-white/20"
                >
                  {rx.emoji}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit} className="flex gap-1.5">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                maxLength={140}
                placeholder="Napisz do stołu..."
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/35 px-3 py-2 text-xs text-white placeholder-white/40 outline-none focus:border-white/40"
              />
              <button
                type="submit"
                style={{ backgroundColor: accentHex }}
                className="rounded-lg px-3 py-2 text-[#140f08] transition hover:brightness-110"
                aria-label="Wyślij"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
};
