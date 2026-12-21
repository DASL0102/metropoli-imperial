import {
  BOARD_TILES,
  BOT_NAMES,
  CHANCE_CARDS,
  CHEST_CARDS,
  COLOR_GROUP_META,
  MAX_PLAYERS,
  PLAYER_COLORS,
  TOKENS,
  getGroupTileIds,
  isOwnableTile,
} from '../src/shared/boardData.ts';
import type { CardDefinition } from '../src/shared/boardData.ts';
import type {
  ColorGroup,
  GameLogEntry,
  PlayerState,
  PropertyState,
  PublicRoomSummary,
  RoomSettings,
  RoomState,
  TokenId,
  TradeOffer,
} from '../src/shared/gameTypes.ts';

type RoomUpdateCallback = (room: RoomState) => void;

interface RoomInternal {
  state: RoomState;
  chanceDeck: CardDefinition[];
  chestDeck: CardDefinition[];
  botTimer: ReturnType<typeof setTimeout> | null;
  auctionTimer: ReturnType<typeof setTimeout> | null;
}

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRoomCode(existing: Map<string, RoomInternal>): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `M${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function createInitialProperties(): Record<number, PropertyState> {
  const props: Record<number, PropertyState> = {};
  for (const tile of BOARD_TILES) {
    if (isOwnableTile(tile)) {
      props[tile.id] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }
  return props;
}

export class MonopolyGameManager {
  private rooms = new Map<string, RoomInternal>();
  private onRoomUpdate: RoomUpdateCallback;

  constructor(onRoomUpdate: RoomUpdateCallback) {
    this.onRoomUpdate = onRoomUpdate;
  }

  public getRoom(code: string): RoomState | null {
    return this.rooms.get(code.toUpperCase())?.state ?? null;
  }

  public listPublicRooms(): PublicRoomSummary[] {
    const list: PublicRoomSummary[] = [];
    for (const entry of this.rooms.values()) {
      const r = entry.state;
      if (r.settings.isPublic && r.status === 'lobby' && r.players.length < MAX_PLAYERS) {
        const host = r.players.find((p) => p.id === r.hostId);
        list.push({
          code: r.code,
          hostName: host?.name ?? 'Anfitrión',
          playerCount: r.players.length,
          maxPlayers: MAX_PLAYERS,
          status: r.status,
          startingCash: r.settings.startingCash,
        });
      }
    }
    return list;
  }

  private emit(code: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    this.onRoomUpdate(entry.state);
  }

  private addLog(
    state: RoomState,
    message: string,
    type: GameLogEntry['type'] = 'system'
  ) {
    state.logs.unshift({
      id: makeId('log'),
      timestamp: Date.now(),
      message,
      type,
    });
    if (state.logs.length > 60) {
      state.logs.length = 60;
    }
  }

  private pickAvailableToken(state: RoomState, preferred?: TokenId): TokenId {
    const used = new Set(state.players.map((p) => p.token));
    if (preferred && !used.has(preferred)) return preferred;
    const found = TOKENS.find((t) => !used.has(t.id));
    return found ? found.id : 'hat';
  }

  private pickAvailableColor(state: RoomState): string {
    const used = new Set(state.players.map((p) => p.color));
    return PLAYER_COLORS.find((c) => !used.has(c)) ?? PLAYER_COLORS[0];
  }

  public createRoom(
    playerId: string,
    playerName: string,
    token: TokenId,
    settings?: Partial<RoomSettings>
  ): RoomState {
    const code = generateRoomCode(this.rooms);
    const startingCash = settings?.startingCash ?? 1500;
    const state: RoomState = {
      code,
      status: 'lobby',
      hostId: playerId,
      settings: {
        startingCash,
        freeParkingJackpot: settings?.freeParkingJackpot ?? true,
        isPublic: settings?.isPublic ?? true,
      },
      players: [
        {
          id: playerId,
          name: playerName.trim().slice(0, 18) || 'Jugador 1',
          token,
          color: PLAYER_COLORS[0],
          isBot: false,
          connected: true,
          position: 0,
          cash: startingCash,
          inJail: false,
          jailTurns: 0,
          jailCards: 0,
          bankrupt: false,
          doublesCount: 0,
        },
      ],
      currentTurnIndex: 0,
      turnNumber: 1,
      phase: 'waiting_roll',
      dice: [1, 1],
      diceRollSeq: 0,
      hasRolledThisTurn: false,
      properties: createInitialProperties(),
      freeParkingPool: 0,
      pendingBuyTileId: null,
      pendingDebt: null,
      auction: null,
      trades: [],
      lastCard: null,
      logs: [],
      chat: [],
      winnerId: null,
    };

    this.addLog(state, `${state.players[0].name} creó la sala ${code}.`, 'system');
    this.rooms.set(code, {
      state,
      chanceDeck: shuffle(CHANCE_CARDS),
      chestDeck: shuffle(CHEST_CARDS),
      botTimer: null,
      auctionTimer: null,
    });
    this.emit(code);
    return state;
  }

  public joinRoom(
    code: string,
    playerId: string,
    playerName: string,
    preferredToken?: TokenId
  ): { room?: RoomState; error?: string } {
    const normalized = code.trim().toUpperCase();
    const entry = this.rooms.get(normalized);
    if (!entry) return { error: 'No se encontró ninguna sala con ese código.' };

    const state = entry.state;
    const existing = state.players.find((p) => p.id === playerId);
    if (existing) {
      existing.connected = true;
      if (playerName.trim()) {
        existing.name = playerName.trim().slice(0, 18);
      }
      this.emit(normalized);
      return { room: state };
    }

    if (state.status !== 'lobby') {
      return { error: 'La partida ya está en curso.' };
    }
    if (state.players.length >= MAX_PLAYERS) {
      return { error: 'La sala está llena (máximo 6 jugadores).' };
    }

    const token = this.pickAvailableToken(state, preferredToken);
    const color = this.pickAvailableColor(state);
    const player: PlayerState = {
      id: playerId,
      name: playerName.trim().slice(0, 18) || `Jugador ${state.players.length + 1}`,
      token,
      color,
      isBot: false,
      connected: true,
      position: 0,
      cash: state.settings.startingCash,
      inJail: false,
      jailTurns: 0,
      jailCards: 0,
      bankrupt: false,
      doublesCount: 0,
    };
    state.players.push(player);
    this.addLog(state, `${player.name} se unió a la mesa.`, 'system');
    this.emit(normalized);
    return { room: state };
  }

  public setPlayerConnection(code: string, playerId: string, connected: boolean) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const player = entry.state.players.find((p) => p.id === playerId);
    if (!player) return;
    player.connected = connected;
    this.emit(code);
  }

  public leaveRoom(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const idx = state.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;

    const leaving = state.players[idx];
    if (state.status === 'lobby') {
      state.players.splice(idx, 1);
      this.addLog(state, `${leaving.name} salió de la sala.`, 'system');
      const remainingHumans = state.players.filter((p) => !p.isBot);
      if (remainingHumans.length === 0) {
        this.clearTimers(entry);
        this.rooms.delete(code);
        return;
      }
      if (state.hostId === playerId) {
        state.hostId = remainingHumans[0].id;
      }
      this.emit(code);
    } else {
      leaving.connected = false;
      this.emit(code);
    }
  }

  public updateSettings(code: string, playerId: string, settings: Partial<RoomSettings>) {
    const entry = this.rooms.get(code);
    if (!entry || entry.state.hostId !== playerId || entry.state.status !== 'lobby') return;
    const state = entry.state;
    if (settings.startingCash && [1000, 1500, 2000, 2500].includes(settings.startingCash)) {
      state.settings.startingCash = settings.startingCash;
      for (const p of state.players) p.cash = settings.startingCash;
    }
    if (typeof settings.freeParkingJackpot === 'boolean') {
      state.settings.freeParkingJackpot = settings.freeParkingJackpot;
    }
    if (typeof settings.isPublic === 'boolean') {
      state.settings.isPublic = settings.isPublic;
    }
    this.emit(code);
  }

  public changeToken(code: string, playerId: string, token: TokenId) {
    const entry = this.rooms.get(code);
    if (!entry || entry.state.status !== 'lobby') return;
    const state = entry.state;
    if (state.players.some((p) => p.id !== playerId && p.token === token)) return;
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return;
    player.token = token;
    this.emit(code);
  }

  public addBot(code: string, hostId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.hostId !== hostId || state.status !== 'lobby') return;
    if (state.players.length >= MAX_PLAYERS) return;

    const usedNames = new Set(state.players.map((p) => p.name));
    const botName =
      BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Bot ${state.players.length + 1}`;
    const bot: PlayerState = {
      id: makeId('bot'),
      name: botName,
      token: this.pickAvailableToken(state),
      color: this.pickAvailableColor(state),
      isBot: true,
      connected: true,
      position: 0,
      cash: state.settings.startingCash,
      inJail: false,
      jailTurns: 0,
      jailCards: 0,
      bankrupt: false,
      doublesCount: 0,
    };
    state.players.push(bot);
    this.addLog(state, `${bot.name} (Bot) se incorporó a la partida.`, 'system');
    this.emit(code);
  }

  public removeBot(code: string, hostId: string, botId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.hostId !== hostId || state.status !== 'lobby') return;
    const idx = state.players.findIndex((p) => p.id === botId && p.isBot);
    if (idx === -1) return;
    const [removed] = state.players.splice(idx, 1);
    this.addLog(state, `${removed.name} fue retirado de la sala.`, 'system');
    this.emit(code);
  }

  public startGame(code: string, hostId: string): { error?: string } {
    const entry = this.rooms.get(code);
    if (!entry) return { error: 'Sala no encontrada.' };
    const state = entry.state;
    if (state.hostId !== hostId) return { error: 'Solo el anfitrión puede iniciar.' };
    if (state.players.length < 2) {
      return { error: 'Se necesitan al menos 2 jugadores (puedes añadir un Bot).' };
    }

    this.resetBoardForPlay(entry);
    this.addLog(state, '¡La partida ha comenzado! Turno de ' + state.players[0].name + '.', 'system');
    this.emit(code);
    this.scheduleBotIfNeeded(code);
    return {};
  }

  public restartGame(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.hostId !== playerId && state.status !== 'finished') return;
    this.clearTimers(entry);
    this.resetBoardForPlay(entry);
    this.addLog(state, 'Nueva partida iniciada. ¡Buena suerte a todos!', 'system');
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  private resetBoardForPlay(entry: RoomInternal) {
    const state = entry.state;
    state.status = 'playing';
    state.currentTurnIndex = 0;
    state.turnNumber = 1;
    state.phase = 'waiting_roll';
    state.dice = [1, 1];
    state.diceRollSeq = 0;
    state.hasRolledThisTurn = false;
    state.properties = createInitialProperties();
    state.freeParkingPool = 0;
    state.pendingBuyTileId = null;
    state.pendingDebt = null;
    state.auction = null;
    state.trades = [];
    state.lastCard = null;
    state.winnerId = null;
    entry.chanceDeck = shuffle(CHANCE_CARDS);
    entry.chestDeck = shuffle(CHEST_CARDS);

    for (const p of state.players) {
      p.position = 0;
      p.cash = state.settings.startingCash;
      p.inJail = false;
      p.jailTurns = 0;
      p.jailCards = 0;
      p.bankrupt = false;
      p.doublesCount = 0;
    }
  }

  private clearTimers(entry: RoomInternal) {
    if (entry.botTimer) {
      clearTimeout(entry.botTimer);
      entry.botTimer = null;
    }
    if (entry.auctionTimer) {
      clearTimeout(entry.auctionTimer);
      entry.auctionTimer = null;
    }
  }

  private getCurrentPlayer(state: RoomState): PlayerState | null {
    return state.players[state.currentTurnIndex] ?? null;
  }

  public rollDice(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.status !== 'playing' || state.phase !== 'waiting_roll') return;
    const player = this.getCurrentPlayer(state);
    if (!player || player.id !== playerId || player.bankrupt) return;

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const isDouble = d1 === d2;
    state.dice = [d1, d2];
    state.diceRollSeq += 1;
    state.hasRolledThisTurn = true;
    state.lastCard = null;

    if (player.inJail) {
      if (isDouble) {
        player.inJail = false;
        player.jailTurns = 0;
        player.doublesCount = 0;
        this.addLog(
          state,
          `${player.name} sacó dobles (${d1}+${d2}) y salió libre de la cárcel.`,
          'jail'
        );
        this.movePlayerBy(entry, player, d1 + d2, false);
      } else {
        player.jailTurns += 1;
        if (player.jailTurns >= 3) {
          this.addLog(
            state,
            `${player.name} falló su 3.er intento (${d1}+${d2}) y paga $50 de fianza.`,
            'jail'
          );
          player.inJail = false;
          player.jailTurns = 0;
          this.chargePlayer(entry, player, 50, null, 'Fianza obligatoria de la cárcel');
          if (!state.pendingDebt) {
            this.movePlayerBy(entry, player, d1 + d2, false);
          }
        } else {
          this.addLog(
            state,
            `${player.name} sacó ${d1}+${d2} y permanece en la cárcel (turno ${player.jailTurns}/3).`,
            'jail'
          );
          state.phase = 'turn_end';
        }
      }
      this.emit(code);
      this.scheduleBotIfNeeded(code);
      return;
    }

    if (isDouble) {
      player.doublesCount += 1;
      if (player.doublesCount >= 3) {
        this.addLog(
          state,
          `¡Tres dobles seguidos (${d1}+${d2})! ${player.name} va directo a la cárcel.`,
          'jail'
        );
        this.sendToJail(state, player);
        state.phase = 'turn_end';
        this.emit(code);
        this.scheduleBotIfNeeded(code);
        return;
      }
    } else {
      player.doublesCount = 0;
    }

    this.addLog(
      state,
      `${player.name} lanzó ${d1} + ${d2} (${d1 + d2}${isDouble ? ', ¡dobles!' : ''}).`,
      'move'
    );
    this.movePlayerBy(entry, player, d1 + d2, isDouble);
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  public payJailFine(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const player = this.getCurrentPlayer(state);
    if (!player || player.id !== playerId || !player.inJail || state.phase !== 'waiting_roll') {
      return;
    }
    if (player.cash < 50) return;

    player.cash -= 50;
    if (state.settings.freeParkingJackpot) state.freeParkingPool += 50;
    player.inJail = false;
    player.jailTurns = 0;
    this.addLog(state, `${player.name} pagó $50 de fianza y salió de la cárcel.`, 'jail');
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  public useJailCard(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const player = this.getCurrentPlayer(state);
    if (
      !player ||
      player.id !== playerId ||
      !player.inJail ||
      player.jailCards <= 0 ||
      state.phase !== 'waiting_roll'
    ) {
      return;
    }

    player.jailCards -= 1;
    player.inJail = false;
    player.jailTurns = 0;
    this.addLog(state, `${player.name} usó su carta de salida libre de la cárcel.`, 'jail');
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  private sendToJail(state: RoomState, player: PlayerState) {
    player.position = 10;
    player.inJail = true;
    player.jailTurns = 0;
    player.doublesCount = 0;
  }

  private movePlayerBy(entry: RoomInternal, player: PlayerState, steps: number, rolledDouble: boolean) {
    const state = entry.state;
    const oldPos = player.position;
    const newPos = (oldPos + steps + 40) % 40;
    if (steps > 0 && oldPos + steps >= 40) {
      player.cash += 200;
      this.addLog(state, `${player.name} pasó por la Salida y cobró $200.`, 'money');
    }
    player.position = newPos;
    this.resolveLanding(entry, player, rolledDouble);
  }

  private movePlayerTo(
    entry: RoomInternal,
    player: PlayerState,
    targetTile: number,
    passGo: boolean,
    rolledDouble: boolean
  ) {
    const state = entry.state;
    if (passGo && targetTile <= player.position && targetTile !== player.position) {
      player.cash += 200;
      this.addLog(state, `${player.name} pasó por la Salida y cobró $200.`, 'money');
    } else if (passGo && targetTile === 0) {
      player.cash += 200;
      this.addLog(state, `${player.name} avanzó hasta la Salida y cobró $200.`, 'money');
    }
    player.position = targetTile;
    this.resolveLanding(entry, player, rolledDouble);
  }

  private resolveLanding(entry: RoomInternal, player: PlayerState, rolledDouble: boolean) {
    const state = entry.state;
    const tile = BOARD_TILES[player.position];

    const finishAfterAction = () => {
      if (state.pendingDebt || state.phase === 'auction' || state.phase === 'game_over') return;
      if (rolledDouble && !player.inJail) {
        state.phase = 'waiting_roll';
        state.hasRolledThisTurn = false;
      } else {
        state.phase = 'turn_end';
      }
    };

    if (tile.type === 'go' || tile.type === 'jail') {
      finishAfterAction();
      return;
    }

    if (tile.type === 'parking') {
      if (state.settings.freeParkingJackpot && state.freeParkingPool > 0) {
        const prize = state.freeParkingPool;
        player.cash += prize;
        state.freeParkingPool = 0;
        this.addLog(
          state,
          `¡${player.name} cayó en Parking Gratuito y ganó el bote de $${prize}!`,
          'money'
        );
      }
      finishAfterAction();
      return;
    }

    if (tile.type === 'go_to_jail') {
      this.addLog(state, `${player.name} cayó en «Ve a la Cárcel».`, 'jail');
      this.sendToJail(state, player);
      state.phase = 'turn_end';
      return;
    }

    if (tile.type === 'tax') {
      const amount = tile.taxAmount ?? 100;
      this.addLog(state, `${player.name} debe pagar $${amount} de ${tile.name}.`, 'money');
      this.chargePlayer(entry, player, amount, null, tile.name);
      finishAfterAction();
      return;
    }

    if (tile.type === 'chance' || tile.type === 'chest') {
      this.drawCard(entry, player, tile.type, rolledDouble);
      return;
    }

    if (isOwnableTile(tile)) {
      const prop = state.properties[tile.id];
      if (!prop.ownerId) {
        state.pendingBuyTileId = tile.id;
        state.phase = 'awaiting_buy_decision';
        return;
      }
      if (prop.ownerId === player.id) {
        finishAfterAction();
        return;
      }
      if (prop.mortgaged) {
        this.addLog(
          state,
          `${tile.name} está hipotecada; ${player.name} no paga alquiler.`,
          'property'
        );
        finishAfterAction();
        return;
      }
      const owner = state.players.find((p) => p.id === prop.ownerId);
      if (!owner || owner.bankrupt) {
        finishAfterAction();
        return;
      }
      const rent = this.calculateRent(state, tile.id, state.dice[0] + state.dice[1]);
      this.addLog(
        state,
        `${player.name} paga $${rent} de alquiler a ${owner.name} por ${tile.name}.`,
        'money'
      );
      this.chargePlayer(entry, player, rent, owner.id, `Alquiler en ${tile.name}`);
      finishAfterAction();
    }
  }

  private drawCard(
    entry: RoomInternal,
    player: PlayerState,
    deck: 'chance' | 'chest',
    rolledDouble: boolean
  ) {
    const state = entry.state;
    const deckArray = deck === 'chance' ? entry.chanceDeck : entry.chestDeck;
    if (deckArray.length === 0) {
      if (deck === 'chance') entry.chanceDeck = shuffle(CHANCE_CARDS);
      else entry.chestDeck = shuffle(CHEST_CARDS);
    }
    const card = (deck === 'chance' ? entry.chanceDeck : entry.chestDeck).shift()!;
    (deck === 'chance' ? entry.chanceDeck : entry.chestDeck).push(card);

    state.lastCard = {
      id: makeId('card'),
      deck,
      title: card.title,
      description: card.description,
      playerId: player.id,
    };
    this.addLog(
      state,
      `${player.name} sacó ${deck === 'chance' ? 'Suerte' : 'Caja de Comunidad'}: «${card.title}».`,
      'card'
    );

    const finish = () => {
      if (state.pendingDebt || state.phase === 'awaiting_buy_decision' || state.phase === 'auction') {
        return;
      }
      if (rolledDouble && !player.inJail) {
        state.phase = 'waiting_roll';
        state.hasRolledThisTurn = false;
      } else {
        state.phase = 'turn_end';
      }
    };

    const act = card.action;
    if (act.type === 'money') {
      if (act.amount >= 0) {
        player.cash += act.amount;
      } else {
        this.chargePlayer(entry, player, Math.abs(act.amount), null, card.title);
      }
      finish();
    } else if (act.type === 'move') {
      this.movePlayerTo(entry, player, act.targetTile, Boolean(act.passGo), rolledDouble);
    } else if (act.type === 'move_relative') {
      this.movePlayerBy(entry, player, act.delta, rolledDouble);
    } else if (act.type === 'nearest_railroad') {
      const railroads = [5, 15, 25, 35];
      const nextRail = railroads.find((r) => r > player.position) ?? 5;
      this.movePlayerTo(entry, player, nextRail, nextRail < player.position, rolledDouble);
    } else if (act.type === 'go_to_jail') {
      this.sendToJail(state, player);
      state.phase = 'turn_end';
    } else if (act.type === 'jail_card') {
      player.jailCards += 1;
      finish();
    } else if (act.type === 'repairs') {
      let total = 0;
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === player.id) {
          if (prop.houses === 5) total += act.perHotel;
          else total += prop.houses * act.perHouse;
        }
      }
      if (total > 0) {
        this.addLog(state, `${player.name} debe pagar $${total} por reparaciones.`, 'money');
        this.chargePlayer(entry, player, total, null, card.title);
      }
      finish();
    } else if (act.type === 'collect_each') {
      const others = state.players.filter((p) => p.id !== player.id && !p.bankrupt);
      let gained = 0;
      for (const other of others) {
        const paid = Math.min(other.cash, act.amount);
        other.cash -= paid;
        gained += paid;
      }
      player.cash += gained;
      finish();
    } else if (act.type === 'pay_each') {
      const others = state.players.filter((p) => p.id !== player.id && !p.bankrupt);
      const total = others.length * act.amount;
      if (player.cash >= total) {
        player.cash -= total;
        for (const other of others) other.cash += act.amount;
      } else {
        this.chargePlayer(entry, player, total, null, card.title);
      }
      finish();
    }
  }

  public calculateRent(state: RoomState, tileId: number, diceSum: number): number {
    const tile = BOARD_TILES[tileId];
    const prop = state.properties[tileId];
    if (!prop || !prop.ownerId || prop.mortgaged) return 0;

    if (tile.type === 'railroad') {
      const ownedRails = BOARD_TILES.filter(
        (t) => t.type === 'railroad' && state.properties[t.id]?.ownerId === prop.ownerId && !state.properties[t.id]?.mortgaged
      ).length;
      return tile.rent?.[Math.max(0, ownedRails - 1)] ?? 25;
    }

    if (tile.type === 'utility') {
      const ownedUtils = BOARD_TILES.filter(
        (t) => t.type === 'utility' && state.properties[t.id]?.ownerId === prop.ownerId && !state.properties[t.id]?.mortgaged
      ).length;
      return diceSum * (ownedUtils >= 2 ? 10 : 4);
    }

    if (tile.type === 'property' && tile.rent && tile.colorGroup) {
      if (prop.houses > 0) {
        return tile.rent[Math.min(5, prop.houses)];
      }
      const hasMonopoly = this.ownsFullGroup(state, prop.ownerId, tile.colorGroup);
      return hasMonopoly ? tile.rent[0] * 2 : tile.rent[0];
    }
    return 0;
  }

  public ownsFullGroup(state: RoomState, playerId: string, group: ColorGroup): boolean {
    const ids = getGroupTileIds(group);
    return ids.length > 0 && ids.every((id) => state.properties[id]?.ownerId === playerId);
  }

  private chargePlayer(
    entry: RoomInternal,
    player: PlayerState,
    amount: number,
    creditorId: string | null,
    reason: string
  ) {
    const state = entry.state;
    if (player.cash >= amount) {
      player.cash -= amount;
      if (creditorId) {
        const creditor = state.players.find((p) => p.id === creditorId);
        if (creditor) creditor.cash += amount;
      } else if (state.settings.freeParkingJackpot) {
        state.freeParkingPool += amount;
      }
    } else {
      state.pendingDebt = { amount, creditorId, reason };
      state.phase = 'must_pay_debt';
    }
  }

  public payPendingDebt(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const player = this.getCurrentPlayer(state);
    if (!player || player.id !== playerId || state.phase !== 'must_pay_debt' || !state.pendingDebt) {
      return;
    }
    if (player.cash < state.pendingDebt.amount) return;

    const debt = state.pendingDebt;
    player.cash -= debt.amount;
    if (debt.creditorId) {
      const creditor = state.players.find((p) => p.id === debt.creditorId);
      if (creditor) creditor.cash += debt.amount;
    } else if (state.settings.freeParkingJackpot) {
      state.freeParkingPool += debt.amount;
    }
    this.addLog(state, `${player.name} saldó su deuda de $${debt.amount}.`, 'money');
    state.pendingDebt = null;
    const rolledDouble = state.dice[0] === state.dice[1] && !player.inJail && player.doublesCount > 0;
    state.phase = rolledDouble ? 'waiting_roll' : 'turn_end';
    if (rolledDouble) state.hasRolledThisTurn = false;
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  public buyProperty(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.phase !== 'awaiting_buy_decision' || state.pendingBuyTileId === null) return;
    const player = this.getCurrentPlayer(state);
    if (!player || player.id !== playerId) return;

    const tile = BOARD_TILES[state.pendingBuyTileId];
    const prop = state.properties[tile.id];
    const price = tile.price ?? 0;
    if (!prop || prop.ownerId || player.cash < price) return;

    player.cash -= price;
    prop.ownerId = player.id;
    state.pendingBuyTileId = null;
    this.addLog(state, `${player.name} compró ${tile.name} por $${price}.`, 'property');

    const rolledDouble = state.dice[0] === state.dice[1] && !player.inJail && player.doublesCount > 0;
    if (rolledDouble) {
      state.phase = 'waiting_roll';
      state.hasRolledThisTurn = false;
    } else {
      state.phase = 'turn_end';
    }
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  public startAuction(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.phase !== 'awaiting_buy_decision' || state.pendingBuyTileId === null) return;
    const player = this.getCurrentPlayer(state);
    if (!player || player.id !== playerId) return;

    const tileId = state.pendingBuyTileId;
    const tile = BOARD_TILES[tileId];
    state.pendingBuyTileId = null;
    state.phase = 'auction';
    state.auction = {
      tileId,
      highestBid: 10,
      highestBidderId: null,
      passedPlayerIds: [],
      endsAt: Date.now() + 14000,
    };
    this.addLog(state, `¡Comienza la subasta por ${tile.name}! Puja inicial: $10.`, 'auction');
    this.resetAuctionTimer(code);
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  public placeBid(code: string, playerId: string, amount: number) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.phase !== 'auction' || !state.auction) return;
    const player = state.players.find((p) => p.id === playerId && !p.bankrupt);
    if (!player) return;
    if (state.auction.passedPlayerIds.includes(playerId)) return;

    const minBid = state.auction.highestBidderId ? state.auction.highestBid + 10 : state.auction.highestBid;
    const bidAmount = Math.floor(amount);
    if (bidAmount < minBid || bidAmount > player.cash) return;

    state.auction.highestBid = bidAmount;
    state.auction.highestBidderId = player.id;
    state.auction.endsAt = Date.now() + 10000;
    this.addLog(state, `${player.name} puja $${bidAmount} en la subasta.`, 'auction');
    this.resetAuctionTimer(code);
    this.checkAuctionEarlyFinish(code);
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  public passAuction(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.phase !== 'auction' || !state.auction) return;
    if (state.auction.highestBidderId === playerId) return;
    if (!state.auction.passedPlayerIds.includes(playerId)) {
      state.auction.passedPlayerIds.push(playerId);
    }
    this.checkAuctionEarlyFinish(code);
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  private resetAuctionTimer(code: string) {
    const entry = this.rooms.get(code);
    if (!entry || !entry.state.auction) return;
    if (entry.auctionTimer) clearTimeout(entry.auctionTimer);
    const delay = Math.max(1000, entry.state.auction.endsAt - Date.now());
    entry.auctionTimer = setTimeout(() => {
      this.finalizeAuction(code);
    }, delay);
  }

  private checkAuctionEarlyFinish(code: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const auction = state.auction;
    if (!auction) return;
    const activePlayers = state.players.filter((p) => !p.bankrupt);
    const remaining = activePlayers.filter(
      (p) => !auction.passedPlayerIds.includes(p.id)
    );
    if (
      remaining.length === 0 ||
      (remaining.length === 1 && auction.highestBidderId === remaining[0].id)
    ) {
      this.finalizeAuction(code);
    }
  }

  private finalizeAuction(code: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const auction = state.auction;
    if (!auction) return;
    if (entry.auctionTimer) {
      clearTimeout(entry.auctionTimer);
      entry.auctionTimer = null;
    }

    const tile = BOARD_TILES[auction.tileId];
    if (auction.highestBidderId) {
      const winner = state.players.find((p) => p.id === auction.highestBidderId);
      if (winner && winner.cash >= auction.highestBid) {
        winner.cash -= auction.highestBid;
        state.properties[auction.tileId].ownerId = winner.id;
        this.addLog(
          state,
          `¡Adjudicado! ${winner.name} ganó ${tile.name} por $${auction.highestBid}.`,
          'auction'
        );
      }
    } else {
      this.addLog(state, `Nadie pujó por ${tile.name}; permanece en la banca.`, 'auction');
    }

    state.auction = null;
    const current = this.getCurrentPlayer(state);
    const rolledDouble =
      current && state.dice[0] === state.dice[1] && !current.inJail && current.doublesCount > 0;
    if (rolledDouble) {
      state.phase = 'waiting_roll';
      state.hasRolledThisTurn = false;
    } else {
      state.phase = 'turn_end';
    }
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  public buildHouse(code: string, playerId: string, tileId: number) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.status !== 'playing') return;
    const tile = BOARD_TILES[tileId];
    const prop = state.properties[tileId];
    const player = state.players.find((p) => p.id === playerId && !p.bankrupt);
    if (!tile || tile.type !== 'property' || !tile.colorGroup || !tile.houseCost || !prop || !player) {
      return;
    }
    if (prop.ownerId !== playerId || prop.mortgaged || prop.houses >= 5) return;
    if (!this.ownsFullGroup(state, playerId, tile.colorGroup)) return;

    const groupIds = getGroupTileIds(tile.colorGroup);
    if (groupIds.some((id) => state.properties[id].mortgaged)) return;
    const minHouses = Math.min(...groupIds.map((id) => state.properties[id].houses));
    if (prop.houses > minHouses) return; // Even building rule
    if (player.cash < tile.houseCost) return;

    player.cash -= tile.houseCost;
    prop.houses += 1;
    const label = prop.houses === 5 ? 'un Hotel' : `la casa #${prop.houses}`;
    this.addLog(state, `${player.name} construyó ${label} en ${tile.name}.`, 'property');
    this.emit(code);
  }

  public sellHouse(code: string, playerId: string, tileId: number) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.status !== 'playing') return;
    const tile = BOARD_TILES[tileId];
    const prop = state.properties[tileId];
    const player = state.players.find((p) => p.id === playerId && !p.bankrupt);
    if (!tile || tile.type !== 'property' || !tile.colorGroup || !tile.houseCost || !prop || !player) {
      return;
    }
    if (prop.ownerId !== playerId || prop.houses <= 0) return;

    const groupIds = getGroupTileIds(tile.colorGroup);
    const maxHouses = Math.max(...groupIds.map((id) => state.properties[id].houses));
    if (prop.houses < maxHouses) return; // Even selling rule

    const refund = Math.floor(tile.houseCost / 2);
    prop.houses -= 1;
    player.cash += refund;
    this.addLog(state, `${player.name} vendió una mejora en ${tile.name} por $${refund}.`, 'property');
    this.emit(code);
  }

  public mortgageProperty(code: string, playerId: string, tileId: number) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.status !== 'playing') return;
    const tile = BOARD_TILES[tileId];
    const prop = state.properties[tileId];
    const player = state.players.find((p) => p.id === playerId && !p.bankrupt);
    if (!tile || !tile.mortgageValue || !prop || !player || prop.ownerId !== playerId || prop.mortgaged) {
      return;
    }
    if (tile.colorGroup && tile.type === 'property') {
      const groupIds = getGroupTileIds(tile.colorGroup);
      if (groupIds.some((id) => state.properties[id].houses > 0)) return;
    }

    prop.mortgaged = true;
    player.cash += tile.mortgageValue;
    this.addLog(
      state,
      `${player.name} hipotecó ${tile.name} por $${tile.mortgageValue}.`,
      'property'
    );
    this.emit(code);
  }

  public unmortgageProperty(code: string, playerId: string, tileId: number) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.status !== 'playing') return;
    const tile = BOARD_TILES[tileId];
    const prop = state.properties[tileId];
    const player = state.players.find((p) => p.id === playerId && !p.bankrupt);
    if (!tile || !tile.mortgageValue || !prop || !player || prop.ownerId !== playerId || !prop.mortgaged) {
      return;
    }
    const cost = Math.ceil(tile.mortgageValue * 1.1);
    if (player.cash < cost) return;

    player.cash -= cost;
    prop.mortgaged = false;
    this.addLog(state, `${player.name} levantó la hipoteca de ${tile.name} por $${cost}.`, 'property');
    this.emit(code);
  }

  public proposeTrade(
    code: string,
    fromPlayerId: string,
    payload: {
      toPlayerId: string;
      offeredCash: number;
      requestedCash: number;
      offeredTiles: number[];
      requestedTiles: number[];
      offeredJailCards: number;
      requestedJailCards: number;
    }
  ) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.status !== 'playing') return;

    const from = state.players.find((p) => p.id === fromPlayerId && !p.bankrupt);
    const to = state.players.find((p) => p.id === payload.toPlayerId && !p.bankrupt);
    if (!from || !to || from.id === to.id) return;

    const offeredCash = Math.max(0, Math.floor(payload.offeredCash || 0));
    const requestedCash = Math.max(0, Math.floor(payload.requestedCash || 0));
    if (offeredCash > from.cash || requestedCash > to.cash) return;

    const offeredTiles = [...new Set(payload.offeredTiles || [])].filter((id) => {
      const prop = state.properties[id];
      return prop && prop.ownerId === from.id && prop.houses === 0;
    });
    const requestedTiles = [...new Set(payload.requestedTiles || [])].filter((id) => {
      const prop = state.properties[id];
      return prop && prop.ownerId === to.id && prop.houses === 0;
    });

    const offeredJailCards = Math.min(from.jailCards, Math.max(0, payload.offeredJailCards || 0));
    const requestedJailCards = Math.min(to.jailCards, Math.max(0, payload.requestedJailCards || 0));

    if (
      offeredCash === 0 &&
      requestedCash === 0 &&
      offeredTiles.length === 0 &&
      requestedTiles.length === 0 &&
      offeredJailCards === 0 &&
      requestedJailCards === 0
    ) {
      return;
    }

    const trade: TradeOffer = {
      id: makeId('trd'),
      fromPlayerId: from.id,
      toPlayerId: to.id,
      offeredCash,
      requestedCash,
      offeredTiles,
      requestedTiles,
      offeredJailCards,
      requestedJailCards,
      status: 'pending',
    };
    state.trades.unshift(trade);
    if (state.trades.length > 20) state.trades.length = 20;
    this.addLog(state, `${from.name} propuso un intercambio a ${to.name}.`, 'trade');
    this.emit(code);

    if (to.isBot) {
      setTimeout(() => {
        this.evaluateBotTrade(code, trade.id);
      }, 1200);
    }
  }

  private evaluateBotTrade(code: string, tradeId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const trade = state.trades.find((t) => t.id === tradeId && t.status === 'pending');
    if (!trade) return;

    const botId = trade.toPlayerId;
    const tileValueForBot = (id: number, incoming: boolean) => {
      const tile = BOARD_TILES[id];
      const base = tile.price ?? 100;
      if (tile.colorGroup && tile.type === 'property') {
        const groupIds = getGroupTileIds(tile.colorGroup);
        const ownedCount = groupIds.filter(
          (gid) =>
            state.properties[gid]?.ownerId === botId ||
            (incoming && trade.offeredTiles.includes(gid))
        ).length;
        if (incoming && ownedCount === groupIds.length) {
          return base * 1.45; // Completes bot's monopoly!
        }
      }
      return incoming ? base : base * 1.08;
    };

    const offeredValue =
      trade.offeredCash +
      trade.offeredJailCards * 50 +
      trade.offeredTiles.reduce((acc, id) => acc + tileValueForBot(id, true), 0);
    const requestedValue =
      trade.requestedCash +
      trade.requestedJailCards * 50 +
      trade.requestedTiles.reduce((acc, id) => acc + tileValueForBot(id, false), 0);

    const accept = offeredValue >= requestedValue && offeredValue > 0;
    this.respondTrade(code, trade.toPlayerId, trade.id, accept);
  }

  public respondTrade(code: string, playerId: string, tradeId: string, accept: boolean) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const trade = state.trades.find((t) => t.id === tradeId && t.status === 'pending');
    if (!trade || trade.toPlayerId !== playerId) return;

    const from = state.players.find((p) => p.id === trade.fromPlayerId && !p.bankrupt);
    const to = state.players.find((p) => p.id === trade.toPlayerId && !p.bankrupt);
    if (!from || !to) {
      trade.status = 'rejected';
      this.emit(code);
      return;
    }

    if (!accept) {
      trade.status = 'rejected';
      this.addLog(state, `${to.name} rechazó la propuesta de ${from.name}.`, 'trade');
      this.emit(code);
      return;
    }

    // Re-validate ownership and cash
    const valid =
      from.cash >= trade.offeredCash &&
      to.cash >= trade.requestedCash &&
      from.jailCards >= trade.offeredJailCards &&
      to.jailCards >= trade.requestedJailCards &&
      trade.offeredTiles.every(
        (id) => state.properties[id]?.ownerId === from.id && state.properties[id]?.houses === 0
      ) &&
      trade.requestedTiles.every(
        (id) => state.properties[id]?.ownerId === to.id && state.properties[id]?.houses === 0
      );

    if (!valid) {
      trade.status = 'rejected';
      this.emit(code);
      return;
    }

    from.cash = from.cash - trade.offeredCash + trade.requestedCash;
    to.cash = to.cash - trade.requestedCash + trade.offeredCash;
    from.jailCards = from.jailCards - trade.offeredJailCards + trade.requestedJailCards;
    to.jailCards = to.jailCards - trade.requestedJailCards + trade.offeredJailCards;

    for (const id of trade.offeredTiles) state.properties[id].ownerId = to.id;
    for (const id of trade.requestedTiles) state.properties[id].ownerId = from.id;

    trade.status = 'accepted';
    this.addLog(state, `¡Trato cerrado entre ${from.name} y ${to.name}!`, 'trade');
    this.emit(code);
  }

  public cancelTrade(code: string, playerId: string, tradeId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const idx = state.trades.findIndex(
      (t) => t.id === tradeId && t.fromPlayerId === playerId && t.status === 'pending'
    );
    if (idx === -1) return;
    state.trades.splice(idx, 1);
    this.emit(code);
  }

  public declareBankruptcy(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const player = this.getCurrentPlayer(state);
    if (!player || player.id !== playerId || player.bankrupt) return;

    const creditorId = state.pendingDebt?.creditorId ?? null;
    const creditor = creditorId ? state.players.find((p) => p.id === creditorId) : null;

    if (creditor && !creditor.bankrupt) {
      creditor.cash += Math.max(0, player.cash);
      creditor.jailCards += player.jailCards;
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === player.id) {
          prop.ownerId = creditor.id;
          prop.houses = 0;
        }
      }
      this.addLog(
        state,
        `${player.name} se declaró en bancarrota. Sus bienes pasan a ${creditor.name}.`,
        'system'
      );
    } else {
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === player.id) {
          prop.ownerId = null;
          prop.houses = 0;
          prop.mortgaged = false;
        }
      }
      this.addLog(
        state,
        `${player.name} se declaró en bancarrota. Sus propiedades vuelven a la banca.`,
        'system'
      );
    }

    player.cash = 0;
    player.jailCards = 0;
    player.bankrupt = true;
    state.pendingDebt = null;
    state.pendingBuyTileId = null;

    const survivors = state.players.filter((p) => !p.bankrupt);
    if (survivors.length <= 1) {
      state.status = 'finished';
      state.phase = 'game_over';
      state.winnerId = survivors[0]?.id ?? null;
      this.clearTimers(entry);
      if (survivors[0]) {
        this.addLog(
          state,
          `¡${survivors[0].name} ha conquistado Metrópoli Imperial!`,
          'system'
        );
      }
      this.emit(code);
      return;
    }

    this.advanceTurn(entry);
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  public endTurn(code: string, playerId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.status !== 'playing' || state.phase !== 'turn_end') return;
    const player = this.getCurrentPlayer(state);
    if (!player || player.id !== playerId) return;

    this.advanceTurn(entry);
    this.emit(code);
    this.scheduleBotIfNeeded(code);
  }

  private advanceTurn(entry: RoomInternal) {
    const state = entry.state;
    const total = state.players.length;
    let next = (state.currentTurnIndex + 1) % total;
    for (let i = 0; i < total; i++) {
      if (!state.players[next].bankrupt) break;
      next = (next + 1) % total;
    }
    state.currentTurnIndex = next;
    state.turnNumber += 1;
    state.phase = 'waiting_roll';
    state.hasRolledThisTurn = false;
    state.pendingBuyTileId = null;
    state.pendingDebt = null;
    state.players[next].doublesCount = 0;
  }

  public sendChat(code: string, playerId: string, text: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const player = state.players.find((p) => p.id === playerId);
    const cleaned = text.trim().slice(0, 220);
    if (!player || !cleaned) return;

    state.chat.push({
      id: makeId('msg'),
      playerId: player.id,
      playerName: player.name,
      playerColor: player.color,
      text: cleaned,
      timestamp: Date.now(),
    });
    if (state.chat.length > 80) state.chat.shift();
    this.emit(code);
  }

  private scheduleBotIfNeeded(code: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    if (state.status !== 'playing') return;

    if (entry.botTimer) {
      clearTimeout(entry.botTimer);
      entry.botTimer = null;
    }

    // Handle bots during an auction regardless of whose turn it is
    if (state.phase === 'auction' && state.auction) {
      const activeBot = state.players.find(
        (p) =>
          p.isBot &&
          !p.bankrupt &&
          !state.auction!.passedPlayerIds.includes(p.id) &&
          state.auction!.highestBidderId !== p.id
      );
      if (activeBot) {
        entry.botTimer = setTimeout(() => {
          this.runBotAuctionStep(code, activeBot.id);
        }, 1100);
      }
      return;
    }

    const current = this.getCurrentPlayer(state);
    if (!current || !current.isBot || current.bankrupt) return;

    const stepDelay =
      state.hasRolledThisTurn && state.phase !== 'waiting_roll'
        ? Math.min(2800, (state.dice[0] + state.dice[1]) * 185 + 550)
        : 1050;

    entry.botTimer = setTimeout(() => {
      this.runBotTurnStep(code, current.id);
    }, stepDelay);
  }

  private runBotAuctionStep(code: string, botId: string) {
    const entry = this.rooms.get(code);
    if (!entry) return;
    const state = entry.state;
    const auction = state.auction;
    if (state.phase !== 'auction' || !auction) return;
    const bot = state.players.find((p) => p.id === botId && !p.bankrupt);
    if (!bot) return;

    const tile = BOARD_TILES[auction.tileId];
    const maxWilling = Math.min(bot.cash - 120, Math.floor((tile.price ?? 120) * 0.9));
    const nextBid = auction.highestBidderId
      ? auction.highestBid + 10
      : auction.highestBid;

    if (nextBid <= maxWilling && nextBid <= bot.cash) {
      this.placeBid(code, bot.id, nextBid);
    } else {
      this.passAuction(code, bot.id);
    }
  }

  private runBotTurnStep(code: string, botId: string) {
    const entry = this.rooms.get(code);
    if (!entry || entry.state.status !== 'playing') return;
    const state = entry.state;
    const bot = this.getCurrentPlayer(state);
    if (!bot || bot.id !== botId || bot.bankrupt) return;

    if (state.phase === 'waiting_roll') {
      if (bot.inJail) {
        if (bot.jailCards > 0) {
          this.useJailCard(code, bot.id);
          return;
        }
        if (bot.cash >= 250) {
          this.payJailFine(code, bot.id);
          return;
        }
      }
      this.rollDice(code, bot.id);
      return;
    }

    if (state.phase === 'awaiting_buy_decision' && state.pendingBuyTileId !== null) {
      const tile = BOARD_TILES[state.pendingBuyTileId];
      const price = tile.price ?? 0;
      if (bot.cash >= price + 120 || (bot.cash >= price && price <= 200)) {
        this.buyProperty(code, bot.id);
      } else {
        this.startAuction(code, bot.id);
      }
      return;
    }

    if (state.phase === 'must_pay_debt' && state.pendingDebt) {
      // Try selling houses or mortgaging until solvent
      if (bot.cash < state.pendingDebt.amount) {
        const houseTile = BOARD_TILES.find(
          (t) =>
            state.properties[t.id]?.ownerId === bot.id && state.properties[t.id]?.houses > 0
        );
        if (houseTile) {
          this.sellHouse(code, bot.id, houseTile.id);
          this.scheduleBotIfNeeded(code);
          return;
        }
        const mortgageTile = BOARD_TILES.find(
          (t) =>
            isOwnableTile(t) &&
            state.properties[t.id]?.ownerId === bot.id &&
            !state.properties[t.id]?.mortgaged &&
            state.properties[t.id]?.houses === 0
        );
        if (mortgageTile) {
          this.mortgageProperty(code, bot.id, mortgageTile.id);
          this.scheduleBotIfNeeded(code);
          return;
        }
        this.declareBankruptcy(code, bot.id);
        return;
      }
      this.payPendingDebt(code, bot.id);
      return;
    }

    if (state.phase === 'turn_end') {
      // Optionally unmortgage or build houses if flush with cash
      if (bot.cash >= 420) {
        const groups = Object.keys(COLOR_GROUP_META) as ColorGroup[];
        for (const group of groups) {
          if (group === 'railroad' || group === 'utility') continue;
          if (!this.ownsFullGroup(state, bot.id, group)) continue;
          const groupIds = getGroupTileIds(group);
          if (groupIds.some((id) => state.properties[id].mortgaged)) continue;
          const minH = Math.min(...groupIds.map((id) => state.properties[id].houses));
          if (minH < 5) {
            const targetId = groupIds.find((id) => state.properties[id].houses === minH)!;
            const cost = BOARD_TILES[targetId].houseCost ?? 100;
            if (bot.cash >= cost + 250) {
              this.buildHouse(code, bot.id, targetId);
              break;
            }
          }
        }
      }
      this.endTurn(code, bot.id);
    }
  }
}
