import { useState } from 'react';
import {
  ArrowLeftRight,
  Bot,
  Building2,
  Check,
  MessageSquare,
  ScrollText,
  Send,
  X,
} from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META, isOwnableTile } from '../shared/boardData.ts';
import type { RoomState } from '../shared/gameTypes.ts';
import { TokenIcon } from './TokenIcon.tsx';

interface SidePanelProps {
  room: RoomState;
  playerId: string;
  onSelectTile: (tileId: number) => void;
  onOpenTradeModal: (targetPlayerId?: string) => void;
  onRespondTrade: (tradeId: string, accept: boolean) => void;
  onCancelTrade: (tradeId: string) => void;
  onSendChat: (text: string) => void;
}

type SideTab = 'portfolio' | 'trade' | 'log' | 'chat';

export function SidePanel({
  room,
  playerId,
  onSelectTile,
  onOpenTradeModal,
  onRespondTrade,
  onCancelTrade,
  onSendChat,
}: SidePanelProps) {
  const [tab, setTab] = useState<SideTab>('portfolio');
  const [chatText, setChatText] = useState('');

  const otherPlayers = room.players.filter((p) => p.id !== playerId && !p.bankrupt);
  const me = room.players.find((p) => p.id === playerId);

  const myOwnedTiles = BOARD_TILES.filter(
    (t) => isOwnableTile(t) && room.properties[t.id]?.ownerId === playerId
  );

  const pendingIncomingTrades = room.trades.filter(
    (t) => t.status === 'pending' && t.toPlayerId === playerId
  );
  const pendingOutgoingTrades = room.trades.filter(
    (t) => t.status === 'pending' && t.fromPlayerId === playerId
  );
  const completedTrades = room.trades.filter((t) => t.status !== 'pending').slice(0, 6);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText('');
  };

  const computeNetWorth = (pid: string) => {
    const p = room.players.find((x) => x.id === pid);
    if (!p) return 0;
    let total = p.cash;
    for (const tile of BOARD_TILES) {
      const prop = room.properties[tile.id];
      if (prop?.ownerId === pid) {
        total += prop.mortgaged ? Math.floor((tile.price ?? 0) / 2) : tile.price ?? 0;
        total += prop.houses * (tile.houseCost ?? 0);
      }
    }
    return total;
  };

  return (
    <aside className="w-full h-full flex flex-col gap-4 min-h-0">
      {/* Player Roster */}
      <section className="bg-[#11261F] border border-[#D4AF37]/20 rounded-2xl p-4 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-base font-semibold text-[#F5F1E6]">Jugadores</h3>
          <span className="text-xs text-[#9BB0A6] tabular-nums">
            {room.players.filter((p) => !p.bankrupt).length} activos
          </span>
        </div>

        <div className="space-y-2">
          {room.players.map((p, idx) => {
            const isTurn = idx === room.currentTurnIndex && room.status === 'playing';
            const propCount = Object.values(room.properties).filter(
              (pr) => pr.ownerId === p.id
            ).length;
            const netWorth = computeNetWorth(p.id);
            const canTradeWith =
              p.id !== playerId && !p.bankrupt && me && !me.bankrupt && room.status === 'playing';

            return (
              <div
                key={p.id}
                className={`px-3 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                  p.bankrupt
                    ? 'bg-[#0B1A15] border-[#D4AF37]/8 opacity-45'
                    : isTurn
                    ? 'bg-[#19382D] border-[#D4AF37]/70'
                    : 'bg-[#0D1F19] border-[#D4AF37]/12'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#D4AF37]/25 shrink-0"
                    style={{ backgroundColor: `${p.color}20` }}
                  >
                    <TokenIcon token={p.token} color={p.color} size={19} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#F5F1E6] truncate">
                      <span className="truncate">{p.name}</span>
                      {p.id === playerId && (
                        <span className="text-[11px] font-normal text-[#D4AF37]">(Tú)</span>
                      )}
                      {p.isBot && <Bot className="w-3.5 h-3.5 text-[#8FA399] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[#9BB0A6] flex items-center gap-1.5 tabular-nums">
                      <span>{propCount} prop.</span>
                      <span aria-hidden="true">·</span>
                      <span>${netWorth.toLocaleString('es-ES')}</span>
                      {p.inJail && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#F59E0B]">Cárcel</span>
                        </>
                      )}
                      {p.bankrupt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#F87171]">Bancarrota</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canTradeWith && (
                    <button
                      type="button"
                      onClick={() => onOpenTradeModal(p.id)}
                      title={`Proponer trato a ${p.name}`}
                      className="p-1.5 rounded-lg bg-[#142F25] hover:bg-[#1E4436] border border-[#D4AF37]/25 text-[#D4AF37] transition-colors cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <div className="text-right">
                    <div className="font-mono tabular-nums text-sm font-bold text-[#F5F1E6]">
                      ${p.cash.toLocaleString('es-ES')}
                    </div>
                    {isTurn && (
                      <div className="text-[10px] font-semibold text-[#D4AF37]">En turno</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Incoming Trade Alert Banner */}
      {pendingIncomingTrades.length > 0 && (
        <section className="bg-[#1C362B] border border-[#D4AF37] rounded-2xl p-4 space-y-3 shrink-0">
          {pendingIncomingTrades.map((trade) => {
            const sender = room.players.find((p) => p.id === trade.fromPlayerId);
            return (
              <div key={trade.id} className="space-y-2.5">
                <div className="text-xs font-semibold text-[#D4AF37]">
                  Propuesta de trato de {sender?.name}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#0E221B] rounded-lg p-2.5">
                    <div className="text-[#8FA399] mb-1">Te ofrece</div>
                    {trade.offeredCash > 0 && (
                      <div className="font-mono tabular-nums font-semibold text-[#34D399]">
                        +${trade.offeredCash}
                      </div>
                    )}
                    {trade.offeredTiles.map((tid) => (
                      <div key={tid} className="text-[#F5F1E6] truncate">
                        {BOARD_TILES[tid].shortName}
                      </div>
                    ))}
                  </div>
                  <div className="bg-[#0E221B] rounded-lg p-2.5">
                    <div className="text-[#8FA399] mb-1">Te pide</div>
                    {trade.requestedCash > 0 && (
                      <div className="font-mono tabular-nums font-semibold text-[#FCA5A5]">
                        -${trade.requestedCash}
                      </div>
                    )}
                    {trade.requestedTiles.map((tid) => (
                      <div key={tid} className="text-[#F5F1E6] truncate">
                        {BOARD_TILES[tid].shortName}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onRespondTrade(trade.id, true)}
                    className="py-2 px-3 rounded-lg bg-[#1F7A4D] hover:bg-[#25915B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Aceptar
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondTrade(trade.id, false)}
                    className="py-2 px-3 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Rechazar
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Interactive Tabs Container */}
      <section className="flex-1 min-h-[280px] bg-[#11261F] border border-[#D4AF37]/20 rounded-2xl p-4 flex flex-col overflow-hidden">
        <div className="grid grid-cols-4 gap-1 p-1 bg-[#0B1D17] rounded-xl border border-[#D4AF37]/12 mb-3 shrink-0">
          {(
            [
              { id: 'portfolio', label: 'Escrituras', icon: Building2 },
              { id: 'trade', label: 'Tratos', icon: ArrowLeftRight },
              { id: 'log', label: 'Registro', icon: ScrollText },
              { id: 'chat', label: 'Chat', icon: MessageSquare },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`py-2 px-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'bg-[#1D3B30] text-[#F5F1E6]'
                  : 'text-[#8FA399] hover:text-[#DCE4DF]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: My Properties */}
        {tab === 'portfolio' && (
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {myOwnedTiles.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8 text-xs text-[#8FA399]">
                Aún no posees propiedades. Haz clic en cualquier casilla del tablero para consultar
                su escritura.
              </div>
            ) : (
              myOwnedTiles.map((tile) => {
                const prop = room.properties[tile.id];
                const meta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => onSelectTile(tile.id)}
                    className="w-full p-2.5 rounded-xl bg-[#0B1D17] hover:bg-[#152E25] border border-[#D4AF37]/15 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-8 rounded-sm shrink-0"
                        style={{ backgroundColor: meta?.hex ?? '#475569' }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#F5F1E6] truncate">
                          {tile.name}
                        </div>
                        <div className="text-[11px] text-[#9BB0A6]">
                          {prop.mortgaged
                            ? 'Hipotecada'
                            : prop.houses === 5
                            ? '1 Hotel'
                            : prop.houses > 0
                            ? `${prop.houses} ${prop.houses === 1 ? 'casa' : 'casas'}`
                            : 'Sin mejoras'}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#D4AF37] whitespace-nowrap">
                      Gestionar
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Trade Center */}
        {tab === 'trade' && (
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {otherPlayers.length === 0 || !me || me.bankrupt ? (
              <p className="text-xs text-[#8FA399] text-center py-6">
                No hay jugadores disponibles para intercambiar.
              </p>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenTradeModal()}
                  className="w-full py-3 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E2BF54] text-[#0B1D17] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  Abrir Mesa de Intercambio (1×1, 2×1, efectivo…)
                </button>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#9BB0A6]">Negociar directamente con</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {otherPlayers.map((opp) => (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => onOpenTradeModal(opp.id)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0B1D17] hover:bg-[#152E25] border border-[#D4AF37]/15 flex items-center justify-between text-xs transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-[#F5F1E6] font-medium truncate">
                          <TokenIcon token={opp.token} color={opp.color} size={16} />
                          {opp.name}
                        </span>
                        <span className="text-[#D4AF37] font-semibold whitespace-nowrap">
                          Proponer trato
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {pendingOutgoingTrades.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#D4AF37]/12">
                    <div className="text-[11px] text-[#9BB0A6]">Propuestas enviadas</div>
                    {pendingOutgoingTrades.map((tr) => {
                      const target = room.players.find((p) => p.id === tr.toPlayerId);
                      return (
                        <div
                          key={tr.id}
                          className="flex items-center justify-between text-xs bg-[#0B1D17] px-2.5 py-2 rounded-lg"
                        >
                          <span className="truncate text-[#DCE4DF]">
                            Para {target?.name} ({tr.offeredTiles.length}×{tr.requestedTiles.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => onCancelTrade(tr.id)}
                            className="text-[#F87171] hover:underline ml-2 shrink-0 cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {completedTrades.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#D4AF37]/12">
                    <div className="text-[11px] text-[#9BB0A6]">Tratos recientes</div>
                    {completedTrades.map((tr) => {
                      const fromP = room.players.find((p) => p.id === tr.fromPlayerId);
                      const toP = room.players.find((p) => p.id === tr.toPlayerId);
                      return (
                        <div
                          key={tr.id}
                          className="text-[11px] text-[#B7C4BC] bg-[#0B1D17] px-2.5 py-1.5 rounded-lg flex items-center justify-between"
                        >
                          <span className="truncate">
                            {fromP?.name} ⇄ {toP?.name}
                          </span>
                          <span
                            className={
                              tr.status === 'accepted' ? 'text-[#34D399]' : 'text-[#F87171]'
                            }
                          >
                            {tr.status === 'accepted' ? 'Aceptado' : 'Rechazado'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Tab 3: Activity Log */}
        {tab === 'log' && (
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {room.logs.map((entry) => (
              <div
                key={entry.id}
                className="text-xs leading-relaxed text-[#CED8D2] pb-2 border-b border-[#D4AF37]/8 last:border-0"
              >
                {entry.message}
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Live Multiplayer Chat */}
        {tab === 'chat' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-2">
              {room.chat.length === 0 ? (
                <div className="text-xs text-[#8FA399] text-center py-6">
                  Envía un mensaje a los jugadores de la mesa.
                </div>
              ) : (
                room.chat.map((msg) => (
                  <div key={msg.id} className="text-xs leading-relaxed">
                    <span className="font-semibold" style={{ color: msg.playerColor }}>
                      {msg.playerName}:
                    </span>{' '}
                    <span className="text-[#E5DFD0]">{msg.text}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendChat} className="flex items-center gap-2 shrink-0">
              <input
                type="text"
                maxLength={220}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Escribe un mensaje…"
                className="flex-1 px-3 py-2 rounded-lg bg-[#0B1D17] border border-[#D4AF37]/20 focus:border-[#D4AF37] focus:outline-none text-xs text-[#F5F1E6] placeholder:text-[#6D8278]"
              />
              <button
                type="submit"
                aria-label="Enviar mensaje"
                className="p-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BF54] text-[#0B1D17] transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </section>
    </aside>
  );
}
