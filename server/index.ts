import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { RaceManager } from './race-manager';
import { SERVER_PORT, COUNTDOWN_SECONDS } from '../src/lib/constants';
import { BetPlacement } from '../src/lib/types';

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3002'],
    methods: ['GET', 'POST'],
  },
});

app.use(express.json());

// CORS for REST endpoints
app.use((_req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

const raceManager = new RaceManager();

// Track which rooms each socket is in, and their wallet
const socketRooms: Map<string, { roomId: string; wallet: string }[]> = new Map();

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);
  socketRooms.set(socket.id, []);

  // --- Create a new race room ---
  socket.on('create_race', (callback) => {
    const roomId = raceManager.createRace();
    console.log(`[Socket] Room created: ${roomId} by ${socket.id}`);

    if (typeof callback === 'function') {
      callback({ roomId });
    }
  });

  // --- Join an existing race room ---
  socket.on('join_race', ({ roomId, wallet }: { roomId: string; wallet: string }, callback) => {
    const state = raceManager.joinRace(roomId, wallet);

    if (!state) {
      if (typeof callback === 'function') {
        callback({ error: 'Room not found' });
      }
      return;
    }

    // Join the Socket.io room
    socket.join(roomId);

    // Track this socket's room membership
    const rooms = socketRooms.get(socket.id) || [];
    rooms.push({ roomId, wallet });
    socketRooms.set(socket.id, rooms);

    // Notify everyone in the room
    io.to(roomId).emit('room_update', state);

    if (typeof callback === 'function') {
      callback({ state });
    }
  });

  // --- Place a bet ---
  socket.on(
    'place_bet',
    (
      { roomId, lobsterIndex, amount, wallet }: BetPlacement & { roomId: string },
      callback
    ) => {
      const race = raceManager.getRace(roomId);

      if (!race) {
        if (typeof callback === 'function') {
          callback({ error: 'Room not found' });
        }
        return;
      }

      if (race.status !== 'BETTING_OPEN') {
        if (typeof callback === 'function') {
          callback({ error: 'Betting is closed for this race' });
        }
        return;
      }

      const success = raceManager.placeBet(roomId, {
        wallet,
        lobsterIndex,
        amount,
      });

      if (!success) {
        if (typeof callback === 'function') {
          callback({ error: 'Failed to place bet' });
        }
        return;
      }

      const updatedState = raceManager.getRace(roomId)!;
      io.to(roomId).emit('room_update', updatedState);

      if (typeof callback === 'function') {
        callback({ success: true });
      }
    }
  );

  // --- Start the race ---
  socket.on('start_race', ({ roomId }: { roomId: string }, callback) => {
    const started = raceManager.startRace(roomId);

    if (!started) {
      if (typeof callback === 'function') {
        callback({ error: 'Cannot start race' });
      }
      return;
    }

    const state = raceManager.getRace(roomId)!;
    io.to(roomId).emit('room_update', state);

    // Run the countdown
    let countdownRemaining = COUNTDOWN_SECONDS;

    const countdownInterval = setInterval(() => {
      countdownRemaining--;

      const currentState = raceManager.getRace(roomId);
      if (!currentState) {
        clearInterval(countdownInterval);
        return;
      }

      currentState.countdown = countdownRemaining;
      io.to(roomId).emit('countdown', { countdown: countdownRemaining });

      if (countdownRemaining <= 0) {
        clearInterval(countdownInterval);

        // Start the actual race tick
        raceManager.startRaceTick(
          roomId,
          // onTick: broadcast positions to all clients in the room
          (tickState) => {
            io.to(roomId).emit('race_tick', {
              positions: tickState.positions,
              status: tickState.status,
            });
          },
          // onFinish: broadcast final state and handle payouts
          (finishState) => {
            io.to(roomId).emit('race_finished', {
              winner: finishState.winner,
              positions: finishState.positions,
              totalPool: finishState.totalPool,
            });

            // Process payouts
            processPayouts(roomId, finishState);
          }
        );

        const racingState = raceManager.getRace(roomId)!;
        io.to(roomId).emit('room_update', racingState);
      }
    }, 1000);

    if (typeof callback === 'function') {
      callback({ success: true });
    }
  });

  // --- Get active rooms ---
  socket.on('get_rooms', (callback) => {
    const rooms = raceManager.getActiveRooms();
    if (typeof callback === 'function') {
      callback({ rooms });
    }
  });

  // --- Disconnect: clean up ---
  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);

    const rooms = socketRooms.get(socket.id) || [];
    for (const { roomId, wallet } of rooms) {
      raceManager.removePlayer(roomId, wallet);

      const state = raceManager.getRace(roomId);
      if (state) {
        io.to(roomId).emit('room_update', state);
      }
    }

    socketRooms.delete(socket.id);
  });
});

/**
 * Process payouts for a finished race.
 * Winners split the pool (minus house fee) proportionally to their bets.
 */
function processPayouts(roomId: string, state: import('../src/lib/types').RaceState) {
  if (state.winner === null) return;

  const HOUSE_FEE = 0.03; // 3%
  const winningBets = state.bets.filter(
    (bet) => bet.lobsterIndex === state.winner
  );

  if (winningBets.length === 0) {
    console.log(`[Payout] No winning bets in room ${roomId}`);
    return;
  }

  const totalWinningBets = winningBets.reduce((sum, bet) => sum + bet.amount, 0);
  const payoutPool = state.totalPool * (1 - HOUSE_FEE);

  for (const bet of winningBets) {
    const proportion = bet.amount / totalWinningBets;
    const payoutAmount = payoutPool * proportion;

    console.log(
      `[Payout] ${bet.wallet} wins ${payoutAmount.toFixed(4)} SOL`
    );

    io.to(roomId).emit('payout', {
      wallet: bet.wallet,
      amount: payoutAmount,
    });
  }
}

httpServer.listen(SERVER_PORT, () => {
  console.log(`[Server] Lobster Race server running on port ${SERVER_PORT}`);
});
