import { useEffect, useState } from 'react';
import { Gavel, Timer } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META } from '../shared/boardData.ts';
import type { RoomState } from '../shared/gameTypes.ts';

interface AuctionModalProps {
  room: RoomState;
  playerId: string;
  onBid: (amount: number) => void;
  onPass: () => void;
}

export function AuctionModal({ room, playerId, onBid, onPass }: AuctionModalProps) {
  const auction = room.auction;
  const [secondsLeft, setSecondsLeft] = useState(10);

  useEffect(() => {
    if (!auction) return;
    const update = () => {
      setSecondsLeft(Math.max(0, Math.ceil((auction.endsAt - Date.now()) / 1000)));
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [auction?.endsAt, auction?.highestBid]);

  if (!auction || room.phase !== 'auction') return null;

  const tile = BOARD_TILES[auction.tileId];
  const groupMeta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;
  const highestBidder = auction.highestBidderId
    ? room.players.find((p) => p.id === auction.highestBidderId)
    : null;
  const me = room.players.find((p) => p.id === playerId);
  const hasPassed = auction.passedPlayerIds.includes(playerId);
  const isLeading = auction.highestBidderId === playerId;
  const minBid = auction.highestBidderId ? auction.highestBid + 10 : auction.highestBid;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl overflow-hidden bg-[#11261F] border-2 border-[#D4AF37] shadow-2xl text-[#F5F1E6]">
        <div
          style={{
            backgroundColor: groupMeta ? groupMeta.hex : '#1B382D',
            color: groupMeta ? groupMeta.textHex : '#F5F1E6',
          }}
          className="px-6 py-4 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <Gavel className="w-5 h-5" />
            <div>
              <p className="text-[11px] opacity-85 font-medium">Subasta en vivo</p>
              <h3 className="font-display text-xl font-bold leading-tight">{tile.name}</h3>
            </div>
          </div>
          <div className="flex items-center gap-1.5 font-mono tabular-nums text-sm font-bold px-2.5 py-1 rounded-lg bg-black/25">
            <Timer className="w-4 h-4" />
            {secondsLeft}s
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#D4AF37]/15">
            <div>
              <p className="text-xs text-[#9BB0A6]">Puja más alta</p>
              <div className="font-mono tabular-nums text-3xl font-bold text-[#D4AF37] mt-0.5">
                ${auction.highestBid}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#9BB0A6]">Postor líder</p>
              <div className="text-sm font-semibold text-[#F5F1E6] mt-1">
                {highestBidder ? highestBidder.name : 'Sin pujas aún'}
              </div>
              <p className="text-[11px] text-[#8FA399]">Valor oficial ${tile.price}</p>
            </div>
          </div>

          {me && !me.bankrupt && (
            <div className="space-y-3">
              {hasPassed ? (
                <div className="text-center py-3 rounded-xl bg-[#0B1D17] border border-[#D4AF37]/15 text-sm text-[#9BB0A6]">
                  Te has retirado de esta subasta.
                </div>
              ) : isLeading ? (
                <div className="text-center py-3 rounded-xl bg-[#17382B] border border-[#34D399]/35 text-sm text-[#ECFDF5] font-medium">
                  Lideras la puja actual. Esperando otros postores…
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {[minBid, minBid + 20, minBid + 50].map((val) => (
                      <button
                        key={val}
                        type="button"
                        disabled={me.cash < val}
                        onClick={() => onBid(val)}
                        className="py-2.5 px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E2BF54] disabled:opacity-35 text-[#0B1D17] font-mono tabular-nums font-bold text-sm transition-colors cursor-pointer"
                      >
                        ${val}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onPass}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0B1D17] hover:bg-[#192F27] border border-[#D4AF37]/20 text-sm font-medium text-[#B7C4BC] transition-colors cursor-pointer"
                  >
                    Retirarse de la subasta
                  </button>
                </>
              )}
              <div className="text-center text-xs text-[#8FA399] font-mono tabular-nums">
                Tu efectivo disponible: ${me.cash.toLocaleString('es-ES')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
