import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Building2,
  Compass,
  Droplets,
  Gavel,
  Home,
  KeyRound,
  Landmark,
  ParkingSquare,
  ShieldAlert,
  TrainFront,
  Vault,
  X,
  Zap,
} from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META } from '../shared/boardData.ts';
import { soundFx } from '../lib/soundFx.ts';
import type { PlayerState, RoomState, TileConfig } from '../shared/gameTypes.ts';
import { DicePair } from './DicePair.tsx';
import { TokenIcon } from './TokenIcon.tsx';

const CENTER_EMBLEM = '/src/assets/images/board_center_emblem_1796873712168.jpg';
const SUERTE_BACK = '/src/assets/images/card_suerte_back_1796873712714.jpg';
const ARCA_BACK = '/src/assets/images/card_arca_back_1796873714209.jpg';

const STEP_DELAY_MS = 185;

interface MonopolyBoardProps {
  room: RoomState;
  playerId: string;
  selectedTileId: number | null;
  focusTileId: number | null;
  dismissedCardId: string | null;
  onDismissCard: (cardId: string) => void;
  onSelectTile: (tileId: number) => void;
  onRoll: () => void;
  onBuy: () => void;
  onStartAuction: () => void;
  onEndTurn: () => void;
  onPayJail: () => void;
  onUseJailCard: () => void;
  onPayDebt: () => void;
  onDeclareBankruptcy: () => void;
}

function getTilePlacement(id: number): {
  row: number;
  col: number;
  side: 'bottom' | 'left' | 'top' | 'right' | 'corner';
} {
  if (id === 0) return { row: 11, col: 11, side: 'corner' };
  if (id > 0 && id < 10) return { row: 11, col: 11 - id, side: 'bottom' };
  if (id === 10) return { row: 11, col: 1, side: 'corner' };
  if (id > 10 && id < 20) return { row: 11 - (id - 10), col: 1, side: 'left' };
  if (id === 20) return { row: 1, col: 1, side: 'corner' };
  if (id > 20 && id < 30) return { row: 1, col: 1 + (id - 20), side: 'top' };
  if (id === 30) return { row: 1, col: 11, side: 'corner' };
  return { row: 1 + (id - 30), col: 11, side: 'right' };
}

function getCameraTransformForTile(tileId: number | null): string {
  if (tileId === null) {
    return 'perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1) translate3d(0px, 0px, 0px)';
  }
  const { row, col } = getTilePlacement(tileId);
  // Normalize tile coordinate around center (6, 6) into [-1, 1]
  const nx = (col - 6) / 5;
  const ny = (row - 6) / 5;
  const tx = -nx * 36;
  const ty = -ny * 36;
  const rotY = nx * 9;
  const rotX = 14 - ny * 7;
  return `perspective(1200px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(
    1
  )}deg) scale(1.12) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0px)`;
}

function HouseBadges({ houses, vertical }: { houses: number; vertical?: boolean }) {
  if (houses <= 0) return null;
  if (houses === 5) {
    return (
      <div
        className="flex items-center justify-center bg-[#991B1B] border border-[#FDE68A] rounded-[3px] px-1 py-0.5 shadow-sm"
        title="Hotel"
      >
        <Building2 className="w-2.5 h-2.5 text-[#FEF3C7]" />
      </div>
    );
  }
  return (
    <div className={`flex items-center justify-center gap-0.5 ${vertical ? 'flex-col' : 'flex-row'}`}>
      {Array.from({ length: houses }).map((_, idx) => (
        <span
          key={idx}
          className="w-2 h-2 rounded-[2px] bg-[#14532D] border border-[#ECFDF5] shadow-xs flex items-center justify-center"
          title="Casa"
        >
          <Home className="w-1.5 h-1.5 text-[#ECFDF5]" />
        </span>
      ))}
    </div>
  );
}

function TileSymbol({ tile }: { tile: TileConfig }) {
  if (tile.type === 'railroad') {
    return <TrainFront className="w-3.5 h-3.5 text-[#1E293B]" />;
  }
  if (tile.type === 'utility') {
    return tile.id === 12 ? (
      <Zap className="w-3.5 h-3.5 text-[#B45309]" />
    ) : (
      <Droplets className="w-3.5 h-3.5 text-[#0369A1]" />
    );
  }
  if (tile.type === 'chance') {
    return <Compass className="w-4 h-4 text-[#B45309]" />;
  }
  if (tile.type === 'chest') {
    return <Vault className="w-4 h-4 text-[#0F766E]" />;
  }
  if (tile.type === 'tax') {
    return <Landmark className="w-3.5 h-3.5 text-[#7C2D12]" />;
  }
  return null;
}

