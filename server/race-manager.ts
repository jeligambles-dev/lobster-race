import { RaceState, RaceStatus, Bet, RoomInfo } from '../src/lib/types';
import { COUNTDOWN_SECONDS, TICK_RATE } from '../src/lib/constants';
import { nanoid } from 'nanoid';

const NUM_LOBSTERS = 6;
const FINISH_LINE = 100;
const TICK_INTERVAL = Math.round(1000 / TICK_RATE); // ~33ms for 30fps

interface LobsterRaceData {
  baseSpeed: number; // random 0.3-0.7 per lobster
}

export class RaceManager {
  private rooms: Map<string, RaceState> = new Map();
  private raceIntervals: Map<string, NodeJS.Timeout> = new Map();
  private lobsterData: Map<string, LobsterRaceData[]> = new Map();

  createRace(): string {
    const id = nanoid(8);

    const state: RaceState = {
      id,
      status: 'BETTING_OPEN',
      positions: new Array(NUM_LOBSTERS).fill(0),
      bets: [],
      players: [],
      winner: null,
      countdown: null,
      totalPool: 0,
    };

    this.rooms.set(id, state);
    console.log(`[Race] Room created: ${id}`);
    return id;
  }

  joinRace(roomId: string, wallet: string): RaceState | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    if (!room.players.includes(wallet)) {
      room.players.push(wallet);
      console.log(`[Race] Player ${wallet} joined room ${roomId}`);
    }

    return room;
  }

  placeBet(roomId: string, bet: Bet): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    if (room.status !== 'BETTING_OPEN') {
      console.warn(`[Race] Cannot bet — room ${roomId} status is ${room.status}`);
      return false;
    }

    if (bet.lobsterIndex < 0 || bet.lobsterIndex >= NUM_LOBSTERS) {
      console.warn(`[Race] Invalid lobster index: ${bet.lobsterIndex}`);
      return false;
    }

    room.bets.push(bet);
    room.totalPool += bet.amount;
    console.log(
      `[Race] Bet placed in room ${roomId}: ${bet.wallet} bet ${bet.amount} SOL on lobster ${bet.lobsterIndex}`
    );
    return true;
  }

  startRace(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    if (room.status !== 'BETTING_OPEN') {
      console.warn(`[Race] Cannot start — room ${roomId} status is ${room.status}`);
      return false;
    }

    room.status = 'COUNTDOWN';
    room.countdown = COUNTDOWN_SECONDS;
    console.log(`[Race] Countdown started for room ${roomId}`);
    return true;
  }

  getRace(roomId: string): RaceState | null {
    return this.rooms.get(roomId) || null;
  }

  getActiveRooms(): RoomInfo[] {
    const rooms: RoomInfo[] = [];

    this.rooms.forEach((state, id) => {
      if (state.status !== 'FINISHED') {
        rooms.push({
          id,
          status: state.status,
          playerCount: state.players.length,
          totalPool: state.totalPool,
        });
      }
    });

    return rooms;
  }

  removePlayer(roomId: string, wallet: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.players = room.players.filter((p) => p !== wallet);
    console.log(`[Race] Player ${wallet} removed from room ${roomId}`);

    // Clean up empty rooms that haven't started
    if (room.players.length === 0 && room.status === 'BETTING_OPEN') {
      this.rooms.delete(roomId);
      console.log(`[Race] Empty room ${roomId} cleaned up`);
    }
  }

  startRaceTick(
    roomId: string,
    onTick: (state: RaceState) => void,
    onFinish: (state: RaceState) => void
  ): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    // Generate base speeds for each lobster
    const lobsterSpeeds: LobsterRaceData[] = [];
    for (let i = 0; i < NUM_LOBSTERS; i++) {
      lobsterSpeeds.push({
        baseSpeed: 0.3 + Math.random() * 0.4, // random 0.3-0.7
      });
    }
    this.lobsterData.set(roomId, lobsterSpeeds);

    // Transition to RACING
    room.status = 'RACING';
    room.countdown = null;

    const interval = setInterval(() => {
      const speeds = this.lobsterData.get(roomId);
      if (!speeds) {
        clearInterval(interval);
        return;
      }

      // Update positions
      for (let i = 0; i < NUM_LOBSTERS; i++) {
        const variance = -0.1 + Math.random() * 0.4; // random -0.1 to +0.3
        const speed = speeds[i].baseSpeed + variance;
        room.positions[i] += Math.max(0, speed); // don't go backwards
      }

      // Check for winner
      let winnerIndex: number | null = null;
      let maxPos = 0;

      for (let i = 0; i < NUM_LOBSTERS; i++) {
        if (room.positions[i] >= FINISH_LINE) {
          if (room.positions[i] > maxPos) {
            maxPos = room.positions[i];
            winnerIndex = i;
          }
        }
      }

      if (winnerIndex !== null) {
        // Race finished
        room.status = 'FINISHED';
        room.winner = winnerIndex;

        // Cap all positions at finish line for display
        for (let i = 0; i < NUM_LOBSTERS; i++) {
          if (room.positions[i] > FINISH_LINE) {
            room.positions[i] = FINISH_LINE;
          }
        }

        clearInterval(interval);
        this.raceIntervals.delete(roomId);
        this.lobsterData.delete(roomId);

        console.log(
          `[Race] Room ${roomId} finished! Winner: lobster ${winnerIndex}`
        );
        onFinish(room);
        return;
      }

      onTick(room);
    }, TICK_INTERVAL);

    this.raceIntervals.set(roomId, interval);
  }
}
