export type TokenId = 'hat' | 'car' | 'ship' | 'dog' | 'thimble' | 'crown';

export type ColorGroup =
  | 'brown'
  | 'lightblue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkblue'
  | 'railroad'
  | 'utility';

export type TileType =
  | 'go'
  | 'property'
  | 'railroad'
  | 'utility'
  | 'tax'
  | 'chance'
  | 'chest'
  | 'jail'
  | 'parking'
  | 'go_to_jail';

export interface TileConfig {
  id: number;
  name: string;
  shortName: string;
  country?: string;
  type: TileType;
  colorGroup?: ColorGroup;
  price?: number;
  rent?: number[]; // [base, 1h, 2h, 3h, 4h, hotel]
  houseCost?: number;
  mortgageValue?: number;
  taxAmount?: number;
}

export interface PropertyState {
  ownerId: string | null;
  houses: number; // 0..4 houses, 5 = hotel
  mortgaged: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  token: TokenId;
  color: string;
  isBot: boolean;
  connected: boolean;
  position: number;
  cash: number;
  inJail: boolean;
  jailTurns: number;
  jailCards: number;
  bankrupt: boolean;
  doublesCount: number;
}

export interface AuctionState {
  tileId: number;
  highestBid: number;
  highestBidderId: string | null;
  passedPlayerIds: string[];
  endsAt: number;
}

export interface TradeOffer {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  offeredCash: number;
  requestedCash: number;
  offeredTiles: number[];
  requestedTiles: number[];
  offeredJailCards: number;
  requestedJailCards: number;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface DrawnCardState {
  id: string;
  deck: 'chance' | 'chest';
  title: string;
  description: string;
  playerId: string;
}

export interface DebtState {
  amount: number;
  creditorId: string | null; // null = Bank
  reason: string;
}

export interface GameLogEntry {
  id: string;
  timestamp: number;
  message: string;
  type: 'move' | 'money' | 'property' | 'card' | 'jail' | 'trade' | 'auction' | 'system';
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  playerColor: string;
  text: string;
  timestamp: number;
}

export interface RoomSettings {
  startingCash: number;
  freeParkingJackpot: boolean;
  isPublic: boolean;
}

export type TurnPhase =
  | 'waiting_roll'
  | 'awaiting_buy_decision'
  | 'auction'
  | 'must_pay_debt'
  | 'turn_end'
  | 'game_over';

export type RoomStatus = 'lobby' | 'playing' | 'finished';

export interface RoomState {
  code: string;
  status: RoomStatus;
  hostId: string;
  settings: RoomSettings;
  players: PlayerState[];
  currentTurnIndex: number;
  turnNumber: number;
  phase: TurnPhase;
  dice: [number, number];
  diceRollSeq: number;
  hasRolledThisTurn: boolean;
  properties: Record<number, PropertyState>;
  freeParkingPool: number;
  pendingBuyTileId: number | null;
  pendingDebt: DebtState | null;
  auction: AuctionState | null;
  trades: TradeOffer[];
  lastCard: DrawnCardState | null;
  logs: GameLogEntry[];
  chat: ChatMessage[];
  winnerId: string | null;
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  status: RoomStatus;
  startingCash: number;
}
