import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HerdAnimalKey,
  HerdInventory,
  LeaderboardEntry,
  ReactionBroadcast,
  ReactionId,
  RoomSettings,
  RoomState,
  RoomSummary,
  WsClientMessage,
  WsServerMessage,
} from '../shared/gameTypes';
import { sound } from './lib/audio';
import { LobbyView } from './components/LobbyView';
import { WaitingRoom } from './components/WaitingRoom';
import { BoardView } from './components/BoardView';
import { RulesModal } from './components/RulesModal';
import { OfflineBanner } from './components/OfflineBanner';

const SESSION_KEY = 'superfarmer_session_id';
const NAME_KEY = 'superfarmer_player_name';

function getOrCreateSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id = `p-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return `p-${Math.random().toString(36).slice(2, 10)}`;
  }
}

interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'good' | 'warn' | 'bad';
}

export default function App() {
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem(NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [room, setRoom] = useState<RoomState | null>(null);
  const [youId, setYouId] = useState<string>(sessionId);
  const [isSpectator, setIsSpectator] = useState(false);
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [reactions, setReactions] = useState<ReactionBroadcast[]>([]);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const activeCodeRef = useRef<string | null>(null);
  const lastRollIdRef = useRef<number>(-1);
  const lastStatusRef = useRef<string | null>(null);
  const playerNameRef = useRef<string>(playerName);
  const reconnectTimerRef = useRef<number | null>(null);
  const pendingBotsRef = useRef<number>(0);
  const autoStartRef = useRef<boolean>(false);

  playerNameRef.current = playerName;

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    [],
  );

  const sendWs = useCallback((msg: WsClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const fetchLobbyData = useCallback(async () => {
    try {
      const [roomsRes, lbRes] = await Promise.all([
        fetch('/api/rooms'),
        fetch('/api/leaderboard'),
      ]);
      if (roomsRes.ok) {
        const data = (await roomsRes.json()) as { rooms?: RoomSummary[] };
        if (Array.isArray(data.rooms)) setPublicRooms(data.rooms);
      }
      if (lbRes.ok) {
        const lbData = (await lbRes.json()) as { leaderboard?: LeaderboardEntry[] };
        if (Array.isArray(lbData.leaderboard)) setLeaderboard(lbData.leaderboard);
      }
    } catch {
      // ignore offline transient fetch error
    }
  }, []);

  const connectAndJoin = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) return;
      setError(null);
      activeCodeRef.current = normalized;

      const openSocket = () => {
        if (wsRef.current) {
          wsRef.current.close();
          wsRef.current = null;
        }
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
        wsRef.current = ws;

        ws.onopen = () => {
          const cleanName = playerNameRef.current.trim() || 'Farmer';
          ws.send(
            JSON.stringify({
              type: 'room:join',
              roomCode: normalized,
              sessionId,
              playerName: cleanName,
            } satisfies WsClientMessage),
          );
          const url = new URL(window.location.href);
          url.searchParams.set('room', normalized);
          window.history.replaceState({}, '', url.toString());
        };

        ws.onmessage = (ev) => {
          let msg: WsServerMessage;
          try {
            msg = JSON.parse(String(ev.data)) as WsServerMessage;
          } catch {
            return;
          }

          if (msg.type === 'room:state') {
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setRoom(msg.state);
            setBusy(false);

            if (pendingBotsRef.current > 0 && msg.state.status === 'lobby') {
              const count = pendingBotsRef.current;
              pendingBotsRef.current = 0;
              for (let i = 0; i < count; i++) {
                ws.send(JSON.stringify({ type: 'room:addBot' }));
              }
              if (autoStartRef.current) {
                autoStartRef.current = false;
                window.setTimeout(() => {
                  ws.send(JSON.stringify({ type: 'game:start' }));
                }, 150);
              }
            }

            const newRoll = msg.state.lastRoll;
            if (newRoll && newRoll.rollId !== lastRollIdRef.current) {
              const isFresh = lastRollIdRef.current !== -1;
              lastRollIdRef.current = newRoll.rollId;
              if (isFresh) {
                sound.playDiceRattle();
                window.setTimeout(() => {
                  if (newRoll.blockedFox || newRoll.blockedWolf) {
                    sound.playDogBark();
                  } else if (newRoll.foxStruck || newRoll.wolfStruck) {
                    sound.playPredator();
                  } else if (Object.keys(newRoll.gains).length > 0) {
                    sound.playGain();
                  }
                }, 850);
              }
            }

            if (msg.state.status === 'finished' && lastStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastStatusRef.current = msg.state.status;
          } else if (msg.type === 'game:reaction') {
            const rx = msg.reaction;
            setReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'room:error') {
            setError(msg.message);
            setBusy(false);
            activeCodeRef.current = null;
          } else if (msg.type === 'room:kicked') {
            setRoom(null);
            activeCodeRef.current = null;
            pushToast('Zostałeś usunięty z pokoju przez gospodarza.', 'warn');
          } else if (msg.type === 'game:toast') {
            pushToast(msg.message, msg.tone);
          }
        };

        ws.onclose = () => {
          if (activeCodeRef.current) {
            if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = window.setTimeout(() => {
              if (activeCodeRef.current) openSocket();
            }, 2200);
          }
        };
      };

      openSocket();
    },
    [pushToast, sessionId],
  );

  useEffect(() => {
    void fetchLobbyData();
    const timer = window.setInterval(() => {
      if (!activeCodeRef.current) void fetchLobbyData();
    }, 5000);

    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    if (urlRoom && !activeCodeRef.current) {
      connectAndJoin(urlRoom);
    }

    return () => {
      window.clearInterval(timer);
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connectAndJoin, fetchLobbyData]);

  const handlePlayerNameChange = (name: string) => {
    setPlayerName(name);
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      // ignore storage error
    }
  };

  const handleCreateRoom = async (settings: RoomSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastRollIdRef.current = -1;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju. Spróbuj ponownie.');
      setBusy(false);
    }
  };

  const handleQuickBots = async (playerCount: number, settings: RoomSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(2, Math.min(8, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(1, playerCount - 1);
      autoStartRef.current = true;
      lastRollIdRef.current = -1;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić gry z botami.');
      setBusy(false);
    }
  };

  const handleLeave = () => {
    sendWs({ type: 'room:leave' });
    activeCodeRef.current = null;
    if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setRoom(null);
    setIsSpectator(false);
    setReactions([]);
    lastRollIdRef.current = -1;
    lastStatusRef.current = null;
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
    void fetchLobbyData();
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
  };

  return (
    <>
      {!room ? (
        <LobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={publicRooms}
          leaderboard={leaderboard}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateRoom}
          onQuickBots={handleQuickBots}
          onJoinRoom={(code) => {
            lastRollIdRef.current = -1;
            connectAndJoin(code);
          }}
          onOpenRules={() => setRulesOpen(true)}
          error={error}
          busy={busy}
        />
      ) : room.status === 'lobby' ? (
        <WaitingRoom
          room={room}
          youId={youId}
          onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
          onAddBot={() => sendWs({ type: 'room:addBot' })}
          onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
          onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
          onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
          onStartGame={() => sendWs({ type: 'game:start' })}
          onLeave={handleLeave}
          onOpenRules={() => setRulesOpen(true)}
        />
      ) : (
        <BoardView
          room={room}
          youId={youId}
          isSpectator={isSpectator}
          muted={muted}
          reactions={reactions}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onLeave={handleLeave}
          onTogglePause={() => sendWs({ type: 'game:togglePause' })}
          onTrade={(give: Partial<HerdInventory>, receive: Partial<HerdInventory>) => {
            sound.playTrade();
            sendWs({ type: 'game:trade', give, receive });
          }}
          onProposeTrade={(toPlayerId, give, receive) => {
            sound.playClick();
            sendWs({ type: 'game:proposeTrade', toPlayerId, give, receive });
          }}
          onRespondTrade={(offerId, accept) => {
            if (accept) sound.playTrade();
            sendWs({ type: 'game:respondTrade', offerId, accept });
          }}
          onCancelTrade={() => sendWs({ type: 'game:cancelTrade' })}
          onBuyPasture={(tier) => {
            sound.playTrade();
            sendWs({ type: 'game:buyPasture', tier });
          }}
          onSelectBadger={(animal: HerdAnimalKey | null) => {
            sound.playClick();
            sendWs({ type: 'game:selectBadger', animal });
          }}
          onRoll={() => sendWs({ type: 'game:roll' })}
          onRestart={() => sendWs({ type: 'game:restart' })}
          onSendChat={(text) => sendWs({ type: 'chat:send', text })}
          onSendReaction={(reactionId: ReactionId) => {
            sound.playClick();
            sendWs({ type: 'chat:react', reactionId });
          }}
        />
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <OfflineBanner />

      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4 lg:bottom-4">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`animate-soft-fade rounded-xl border px-4 py-2.5 text-center text-sm font-medium shadow-xl ${
                t.tone === 'good'
                  ? 'border-[#49ad76] bg-[#14472c] text-[#ecfff4]'
                  : t.tone === 'warn'
                  ? 'border-[#d4922a] bg-[#4a3210] text-[#fff3d6]'
                  : t.tone === 'bad'
                  ? 'border-[#dc6a58] bg-[#551f18] text-[#fde8e3]'
                  : 'border-[#b8a582] bg-[#1c3027] text-[#f5efe2]'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
