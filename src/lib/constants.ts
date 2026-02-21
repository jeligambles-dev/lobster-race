import { LobsterInfo } from './types';

export const LOBSTERS: LobsterInfo[] = [
  { index: 0, name: 'Claw Daddy', color: 'red', hexColor: '#ef4444' },
  { index: 1, name: 'Shell Shocked', color: 'blue', hexColor: '#3b82f6' },
  { index: 2, name: 'Pinch Perfect', color: 'green', hexColor: '#22c55e' },
  { index: 3, name: 'Reef Runner', color: 'orange', hexColor: '#f97316' },
  { index: 4, name: 'Tide Turner', color: 'purple', hexColor: '#a855f7' },
  { index: 5, name: 'Sandy Claws', color: 'yellow', hexColor: '#eab308' },
];

export const RACE_TRACK_LENGTH = 100;
export const MIN_BET = 0.01; // SOL
export const HOUSE_FEE = 0.03; // 3%
export const COUNTDOWN_SECONDS = 5;
export const TICK_RATE = 30; // fps
export const SERVER_PORT = 3001;
