'use client';

import { LOBSTERS } from '@/lib/constants';
import { RaceState, PayoutInfo } from '@/lib/types';

interface Props {
  raceState: RaceState;
  payouts: PayoutInfo[];
}

export default function RaceResults({ raceState, payouts }: Props) {
  if (raceState.winner === null) return null;

  const winner = LOBSTERS[raceState.winner];

  return (
    <div className="bg-gray-900/90 backdrop-blur rounded-2xl p-6 border border-yellow-600/50">
      <div className="text-center mb-6">
        <div className="text-6xl mb-2">🏆</div>
        <h2 className="text-2xl font-bold text-yellow-400">Race Complete!</h2>
        <div className="mt-2 flex items-center justify-center gap-3">
          <div
            className="w-6 h-6 rounded-full"
            style={{ backgroundColor: winner.hexColor }}
          />
          <span className="text-xl font-bold text-white">{winner.name} Wins!</span>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-400 mb-2">Final Standings</h3>
          {[...raceState.positions]
            .map((pos, idx) => ({ pos, idx }))
            .sort((a, b) => b.pos - a.pos)
            .map((entry, rank) => (
              <div
                key={entry.idx}
                className={`flex items-center gap-3 py-2 px-3 rounded-lg mb-1 ${
                  rank === 0 ? 'bg-yellow-900/30' : ''
                }`}
              >
                <span className="text-gray-500 w-6 text-sm">#{rank + 1}</span>
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: LOBSTERS[entry.idx].hexColor }}
                />
                <span className={`flex-1 ${rank === 0 ? 'text-yellow-400 font-bold' : 'text-gray-300'}`}>
                  {LOBSTERS[entry.idx].name}
                </span>
              </div>
            ))}
        </div>

        {payouts.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-400 mb-2">Payouts</h3>
            {payouts.map((payout, i) => (
              <div key={i} className="flex justify-between py-2 px-3 bg-green-900/20 rounded-lg mb-1">
                <span className="text-gray-300 font-mono text-sm">
                  {payout.wallet.slice(0, 4)}...{payout.wallet.slice(-4)}
                </span>
                <span className="text-green-400 font-bold">+{payout.amount.toFixed(2)} SOL</span>
              </div>
            ))}
          </div>
        )}

        <div className="text-center text-gray-500 text-sm">
          Total pool: {raceState.totalPool.toFixed(2)} SOL
        </div>
      </div>
    </div>
  );
}
