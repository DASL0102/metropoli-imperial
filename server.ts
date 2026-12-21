import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { MonopolyGameManager } from './server/gameEngine.ts';
import type { RoomSettings, TokenId } from './src/shared/gameTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: '*' },
    transports: ['websocket', 'polling'],
  });

  app.use(express.json());

  const manager = new MonopolyGameManager((roomState) => {
    io.to(roomState.code).emit('room:state', roomState);
    io.emit('lobby:rooms', manager.listPublicRooms());
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: manager.listPublicRooms() });
  });

  io.on('connection', (socket) => {
    let currentRoomCode: string | null = null;
    let currentPlayerId: string | null = null;

    socket.emit('lobby:rooms', manager.listPublicRooms());

    socket.on('lobby:list', () => {
      socket.emit('lobby:rooms', manager.listPublicRooms());
    });

    socket.on(
      'room:create',
      (
        payload: {
          playerId: string;
          playerName: string;
          token: TokenId;
          settings?: Partial<RoomSettings>;
        },
        ack?: (res: { ok: boolean; code?: string; error?: string }) => void
      ) => {
        if (!payload?.playerId) {
          ack?.({ ok: false, error: 'Identificador de sesión inválido.' });
          return;
        }
        if (currentRoomCode) {
          socket.leave(currentRoomCode);
        }
        const room = manager.createRoom(
          payload.playerId,
          payload.playerName,
          payload.token || 'hat',
          payload.settings
        );
        currentRoomCode = room.code;
        currentPlayerId = payload.playerId;
        socket.join(room.code);
        socket.emit('room:state', room);
        ack?.({ ok: true, code: room.code });
      }
    );

    socket.on(
      'room:join',
      (
        payload: {
          code: string;
          playerId: string;
          playerName: string;
          token?: TokenId;
        },
        ack?: (res: { ok: boolean; code?: string; error?: string }) => void
      ) => {
        if (!payload?.code || !payload?.playerId) {
          ack?.({ ok: false, error: 'Ingresa un código de sala válido.' });
          return;
        }
        const result = manager.joinRoom(
          payload.code,
          payload.playerId,
          payload.playerName,
          payload.token
        );
        if (result.error || !result.room) {
          ack?.({ ok: false, error: result.error || 'No se pudo unir.' });
          return;
        }
        if (currentRoomCode && currentRoomCode !== result.room.code) {
          socket.leave(currentRoomCode);
        }
        currentRoomCode = result.room.code;
        currentPlayerId = payload.playerId;
        socket.join(result.room.code);
        socket.emit('room:state', result.room);
        ack?.({ ok: true, code: result.room.code });
      }
    );

    socket.on('room:leave', () => {
      if (currentRoomCode && currentPlayerId) {
        socket.leave(currentRoomCode);
        manager.leaveRoom(currentRoomCode, currentPlayerId);
        currentRoomCode = null;
      }
    });

    socket.on('room:update_settings', (settings: Partial<RoomSettings>) => {
      if (currentRoomCode && currentPlayerId) {
        manager.updateSettings(currentRoomCode, currentPlayerId, settings);
      }
    });

    socket.on('room:change_token', (token: TokenId) => {
      if (currentRoomCode && currentPlayerId) {
        manager.changeToken(currentRoomCode, currentPlayerId, token);
      }
    });

    socket.on('room:add_bot', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.addBot(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('room:remove_bot', (botId: string) => {
      if (currentRoomCode && currentPlayerId) {
        manager.removeBot(currentRoomCode, currentPlayerId, botId);
      }
    });

    socket.on('room:start', (ack?: (res: { ok: boolean; error?: string }) => void) => {
      if (!currentRoomCode || !currentPlayerId) return;
      const res = manager.startGame(currentRoomCode, currentPlayerId);
      ack?.({ ok: !res.error, error: res.error });
    });

    socket.on('room:restart', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.restartGame(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:roll', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.rollDice(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:pay_jail', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.payJailFine(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:use_jail_card', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.useJailCard(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:buy', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.buyProperty(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:start_auction', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.startAuction(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:bid', (amount: number) => {
      if (currentRoomCode && currentPlayerId) {
        manager.placeBid(currentRoomCode, currentPlayerId, amount);
      }
    });

    socket.on('game:pass_auction', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.passAuction(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:end_turn', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.endTurn(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:build_house', (tileId: number) => {
      if (currentRoomCode && currentPlayerId) {
        manager.buildHouse(currentRoomCode, currentPlayerId, tileId);
      }
    });

    socket.on('game:sell_house', (tileId: number) => {
      if (currentRoomCode && currentPlayerId) {
        manager.sellHouse(currentRoomCode, currentPlayerId, tileId);
      }
    });

    socket.on('game:mortgage', (tileId: number) => {
      if (currentRoomCode && currentPlayerId) {
        manager.mortgageProperty(currentRoomCode, currentPlayerId, tileId);
      }
    });

    socket.on('game:unmortgage', (tileId: number) => {
      if (currentRoomCode && currentPlayerId) {
        manager.unmortgageProperty(currentRoomCode, currentPlayerId, tileId);
      }
    });

    socket.on('game:pay_debt', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.payPendingDebt(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:declare_bankruptcy', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.declareBankruptcy(currentRoomCode, currentPlayerId);
      }
    });

    socket.on('game:propose_trade', (payload) => {
      if (currentRoomCode && currentPlayerId) {
        manager.proposeTrade(currentRoomCode, currentPlayerId, payload);
      }
    });

    socket.on('game:respond_trade', (payload: { tradeId: string; accept: boolean }) => {
      if (currentRoomCode && currentPlayerId) {
        manager.respondTrade(currentRoomCode, currentPlayerId, payload.tradeId, payload.accept);
      }
    });

    socket.on('game:cancel_trade', (tradeId: string) => {
      if (currentRoomCode && currentPlayerId) {
        manager.cancelTrade(currentRoomCode, currentPlayerId, tradeId);
      }
    });

    socket.on('chat:send', (text: string) => {
      if (currentRoomCode && currentPlayerId) {
        manager.sendChat(currentRoomCode, currentPlayerId, text);
      }
    });

    socket.on('disconnect', () => {
      if (currentRoomCode && currentPlayerId) {
        manager.setPlayerConnection(currentRoomCode, currentPlayerId, false);
      }
    });
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Metrópoli Imperial server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
