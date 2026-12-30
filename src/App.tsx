import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_ROOM_SETTINGS,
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
import {
  CatanClientMessage,
  CatanReactionBroadcast,
  CatanRoomState,
  CatanRoomSummary,
  CatanServerMessage,
  CatanSettings,
  DEFAULT_CATAN_SETTINGS,
} from '../shared/catanTypes';
import {
  DEFAULT_TTR_SETTINGS,
  TtrClientMessage,
  TtrReactionBroadcast,
  TtrRoomState,
  TtrRoomSummary,
  TtrServerMessage,
  TtrSettings,
} from '../shared/ttrTypes';
import {
  DEFAULT_EK_SETTINGS,
  EkClientMessage,
  EkReactionBroadcast,
  EkRoomState,
  EkRoomSummary,
  EkServerMessage,
  EkSettings,
} from '../shared/ekTypes';
import {
  DEFAULT_SPLENDOR_SETTINGS,
  SplendorClientMessage,
  SplendorReactionBroadcast,
  SplendorRoomState,
  SplendorRoomSummary,
  SplendorServerMessage,
  SplendorSettings,
} from '../shared/splendorTypes';
import { sound } from './lib/audio';
import { GameHubView } from './components/GameHubView';
import { LobbyView } from './components/LobbyView';
import { WaitingRoom } from './components/WaitingRoom';
import { BoardView } from './components/BoardView';
import { RulesModal } from './components/RulesModal';
import { CatanLobbyView } from './components/catan/CatanLobbyView';
import { CatanWaitingRoom } from './components/catan/CatanWaitingRoom';
import { CatanBoardView } from './components/catan/CatanBoardView';
import { CatanRulesModal } from './components/catan/CatanRulesModal';
import { TtrLobbyView } from './components/ttr/TtrLobbyView';
import { TtrWaitingRoom } from './components/ttr/TtrWaitingRoom';
import { TtrBoardView } from './components/ttr/TtrBoardView';
import { TtrRulesModal } from './components/ttr/TtrRulesModal';
import { EkLobbyView } from './components/ek/EkLobbyView';
import { EkWaitingRoom } from './components/ek/EkWaitingRoom';
import { EkBoardView } from './components/ek/EkBoardView';
import { EkRulesModal } from './components/ek/EkRulesModal';
import { SplendorLobbyView } from './components/splendor/SplendorLobbyView';
import { SplendorWaitingRoom } from './components/splendor/SplendorWaitingRoom';
import { SplendorBoardView } from './components/splendor/SplendorBoardView';
import { SplendorRulesModal } from './components/splendor/SplendorRulesModal';
import {
  CitadelsClientMessage,
  CitadelsReactionBroadcast,
  CitadelsRoomState,
  CitadelsRoomSummary,
  CitadelsServerMessage,
  CitadelsSettings,
  DEFAULT_CITADELS_SETTINGS,
} from '../shared/citadelsTypes';
import {
  DEFAULT_SHERIFF_SETTINGS,
  SheriffClientMessage,
  SheriffReactionBroadcast,
  SheriffRoomState,
  SheriffRoomSummary,
  SheriffServerMessage,
  SheriffSettings,
} from '../shared/sheriffTypes';
import {
  DEFAULT_KEYFLOWER_SETTINGS,
  KeyflowerClientMessage,
  KeyflowerReactionBroadcast,
  KeyflowerRoomState,
  KeyflowerRoomSummary,
  KeyflowerServerMessage,
  KeyflowerSettings,
} from '../shared/keyflowerTypes';
import { CitadelsLobbyView } from './components/citadels/CitadelsLobbyView';
import { CitadelsWaitingRoom } from './components/citadels/CitadelsWaitingRoom';
import { CitadelsBoardView } from './components/citadels/CitadelsBoardView';
import { CitadelsRulesModal } from './components/citadels/CitadelsRulesModal';
import { SheriffLobbyView } from './components/sheriff/SheriffLobbyView';
import { SheriffWaitingRoom } from './components/sheriff/SheriffWaitingRoom';
import { SheriffBoardView } from './components/sheriff/SheriffBoardView';
import { SheriffRulesModal } from './components/sheriff/SheriffRulesModal';
import { KeyflowerLobbyView } from './components/keyflower/KeyflowerLobbyView';
import { KeyflowerWaitingRoom } from './components/keyflower/KeyflowerWaitingRoom';
import { KeyflowerBoardView } from './components/keyflower/KeyflowerBoardView';
import { KeyflowerRulesModal } from './components/keyflower/KeyflowerRulesModal';
import {
  DEFAULT_MONOPOLY_SETTINGS,
  MonopolyClientMessage,
  MonopolyRoomState,
  MonopolyRoomSummary,
  MonopolyServerMessage,
  MonopolySettings,
} from '../shared/monopolyTypes';
import { MonopolyLobbyView } from './components/monopoly/MonopolyLobbyView';
import { MonopolyWaitingRoom } from './components/monopoly/MonopolyWaitingRoom';
import {
  MonopolyBoardView,
  MonopolyReactionBroadcast,
} from './components/monopoly/MonopolyBoardView';
import { MonopolyRulesModal } from './components/monopoly/MonopolyRulesModal';
import {
  DEFAULT_POKER_SETTINGS,
  PokerClientMessage,
  PokerRoomState,
  PokerRoomSummary,
  PokerServerMessage,
  PokerSettings,
} from '../shared/pokerTypes';
import { PokerLobbyView } from './components/poker/PokerLobbyView';
import { PokerWaitingRoom } from './components/poker/PokerWaitingRoom';
import {
  PokerReactionBroadcast,
  PokerTableView,
} from './components/poker/PokerTableView';
import { PokerRulesModal } from './components/poker/PokerRulesModal';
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

type ActiveGameMenu =
  | 'hub'
  | 'superfarmer'
  | 'catan'
  | 'ttr'
  | 'ek'
  | 'splendor'
  | 'citadels'
  | 'sheriff'
  | 'keyflower'
  | 'monopoly'
  | 'poker';

