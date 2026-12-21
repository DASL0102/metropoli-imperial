import { Building2, Home, ShieldOff, Unlock, X } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META, getGroupTileIds, isOwnableTile } from '../shared/boardData.ts';
import type { RoomState } from '../shared/gameTypes.ts';

interface PropertyModalProps {
  room: RoomState;
  tileId: number | null;
  playerId: string;
  onClose: () => void;
  onBuildHouse: (tileId: number) => void;
  onSellHouse: (tileId: number) => void;
  onMortgage: (tileId: number) => void;
  onUnmortgage: (tileId: number) => void;
}

export function PropertyModal({
  room,
  tileId,
  playerId,
  onClose,
  onBuildHouse,
  onSellHouse,
  onMortgage,
  onUnmortgage,
}: PropertyModalProps) {
  if (tileId === null) return null;
  const tile = BOARD_TILES[tileId];
  if (!tile) return null;

  const prop = room.properties[tile.id];
  const owner = prop?.ownerId ? room.players.find((p) => p.id === prop.ownerId) : null;
  const isOwner = owner?.id === playerId;
  const me = room.players.find((p) => p.id === playerId);
  const groupMeta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;

  let canBuild = false;
  let canSell = false;
  let canMortgage = false;
  let canUnmortgage = false;
  let ownsMonopoly = false;

  if (isOwner && me && prop && isOwnableTile(tile)) {
    if (tile.type === 'property' && tile.colorGroup && tile.houseCost) {
      const groupIds = getGroupTileIds(tile.colorGroup);
      ownsMonopoly = groupIds.every((id) => room.properties[id]?.ownerId === playerId);
      const anyMortgaged = groupIds.some((id) => room.properties[id]?.mortgaged);
      const minHouses = Math.min(...groupIds.map((id) => room.properties[id]?.houses ?? 0));
      const maxHouses = Math.max(...groupIds.map((id) => room.properties[id]?.houses ?? 0));
      const anyHousesInGroup = groupIds.some((id) => (room.properties[id]?.houses ?? 0) > 0);

      canBuild =
        ownsMonopoly &&
        !anyMortgaged &&
        prop.houses < 5 &&
        prop.houses <= minHouses &&
        me.cash >= tile.houseCost;
      canSell = prop.houses > 0 && prop.houses >= maxHouses;
      canMortgage = !prop.mortgaged && !anyHousesInGroup;
    } else {
      canMortgage = !prop.mortgaged;
    }
    const unmortgageCost = Math.ceil((tile.mortgageValue ?? 0) * 1.1);
    canUnmortgage = prop.mortgaged && me.cash >= unmortgageCost;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#FAF6EC] text-[#10241C] border-2 border-[#D4AF37] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title Deed Header */}
        <div
          style={{
            backgroundColor: groupMeta ? groupMeta.hex : '#143026',
            color: groupMeta ? groupMeta.textHex : '#F5F1E6',
          }}
          className="px-5 py-4 flex items-start justify-between gap-3"
        >
          <div>
            <p className="text-[11px] opacity-85 font-medium">
              {tile.type === 'property'
                ? tile.country
                  ? `${tile.country} · Propiedad`
                  : 'Título de Propiedad'
                : tile.type === 'railroad'
                ? tile.country
                  ? `${tile.country} · Aeropuerto`
                  : 'Aeropuerto Internacional'
                : tile.type === 'utility'
                ? 'Compañía de Servicio'
                : 'Casilla Especial'}
            </p>
            <h3 className="font-display text-xl font-bold leading-tight mt-0.5">{tile.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escritura"
            className="p-1.5 rounded-lg bg-black/15 hover:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Deed Body */}
        <div className="p-5 space-y-4">
          {isOwnableTile(tile) ? (
            <>
              <div className="flex items-center justify-between text-xs pb-3 border-b border-[#10241C]/12">
                <span className="text-[#475569]">Propietario actual</span>
                <span className="font-semibold text-[#10241C]">
                  {owner ? owner.name : 'Disponible en la banca'}
                  {prop?.mortgaged ? ' · Hipotecada' : ''}
                </span>
              </div>

              {tile.type === 'property' && tile.rent && (
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#475569]">Alquiler base</span>
                    <span className="font-mono tabular-nums font-semibold">${tile.rent[0]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#475569]">Con país completo</span>
                    <span className="font-mono tabular-nums font-semibold">
                      ${tile.rent[0] * 2}
                    </span>
                  </div>
                  {[1, 2, 3, 4].map((h) => (
                    <div
                      key={h}
                      className={`flex justify-between ${
                        prop?.houses === h ? 'text-[#14532D] font-bold' : ''
                      }`}
                    >
                      <span className="text-[#475569]">
                        Con {h} {h === 1 ? 'casa' : 'casas'}
                      </span>
                      <span className="font-mono tabular-nums">${tile.rent![h]}</span>
                    </div>
                  ))}
                  <div
                    className={`flex justify-between pt-1 border-t border-[#10241C]/10 ${
                      prop?.houses === 5 ? 'text-[#991B1B] font-bold' : ''
                    }`}
                  >
                    <span className="font-semibold">Con Hotel</span>
                    <span className="font-mono tabular-nums font-bold">${tile.rent[5]}</span>
                  </div>
                </div>
              )}

              {tile.type === 'railroad' && tile.rent && (
                <div className="space-y-1.5 text-sm">
                  {[1, 2, 3, 4].map((count, i) => (
                    <div key={count} className="flex justify-between">
                      <span className="text-[#475569]">
                        Si posee {count} {count === 1 ? 'aeropuerto' : 'aeropuertos'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold">${tile.rent![i]}</span>
                    </div>
                  ))}
                </div>
              )}

              {tile.type === 'utility' && (
                <div className="space-y-2 text-sm text-[#334155]">
                  <p>
                    Si posees 1 servicio, el alquiler es <strong>4×</strong> el valor de los dados.
                  </p>
                  <p>
                    Si posees ambos servicios, el alquiler es <strong>10×</strong> el valor de los
                    dados.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#10241C]/12 text-center text-xs">
                <div className="bg-[#EFE8D5] rounded-lg p-2">
                  <div className="text-[#5C6B63]">Precio</div>
                  <div className="font-mono tabular-nums font-bold text-sm mt-0.5">
                    ${tile.price}
                  </div>
                </div>
                <div className="bg-[#EFE8D5] rounded-lg p-2">
                  <div className="text-[#5C6B63]">Hipoteca</div>
                  <div className="font-mono tabular-nums font-bold text-sm mt-0.5">
                    ${tile.mortgageValue}
                  </div>
                </div>
                <div className="bg-[#EFE8D5] rounded-lg p-2">
                  <div className="text-[#5C6B63]">Casa</div>
                  <div className="font-mono tabular-nums font-bold text-sm mt-0.5">
                    {tile.houseCost ? `$${tile.houseCost}` : '—'}
                  </div>
                </div>
              </div>

              {/* Owner Management Controls */}
              {isOwner && room.status === 'playing' && (
                <div className="pt-2 space-y-2">
                  {tile.type === 'property' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canBuild}
                        onClick={() => onBuildHouse(tile.id)}
                        className="py-2.5 px-3 rounded-xl bg-[#1F7A4D] hover:bg-[#19633E] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {prop?.houses === 4 ? (
                          <Building2 className="w-3.5 h-3.5" />
                        ) : (
                          <Home className="w-3.5 h-3.5" />
                        )}
                        {prop?.houses === 4 ? 'Hotel' : 'Construir'} (${tile.houseCost})
                      </button>
                      <button
                        type="button"
                        disabled={!canSell}
                        onClick={() => onSellHouse(tile.id)}
                        className="py-2.5 px-3 rounded-xl bg-[#E2D9C2] hover:bg-[#D5C9AC] disabled:opacity-40 text-[#10241C] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Vender (+${Math.floor((tile.houseCost ?? 0) / 2)})
                      </button>
                    </div>
                  )}

                  {!prop?.mortgaged ? (
                    <button
                      type="button"
                      disabled={!canMortgage}
                      onClick={() => onMortgage(tile.id)}
                      className="w-full py-2.5 px-3 rounded-xl bg-[#27323A] hover:bg-[#1E272E] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      Hipotecar propiedad (+${tile.mortgageValue})
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canUnmortgage}
                      onClick={() => onUnmortgage(tile.id)}
                      className="w-full py-2.5 px-3 rounded-xl bg-[#D4AF37] hover:bg-[#C39E2A] disabled:opacity-40 text-[#0B1D17] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      Levantar hipoteca (-${Math.ceil((tile.mortgageValue ?? 0) * 1.1)})
                    </button>
                  )}

                  {tile.type === 'property' && !ownsMonopoly && (
                    <p className="text-[11px] text-center text-[#5C6B63]">
                      Reúne todas las propiedades del grupo para construir casas.
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[#334155] leading-relaxed">
              {tile.type === 'go' &&
                'Cada vez que pases o caigas en la Salida recibirás $200 de la banca.'}
              {tile.type === 'jail' &&
                'Si estás de visita no pasa nada. Si estás detenido, saca dobles, paga $50 o usa una carta libre.'}
              {tile.type === 'parking' &&
                (room.settings.freeParkingJackpot
                  ? `Bote acumulado actual: $${room.freeParkingPool}. Quien caiga aquí se lo lleva íntegro.`
                  : 'Zona de descanso sin alquileres ni multas.')}
              {tile.type === 'go_to_jail' &&
                'Te traslada inmediatamente a la casilla de Cárcel sin cobrar la Salida.'}
              {tile.type === 'tax' &&
                `Debes abonar $${tile.taxAmount} a la hacienda municipal al caer aquí.`}
              {tile.type === 'chance' &&
                'Roba una carta del mazo de Suerte y cumple sus instrucciones al instante.'}
              {tile.type === 'chest' &&
                'Roba una carta de la Caja de Comunidad: dividendos, premios o contribuciones.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
