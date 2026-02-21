'use client';

import { useState, useMemo } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { SystemProgram, Transaction, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { LOBSTERS, MIN_BET } from '@/lib/constants';
import { RaceState } from '@/lib/types';
import { useSocket } from '@/providers/SocketProvider';
import LobsterCard from './LobsterCard';

interface Props {
  raceState: RaceState;
  serverWallet: string | null;
}

export default function BettingPanel({ raceState, serverWallet }: Props) {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const { socket } = useSocket();
  const [selectedLobster, setSelectedLobster] = useState<number | null>(null);
  const [betAmount, setBetAmount] = useState('0.1');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bettingOpen = raceState.status === 'BETTING_OPEN';
  const hasWallet = !!publicKey;

  const betsByLobster = useMemo(() => {
    const map: Record<number, number> = {};
    for (const lobster of LOBSTERS) {
      map[lobster.index] = 0;
    }
    for (const bet of raceState.bets) {
      map[bet.lobsterIndex] = (map[bet.lobsterIndex] || 0) + bet.amount;
    }
    return map;
  }, [raceState.bets]);

  const myBets = useMemo(() => {
    if (!publicKey) return [];
    return raceState.bets.filter(b => b.wallet === publicKey.toBase58());
  }, [raceState.bets, publicKey]);

  const placeBet = async () => {
    if (!publicKey || !socket || selectedLobster === null || !serverWallet) return;

    const amount = parseFloat(betAmount);
    if (isNaN(amount) || amount < MIN_BET) {
      setError(`Minimum bet is ${MIN_BET} SOL`);
      return;
    }

    setPlacing(true);
    setError(null);

    try {
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: new PublicKey(serverWallet),
          lamports: Math.round(amount * LAMPORTS_PER_SOL),
        })
      );

      const { blockhash } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;

      const signature = await sendTransaction(transaction, connection);
      await connection.confirmTransaction(signature, 'confirmed');

      socket.emit('place_bet', {
        roomId: raceState.id,
        lobsterIndex: selectedLobster,
        amount,
        wallet: publicKey.toBase58(),
      });

      setSelectedLobster(null);
      setBetAmount('0.1');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to place bet';
      setError(message);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="bg-gray-900/80 backdrop-blur rounded-2xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white">Place Your Bet</h2>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${bettingOpen ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
          <span className="text-sm text-gray-400">
            {bettingOpen ? 'Betting Open' : raceState.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      <div className="text-center mb-4 py-2 bg-gray-800 rounded-lg">
        <span className="text-gray-400 text-sm">Total Pool: </span>
        <span className="text-white font-bold text-lg">{raceState.totalPool.toFixed(2)} SOL</span>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4">
        {LOBSTERS.map((lobster) => (
          <LobsterCard
            key={lobster.index}
            lobster={lobster}
            totalBets={betsByLobster[lobster.index] || 0}
            poolTotal={raceState.totalPool}
            selected={selectedLobster === lobster.index}
            onSelect={() => bettingOpen && setSelectedLobster(lobster.index)}
            disabled={!bettingOpen}
          />
        ))}
      </div>

      {bettingOpen && hasWallet && selectedLobster !== null && (
        <div className="space-y-3">
          <div>
            <label className="text-sm text-gray-400 mb-1 block">Bet Amount (SOL)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                min={MIN_BET}
                step={0.01}
                className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500"
              />
              <div className="flex gap-1">
                {[0.05, 0.1, 0.5, 1].map((val) => (
                  <button
                    key={val}
                    onClick={() => setBetAmount(val.toString())}
                    className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs text-white transition-colors"
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={placeBet}
            disabled={placing}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-all text-lg"
          >
            {placing ? 'Placing Bet...' : `Bet ${betAmount} SOL on ${LOBSTERS[selectedLobster].name}`}
          </button>
        </div>
      )}

      {bettingOpen && !hasWallet && (
        <div className="text-center py-4 text-gray-400">
          Connect your wallet to place bets
        </div>
      )}

      {error && (
        <div className="mt-3 p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
          {error}
        </div>
      )}

      {myBets.length > 0 && (
        <div className="mt-4 border-t border-gray-700 pt-4">
          <h3 className="text-sm font-semibold text-gray-400 mb-2">Your Bets</h3>
          {myBets.map((bet, i) => (
            <div key={i} className="flex justify-between text-sm py-1">
              <span className="text-white">{LOBSTERS[bet.lobsterIndex].name}</span>
              <span className="text-green-400">{bet.amount.toFixed(2)} SOL</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