export default function App() {
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem(NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [selectedMenu, setSelectedMenu] = useState<ActiveGameMenu>('hub');

  // Superfarmer room state
  const [room, setRoom] = useState<RoomState | null>(null);
  const [reactions, setReactions] = useState<ReactionBroadcast[]>([]);
  const [rulesOpen, setRulesOpen] = useState(false);

  // Catan room state
  const [catanRoom, setCatanRoom] = useState<CatanRoomState | null>(null);
  const [catanReactions, setCatanReactions] = useState<CatanReactionBroadcast[]>([]);
  const [catanRulesOpen, setCatanRulesOpen] = useState(false);

  // Ticket to Ride Europe room state
  const [ttrRoom, setTtrRoom] = useState<TtrRoomState | null>(null);
  const [ttrReactions, setTtrReactions] = useState<TtrReactionBroadcast[]>([]);
  const [ttrRulesOpen, setTtrRulesOpen] = useState(false);

  // Exploding Kittens room state
  const [ekRoom, setEkRoom] = useState<EkRoomState | null>(null);
  const [ekReactions, setEkReactions] = useState<EkReactionBroadcast[]>([]);
  const [ekRulesOpen, setEkRulesOpen] = useState(false);

  // Splendor room state
  const [splendorRoom, setSplendorRoom] = useState<SplendorRoomState | null>(null);
  const [splendorReactions, setSplendorReactions] = useState<SplendorReactionBroadcast[]>([]);
  const [splendorRulesOpen, setSplendorRulesOpen] = useState(false);

  // Citadels room state
  const [citadelsRoom, setCitadelsRoom] = useState<CitadelsRoomState | null>(null);
  const [citadelsReactions, setCitadelsReactions] = useState<CitadelsReactionBroadcast[]>([]);
  const [citadelsRulesOpen, setCitadelsRulesOpen] = useState(false);

  // Sheriff room state
  const [sheriffRoom, setSheriffRoom] = useState<SheriffRoomState | null>(null);
  const [sheriffReactions, setSheriffReactions] = useState<SheriffReactionBroadcast[]>([]);
  const [sheriffRulesOpen, setSheriffRulesOpen] = useState(false);

  // Keyflower room state
  const [keyflowerRoom, setKeyflowerRoom] = useState<KeyflowerRoomState | null>(null);
  const [keyflowerReactions, setKeyflowerReactions] = useState<KeyflowerReactionBroadcast[]>([]);
  const [keyflowerRulesOpen, setKeyflowerRulesOpen] = useState(false);

  // Monopoly room state
  const [monopolyRoom, setMonopolyRoom] = useState<MonopolyRoomState | null>(null);
  const [monopolyReactions, setMonopolyReactions] = useState<MonopolyReactionBroadcast[]>([]);
  const [monopolyRulesOpen, setMonopolyRulesOpen] = useState(false);

  // Poker room state
  const [pokerRoom, setPokerRoom] = useState<PokerRoomState | null>(null);
  const [pokerReactions, setPokerReactions] = useState<PokerReactionBroadcast[]>([]);
  const [pokerRulesOpen, setPokerRulesOpen] = useState(false);

  const [rulesMode, setRulesMode] = useState<'simple' | 'full'>('full');

  // Shared state
  const [youId, setYouId] = useState<string>(sessionId);
  const [isSpectator, setIsSpectator] = useState(false);
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [catanPublicRooms, setCatanPublicRooms] = useState<CatanRoomSummary[]>([]);
  const [ttrPublicRooms, setTtrPublicRooms] = useState<TtrRoomSummary[]>([]);
  const [ekPublicRooms, setEkPublicRooms] = useState<EkRoomSummary[]>([]);
  const [splendorPublicRooms, setSplendorPublicRooms] = useState<SplendorRoomSummary[]>([]);
  const [citadelsPublicRooms, setCitadelsPublicRooms] = useState<CitadelsRoomSummary[]>([]);
  const [sheriffPublicRooms, setSheriffPublicRooms] = useState<SheriffRoomSummary[]>([]);
  const [keyflowerPublicRooms, setKeyflowerPublicRooms] = useState<KeyflowerRoomSummary[]>([]);
  const [monopolyPublicRooms, setMonopolyPublicRooms] = useState<MonopolyRoomSummary[]>([]);
  const [pokerPublicRooms, setPokerPublicRooms] = useState<PokerRoomSummary[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const activeCodeRef = useRef<string | null>(null);
  const lastRollIdRef = useRef<number>(-1);
  const lastCatanRollIdRef = useRef<number>(-1);
  const lastStatusRef = useRef<string | null>(null);
  const lastCatanStatusRef = useRef<string | null>(null);
  const lastTtrStatusRef = useRef<string | null>(null);
  const lastEkStatusRef = useRef<string | null>(null);
  const lastEkEventIdRef = useRef<string | null>(null);
  const lastSplendorStatusRef = useRef<string | null>(null);
  const lastCitadelsStatusRef = useRef<string | null>(null);
  const lastSheriffStatusRef = useRef<string | null>(null);
  const lastKeyflowerStatusRef = useRef<string | null>(null);
  const lastMonopolyStatusRef = useRef<string | null>(null);
  const lastMonopolyRollIdRef = useRef<number>(-1);
  const lastPokerStatusRef = useRef<string | null>(null);
  const lastPokerActionIdRef = useRef<number>(-1);
  const lastPokerPhaseRef = useRef<string | null>(null);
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

  const sendWs = useCallback(
    (
      msg:
        | WsClientMessage
        | CatanClientMessage
        | TtrClientMessage
        | EkClientMessage
        | SplendorClientMessage
        | CitadelsClientMessage
        | SheriffClientMessage
        | KeyflowerClientMessage
        | MonopolyClientMessage
        | PokerClientMessage,
    ) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
      }
    },
    [],
  );

  const fetchLobbyData = useCallback(async () => {
    try {
      const [roomsRes, catanRes, ttrRes, ekRes, spRes, citRes, shfRes, kfRes, monRes, pkRes, lbRes] =
        await Promise.all([
          fetch('/api/rooms'),
          fetch('/api/catan/rooms'),
          fetch('/api/ttr/rooms'),
          fetch('/api/ek/rooms'),
          fetch('/api/splendor/rooms'),
          fetch('/api/citadels/rooms'),
          fetch('/api/sheriff/rooms'),
          fetch('/api/keyflower/rooms'),
          fetch('/api/monopoly/rooms'),
          fetch('/api/poker/rooms'),
          fetch('/api/leaderboard'),
        ]);
      if (roomsRes.ok) {
        const data = (await roomsRes.json()) as { rooms?: RoomSummary[] };
        if (Array.isArray(data.rooms)) setPublicRooms(data.rooms);
      }
      if (catanRes.ok) {
        const cData = (await catanRes.json()) as { rooms?: CatanRoomSummary[] };
        if (Array.isArray(cData.rooms)) setCatanPublicRooms(cData.rooms);
      }
      if (ttrRes.ok) {
        const tData = (await ttrRes.json()) as { rooms?: TtrRoomSummary[] };
        if (Array.isArray(tData.rooms)) setTtrPublicRooms(tData.rooms);
      }
      if (ekRes.ok) {
        const eData = (await ekRes.json()) as { rooms?: EkRoomSummary[] };
        if (Array.isArray(eData.rooms)) setEkPublicRooms(eData.rooms);
      }
      if (spRes.ok) {
        const sData = (await spRes.json()) as { rooms?: SplendorRoomSummary[] };
        if (Array.isArray(sData.rooms)) setSplendorPublicRooms(sData.rooms);
      }
      if (citRes.ok) {
        const data = (await citRes.json()) as { rooms?: CitadelsRoomSummary[] };
        if (Array.isArray(data.rooms)) setCitadelsPublicRooms(data.rooms);
      }
      if (shfRes.ok) {
        const data = (await shfRes.json()) as { rooms?: SheriffRoomSummary[] };
        if (Array.isArray(data.rooms)) setSheriffPublicRooms(data.rooms);
      }
      if (kfRes.ok) {
        const data = (await kfRes.json()) as { rooms?: KeyflowerRoomSummary[] };
        if (Array.isArray(data.rooms)) setKeyflowerPublicRooms(data.rooms);
      }
      if (monRes.ok) {
        const data = (await monRes.json()) as { rooms?: MonopolyRoomSummary[] };
        if (Array.isArray(data.rooms)) setMonopolyPublicRooms(data.rooms);
      }
      if (pkRes.ok) {
        const data = (await pkRes.json()) as { rooms?: PokerRoomSummary[] };
        if (Array.isArray(data.rooms)) setPokerPublicRooms(data.rooms);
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
          const cleanName = playerNameRef.current.trim() || 'Gracz';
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
          let msg:
            | WsServerMessage
            | CatanServerMessage
            | TtrServerMessage
            | EkServerMessage
            | SplendorServerMessage
            | CitadelsServerMessage
            | SheriffServerMessage
            | KeyflowerServerMessage
            | MonopolyServerMessage
            | PokerServerMessage;
          try {
            msg = JSON.parse(String(ev.data)) as
              | WsServerMessage
              | CatanServerMessage
              | TtrServerMessage
              | EkServerMessage
              | SplendorServerMessage
              | CitadelsServerMessage
              | SheriffServerMessage
              | KeyflowerServerMessage
              | MonopolyServerMessage
              | PokerServerMessage;
          } catch {
            return;
          }

          if (msg.type === 'room:state') {
            setCatanRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setPokerRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setRoom(msg.state);
            setSelectedMenu('superfarmer');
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
                  if (newRoll.blockedFox || newRoll.blockedWolf) sound.playDogBark();
                  else if (newRoll.foxStruck || newRoll.wolfStruck) sound.playPredator();
                  else if (Object.keys(newRoll.gains).length > 0) sound.playGain();
                }, 850);
              }
            }

            if (msg.state.status === 'finished' && lastStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastStatusRef.current = msg.state.status;
          } else if (msg.type === 'catan:state') {
            setRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setCatanRoom(msg.state);
            setSelectedMenu('catan');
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
            if (newRoll && newRoll.rollId !== lastCatanRollIdRef.current) {
              const isFresh = lastCatanRollIdRef.current !== -1;
              lastCatanRollIdRef.current = newRoll.rollId;
              if (isFresh) {
                sound.playDiceRattle();
                if (newRoll.total === 7) {
                  window.setTimeout(() => sound.playPredator(), 400);
                } else if (Object.keys(newRoll.produced).length > 0) {
                  window.setTimeout(() => sound.playGain(), 400);
                }
              }
            }

            if (msg.state.status === 'finished' && lastCatanStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastCatanStatusRef.current = msg.state.status;
          } else if (msg.type === 'ttr:state') {
            setRoom(null);
            setCatanRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setTtrRoom(msg.state);
            setSelectedMenu('ttr');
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

            if (msg.state.status === 'finished' && lastTtrStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastTtrStatusRef.current = msg.state.status;
          } else if (msg.type === 'ek:state') {
            setRoom(null);
            setCatanRoom(null);
            setTtrRoom(null);
            setSplendorRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setEkRoom(msg.state);
            setSelectedMenu('ek');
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

            const ev = msg.state.lastEvent;
            if (ev && ev.id !== lastEkEventIdRef.current) {
              const isFresh = lastEkEventIdRef.current !== null;
              lastEkEventIdRef.current = ev.id;
              if (isFresh) {
                if (ev.type === 'explosion') sound.playPredator();
                else if (ev.type === 'defuse') sound.playDogBark();
                else if (ev.type === 'nope') sound.playClick();
                else if (ev.type === 'steal') sound.playTrade();
              }
            }

            if (msg.state.status === 'finished' && lastEkStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastEkStatusRef.current = msg.state.status;
          } else if (msg.type === 'sp:state') {
            setRoom(null);
            setCatanRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setSplendorRoom(msg.state);
            setSelectedMenu('splendor');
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

            if (msg.state.status === 'finished' && lastSplendorStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastSplendorStatusRef.current = msg.state.status;
          } else if (msg.type === 'cit:state') {
            setRoom(null);
            setCatanRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setSheriffRoom(null);
            setKeyflowerRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setCitadelsRoom(msg.state);
            setSelectedMenu('citadels');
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

            if (msg.state.status === 'finished' && lastCitadelsStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastCitadelsStatusRef.current = msg.state.status;
          } else if (msg.type === 'shf:state') {
            setRoom(null);
            setCatanRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setCitadelsRoom(null);
            setKeyflowerRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setSheriffRoom(msg.state);
            setSelectedMenu('sheriff');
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

            if (msg.state.status === 'finished' && lastSheriffStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastSheriffStatusRef.current = msg.state.status;
          } else if (msg.type === 'kf:state') {
            setRoom(null);
            setCatanRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setCitadelsRoom(null);
            setSheriffRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setKeyflowerRoom(msg.state);
            setSelectedMenu('keyflower');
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

            if (msg.state.status === 'finished' && lastKeyflowerStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastKeyflowerStatusRef.current = msg.state.status;
          } else if (msg.type === 'mon:state') {
            setRoom(null);
            setCatanRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setCitadelsRoom(null);
            setSheriffRoom(null);
            setKeyflowerRoom(null);
            setPokerRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setMonopolyRoom(msg.state);
            setSelectedMenu('monopoly');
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
            if (newRoll && newRoll.id !== lastMonopolyRollIdRef.current) {
              const isFresh = lastMonopolyRollIdRef.current !== -1;
              lastMonopolyRollIdRef.current = newRoll.id;
              if (isFresh) sound.playDiceRattle();
            }

            if (msg.state.status === 'finished' && lastMonopolyStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastMonopolyStatusRef.current = msg.state.status;
          } else if (msg.type === 'poker:state') {
            setRoom(null);
            setCatanRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setCitadelsRoom(null);
            setSheriffRoom(null);
            setKeyflowerRoom(null);
            setMonopolyRoom(null);
            setYouId(msg.youId);
            setIsSpectator(Boolean(msg.isSpectator));
            setPokerRoom(msg.state);
            setSelectedMenu('poker');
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

            const newAction = msg.state.lastAction;
            if (newAction && newAction.id !== lastPokerActionIdRef.current) {
              const isFresh = lastPokerActionIdRef.current !== -1;
              lastPokerActionIdRef.current = newAction.id;
              if (isFresh) {
                if (newAction.type === 'all_in') sound.playDiceRattle();
                else if (newAction.type === 'raise' || newAction.type === 'call') sound.playTrade();
                else if (newAction.type === 'win') sound.playGain();
                else sound.playClick();
              }
            }

            if (msg.state.phase === 'showdown' && lastPokerPhaseRef.current !== 'showdown') {
              sound.playVictory();
            }
            lastPokerPhaseRef.current = msg.state.phase;

            if (msg.state.status === 'finished' && lastPokerStatusRef.current === 'playing') {
              sound.playVictory();
            }
            lastPokerStatusRef.current = msg.state.status;
          } else if (msg.type === 'game:reaction') {
            const rx = msg.reaction;
            setReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'catan:reaction') {
            const rx = msg.reaction;
            setCatanReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setCatanReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'ttr:reaction') {
            const rx = msg.reaction;
            setTtrReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setTtrReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'ek:reaction') {
            const rx = msg.reaction;
            setEkReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setEkReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'sp:reaction') {
            const rx = msg.reaction;
            setSplendorReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setSplendorReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'cit:reaction') {
            const rx = msg.reaction;
            setCitadelsReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setCitadelsReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'shf:reaction') {
            const rx = msg.reaction;
            setSheriffReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setSheriffReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'kf:reaction') {
            const rx = msg.reaction;
            setKeyflowerReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setKeyflowerReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'mon:reaction') {
            const rx: MonopolyReactionBroadcast = {
              id: msg.id,
              playerId: msg.playerId,
              playerName: msg.playerName,
              emoji: msg.emoji,
              label: msg.label,
            };
            setMonopolyReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setMonopolyReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'chat:reaction') {
            const rx: PokerReactionBroadcast = {
              id: msg.id,
              playerId: msg.playerId,
              playerName: msg.playerName,
              emoji: msg.emoji,
              label: msg.label,
            };
            setPokerReactions((prev) => [...prev.slice(-5), rx]);
            window.setTimeout(() => {
              setPokerReactions((prev) => prev.filter((item) => item.id !== rx.id));
            }, 2800);
          } else if (msg.type === 'room:error' || msg.type === 'error') {
            setError(msg.message);
            if (msg.type === 'room:error') {
              setBusy(false);
              activeCodeRef.current = null;
            } else {
              pushToast(msg.message, 'warn');
            }
          } else if (msg.type === 'room:kicked') {
            setRoom(null);
            setCatanRoom(null);
            setTtrRoom(null);
            setEkRoom(null);
            setSplendorRoom(null);
            setCitadelsRoom(null);
            setSheriffRoom(null);
            setKeyflowerRoom(null);
            setMonopolyRoom(null);
            setPokerRoom(null);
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

  // Superfarmer room creation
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

  // Catan room creation
  const handleCreateCatanRoom = async (settings: CatanSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/catan/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastCatanRollIdRef.current = -1;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju Catan.');
      setBusy(false);
    }
  };

  const handleQuickCatanBots = async (playerCount: number, settings: CatanSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/catan/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(2, Math.min(6, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(1, playerCount - 1);
      autoStartRef.current = true;
      lastCatanRollIdRef.current = -1;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić gry Catan z botami.');
      setBusy(false);
    }
  };

  // Ticket to Ride Europe room creation
  const handleCreateTtrRoom = async (settings: TtrSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/ttr/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastTtrStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju Europa.');
      setBusy(false);
    }
  };

  const handleQuickTtrBots = async (playerCount: number, settings: TtrSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/ttr/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(2, Math.min(5, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(1, playerCount - 1);
      autoStartRef.current = true;
      lastTtrStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić gry Europa z botami.');
      setBusy(false);
    }
  };

  // Exploding Kittens room creation
  const handleCreateEkRoom = async (settings: EkSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/ek/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastEkStatusRef.current = null;
      lastEkEventIdRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju Wybuchających Kotków.');
      setBusy(false);
    }
  };

  const handleQuickEkBots = async (playerCount: number, settings: EkSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/ek/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(2, Math.min(5, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(1, playerCount - 1);
      autoStartRef.current = true;
      lastEkStatusRef.current = null;
      lastEkEventIdRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić Wybuchających Kotków z botami.');
      setBusy(false);
    }
  };

  // Splendor room creation
  const handleCreateSplendorRoom = async (settings: SplendorSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/splendor/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastSplendorStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju Splendor.');
      setBusy(false);
    }
  };

  const handleQuickSplendorBots = async (playerCount: number, settings: SplendorSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/splendor/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(2, Math.min(4, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(1, playerCount - 1);
      autoStartRef.current = true;
      lastSplendorStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić Splendoru z botami.');
      setBusy(false);
    }
  };

  // Citadels room creation
  const handleCreateCitadelsRoom = async (settings: CitadelsSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/citadels/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastCitadelsStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju Cytadeli.');
      setBusy(false);
    }
  };

  const handleQuickCitadelsBots = async (playerCount: number, settings: CitadelsSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/citadels/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(2, Math.min(7, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(1, playerCount - 1);
      autoStartRef.current = true;
      lastCitadelsStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić Cytadeli z botami.');
      setBusy(false);
    }
  };

  // Sheriff room creation
  const handleCreateSheriffRoom = async (settings: SheriffSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/sheriff/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastSheriffStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju Szeryfa z Nottingham.');
      setBusy(false);
    }
  };

  const handleQuickSheriffBots = async (playerCount: number, settings: SheriffSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/sheriff/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(3, Math.min(6, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(2, playerCount - 1);
      autoStartRef.current = true;
      lastSheriffStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić Szeryfa z Nottingham z botami.');
      setBusy(false);
    }
  };

  // Keyflower room creation
  const handleCreateKeyflowerRoom = async (settings: KeyflowerSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/keyflower/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastKeyflowerStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju Keyflower.');
      setBusy(false);
    }
  };

  const handleQuickKeyflowerBots = async (playerCount: number, settings: KeyflowerSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/keyflower/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(2, Math.min(6, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(1, playerCount - 1);
      autoStartRef.current = true;
      lastKeyflowerStatusRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić Keyflower z botami.');
      setBusy(false);
    }
  };

  // Monopoly room creation
  const handleCreateMonopolyRoom = async (settings: MonopolySettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/monopoly/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastMonopolyStatusRef.current = null;
      lastMonopolyRollIdRef.current = -1;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć pokoju Monopoly.');
      setBusy(false);
    }
  };

  const handleQuickMonopolyBots = async (playerCount: number, settings: MonopolySettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/monopoly/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            maxPlayers: Math.max(2, Math.min(6, playerCount)),
            isPublic: false,
          },
        }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      pendingBotsRef.current = Math.max(1, playerCount - 1);
      autoStartRef.current = false;
      lastMonopolyStatusRef.current = null;
      lastMonopolyRollIdRef.current = -1;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić Monopoly z botami.');
      setBusy(false);
    }
  };

  // Poker room creation
  const handleCreatePokerRoom = async (settings: PokerSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/poker/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) throw new Error('Błąd serwera');
      const data = (await res.json()) as { code: string };
      lastPokerStatusRef.current = null;
      lastPokerActionIdRef.current = -1;
      lastPokerPhaseRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się utworzyć stołu Poker VIP.');
      setBusy(false);
    }
  };

  const handleQuickPokerBots = async (playerCount: number, settings: PokerSettings) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/poker/rooms', {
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
      lastPokerStatusRef.current = null;
      lastPokerActionIdRef.current = -1;
      lastPokerPhaseRef.current = null;
      connectAndJoin(data.code);
    } catch {
      setError('Nie udało się uruchomić Pokera z botami.');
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
    setCatanRoom(null);
    setTtrRoom(null);
    setEkRoom(null);
    setSplendorRoom(null);
    setCitadelsRoom(null);
    setSheriffRoom(null);
    setKeyflowerRoom(null);
    setMonopolyRoom(null);
    setPokerRoom(null);
    setIsSpectator(false);
    setReactions([]);
    setCatanReactions([]);
    setTtrReactions([]);
    setEkReactions([]);
    setSplendorReactions([]);
    setCitadelsReactions([]);
    setSheriffReactions([]);
    setKeyflowerReactions([]);
    setMonopolyReactions([]);
    setPokerReactions([]);
    lastRollIdRef.current = -1;
    lastCatanRollIdRef.current = -1;
    lastStatusRef.current = null;
    lastCatanStatusRef.current = null;
    lastTtrStatusRef.current = null;
    lastEkStatusRef.current = null;
    lastEkEventIdRef.current = null;
    lastSplendorStatusRef.current = null;
    lastCitadelsStatusRef.current = null;
    lastSheriffStatusRef.current = null;
    lastKeyflowerStatusRef.current = null;
    lastMonopolyStatusRef.current = null;
    lastMonopolyRollIdRef.current = -1;
    lastPokerStatusRef.current = null;
    lastPokerActionIdRef.current = -1;
    lastPokerPhaseRef.current = null;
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
      {/* Active Superfarmer Room */}
      {room ? (
        room.status === 'lobby' ? (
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
        )
      ) : catanRoom ? (
        /* Active Catan Room */
        catanRoom.status === 'lobby' ? (
          <CatanWaitingRoom
            room={catanRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={() => setCatanRulesOpen(true)}
          />
        ) : (
          <CatanBoardView
            room={catanRoom}
            youId={youId}
            isSpectator={isSpectator}
            muted={muted}
            reactions={catanReactions}
            onToggleMute={handleToggleMute}
            onOpenRules={() => setCatanRulesOpen(true)}
            onLeave={handleLeave}
            onTogglePause={() => sendWs({ type: 'game:togglePause' })}
            onRoll={() => sendWs({ type: 'catan:roll' })}
            onPlaceSettlement={(vertexId) => {
              sound.playClick();
              sendWs({ type: 'catan:placeSettlement', vertexId });
            }}
            onPlaceRoad={(edgeId) => {
              sound.playClick();
              sendWs({ type: 'catan:placeRoad', edgeId });
            }}
            onUpgradeCity={(vertexId) => {
              sound.playTrade();
              sendWs({ type: 'catan:upgradeCity', vertexId });
            }}
            onBuyDevCard={() => {
              sound.playTrade();
              sendWs({ type: 'catan:buyDevCard' });
            }}
            onPlayKnight={(cardId) => sendWs({ type: 'catan:playKnight', cardId })}
            onPlayRoadBuilding={(cardId) => sendWs({ type: 'catan:playRoadBuilding', cardId })}
            onPlayYearOfPlenty={(cardId, res1, res2) =>
              sendWs({ type: 'catan:playYearOfPlenty', cardId, res1, res2 })
            }
            onPlayMonopoly={(cardId, resource) =>
              sendWs({ type: 'catan:playMonopoly', cardId, resource })
            }
            onDiscard={(resources) => sendWs({ type: 'catan:discard', resources })}
            onMoveRobber={(hexId) => {
              sound.playClick();
              sendWs({ type: 'catan:moveRobber', hexId });
            }}
            onSteal={(targetPlayerId) => {
              sound.playPredator();
              sendWs({ type: 'catan:steal', targetPlayerId });
            }}
            onBankTrade={(give, receive) => {
              sound.playTrade();
              sendWs({ type: 'catan:bankTrade', give, receive });
            }}
            onProposeTrade={(toId, give, receive) => {
              sound.playClick();
              sendWs({ type: 'catan:proposeTrade', toId, give, receive });
            }}
            onRespondTrade={(offerId, accept) => {
              if (accept) sound.playTrade();
              sendWs({ type: 'catan:respondTrade', offerId, accept });
            }}
            onCancelTrade={(offerId) => sendWs({ type: 'catan:cancelTrade', offerId })}
            onEndTurn={() => {
              sound.playClick();
              sendWs({ type: 'catan:endTurn' });
            }}
            onRestart={() => sendWs({ type: 'game:restart' })}
            onSendChat={(text) => sendWs({ type: 'chat:send', text })}
            onSendReaction={(reactionId) => {
              sound.playClick();
              sendWs({ type: 'chat:react', reactionId });
            }}
          />
        )
      ) : ttrRoom ? (
        /* Active Ticket to Ride Europe Room */
        ttrRoom.status === 'lobby' ? (
          <TtrWaitingRoom
            room={ttrRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={() => setTtrRulesOpen(true)}
          />
        ) : (
          <TtrBoardView
            room={ttrRoom}
            youId={youId}
            isSpectator={isSpectator}
            muted={muted}
            reactions={ttrReactions}
            onToggleMute={handleToggleMute}
            onOpenRules={() => setTtrRulesOpen(true)}
            onLeave={handleLeave}
            onTogglePause={() => sendWs({ type: 'game:togglePause' })}
            onKeepInitialTickets={(ticketIds) => {
              sound.playClick();
              sendWs({ type: 'ttr:keepInitialTickets', ticketIds });
            }}
            onDrawFaceUp={(slotIndex) => {
              sound.playClick();
              sendWs({ type: 'ttr:drawFaceUp', slotIndex });
            }}
            onDrawBlind={() => {
              sound.playClick();
              sendWs({ type: 'ttr:drawBlind' });
            }}
            onClaimRoute={(routeId, payColor, locoCount) => {
              sound.playTrade();
              sendWs({ type: 'ttr:claimRoute', routeId, payColor, locoCount });
            }}
            onResolveTunnel={(payExtra) => {
              if (payExtra) sound.playTrade();
              else sound.playClick();
              sendWs({ type: 'ttr:resolveTunnel', payExtra });
            }}
            onDrawTickets={() => {
              sound.playClick();
              sendWs({ type: 'ttr:drawTickets' });
            }}
            onKeepTickets={(ticketIds) => {
              sound.playTrade();
              sendWs({ type: 'ttr:keepTickets', ticketIds });
            }}
            onBuildStation={(cityId, payColor, locoCount) => {
              sound.playTrade();
              sendWs({ type: 'ttr:buildStation', cityId, payColor, locoCount });
            }}
            onRestart={() => sendWs({ type: 'game:restart' })}
            onSendChat={(text) => sendWs({ type: 'chat:send', text })}
            onSendReaction={(reactionId) => {
              sound.playClick();
              sendWs({ type: 'chat:react', reactionId });
            }}
          />
        )
      ) : ekRoom ? (
        /* Active Exploding Kittens Room */
        ekRoom.status === 'lobby' ? (
          <EkWaitingRoom
            room={ekRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={() => setEkRulesOpen(true)}
          />
        ) : (
          <EkBoardView
            room={ekRoom}
            youId={youId}
            isSpectator={isSpectator}
            muted={muted}
            reactions={ekReactions}
            onToggleMute={handleToggleMute}
            onOpenRules={() => setEkRulesOpen(true)}
            onLeave={handleLeave}
            onTogglePause={() => sendWs({ type: 'game:togglePause' })}
            onPlayCard={(cardId, targetPlayerId) => {
              sound.playClick();
              sendWs({ type: 'ek:playCard', cardId, targetPlayerId });
            }}
            onPlayCombo={(cardIds, targetPlayerId, namedCardType, wantedDiscardId) => {
              sound.playClick();
              sendWs({
                type: 'ek:playCombo',
                cardIds,
                targetPlayerId,
                namedCardType,
                wantedDiscardId,
              });
            }}
            onNope={() => {
              sound.playClick();
              sendWs({ type: 'ek:nope' });
            }}
            onPassNope={() => sendWs({ type: 'ek:passNope' })}
            onDrawCard={() => {
              sound.playClick();
              sendWs({ type: 'ek:drawCard' });
            }}
            onInsertKitten={(index) => {
              sound.playTrade();
              sendWs({ type: 'ek:insertKitten', index });
            }}
            onGiveFavorCard={(cardId) => {
              sound.playTrade();
              sendWs({ type: 'ek:giveFavorCard', cardId });
            }}
            onRestart={() => sendWs({ type: 'game:restart' })}
            onSendChat={(text) => sendWs({ type: 'chat:send', text })}
            onSendReaction={(reactionId) => {
              sound.playClick();
              sendWs({ type: 'chat:react', reactionId });
            }}
          />
        )
      ) : splendorRoom ? (
        /* Active Splendor Room */
        splendorRoom.status === 'lobby' ? (
          <SplendorWaitingRoom
            room={splendorRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={() => setSplendorRulesOpen(true)}
          />
        ) : (
          <SplendorBoardView
            room={splendorRoom}
            youId={youId}
            isSpectator={isSpectator}
            muted={muted}
            reactions={splendorReactions}
            onToggleMute={handleToggleMute}
            onOpenRules={() => setSplendorRulesOpen(true)}
            onLeave={handleLeave}
            onTogglePause={() => sendWs({ type: 'game:togglePause' })}
            onTakeThree={(colors) => {
              sound.playGain();
              sendWs({ type: 'sp:takeThree', colors });
            }}
            onTakeTwo={(color) => {
              sound.playGain();
              sendWs({ type: 'sp:takeTwo', color });
            }}
            onReserveBoard={(level, cardId) => {
              sound.playClick();
              sendWs({ type: 'sp:reserveBoard', level, cardId });
            }}
            onReserveDeck={(level) => {
              sound.playClick();
              sendWs({ type: 'sp:reserveDeck', level });
            }}
            onBuyBoard={(level, cardId) => {
              sound.playTrade();
              sendWs({ type: 'sp:buyBoard', level, cardId });
            }}
            onBuyReserved={(cardId) => {
              sound.playTrade();
              sendWs({ type: 'sp:buyReserved', cardId });
            }}
            onDiscardTokens={(tokens) => {
              sound.playClick();
              sendWs({ type: 'sp:discardTokens', tokens });
            }}
            onChooseNoble={(nobleId) => {
              sound.playGain();
              sendWs({ type: 'sp:chooseNoble', nobleId });
            }}
            onRestart={() => sendWs({ type: 'game:restart' })}
            onSendChat={(text) => sendWs({ type: 'chat:send', text })}
            onSendReaction={(reactionId) => {
              sound.playClick();
              sendWs({ type: 'chat:react', reactionId });
            }}
          />
        )
      ) : citadelsRoom ? (
        citadelsRoom.status === 'lobby' ? (
          <CitadelsWaitingRoom
            room={citadelsRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={() => setCitadelsRulesOpen(true)}
          />
        ) : (
          <CitadelsBoardView
            room={citadelsRoom}
            youId={youId}
            isSpectator={isSpectator}
            reactions={citadelsReactions}
            onSend={(m) => {
              sound.playClick();
              sendWs(m);
            }}
            onReact={(id) => {
              sound.playClick();
              sendWs({ type: 'chat:react', reactionId: id });
            }}
            onLeave={handleLeave}
            onOpenRules={() => setCitadelsRulesOpen(true)}
          />
        )
      ) : sheriffRoom ? (
        sheriffRoom.status === 'lobby' ? (
          <SheriffWaitingRoom
            room={sheriffRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={() => setSheriffRulesOpen(true)}
          />
        ) : (
          <SheriffBoardView
            room={sheriffRoom}
            youId={youId}
            isSpectator={isSpectator}
            reactions={sheriffReactions}
            onSend={(m) => {
              sound.playClick();
              sendWs(m);
            }}
            onReact={(id) => {
              sound.playClick();
              sendWs({ type: 'chat:react', reactionId: id });
            }}
            onLeave={handleLeave}
            onOpenRules={() => setSheriffRulesOpen(true)}
          />
        )
      ) : keyflowerRoom ? (
        keyflowerRoom.status === 'lobby' ? (
          <KeyflowerWaitingRoom
            room={keyflowerRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={() => setKeyflowerRulesOpen(true)}
          />
        ) : (
          <KeyflowerBoardView
            room={keyflowerRoom}
            youId={youId}
            isSpectator={isSpectator}
            reactions={keyflowerReactions}
            onSend={(m) => {
              sound.playClick();
              sendWs(m);
            }}
            onReact={(id) => {
              sound.playClick();
              sendWs({ type: 'chat:react', reactionId: id });
            }}
            onLeave={handleLeave}
            onOpenRules={() => setKeyflowerRulesOpen(true)}
          />
        )
      ) : monopolyRoom ? (
        monopolyRoom.status === 'lobby' ? (
          <MonopolyWaitingRoom
            room={monopolyRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onCustomize={(opts) => sendWs({ type: 'mon:customize', ...opts })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={(mode = 'full') => {
              setRulesMode(mode);
              setMonopolyRulesOpen(true);
            }}
          />
        ) : (
          <MonopolyBoardView
            room={monopolyRoom}
            youId={youId}
            isSpectator={isSpectator}
            reactions={monopolyReactions}
            onSend={(m) => {
              sound.playClick();
              sendWs(m);
            }}
            onLeave={handleLeave}
            onOpenRules={(mode = 'full') => {
              setRulesMode(mode);
              setMonopolyRulesOpen(true);
            }}
          />
        )
      ) : pokerRoom ? (
        pokerRoom.status === 'lobby' ? (
          <PokerWaitingRoom
            room={pokerRoom}
            youId={youId}
            onUpdateSettings={(s) => sendWs({ type: 'room:updateSettings', settings: s })}
            onAddBot={() => sendWs({ type: 'room:addBot' })}
            onRemoveBot={(botId) => sendWs({ type: 'room:removeBot', botId })}
            onKickPlayer={(playerId) => sendWs({ type: 'room:kickPlayer', playerId })}
            onTransferHost={(playerId) => sendWs({ type: 'room:transferHost', playerId })}
            onStartGame={() => sendWs({ type: 'game:start' })}
            onLeave={handleLeave}
            onOpenRules={(mode = 'simple') => {
              setRulesMode(mode);
              setPokerRulesOpen(true);
            }}
          />
        ) : (
          <PokerTableView
            room={pokerRoom}
            youId={youId}
            isSpectator={isSpectator}
            reactions={pokerReactions}
            onSend={(m) => {
              sendWs(m);
            }}
            onLeave={handleLeave}
            onOpenRules={(mode = 'simple') => {
              setRulesMode(mode);
              setPokerRulesOpen(true);
            }}
          />
        )
      ) : selectedMenu === 'superfarmer' ? (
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
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'catan' ? (
        <CatanLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={catanPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateCatanRoom}
          onQuickBots={handleQuickCatanBots}
          onJoinRoom={(code) => {
            lastCatanRollIdRef.current = -1;
            connectAndJoin(code);
          }}
          onOpenRules={() => setCatanRulesOpen(true)}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'ttr' ? (
        <TtrLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={ttrPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateTtrRoom}
          onQuickBots={handleQuickTtrBots}
          onJoinRoom={(code) => {
            lastTtrStatusRef.current = null;
            connectAndJoin(code);
          }}
          onOpenRules={() => setTtrRulesOpen(true)}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'ek' ? (
        <EkLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={ekPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateEkRoom}
          onQuickBots={handleQuickEkBots}
          onJoinRoom={(code) => {
            lastEkStatusRef.current = null;
            lastEkEventIdRef.current = null;
            connectAndJoin(code);
          }}
          onOpenRules={() => setEkRulesOpen(true)}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'splendor' ? (
        <SplendorLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={splendorPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateSplendorRoom}
          onQuickBots={handleQuickSplendorBots}
          onJoinRoom={(code) => {
            lastSplendorStatusRef.current = null;
            connectAndJoin(code);
          }}
          onOpenRules={() => setSplendorRulesOpen(true)}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'citadels' ? (
        <CitadelsLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={citadelsPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateCitadelsRoom}
          onQuickBots={handleQuickCitadelsBots}
          onJoinRoom={(code) => {
            lastCitadelsStatusRef.current = null;
            connectAndJoin(code);
          }}
          onOpenRules={() => setCitadelsRulesOpen(true)}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'sheriff' ? (
        <SheriffLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={sheriffPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateSheriffRoom}
          onQuickBots={handleQuickSheriffBots}
          onJoinRoom={(code) => {
            lastSheriffStatusRef.current = null;
            connectAndJoin(code);
          }}
          onOpenRules={() => setSheriffRulesOpen(true)}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'keyflower' ? (
        <KeyflowerLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={keyflowerPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateKeyflowerRoom}
          onQuickBots={handleQuickKeyflowerBots}
          onJoinRoom={(code) => {
            lastKeyflowerStatusRef.current = null;
            connectAndJoin(code);
          }}
          onOpenRules={() => setKeyflowerRulesOpen(true)}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'monopoly' ? (
        <MonopolyLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={monopolyPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreateMonopolyRoom}
          onQuickBots={handleQuickMonopolyBots}
          onJoinRoom={(code) => {
            lastMonopolyStatusRef.current = null;
            lastMonopolyRollIdRef.current = -1;
            connectAndJoin(code);
          }}
          onOpenRules={(mode = 'full') => {
            setRulesMode(mode);
            setMonopolyRulesOpen(true);
          }}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : selectedMenu === 'poker' ? (
        <PokerLobbyView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          publicRooms={pokerPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onCreateRoom={handleCreatePokerRoom}
          onQuickBots={handleQuickPokerBots}
          onJoinRoom={(code) => {
            lastPokerStatusRef.current = null;
            lastPokerActionIdRef.current = -1;
            lastPokerPhaseRef.current = null;
            connectAndJoin(code);
          }}
          onOpenRules={(mode = 'simple') => {
            setRulesMode(mode);
            setPokerRulesOpen(true);
          }}
          onBackToHub={() => {
            setError(null);
            setSelectedMenu('hub');
          }}
          error={error}
          busy={busy}
        />
      ) : (
        <GameHubView
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          superfarmerRooms={publicRooms}
          catanRooms={catanPublicRooms}
          ttrRooms={ttrPublicRooms}
          ekRooms={ekPublicRooms}
          splendorRooms={splendorPublicRooms}
          citadelsRooms={citadelsPublicRooms}
          sheriffRooms={sheriffPublicRooms}
          keyflowerRooms={keyflowerPublicRooms}
          monopolyRooms={monopolyPublicRooms}
          pokerRooms={pokerPublicRooms}
          onRefreshRooms={() => void fetchLobbyData()}
          onSelectGame={(game) => {
            setError(null);
            setSelectedMenu(game);
          }}
          onOpenRules={(game, mode = 'full') => {
            setRulesMode(mode);
            if (game === 'superfarmer') setRulesOpen(true);
            else if (game === 'catan') setCatanRulesOpen(true);
            else if (game === 'ttr') setTtrRulesOpen(true);
            else if (game === 'ek') setEkRulesOpen(true);
            else if (game === 'splendor') setSplendorRulesOpen(true);
            else if (game === 'citadels') setCitadelsRulesOpen(true);
            else if (game === 'sheriff') setSheriffRulesOpen(true);
            else if (game === 'keyflower') setKeyflowerRulesOpen(true);
            else if (game === 'monopoly') setMonopolyRulesOpen(true);
            else setPokerRulesOpen(true);
          }}
          onQuickSuperfarmer={() => handleQuickBots(4, { ...DEFAULT_ROOM_SETTINGS, maxPlayers: 4 })}
          onQuickCatan={() => handleQuickCatanBots(4, { ...DEFAULT_CATAN_SETTINGS, maxPlayers: 4 })}
          onQuickTtr={() => handleQuickTtrBots(4, { ...DEFAULT_TTR_SETTINGS, maxPlayers: 4 })}
          onQuickEk={() => handleQuickEkBots(4, { ...DEFAULT_EK_SETTINGS, maxPlayers: 4 })}
          onQuickSplendor={() =>
            handleQuickSplendorBots(4, { ...DEFAULT_SPLENDOR_SETTINGS, maxPlayers: 4 })
          }
          onQuickCitadels={() =>
            handleQuickCitadelsBots(5, { ...DEFAULT_CITADELS_SETTINGS, maxPlayers: 5 })
          }
          onQuickSheriff={() =>
            handleQuickSheriffBots(4, { ...DEFAULT_SHERIFF_SETTINGS, maxPlayers: 4 })
          }
          onQuickKeyflower={() =>
            handleQuickKeyflowerBots(4, { ...DEFAULT_KEYFLOWER_SETTINGS, maxPlayers: 4 })
          }
          onQuickMonopoly={() =>
            handleQuickMonopolyBots(4, { ...DEFAULT_MONOPOLY_SETTINGS, maxPlayers: 4 })
          }
          onQuickPoker={() =>
            handleQuickPokerBots(6, { ...DEFAULT_POKER_SETTINGS, maxPlayers: 6 })
          }
          onJoinCode={(code) => connectAndJoin(code)}
          error={error}
          busy={busy}
        />
      )}

      <RulesModal open={rulesOpen} initialMode={rulesMode} onClose={() => setRulesOpen(false)} />
      <CatanRulesModal
        open={catanRulesOpen}
        initialMode={rulesMode}
        onClose={() => setCatanRulesOpen(false)}
      />
      <TtrRulesModal
        open={ttrRulesOpen}
        initialMode={rulesMode}
        onClose={() => setTtrRulesOpen(false)}
      />
      <EkRulesModal
        open={ekRulesOpen}
        initialMode={rulesMode}
        onClose={() => setEkRulesOpen(false)}
      />
      <SplendorRulesModal
        open={splendorRulesOpen}
        initialMode={rulesMode}
        onClose={() => setSplendorRulesOpen(false)}
      />
      <CitadelsRulesModal
        open={citadelsRulesOpen}
        initialMode={rulesMode}
        onClose={() => setCitadelsRulesOpen(false)}
      />
      <SheriffRulesModal
        open={sheriffRulesOpen}
        initialMode={rulesMode}
        onClose={() => setSheriffRulesOpen(false)}
      />
      <KeyflowerRulesModal
        open={keyflowerRulesOpen}
        initialMode={rulesMode}
        onClose={() => setKeyflowerRulesOpen(false)}
      />
      <MonopolyRulesModal
        open={monopolyRulesOpen}
        initialMode={rulesMode}
        onClose={() => setMonopolyRulesOpen(false)}
      />
      <PokerRulesModal
        open={pokerRulesOpen}
        initialMode={rulesMode}
        onClose={() => setPokerRulesOpen(false)}
      />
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
