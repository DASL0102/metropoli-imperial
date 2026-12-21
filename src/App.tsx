import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import {
  ArrowLeftRight,
  Check,
  Copy,
  LogOut,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AuctionModal } from './components/AuctionModal.tsx';
import { BuildShowcase3D } from './components/BuildShowcase3D.tsx';
import type { BuildAnimationEvent } from './components/BuildShowcase3D.tsx';
import { LobbyScreen } from './components/LobbyScreen.tsx';
import { MonopolyBoard } from './components/MonopolyBoard.tsx';
import { PropertyModal } from './components/PropertyModal.tsx';
import { SidePanel } from './components/SidePanel.tsx';
import { TokenIcon } from './components/TokenIcon.tsx';
import { IncomingTradeDialog, TradeModal } from './components/TradeModal.tsx';
import type { TradeDraftPreset } from './components/TradeModal.tsx';
import { soundFx } from './lib/soundFx.ts';
import type {
  PublicRoomSummary,
  RoomSettings,
  RoomState,
  TokenId,
  TradeOffer,
} from './shared/gameTypes.ts';

function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem('metropoli_player_id');
    if (existing) return existing;
    const fresh = `p_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
    localStorage.setItem('metropoli_player_id', fresh);
    return fresh;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getStoredName(): string {
  try {
    return localStorage.getItem('metropoli_player_name') || 'Jugador';
  } catch {
    return 'Jugador';
  }
}

function getInitialRoomFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().slice(0, 8);
  } catch {
    return '';
  }
}

export default function App() {
  const [playerId] = useState<string>(() => getOrCreatePlayerId());
  const [playerName, setPlayerName] = useState<string>(() => getStoredName());
  const [connected, setConnected] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedTileId, setSelectedTileId] = useState<number | null>(null);
  const [dismissedCardId, setDismissedCardId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [initialJoinCode] = useState<string>(() => getInitialRoomFromUrl());

  // 3D House/Hotel Construction & Camera Focus State
  const [cameraFocusTileId, setCameraFocusTileId] = useState<number | null>(null);
  const [buildShowcase, setBuildShowcase] = useState<BuildAnimationEvent | null>(null);
  const buildFocusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Full Player-to-Player Trade Modal State
  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [tradePreset, setTradePreset] = useState<TradeDraftPreset | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const prevDiceSeqRef = useRef<number>(0);
  const prevLogIdRef = useRef<string | null>(null);
  const prevWinnerRef = useRef<string | null>(null);
  const prevHousesRef = useRef<Record<number, number> | null>(null);
  const prevTradeCountRef = useRef<number>(0);

  useEffect(() => {
    soundFx.muted = muted;
  }, [muted]);

  useEffect(() => {
    try {
      localStorage.setItem('metropoli_player_name', playerName);
    } catch {
      // ignore storage errors
    }
  }, [playerName]);

  useEffect(() => {
    const socket = io({
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('lobby:list');

      try {
        const savedCode = sessionStorage.getItem('metropoli_active_room');
        if (savedCode) {
          socket.emit(
            'room:join',
            {
              code: savedCode,
              playerId,
              playerName: getStoredName(),
            },
            (res: { ok: boolean }) => {
              if (!res?.ok) {
                sessionStorage.removeItem('metropoli_active_room');
              }
            }
          );
        }
      } catch {
        // ignore
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('lobby:rooms', (rooms: PublicRoomSummary[]) => {
      setPublicRooms(rooms);
    });

    socket.on('room:state', (nextRoom: RoomState) => {
      setRoom(nextRoom);
      setErrorMsg(null);
      try {
        sessionStorage.setItem('metropoli_active_room', nextRoom.code);
      } catch {
        // ignore
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      if (buildFocusTimerRef.current) {
        clearTimeout(buildFocusTimerRef.current);
      }
    };
  }, [playerId]);

  // Detect House / Hotel construction across the room to launch Camera Swoop + 3D Construction Scene
  useEffect(() => {
    if (!room || room.status !== 'playing') {
      prevHousesRef.current = null;
      return;
    }

    const currentHouses: Record<number, number> = {};
    for (const [idStr, prop] of Object.entries(room.properties)) {
      currentHouses[Number(idStr)] = prop.houses;
    }

    if (prevHousesRef.current) {
      for (const [idStr, level] of Object.entries(currentHouses)) {
        const tileId = Number(idStr);
        const prevLevel = prevHousesRef.current[tileId] ?? 0;
        if (level > prevLevel) {
          const prop = room.properties[tileId];
          const owner = room.players.find((p) => p.id === prop?.ownerId);
          setSelectedTileId(null);
          setCameraFocusTileId(tileId);
          soundFx.buildConstruction(level === 5);

          if (buildFocusTimerRef.current) clearTimeout(buildFocusTimerRef.current);
          buildFocusTimerRef.current = setTimeout(() => {
            setBuildShowcase({
              id: `build_${tileId}_${level}_${Date.now()}`,
              tileId,
              newLevel: level,
              ownerName: owner?.name ?? 'Inversor',
              ownerColor: owner?.color ?? '#D4AF37',
            });
          }, 420);
          break;
        }
      }
    }

    prevHousesRef.current = currentHouses;
  }, [room]);

  // Tactile Sound Effects reacting to authoritative state updates
  useEffect(() => {
    if (!room || room.status === 'lobby') return;

    if (room.diceRollSeq > prevDiceSeqRef.current) {
      soundFx.diceRoll();
    }
    prevDiceSeqRef.current = room.diceRollSeq;

    const latestLog = room.logs[0];
    if (latestLog && latestLog.id !== prevLogIdRef.current) {
      if (prevLogIdRef.current !== null) {
        if (latestLog.type === 'property' && !latestLog.message.includes('construyó')) {
          soundFx.purchase();
        } else if (latestLog.type === 'card') soundFx.card();
        else if (latestLog.type === 'auction') soundFx.auctionBid();
        else if (latestLog.type === 'jail') soundFx.jail();
        else if (latestLog.type === 'money') soundFx.rent();
        else if (latestLog.type === 'trade') {
          if (latestLog.message.includes('cerrado')) soundFx.tradeAccepted();
          else soundFx.tradeProposed();
        }
      }
      prevLogIdRef.current = latestLog.id;
    }

    const pendingIncoming = room.trades.filter(
      (t) => t.status === 'pending' && t.toPlayerId === playerId
    ).length;
    if (pendingIncoming > prevTradeCountRef.current) {
      soundFx.tradeProposed();
    }
    prevTradeCountRef.current = pendingIncoming;

    if (room.winnerId && room.winnerId !== prevWinnerRef.current) {
      soundFx.victory();
      prevWinnerRef.current = room.winnerId;
    } else if (!room.winnerId) {
      prevWinnerRef.current = null;
    }
  }, [room, playerId]);

  const emit = (event: string, payload?: unknown) => {
    socketRef.current?.emit(event, payload);
  };

  const handleCreateRoom = (token: TokenId, settings: RoomSettings) => {
    setErrorMsg(null);
    socketRef.current?.emit(
      'room:create',
      { playerId, playerName: playerName.trim() || 'Jugador', token, settings },
      (res: { ok: boolean; error?: string }) => {
        if (!res?.ok) setErrorMsg(res?.error || 'No se pudo crear la sala.');
      }
    );
  };

  const handleJoinRoom = (code: string, token: TokenId) => {
    setErrorMsg(null);
    socketRef.current?.emit(
      'room:join',
      { code, playerId, playerName: playerName.trim() || 'Jugador', token },
      (res: { ok: boolean; error?: string }) => {
        if (!res?.ok) setErrorMsg(res?.error || 'No se pudo entrar en la sala.');
      }
    );
  };

  const handleLeaveRoom = () => {
    emit('room:leave');
    setRoom(null);
    setSelectedTileId(null);
    setBuildShowcase(null);
    setCameraFocusTileId(null);
    setTradeModalOpen(false);
    setErrorMsg(null);
    try {
      sessionStorage.removeItem('metropoli_active_room');
    } catch {
      // ignore
    }
  };

  const handleStartGame = () => {
    socketRef.current?.emit('room:start', (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) setErrorMsg(res?.error || 'No se pudo iniciar la partida.');
    });
  };

  const handleCopyCode = () => {
    if (!room) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    });
  };

  const handleOpenTradeModal = (targetPlayerId?: string) => {
    setTradePreset(targetPlayerId ? { targetPlayerId } : null);
    setTradeModalOpen(true);
  };

  const handleCounterTrade = (incoming: TradeOffer) => {
    // Reject the incoming offer and immediately open TradeModal prefilled as a counter-offer
    emit('game:respond_trade', { tradeId: incoming.id, accept: false });
    setTradePreset({
      targetPlayerId: incoming.fromPlayerId,
      offeredCash: incoming.requestedCash,
      requestedCash: incoming.offeredCash,
      offeredTiles: [...incoming.requestedTiles],
      requestedTiles: [...incoming.offeredTiles],
      offeredJailCards: incoming.requestedJailCards,
      requestedJailCards: incoming.offeredJailCards,
    });
    setTradeModalOpen(true);
  };

  if (!room || room.status === 'lobby') {
    return (
      <LobbyScreen
        connected={connected}
        playerId={playerId}
        playerName={playerName}
        onChangeName={setPlayerName}
        publicRooms={publicRooms}
        currentRoom={room}
        initialJoinCode={initialJoinCode}
        errorMsg={errorMsg}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onLeaveRoom={handleLeaveRoom}
        onUpdateSettings={(s) => emit('room:update_settings', s)}
        onChangeToken={(t) => emit('room:change_token', t)}
        onAddBot={() => emit('room:add_bot')}
        onRemoveBot={(botId) => emit('room:remove_bot', botId)}
        onStartGame={handleStartGame}
        onRefreshRooms={() => emit('lobby:list')}
      />
    );
  }

  const winner = room.winnerId
    ? room.players.find((p) => p.id === room.winnerId)
    : null;
  const me = room.players.find((p) => p.id === playerId);
  const activeIncomingTrade =
    room.trades.find((t) => t.status === 'pending' && t.toPlayerId === playerId) ?? null;

  return (
    <div className="min-h-screen bg-[#0B1D17] text-[#F5F1E6] flex flex-col">
      {/* Compact Game Top Bar */}
      <header className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4 border-b border-[#D4AF37]/15 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display text-lg font-semibold tracking-tight text-[#F5F1E6] whitespace-nowrap shrink-0">
            Metrópoli Imperial
          </span>
          <span className="hidden sm:inline text-xs text-[#9BB0A6] whitespace-nowrap">
            Sala <span className="font-mono text-[#D4AF37] font-semibold">{room.code}</span>
            <span aria-hidden="true" className="mx-2">
              ·
            </span>
            Turno {room.turnNumber}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!connected && (
            <span className="text-xs text-[#FDE68A] mr-2 whitespace-nowrap">
              Reconectando…
            </span>
          )}

          {room.status === 'playing' && me && !me.bankrupt && (
            <button
              type="button"
              onClick={() => handleOpenTradeModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1D17] bg-[#D4AF37] hover:bg-[#E2BF54] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Hacer Trato
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E5DFD0] bg-[#132922] hover:bg-[#1A382D] border border-[#D4AF37]/20 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedCode ? (
              <Check className="w-3.5 h-3.5 text-[#34D399]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedCode ? 'Enlace copiado' : 'Invitar'}
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="p-2 text-[#E5DFD0] bg-[#132922] hover:bg-[#1A382D] border border-[#D4AF37]/20 rounded-lg transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleLeaveRoom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E5DFD0] bg-[#132922] hover:bg-[#3A1B1B] border border-[#D4AF37]/20 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Salir
          </button>
        </div>
      </header>

      {/* Main Tabletop Workspace */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left/Center Focal Anchor: The 11x11 Monopoly Board */}
        <div className="xl:col-span-8 flex items-center justify-center overflow-hidden rounded-2xl">
          <MonopolyBoard
            room={room}
            playerId={playerId}
            selectedTileId={selectedTileId}
            focusTileId={cameraFocusTileId}
            dismissedCardId={dismissedCardId}
            onDismissCard={(cid) => setDismissedCardId(cid)}
            onSelectTile={(tid) => setSelectedTileId(tid)}
            onRoll={() => emit('game:roll')}
            onBuy={() => emit('game:buy')}
            onStartAuction={() => emit('game:start_auction')}
            onEndTurn={() => emit('game:end_turn')}
            onPayJail={() => emit('game:pay_jail')}
            onUseJailCard={() => emit('game:use_jail_card')}
            onPayDebt={() => emit('game:pay_debt')}
            onDeclareBankruptcy={() => emit('game:declare_bankruptcy')}
          />
        </div>

        {/* Right Column: Players, Deeds, Trades, Log & Chat */}
        <div className="xl:col-span-4 xl:h-[min(90vh,860px)]">
          <SidePanel
            room={room}
            playerId={playerId}
            onSelectTile={(tid) => setSelectedTileId(tid)}
            onOpenTradeModal={handleOpenTradeModal}
            onRespondTrade={(tradeId, accept) =>
              emit('game:respond_trade', { tradeId, accept })
            }
            onCancelTrade={(tradeId) => emit('game:cancel_trade', tradeId)}
            onSendChat={(text) => emit('chat:send', text)}
          />
        </div>
      </main>

      {/* Property Title Deed Modal */}
      <PropertyModal
        room={room}
        tileId={selectedTileId}
        playerId={playerId}
        onClose={() => setSelectedTileId(null)}
        onBuildHouse={(tid) => emit('game:build_house', tid)}
        onSellHouse={(tid) => emit('game:sell_house', tid)}
        onMortgage={(tid) => emit('game:mortgage', tid)}
        onUnmortgage={(tid) => emit('game:unmortgage', tid)}
      />

      {/* 3D Architectural House / Hotel Construction Camera Showcase */}
      <BuildShowcase3D
        event={buildShowcase}
        onComplete={() => {
          setBuildShowcase(null);
          setCameraFocusTileId(null);
        }}
      />

      {/* Dedicated Player-to-Player Flexible Trade Modal */}
      <TradeModal
        open={tradeModalOpen}
        room={room}
        playerId={playerId}
        preset={tradePreset}
        onClose={() => setTradeModalOpen(false)}
        onProposeTrade={(payload) => emit('game:propose_trade', payload)}
      />

      {/* Incoming Trade Negotiation Dialog */}
      {!buildShowcase && (
        <IncomingTradeDialog
          trade={activeIncomingTrade}
          room={room}
          onAccept={(tradeId) => emit('game:respond_trade', { tradeId, accept: true })}
          onReject={(tradeId) => emit('game:respond_trade', { tradeId, accept: false })}
          onCounter={handleCounterTrade}
        />
      )}

      {/* Live Auction Modal */}
      <AuctionModal
        room={room}
        playerId={playerId}
        onBid={(amount) => emit('game:bid', amount)}
        onPass={() => emit('game:pass_auction')}
      />

      {/* Victory Summary Modal */}
      {room.status === 'finished' && winner && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#11261F] border-2 border-[#D4AF37] p-7 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center">
              <Trophy className="w-8 h-8 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#D4AF37]">Fin de la partida</p>
              <h2 className="font-display text-3xl font-bold text-[#F5F1E6] mt-1">
                ¡{winner.name} gana!
              </h2>
              <p className="text-sm text-[#A8B9B0] mt-2">
                Ha consolidado el monopolio absoluto de Metrópoli Imperial tras {room.turnNumber}{' '}
                turnos.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-[#0B1D17] border border-[#D4AF37]/20">
              <TokenIcon token={winner.token} color={winner.color} size={30} />
              <div className="text-left">
                <div className="text-sm font-semibold text-[#F5F1E6]">{winner.name}</div>
                <div className="font-mono tabular-nums text-xs text-[#D4AF37]">
                  Efectivo final: ${winner.cash.toLocaleString('es-ES')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => emit('room:restart')}
                className="py-3 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E2BF54] text-[#0B1D17] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Jugar de Nuevo
              </button>
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="py-3 px-4 rounded-xl bg-[#0B1D17] hover:bg-[#183329] text-[#E5DFD0] border border-[#D4AF37]/25 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                Volver al vestíbulo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
