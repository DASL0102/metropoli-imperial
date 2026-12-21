import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, KeyRound, Scale, X } from 'lucide-react';
import {
  BOARD_TILES,
  COLOR_GROUP_META,
  getGroupTileIds,
  isOwnableTile,
} from '../shared/boardData.ts';
import type { RoomState, TradeOffer } from '../shared/gameTypes.ts';
import { TokenIcon } from './TokenIcon.tsx';

export interface TradeDraftPreset {
  targetPlayerId?: string;
  offeredCash?: number;
  requestedCash?: number;
  offeredTiles?: number[];
  requestedTiles?: number[];
  offeredJailCards?: number;
  requestedJailCards?: number;
}

interface TradeModalProps {
  open: boolean;
  room: RoomState;
  playerId: string;
  preset?: TradeDraftPreset | null;
  onClose: () => void;
  onProposeTrade: (payload: {
    toPlayerId: string;
    offeredCash: number;
    requestedCash: number;
    offeredTiles: number[];
    requestedTiles: number[];
    offeredJailCards: number;
    requestedJailCards: number;
  }) => void;
}

export function TradeModal({
  open,
  room,
  playerId,
  preset,
  onClose,
  onProposeTrade,
}: TradeModalProps) {
  const me = room.players.find((p) => p.id === playerId);
  const opponents = useMemo(
    () => room.players.filter((p) => p.id !== playerId && !p.bankrupt),
    [room.players, playerId]
  );

  const [targetId, setTargetId] = useState<string>(opponents[0]?.id ?? '');
  const [offeredCash, setOfferedCash] = useState(0);
  const [requestedCash, setRequestedCash] = useState(0);
  const [offeredTiles, setOfferedTiles] = useState<number[]>([]);
  const [requestedTiles, setRequestedTiles] = useState<number[]>([]);
  const [offeredJailCards, setOfferedJailCards] = useState(0);
  const [requestedJailCards, setRequestedJailCards] = useState(0);

  useEffect(() => {
    if (!open) return;
    const validTarget =
      preset?.targetPlayerId && opponents.some((o) => o.id === preset.targetPlayerId)
        ? preset.targetPlayerId
        : opponents[0]?.id ?? '';
    setTargetId(validTarget);
    setOfferedCash(preset?.offeredCash ?? 0);
    setRequestedCash(preset?.requestedCash ?? 0);
    setOfferedTiles(preset?.offeredTiles ?? []);
    setRequestedTiles(preset?.requestedTiles ?? []);
    setOfferedJailCards(preset?.offeredJailCards ?? 0);
    setRequestedJailCards(preset?.requestedJailCards ?? 0);
  }, [open, preset, opponents]);

  if (!open || !me || me.bankrupt) return null;

  const target = opponents.find((o) => o.id === targetId) ?? opponents[0];

  const myTradableTiles = BOARD_TILES.filter((t) => {
    const prop = room.properties[t.id];
    return isOwnableTile(t) && prop?.ownerId === playerId && prop.houses === 0;
  });

  const targetTradableTiles = target
    ? BOARD_TILES.filter((t) => {
        const prop = room.properties[t.id];
        return isOwnableTile(t) && prop?.ownerId === target.id && prop.houses === 0;
      })
    : [];

  const toggleTile = (list: number[], id: number, setter: (v: number[]) => void) => {
    if (list.includes(id)) setter(list.filter((x) => x !== id));
    else setter([...list, id]);
  };

  const willCompleteMonopoly = (tileId: number, receiverId: string, addingTiles: number[]) => {
    const tile = BOARD_TILES[tileId];
    if (!tile.colorGroup || tile.type !== 'property') return false;
    const groupIds = getGroupTileIds(tile.colorGroup);
    return groupIds.every(
      (id) => room.properties[id]?.ownerId === receiverId || addingTiles.includes(id)
    );
  };

  const offeredValue =
    offeredCash +
    offeredJailCards * 50 +
    offeredTiles.reduce((sum, id) => sum + (BOARD_TILES[id].price ?? 0), 0);

  const requestedValue =
    requestedCash +
    requestedJailCards * 50 +
    requestedTiles.reduce((sum, id) => sum + (BOARD_TILES[id].price ?? 0), 0);

  const hasAnything =
    offeredCash > 0 ||
    requestedCash > 0 ||
    offeredTiles.length > 0 ||
    requestedTiles.length > 0 ||
    offeredJailCards > 0 ||
    requestedJailCards > 0;

  const ratioLabel = (() => {
    const oCount = offeredTiles.length;
    const rCount = requestedTiles.length;
    if (oCount > 0 && rCount > 0) return `Intercambio ${oCount} × ${rCount} en propiedades`;
    if (oCount > 0 && requestedCash > 0) return `Venta de ${oCount} propiedad(es) por efectivo`;
    if (rCount > 0 && offeredCash > 0) return `Compra de ${rCount} propiedad(es) con efectivo`;
    return 'Selecciona propiedades, efectivo o cartas en ambos lados';
  })();

  const handleSubmit = () => {
    if (!target || !hasAnything) return;
    onProposeTrade({
      toPlayerId: target.id,
      offeredCash,
      requestedCash,
      offeredTiles,
      requestedTiles,
      offeredJailCards,
      requestedJailCards,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden bg-[#10241D] border-2 border-[#D4AF37] shadow-2xl text-[#F5F1E6]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0B1D17] border-b border-[#D4AF37]/20 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#F5F1E6]">
                Mesa de Negociación e Intercambio
              </h2>
              <p className="text-xs text-[#9BB0A6]">
                Combina cualquier trato: 1 por 1, 2 por 1, propiedades con efectivo o cartas de
                cárcel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar negociación"
            className="p-2 rounded-lg text-[#9BB0A6] hover:text-[#F5F1E6] hover:bg-[#173329] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Opponent Selector Strip */}
        <div className="px-6 py-3 bg-[#0E201A] border-b border-[#D4AF37]/12 flex items-center gap-2 overflow-x-auto shrink-0">
          <span className="text-xs font-medium text-[#9BB0A6] whitespace-nowrap mr-1">
            Negociar con:
          </span>
          {opponents.map((opp) => {
            const active = target?.id === opp.id;
            const oppCount = BOARD_TILES.filter(
              (t) => isOwnableTile(t) && room.properties[t.id]?.ownerId === opp.id
            ).length;
            return (
              <button
                key={opp.id}
                type="button"
                onClick={() => {
                  setTargetId(opp.id);
                  setRequestedTiles([]);
                  setRequestedCash(0);
                  setRequestedJailCards(0);
                }}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1D3C31] border-[#D4AF37] text-[#F5F1E6]'
                    : 'bg-[#0B1D17] border-[#D4AF37]/15 text-[#A8B9B0] hover:border-[#D4AF37]/40'
                }`}
              >
                <TokenIcon token={opp.token} color={opp.color} size={16} />
                <span>{opp.name}</span>
                <span className="font-mono tabular-nums text-[11px] text-[#D4AF37]">
                  ${opp.cash} · {oppCount} prop.
                </span>
              </button>
            );
          })}
        </div>

        {/* Two-Column Trade Builder */}
        {target ? (
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* LEFT: MY OFFER */}
            <div className="bg-[#0B1D17] border border-[#D4AF37]/25 rounded-2xl p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#D4AF37]/12">
                <div className="flex items-center gap-2.5">
                  <TokenIcon token={me.token} color={me.color} size={22} />
                  <div>
                    <div className="text-sm font-semibold text-[#F5F1E6]">Tú entregas</div>
                    <div className="text-xs text-[#9BB0A6] font-mono tabular-nums">
                      Disponible: ${me.cash.toLocaleString('es-ES')}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#9BB0A6]">Valor total</div>
                  <div className="font-mono tabular-nums text-base font-bold text-[#D4AF37]">
                    ${offeredValue.toLocaleString('es-ES')}
                  </div>
                </div>
              </div>

              {/* Cash Slider + Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#B7C4BC]">Efectivo ofrecido</span>
                  <input
                    type="number"
                    min={0}
                    max={me.cash}
                    step={10}
                    value={offeredCash}
                    onChange={(e) =>
                      setOfferedCash(Math.min(me.cash, Math.max(0, Number(e.target.value) || 0)))
                    }
                    className="w-24 px-2 py-1 rounded-lg bg-[#11261F] border border-[#D4AF37]/25 text-right font-mono tabular-nums text-xs text-[#F5F1E6]"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={me.cash}
                  step={10}
                  value={offeredCash}
                  onChange={(e) => setOfferedCash(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              {/* Jail Cards if owned */}
              {me.jailCards > 0 && (
                <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-[#11261F] border border-[#D4AF37]/15">
                  <span className="text-xs text-[#DCE4DF] inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Carta Salir de Cárcel ({me.jailCards})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setOfferedJailCards((c) => (c >= me.jailCards ? 0 : c + 1))
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      offeredJailCards > 0
                        ? 'bg-[#D4AF37] text-[#0B1D17]'
                        : 'bg-[#0B1D17] text-[#9BB0A6] border border-[#D4AF37]/20'
                    }`}
                  >
                    {offeredJailCards > 0 ? `Incluye ${offeredJailCards}` : 'Añadir'}
                  </button>
                </div>
              )}

              {/* My Properties Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#9BB0A6]">
                  <span>Tus propiedades sin casas ({myTradableTiles.length})</span>
                  <span className="font-mono tabular-nums text-[#D4AF37]">
                    {offeredTiles.length} selec.
                  </span>
                </div>
                {myTradableTiles.length === 0 ? (
                  <p className="text-xs text-[#6D8278] py-6 text-center border border-dashed border-[#D4AF37]/12 rounded-xl">
                    No tienes propiedades libres de casas para intercambiar.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {myTradableTiles.map((t) => {
                      const selected = offeredTiles.includes(t.id);
                      const meta = t.colorGroup ? COLOR_GROUP_META[t.colorGroup] : null;
                      const prop = room.properties[t.id];
                      const completes =
                        selected && willCompleteMonopoly(t.id, target.id, offeredTiles);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleTile(offeredTiles, t.id, setOfferedTiles)}
                          className={`p-2 rounded-xl border flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#1D3C31] border-[#D4AF37]'
                              : 'bg-[#11261F] border-[#D4AF37]/12 hover:border-[#D4AF37]/35'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-3 h-7 rounded-sm shrink-0"
                              style={{ backgroundColor: meta?.hex ?? '#475569' }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#F5F1E6] truncate">
                                {t.name}
                                {t.country ? (
                                  <span className="font-normal text-[#8FA399]"> · {t.country}</span>
                                ) : null}
                              </div>
                              <div className="text-[11px] text-[#9BB0A6] font-mono tabular-nums">
                                ${t.price}
                                {prop?.mortgaged ? ' · Hipotecada' : ''}
                                {completes ? ' · Completa su monopolio' : ''}
                              </div>
                            </div>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              selected
                                ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B1D17]'
                                : 'border-[#D4AF37]/30'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: REQUESTED FROM OPPONENT */}
            <div className="bg-[#0B1D17] border border-[#38BDF8]/25 rounded-2xl p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#38BDF8]/15">
                <div className="flex items-center gap-2.5">
                  <TokenIcon token={target.token} color={target.color} size={22} />
                  <div>
                    <div className="text-sm font-semibold text-[#F5F1E6]">
                      {target.name} entrega
                    </div>
                    <div className="text-xs text-[#9BB0A6] font-mono tabular-nums">
                      Disponible: ${target.cash.toLocaleString('es-ES')}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#9BB0A6]">Valor total</div>
                  <div className="font-mono tabular-nums text-base font-bold text-[#38BDF8]">
                    ${requestedValue.toLocaleString('es-ES')}
                  </div>
                </div>
              </div>

              {/* Requested Cash */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#B7C4BC]">Efectivo solicitado</span>
                  <input
                    type="number"
                    min={0}
                    max={target.cash}
                    step={10}
                    value={requestedCash}
                    onChange={(e) =>
                      setRequestedCash(
                        Math.min(target.cash, Math.max(0, Number(e.target.value) || 0))
                      )
                    }
                    className="w-24 px-2 py-1 rounded-lg bg-[#11261F] border border-[#38BDF8]/30 text-right font-mono tabular-nums text-xs text-[#F5F1E6]"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={target.cash}
                  step={10}
                  value={requestedCash}
                  onChange={(e) => setRequestedCash(Number(e.target.value))}
                  className="w-full accent-[#38BDF8] cursor-pointer"
                />
              </div>

              {target.jailCards > 0 && (
                <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-[#11261F] border border-[#38BDF8]/15">
                  <span className="text-xs text-[#DCE4DF] inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#38BDF8]" />
                    Carta Salir de Cárcel ({target.jailCards})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setRequestedJailCards((c) => (c >= target.jailCards ? 0 : c + 1))
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      requestedJailCards > 0
                        ? 'bg-[#38BDF8] text-[#0B1D17]'
                        : 'bg-[#0B1D17] text-[#9BB0A6] border border-[#38BDF8]/25'
                    }`}
                  >
                    {requestedJailCards > 0 ? `Pides ${requestedJailCards}` : 'Pedir'}
                  </button>
                </div>
              )}

              {/* Opponent Properties Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#9BB0A6]">
                  <span>Propiedades de {target.name} ({targetTradableTiles.length})</span>
                  <span className="font-mono tabular-nums text-[#38BDF8]">
                    {requestedTiles.length} selec.
                  </span>
                </div>
                {targetTradableTiles.length === 0 ? (
                  <p className="text-xs text-[#6D8278] py-6 text-center border border-dashed border-[#38BDF8]/15 rounded-xl">
                    {target.name} no tiene propiedades libres de casas todavía.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {targetTradableTiles.map((t) => {
                      const selected = requestedTiles.includes(t.id);
                      const meta = t.colorGroup ? COLOR_GROUP_META[t.colorGroup] : null;
                      const prop = room.properties[t.id];
                      const completes =
                        selected && willCompleteMonopoly(t.id, me.id, requestedTiles);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleTile(requestedTiles, t.id, setRequestedTiles)}
                          className={`p-2 rounded-xl border flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#173644] border-[#38BDF8]'
                              : 'bg-[#11261F] border-[#38BDF8]/12 hover:border-[#38BDF8]/40'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-3 h-7 rounded-sm shrink-0"
                              style={{ backgroundColor: meta?.hex ?? '#475569' }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#F5F1E6] truncate">
                                {t.name}
                                {t.country ? (
                                  <span className="font-normal text-[#8FA399]"> · {t.country}</span>
                                ) : null}
                              </div>
                              <div className="text-[11px] text-[#9BB0A6] font-mono tabular-nums">
                                ${t.price}
                                {prop?.mortgaged ? ' · Hipotecada' : ''}
                                {completes ? ' · Completa tu monopolio' : ''}
                              </div>
                            </div>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              selected
                                ? 'bg-[#38BDF8] border-[#38BDF8] text-[#0B1D17]'
                                : 'border-[#38BDF8]/30'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-[#9BB0A6]">
            No hay rivales activos para negociar.
          </div>
        )}

        {/* Footer Deal Summary & Submit */}
        <div className="px-6 py-4 bg-[#0B1D17] border-t border-[#D4AF37]/20 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 text-xs text-[#DCE4DF]">
            <Scale className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>{ratioLabel}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[#132922] hover:bg-[#1A382D] border border-[#D4AF37]/20 text-xs font-semibold text-[#E5DFD0] transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!target || !hasAnything}
              onClick={handleSubmit}
              className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E2BF54] disabled:opacity-40 text-[#0B1D17] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Enviar Propuesta de Trato
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface IncomingTradeDialogProps {
  trade: TradeOffer | null;
  room: RoomState;
  onAccept: (tradeId: string) => void;
  onReject: (tradeId: string) => void;
  onCounter: (trade: TradeOffer) => void;
}

export function IncomingTradeDialog({
  trade,
  room,
  onAccept,
  onReject,
  onCounter,
}: IncomingTradeDialogProps) {
  if (!trade) return null;
  const sender = room.players.find((p) => p.id === trade.fromPlayerId);
  if (!sender) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl overflow-hidden bg-[#10241D] border-2 border-[#D4AF37] shadow-2xl text-[#F5F1E6]">
        <div className="px-6 py-4 bg-[#0B1D17] border-b border-[#D4AF37]/20 flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center border border-[#D4AF37]/35"
            style={{ backgroundColor: `${sender.color}22` }}
          >
            <TokenIcon token={sender.token} color={sender.color} size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">Nueva propuesta de intercambio</p>
            <h3 className="font-display text-lg font-bold text-[#F5F1E6]">
              {sender.name} quiere cerrar un trato contigo
            </h3>
          </div>
        </div>

        <div className="p-6 grid grid-cols-2 gap-4">
          <div className="bg-[#0B1D17] border border-[#34D399]/25 rounded-xl p-3.5 space-y-2">
            <div className="text-xs font-semibold text-[#34D399]">Recibes</div>
            {trade.offeredCash > 0 && (
              <div className="font-mono tabular-nums text-base font-bold text-[#F5F1E6]">
                +${trade.offeredCash.toLocaleString('es-ES')}
              </div>
            )}
            {trade.offeredJailCards > 0 && (
              <div className="text-xs text-[#D4AF37] inline-flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5" />
                {trade.offeredJailCards} carta(s) libre de cárcel
              </div>
            )}
            <div className="space-y-1.5">
              {trade.offeredTiles.map((tid) => {
                const tile = BOARD_TILES[tid];
                const meta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;
                return (
                  <div
                    key={tid}
                    className="flex items-center gap-2 text-xs bg-[#11261F] px-2 py-1.5 rounded-lg"
                  >
                    <span
                      className="w-2.5 h-5 rounded-xs shrink-0"
                      style={{ backgroundColor: meta?.hex ?? '#475569' }}
                    />
                    <span className="truncate font-medium">{tile.name}</span>
                  </div>
                );
              })}
            </div>
            {trade.offeredCash === 0 &&
              trade.offeredTiles.length === 0 &&
              trade.offeredJailCards === 0 && (
                <p className="text-xs text-[#6D8278]">Nada</p>
              )}
          </div>

          <div className="bg-[#0B1D17] border border-[#F87171]/25 rounded-xl p-3.5 space-y-2">
            <div className="text-xs font-semibold text-[#FCA5A5]">Entregas</div>
            {trade.requestedCash > 0 && (
              <div className="font-mono tabular-nums text-base font-bold text-[#F5F1E6]">
                -${trade.requestedCash.toLocaleString('es-ES')}
              </div>
            )}
            {trade.requestedJailCards > 0 && (
              <div className="text-xs text-[#D4AF37] inline-flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5" />
                {trade.requestedJailCards} carta(s) libre de cárcel
              </div>
            )}
            <div className="space-y-1.5">
              {trade.requestedTiles.map((tid) => {
                const tile = BOARD_TILES[tid];
                const meta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;
                return (
                  <div
                    key={tid}
                    className="flex items-center gap-2 text-xs bg-[#11261F] px-2 py-1.5 rounded-lg"
                  >
                    <span
                      className="w-2.5 h-5 rounded-xs shrink-0"
                      style={{ backgroundColor: meta?.hex ?? '#475569' }}
                    />
                    <span className="truncate font-medium">{tile.name}</span>
                  </div>
                );
              })}
            </div>
            {trade.requestedCash === 0 &&
              trade.requestedTiles.length === 0 &&
              trade.requestedJailCards === 0 && (
                <p className="text-xs text-[#6D8278]">Nada</p>
              )}
          </div>
        </div>

        <div className="px-6 py-4 bg-[#0B1D17] border-t border-[#D4AF37]/15 grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onAccept(trade.id)}
            className="py-2.5 px-3 rounded-xl bg-[#1F7A4D] hover:bg-[#25915B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" /> Aceptar
          </button>
          <button
            type="button"
            onClick={() => onCounter(trade)}
            className="py-2.5 px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E2BF54] text-[#0B1D17] text-xs font-semibold transition-colors cursor-pointer"
          >
            Contraofertar
          </button>
          <button
            type="button"
            onClick={() => onReject(trade.id)}
            className="py-2.5 px-3 rounded-xl bg-[#7F1D1D] hover:bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" /> Rechazar
          </button>
        </div>
      </div>
    </div>
  );
}