export function MonopolyBoard({
  room,
  playerId,
  selectedTileId,
  focusTileId,
  dismissedCardId,
  onDismissCard,
  onSelectTile,
  onRoll,
  onBuy,
  onStartAuction,
  onEndTurn,
  onPayJail,
  onUseJailCard,
  onPayDebt,
  onDeclareBankruptcy,
}: MonopolyBoardProps) {
  // Step-by-step animated token positions around the 40-square perimeter
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const p of room.players) {
      initial[p.id] = p.position;
    }
    return initial;
  });
  const [movingIds, setMovingIds] = useState<Record<string, boolean>>({});
  const visualPosRef = useRef<Record<string, number>>(visualPositions);
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    visualPosRef.current = visualPositions;
  }, [visualPositions]);

  // Step-by-step movement animation whenever a player's authoritative position changes
  useEffect(() => {
    for (const p of room.players) {
      const currentVisual = visualPosRef.current[p.id];
      if (currentVisual === undefined) {
        visualPosRef.current[p.id] = p.position;
        setVisualPositions((prev) => ({ ...prev, [p.id]: p.position }));
        continue;
      }

      if (currentVisual === p.position) continue;

      // Clear any pending step timer for this player before scheduling fresh path
      if (timersRef.current[p.id]) {
        clearTimeout(timersRef.current[p.id]);
        delete timersRef.current[p.id];
      }

      // If sent directly to jail, hop directly to tile 10
      if (p.inJail && p.position === 10) {
        visualPosRef.current[p.id] = 10;
        setVisualPositions((prev) => ({ ...prev, [p.id]: 10 }));
        setMovingIds((prev) => ({ ...prev, [p.id]: false }));
        continue;
      }

      const forwardDist = (p.position - currentVisual + 40) % 40;
      const backwardDist = (currentVisual - p.position + 40) % 40;
      // Handle "Retrocede 3 casillas" card cleanly by stepping backwards
      const stepDelta = backwardDist > 0 && backwardDist <= 3 ? -1 : 1;
      const totalSteps = stepDelta === 1 ? forwardDist : backwardDist;

      // Guard against runaway loops if game restarted
      if (totalSteps === 0 || totalSteps > 39) {
        visualPosRef.current[p.id] = p.position;
        setVisualPositions((prev) => ({ ...prev, [p.id]: p.position }));
        continue;
      }

      setMovingIds((prev) => ({ ...prev, [p.id]: true }));
      let stepIndex = 0;
      let cursor = currentVisual;

      const advanceOneTile = () => {
        stepIndex += 1;
        cursor = (cursor + stepDelta + 40) % 40;
        visualPosRef.current[p.id] = cursor;
        setVisualPositions((prev) => ({ ...prev, [p.id]: cursor }));
        soundFx.step(stepIndex);

        if (cursor !== p.position && stepIndex < totalSteps) {
          timersRef.current[p.id] = setTimeout(advanceOneTile, STEP_DELAY_MS);
        } else {
          delete timersRef.current[p.id];
          setMovingIds((prev) => ({ ...prev, [p.id]: false }));
        }
      };

      // Slight initial pause after dice bounce so the player sees the dice first
      timersRef.current[p.id] = setTimeout(advanceOneTile, 240);
    }
  }, [room.players, room.diceRollSeq]);

  // Clean up all timers on unmount
  useEffect(() => {
    return () => {
      for (const timer of Object.values(timersRef.current)) {
        clearTimeout(timer);
      }
      timersRef.current = {};
    };
  }, []);

  const currentPlayer = room.players[room.currentTurnIndex];
  const isCurrentPlayerMoving = currentPlayer ? Boolean(movingIds[currentPlayer.id]) : false;
  const isMyTurn = currentPlayer?.id === playerId && !currentPlayer?.bankrupt;
  const pendingTile =
    room.pendingBuyTileId !== null ? BOARD_TILES[room.pendingBuyTileId] : null;
  const canAffordBuy =
    pendingTile && currentPlayer ? currentPlayer.cash >= (pendingTile.price ?? 0) : false;

  const playersByTile = new Map<number, PlayerState[]>();
  for (const p of room.players) {
    if (p.bankrupt) continue;
    const renderPos = visualPositions[p.id] ?? p.position;
    const list = playersByTile.get(renderPos) ?? [];
    list.push(p);
    playersByTile.set(renderPos, list);
  }

  const showCardOverlay =
    room.lastCard &&
    room.lastCard.id !== dismissedCardId &&
    room.status === 'playing' &&
    !isCurrentPlayerMoving;

  const cameraTransform = getCameraTransformForTile(focusTileId);

  return (
    <div
      className="w-full max-w-[min(92vh,880px)] aspect-square mx-auto rounded-2xl p-2 sm:p-2.5 bg-gradient-to-br from-[#2B1D14] via-[#1B120C] to-[#261810] border-2 border-[#D4AF37]/45 shadow-[0_24px_64px_rgba(0,0,0,0.65)] select-none will-change-transform transition-transform duration-500 ease-out"
      style={{ transform: cameraTransform }}
    >
      <div
        className="w-full h-full grid rounded-xl overflow-hidden bg-[#1D2B24] gap-[1px] border border-[#1D2B24]"
        style={{
          gridTemplateColumns: '1.52fr repeat(9, 1fr) 1.52fr',
          gridTemplateRows: '1.52fr repeat(9, 1fr) 1.52fr',
        }}
      >
        {BOARD_TILES.map((tile) => {
          const { row, col, side } = getTilePlacement(tile.id);
          const prop = room.properties[tile.id];
          const owner = prop?.ownerId
            ? room.players.find((p) => p.id === prop.ownerId)
            : null;
          const groupMeta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;
          const tilePlayers = playersByTile.get(tile.id) ?? [];
          const isSelected = selectedTileId === tile.id || focusTileId === tile.id;
          const currentVisualPos = currentPlayer
            ? visualPositions[currentPlayer.id] ?? currentPlayer.position
            : -1;
          const isCurrentTarget =
            room.pendingBuyTileId === tile.id || currentVisualPos === tile.id;

          const isCorner = side === 'corner';
          const isVerticalBand = side === 'left' || side === 'right';

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectTile(tile.id)}
              style={{ gridRow: row, gridColumn: col }}
              className={`relative group flex overflow-hidden text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                prop?.mortgaged
                  ? 'bg-[#E5DEC9]'
                  : isCorner
                  ? 'bg-[#F2EBD9]'
                  : 'bg-[#FAF6EC] hover:bg-[#FFFDF7]'
              } ${
                isSelected
                  ? 'ring-2 ring-inset ring-[#D4AF37] z-10'
                  : isCurrentTarget
                  ? 'ring-1 ring-inset ring-[#1F7A4D]/70'
                  : ''
              } ${
                side === 'bottom'
                  ? 'flex-col'
                  : side === 'top'
                  ? 'flex-col-reverse'
                  : side === 'left'
                  ? 'flex-row-reverse'
                  : side === 'right'
                  ? 'flex-row'
                  : 'flex-col items-center justify-center'
              }`}
            >
              {/* Color band on streets */}
              {tile.type === 'property' && groupMeta && (
                <div
                  style={{ backgroundColor: groupMeta.hex }}
                  className={`shrink-0 flex items-center justify-center border-[#1C2B24]/25 ${
                    isVerticalBand ? 'w-[24%] h-full' : 'h-[23%] w-full'
                  } ${
                    side === 'bottom'
                      ? 'border-b'
                      : side === 'top'
                      ? 'border-t'
                      : side === 'left'
                      ? 'border-l'
                      : 'border-r'
                  }`}
                >
                  <HouseBadges houses={prop?.houses ?? 0} vertical={isVerticalBand} />
                </div>
              )}

              {/* Corner Squares */}
              {isCorner ? (
                <div className="w-full h-full p-1 sm:p-1.5 flex flex-col items-center justify-between text-center relative">
                  {tile.id === 0 && (
                    <>
                      <span className="text-[8px] sm:text-[9px] font-semibold text-[#1F7A4D] tracking-wide">
                        COBRA $200
                      </span>
                      <span className="font-display text-xs sm:text-sm font-bold text-[#10241C] leading-none">
                        SALIDA
                      </span>
                      <ArrowLeft className="w-4 h-4 text-[#B91C1C]" />
                    </>
                  )}
                  {tile.id === 10 && (
                    <>
                      <div className="w-[70%] h-[68%] self-end bg-[#D97724]/18 border border-[#9A3412]/40 rounded-sm flex flex-col items-center justify-center p-0.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-[#9A3412]" />
                        <span className="text-[7px] sm:text-[8px] font-bold text-[#7C2D12] leading-none mt-0.5">
                          CÁRCEL
                        </span>
                      </div>
                      <span className="text-[7px] sm:text-[8px] font-semibold text-[#475569] self-start leading-none">
                        DE VISITA
                      </span>
                    </>
                  )}
                  {tile.id === 20 && (
                    <>
                      <span className="text-[7px] sm:text-[8px] font-bold text-[#14532D] leading-tight">
                        PARKING
                      </span>
                      <ParkingSquare className="w-4 h-4 sm:w-5 sm:h-5 text-[#1F7A4D]" />
                      <span className="font-mono tabular-nums text-[8px] sm:text-[9px] font-bold text-[#B45309] leading-none">
                        {room.settings.freeParkingJackpot && room.freeParkingPool > 0
                          ? `+$${room.freeParkingPool}`
                          : 'GRATUITO'}
                      </span>
                    </>
                  )}
                  {tile.id === 30 && (
                    <>
                      <span className="text-[7px] sm:text-[8px] font-bold text-[#991B1B] leading-tight">
                        VE A LA
                      </span>
                      <Gavel className="w-4 h-4 sm:w-5 sm:h-5 text-[#991B1B]" />
                      <span className="text-[8px] sm:text-[9px] font-bold text-[#10241C] leading-none">
                        CÁRCEL
                      </span>
                    </>
                  )}
                </div>
              ) : (
                /* Regular Property / Special Tile Body */
                <div className="flex-1 min-w-0 min-h-0 flex flex-col items-center justify-between p-0.5 sm:p-1 text-center relative">
                  <span className="text-[7px] sm:text-[8.5px] font-semibold text-[#14261F] leading-[1.05] line-clamp-1 w-full">
                    {tile.shortName}
                  </span>

                  {tile.type === 'property' && tile.country ? (
                    <span className="text-[6px] sm:text-[7px] font-medium text-[#52655C] leading-none truncate w-full">
                      {tile.country}
                    </span>
                  ) : (
                    <TileSymbol tile={tile} />
                  )}

                  {tile.price ? (
                    <span className="font-mono tabular-nums text-[7.5px] sm:text-[8.5px] font-bold text-[#334155] leading-none">
                      {prop?.mortgaged ? 'HIP.' : `$${tile.price}`}
                    </span>
                  ) : tile.taxAmount ? (
                    <span className="font-mono tabular-nums text-[7.5px] sm:text-[8.5px] font-bold text-[#991B1B] leading-none">
                      -${tile.taxAmount}
                    </span>
                  ) : (
                    <span className="h-1" />
                  )}
                </div>
              )}

              {/* Owner colored edge accent strip */}
              {owner && (
                <span
                  style={{ backgroundColor: owner.color }}
                  title={`Propiedad de ${owner.name}`}
                  className={`absolute pointer-events-none ${
                    side === 'bottom'
                      ? 'bottom-0 inset-x-0 h-[3.5px]'
                      : side === 'top'
                      ? 'top-0 inset-x-0 h-[3.5px]'
                      : side === 'left'
                      ? 'left-0 inset-y-0 w-[3.5px]'
                      : 'right-0 inset-y-0 w-[3.5px]'
                  }`}
                />
              )}

              {/* Step-by-Step Animated Player Tokens */}
              {tilePlayers.length > 0 && (
                <div className="absolute inset-0 pointer-events-none flex flex-wrap items-center justify-center gap-0.5 p-0.5 z-20">
                  {tilePlayers.map((p) => {
                    const isTurn = currentPlayer?.id === p.id;
                    const isStepping = Boolean(movingIds[p.id]);
                    return (
                      <motion.div
                        key={p.id}
                        layoutId={`board-token-${p.id}`}
                        animate={
                          isStepping
                            ? { y: [0, -7, 0], scale: [1, 1.18, 1.06] }
                            : { y: 0, scale: isTurn ? 1.1 : 1 }
                        }
                        transition={{
                          layout: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 0.16 },
                          scale: { duration: 0.16 },
                        }}
                        className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center shadow-[0_3px_8px_rgba(0,0,0,0.5)] border-2 ${
                          isTurn ? 'border-[#D4AF37] z-30' : 'border-[#0B1D17]'
                        }`}
                        style={{ backgroundColor: '#10241C' }}
                      >
                        <TokenIcon token={p.token} color={p.color} size={15} />
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </button>
          );
        })}

        {/* Inner 9x9 Center Board Arena */}
        <div
          className="relative bg-[#F4EFE3] overflow-hidden flex flex-col items-center justify-center p-3 sm:p-5"
          style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
        >
          {/* Decorative Art Deco Inner Hairline Frame */}
          <div className="absolute inset-2.5 sm:inset-3.5 border border-[#143026]/20 rounded-lg pointer-events-none" />
          <div className="absolute inset-3.5 sm:inset-4.5 border border-[#D4AF37]/35 rounded-md pointer-events-none" />

          {/* Generated Art Deco Metropolitan Emblem printed onto parchment */}
          <img
            src={CENTER_EMBLEM}
            alt="Emblema arquitectónico de Metrópoli Imperial"
            referrerPolicy="no-referrer"
            className="absolute inset-0 m-auto w-[68%] h-[68%] object-contain mix-blend-multiply opacity-35 pointer-events-none"
          />

          {/* Top-Left Illustrated Community Chest Deck */}
          <div className="hidden sm:flex flex-col items-center absolute top-6 left-6 -rotate-6 pointer-events-none">
            <div className="w-24 h-16 rounded-lg overflow-hidden border border-[#10241C]/35 shadow-md bg-[#0F4C45]">
              <img
                src={ARCA_BACK}
                alt="Mazo Caja de Comunidad"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="mt-1 text-[9px] font-bold tracking-wider text-[#143026]/80">
              COMUNIDAD
            </span>
          </div>

          {/* Bottom-Right Illustrated Chance Deck */}
          <div className="hidden sm:flex flex-col items-center absolute bottom-6 right-6 rotate-6 pointer-events-none">
            <div className="w-24 h-16 rounded-lg overflow-hidden border border-[#10241C]/35 shadow-md bg-[#B45309]">
              <img
                src={SUERTE_BACK}
                alt="Mazo Suerte"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="mt-1 text-[9px] font-bold tracking-wider text-[#7C2D12]/85">
              SUERTE
            </span>
          </div>

          {/* Board Title Banner at Top */}
          <div className="absolute top-5 sm:top-6 inset-x-0 text-center pointer-events-none">
            <h2 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-[#10241C]">
              Metrópoli Imperial
            </h2>
            <p className="text-[10px] sm:text-xs text-[#3C5248] font-medium">
              Turno {room.turnNumber}
              {room.settings.freeParkingJackpot && room.freeParkingPool > 0
                ? ` · Bote Parking $${room.freeParkingPool}`
                : ''}
            </p>
          </div>

          {/* Drawn Chance / Community Chest Card Reveal */}
          <AnimatePresence>
            {showCardOverlay && room.lastCard && (
              <motion.div
                key={room.lastCard.id}
                initial={{ opacity: 0, y: -14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.22 }}
                className="absolute top-16 sm:top-20 z-30 w-[86%] max-w-[340px] rounded-xl bg-[#FAF6EC] border-2 border-[#D4AF37] shadow-xl p-3.5 text-[#10241C]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold tracking-wide text-[#9A3412]">
                      {room.lastCard.deck === 'chance' ? 'SUERTE' : 'CAJA DE COMUNIDAD'}
                    </span>
                    <h4 className="font-display text-sm font-bold leading-snug">
                      {room.lastCard.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDismissCard(room.lastCard!.id)}
                    aria-label="Cerrar carta"
                    className="p-1 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                  {room.lastCard.description}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Central Turn Action Console */}
          {currentPlayer && room.status === 'playing' && (
            <div className="relative z-20 w-[92%] max-w-[360px] rounded-2xl bg-[#0F241D]/95 border border-[#D4AF37]/40 shadow-[0_14px_36px_rgba(8,20,16,0.45)] p-4 text-[#F5F1E6] space-y-3.5">
              {/* Active Turn Player Header */}
              <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#D4AF37]/15">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#D4AF37]/30 shrink-0"
                    style={{ backgroundColor: `${currentPlayer.color}24` }}
                  >
                    <TokenIcon
                      token={currentPlayer.token}
                      color={currentPlayer.color}
                      size={20}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-[#A3B5AC] leading-none">
                      {isMyTurn ? 'Es tu turno' : 'Turno actual'}
                    </div>
                    <div className="text-sm font-semibold text-[#F5F1E6] truncate mt-0.5">
                      {currentPlayer.name}
                    </div>
                  </div>
                </div>
                <div className="font-mono tabular-nums text-sm font-bold text-[#D4AF37] whitespace-nowrap">
                  ${currentPlayer.cash.toLocaleString('es-ES')}
                </div>
              </div>

              {/* Dice Display */}
              <div className="flex items-center justify-center py-0.5">
                <DicePair dice={room.dice} rollSeq={room.diceRollSeq} />
              </div>

              {/* Contextual Action Buttons */}
              <div className="space-y-2">
                {isCurrentPlayerMoving ? (
                  <div className="text-center text-xs text-[#D4AF37] font-medium py-2">
                    {currentPlayer.name} avanza casilla por casilla…
                  </div>
                ) : isMyTurn ? (
                  <>
                    {room.phase === 'waiting_roll' && (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={onRoll}
                          className="w-full py-2.5 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E3C156] text-[#0B1D17] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {currentPlayer.inJail ? 'Intentar dobles (Cárcel)' : 'Lanzar Dados'}
                        </button>
                        {currentPlayer.inJail && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={currentPlayer.cash < 50}
                              onClick={onPayJail}
                              className="py-2 px-3 rounded-lg bg-[#1A382D] hover:bg-[#234A3C] disabled:opacity-45 text-xs font-semibold text-[#F5F1E6] border border-[#D4AF37]/25 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Pagar fianza $50
                            </button>
                            <button
                              type="button"
                              disabled={currentPlayer.jailCards <= 0}
                              onClick={onUseJailCard}
                              className="py-2 px-3 rounded-lg bg-[#1A382D] hover:bg-[#234A3C] disabled:opacity-45 text-xs font-semibold text-[#F5F1E6] border border-[#D4AF37]/25 inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Carta ({currentPlayer.jailCards})
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {room.phase === 'awaiting_buy_decision' && pendingTile && (
                      <div className="space-y-2">
                        <div className="text-center text-xs text-[#D8CFC0]">
                          Caíste en{' '}
                          <span className="font-semibold text-[#F5F1E6]">
                            {pendingTile.name}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={!canAffordBuy}
                            onClick={onBuy}
                            className="py-2.5 px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E3C156] disabled:opacity-40 text-[#0B1D17] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Comprar ${pendingTile.price}
                          </button>
                          <button
                            type="button"
                            onClick={onStartAuction}
                            className="py-2.5 px-3 rounded-xl bg-[#1A382D] hover:bg-[#234A3C] text-[#F5F1E6] border border-[#D4AF37]/30 font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Subastar
                          </button>
                        </div>
                      </div>
                    )}

                    {room.phase === 'must_pay_debt' && room.pendingDebt && (
                      <div className="space-y-2">
                        <div className="text-center text-xs text-[#FCA5A5]">
                          Deuda pendiente: ${room.pendingDebt.amount} ({room.pendingDebt.reason})
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={currentPlayer.cash < room.pendingDebt.amount}
                            onClick={onPayDebt}
                            className="py-2.5 px-3 rounded-xl bg-[#1F7A4D] hover:bg-[#25905B] disabled:opacity-40 text-white font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Pagar ${room.pendingDebt.amount}
                          </button>
                          <button
                            type="button"
                            onClick={onDeclareBankruptcy}
                            className="py-2.5 px-3 rounded-xl bg-[#7F1D1D] hover:bg-[#991B1B] text-white font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Bancarrota
                          </button>
                        </div>
                        <p className="text-[11px] text-center text-[#9BB0A6]">
                          Hipoteca propiedades o vende casas para reunir efectivo.
                        </p>
                      </div>
                    )}

                    {room.phase === 'turn_end' && (
                      <button
                        type="button"
                        onClick={onEndTurn}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#1F7A4D] hover:bg-[#26915B] text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Terminar Turno
                      </button>
                    )}

                    {room.phase === 'auction' && (
                      <div className="text-center text-xs text-[#D4AF37] font-medium py-1">
                        Subasta en curso en el panel de puja…
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center text-xs text-[#A8B9B0] py-1">
                    {room.phase === 'auction'
                      ? 'Subasta activa en la mesa'
                      : `Esperando jugada de ${currentPlayer.name}…`}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
