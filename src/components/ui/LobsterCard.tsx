'use client';

import { LobsterInfo } from '@/lib/types';

interface Props {
  lobster: LobsterInfo;
  totalBets: number;
  poolTotal: number;
  selected: boolean;
  onSelect: () => void;
  disabled: boolean;
}

export default function LobsterCard({ lobster, totalBets, poolTotal, selected, onSelect, disabled }: Props) {
  const odds = poolTotal > 0 && totalBets > 0
    ? (poolTotal / totalBets).toFixed(2)
    : '—';

  return (
    <button
      onClick={onSelect}
      disabled={disabled}
      className={`
        relative w-full p-4 rounded-xl border-2 transition-all text-left
        ${selected
          ? 'border-white bg-white/10 shadow-lg scale-[1.02]'
          : 'border-gray-700 bg-gray-800/50 hover:border-gray-500'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-8 h-8 rounded-full flex-shrink-0"
          style={{ backgroundColor: lobster.hexColor }}
        />
        <div className="flex-1 min-w-0">
          <div className="font-bold text-white text-sm">{lobster.name}</div>
          <div className="text-xs text-gray-400">Lane {lobster.index + 1}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-400">Payout</div>
          <div className="text-sm font-bold text-green-400">{odds}x</div>
        </div>
      </div>
      {totalBets > 0 && (
        <div className="mt-2">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Pool share</span>
            <span>{totalBets.toFixed(2)} SOL</span>
          </div>
          <div className="mt-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${poolTotal > 0 ? (totalBets / poolTotal) * 100 : 0}%`,
                backgroundColor: lobster.hexColor,
              }}
            />
          </div>
        </div>
      )}
    </button>
  );
}
