import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import next from 'next';
import { RaceManager } from './race-manager';
import { COUNTDOWN_SECONDS } from '../src/lib/constants';
import { BetPlacement } from '../src/lib/types';

const port = parseInt(process.env.PORT || '3000', 10);
const dev = process.env.NODE_ENV !== 'production';
const nextApp = next({ dev });
const handle = nextApp.getRequestHandler();

nextApp.prepare().then(() => {
  const app = express();
  const httpServer = createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  app.use(express.json());

  const raceManager = new RaceManager();
  const socketRooms: Map<string, { roomId: string; wallet: string }[]> = new Map();

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Server wallet endpoint (placeholder when no wallet configured)
  app.get('/api/server-wallet', (_req, res) => {
    res.status(503).json({ error: 'Server wallet not configured' });
  });

  // Socket.io handlers
  io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);
    socketRooms.set(socket.id, []);

    socket.on('create_race', (callback) => {
      const roomId = raceManager.createRace();
      console.log(`[Socket] Room created: ${roomId}`);
      if (typeof callback === 'function') callback({ roomId });
    });

    socket.on('join_race', ({ roomId, wallet }: { roomId: string; wallet: string }, callback) => {
      const state = raceManager.joinRace(roomId, wallet);
      if (!state) {
        if (typeof callback === 'function') callback({ error: 'Room not found' });
        return;
      }
      socket.join(roomId);
      const rooms = socketRooms.get(socket.id) || [];
      rooms.push({ roomId, wallet });
      socketRooms.set(socket.id, rooms);
      io.to(roomId).emit('room_update', state);
      if (typeof callback === 'function') callback({ state });
    });

    socket.on('place_bet', (
      { roomId, lobsterIndex, amount, wallet }: BetPlacement & { roomId: string },
      callback
    ) => {
      const race = raceManager.getRace(roomId);
      if (!race) {
        if (typeof callback === 'function') callback({ error: 'Room not found' });
        return;
      }
      if (race.status !== 'BETTING_OPEN') {
        if (typeof callback === 'function') callback({ error: 'Betting is closed' });
        return;
      }
      const success = raceManager.placeBet(roomId, { wallet, lobsterIndex, amount });
      if (!success) {
        if (typeof callback === 'function') callback({ error: 'Failed to place bet' });
        return;
      }
      const updatedState = raceManager.getRace(roomId)!;
      io.to(roomId).emit('room_update', updatedState);
      if (typeof callback === 'function') callback({ success: true });
    });

    socket.on('start_race', ({ roomId }: { roomId: string }, callback) => {
      const started = raceManager.startRace(roomId);
      if (!started) {
        if (typeof callback === 'function') callback({ error: 'Cannot start race' });
        return;
      }
      const state = raceManager.getRace(roomId)!;
      io.to(roomId).emit('room_update', state);

      let countdownRemaining = COUNTDOWN_SECONDS;
      const countdownInterval = setInterval(() => {
        countdownRemaining--;
        const currentState = raceManager.getRace(roomId);
        if (!currentState) { clearInterval(countdownInterval); return; }
        currentState.countdown = countdownRemaining;
        io.to(roomId).emit('countdown', { countdown: countdownRemaining });

        if (countdownRemaining <= 0) {
          clearInterval(countdownInterval);
          raceManager.startRaceTick(
            roomId,
            (tickState) => {
              io.to(roomId).emit('race_tick', {
                positions: tickState.positions,
                status: tickState.status,
              });
            },
            (finishState) => {
              io.to(roomId).emit('race_finished', {
                winner: finishState.winner,
                positions: finishState.positions,
                totalPool: finishState.totalPool,
              });
              processPayouts(roomId, finishState);
            }
          );
          const racingState = raceManager.getRace(roomId)!;
          io.to(roomId).emit('room_update', racingState);
        }
      }, 1000);

      if (typeof callback === 'function') callback({ success: true });
    });

    socket.on('get_rooms', (callback) => {
      const rooms = raceManager.getActiveRooms();
      if (typeof callback === 'function') callback({ rooms });
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
      const rooms = socketRooms.get(socket.id) || [];
      for (const { roomId, wallet } of rooms) {
        raceManager.removePlayer(roomId, wallet);
        const state = raceManager.getRace(roomId);
        if (state) io.to(roomId).emit('room_update', state);
      }
      socketRooms.delete(socket.id);
    });
  });

  function processPayouts(roomId: string, state: import('../src/lib/types').RaceState) {
    if (state.winner === null) return;
    const HOUSE_FEE = 0.03;
    const winningBets = state.bets.filter((bet) => bet.lobsterIndex === state.winner);
    if (winningBets.length === 0) {
      console.log(`[Payout] No winning bets in room ${roomId}`);
      return;
    }
    const totalWinningBets = winningBets.reduce((sum, bet) => sum + bet.amount, 0);
    const payoutPool = state.totalPool * (1 - HOUSE_FEE);
    for (const bet of winningBets) {
      const proportion = bet.amount / totalWinningBets;
      const payoutAmount = payoutPool * proportion;
      console.log(`[Payout] ${bet.wallet} wins ${payoutAmount.toFixed(4)} SOL`);
      io.to(roomId).emit('payout', { wallet: bet.wallet, amount: payoutAmount });
    }
  }

  // Let Next.js handle all other routes
  app.all('/{*path}', (req, res) => {
    return handle(req, res);
  });

  httpServer.listen(port, () => {
    console.log(`[Server] Lobster Race running on port ${port}`);
  });
});
