export interface LobsterInfo {
  index: number;
  name: string;
  color: string;
  hexColor: string;
}

export type RaceStatus = 'WAITING' | 'BETTING_OPEN' | 'COUNTDOWN' | 'RACING' | 'FINISHED';

export interface Bet {
  wallet: string;
  lobsterIndex: number;
  amount: number;
}

export interface RaceState {
  id: string;
  status: RaceStatus;
  positions: number[]; // 0-100 for each of 6 lobsters
  bets: Bet[];
  players: string[]; // wallet addresses
  winner: number | null; // lobster index
  countdown: number | null; // seconds remaining
  totalPool: number;
}

export interface BetPlacement {
  lobsterIndex: number;
  amount: number;
  wallet: string;
}

export interface RoomInfo {
  id: string;
  status: RaceStatus;
  playerCount: number;
  totalPool: number;
}

export interface PayoutInfo {
  wallet: string;
  amount: number;
}
