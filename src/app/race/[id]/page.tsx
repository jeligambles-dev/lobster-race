'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useWallet } from '@solana/wallet-adapter-react';
import dynamic from 'next/dynamic';
import { useSocket } from '@/providers/SocketProvider';
import BettingPanel from '@/components/ui/BettingPanel';
import RaceResults from '@/components/ui/RaceResults';
import { RaceState, PayoutInfo } from '@/lib/types';

const RaceScene = dynamic(() => import('@/components/three/RaceScene'), { ssr: false });

const defaultRaceState: RaceState = {
  id: '',
  status: 'WAITING',
  positions: [0, 0, 0, 0, 0, 0],
  bets: [],
  players: [],
  winner: null,
  countdown: null,
  totalPool: 0,
};

export default function RacePage() {
  const params = useParams();
  const roomId = params.id as string;
  const { socket, connected } = useSocket();
  const { publicKey } = useWallet();
  const [raceState, setRaceState] = useState<RaceState>(defaultRaceState);
  const [serverWallet, setServerWallet] = useState<string | null>(null);
  const [payouts, setPayouts] = useState<PayoutInfo[]>([]);
  const [joined, setJoined] = useState(false);

  // Fetch server wallet address
  useEffect(() => {
    const baseUrl = process.env.NODE_ENV === 'production'
      ? window.location.origin
      : 'http://localhost:3001';
    fetch(`${baseUrl}/api/server-wallet`)
      .then(res => res.json())
      .then(data => setServerWallet(data.publicKey))
      .catch(() => console.warn('Could not fetch server wallet'));
  }, []);

  // Join room
  useEffect(() => {
    if (!socket || !connected || !roomId || joined) return;

    const wallet = publicKey?.toBase58() || 'spectator';

    socket.emit('join_race', { roomId, wallet }, (response: { state?: RaceState; error?: string }) => {
      if (response.state) {
        setRaceState(response.state);
        setJoined(true);
      }
    });
  }, [socket, connected, roomId, publicKey, joined]);

  // Listen for race events
  useEffect(() => {
    if (!socket) return;

    const handleRoomUpdate = (state: RaceState) => {
      setRaceState(state);
    };

    const handleRaceTick = (data: { positions: number[] }) => {
      setRaceState(prev => ({ ...prev, positions: data.positions, status: 'RACING' }));
    };

    const handleCountdown = (data: { countdown: number }) => {
      setRaceState(prev => ({ ...prev, countdown: data.countdown, status: 'COUNTDOWN' }));
    };

    const handleRaceFinished = (data: { winner: number; positions: number[]; totalPool: number }) => {
      setRaceState(prev => ({
        ...prev,
        status: 'FINISHED',
        winner: data.winner,
        positions: data.positions,
        totalPool: data.totalPool,
      }));
    };

    const handlePayout = (data: PayoutInfo) => {
      setPayouts(prev => [...prev, data]);
    };

    socket.on('room_update', handleRoomUpdate);
    socket.on('race_tick', handleRaceTick);
    socket.on('countdown', handleCountdown);
    socket.on('race_finished', handleRaceFinished);
    socket.on('payout', handlePayout);

    return () => {
      socket.off('room_update', handleRoomUpdate);
      socket.off('race_tick', handleRaceTick);
      socket.off('countdown', handleCountdown);
      socket.off('race_finished', handleRaceFinished);
      socket.off('payout', handlePayout);
    };
  }, [socket]);

  const startRace = useCallback(() => {
    if (!socket) return;
    socket.emit('start_race', { roomId });
  }, [socket, roomId]);

  const canStart = raceState.status === 'BETTING_OPEN';

  return (
    <div className="max-w-7xl mx-auto">
      {/* Room header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-white">Race #{roomId}</h2>
          <div className="flex items-center gap-4 text-sm text-gray-400 mt-1">
            <span>{raceState.players.length} player{raceState.players.length !== 1 ? 's' : ''}</span>
            <span>Pool: {raceState.totalPool.toFixed(2)} SOL</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {raceState.status === 'COUNTDOWN' && raceState.countdown !== null && (
            <div className="text-4xl font-bold text-yellow-400 animate-pulse">
              {raceState.countdown}
            </div>
          )}
          {canStart && (
            <button
              onClick={startRace}
              className="bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold py-3 px-8 rounded-xl transition-all text-lg animate-pulse"
            >
              Start Race!
            </button>
          )}
          {raceState.status === 'RACING' && (
            <div className="text-lg font-bold text-green-400 animate-pulse">
              Racing...
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Race Scene */}
        <div className="lg:col-span-2">
          <div className="relative bg-gray-900/50 rounded-2xl overflow-hidden border border-gray-700" style={{ height: '500px' }}>
            <RaceScene
              positions={raceState.positions}
              raceStatus={raceState.status}
              winner={raceState.winner}
            />
            {canStart && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <button
                  onClick={startRace}
                  className="bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold py-5 px-12 rounded-2xl transition-all text-2xl animate-bounce shadow-2xl border-2 border-yellow-400"
                >
                  🦞 START RACE! 🦞
                </button>
              </div>
            )}
            {raceState.status === 'FINISHED' && raceState.winner !== null && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
                <button
                  onClick={() => {
                    if (!socket) return;
                    socket.emit('create_race', (response: { roomId: string }) => {
                      window.location.href = `/race/${response.roomId}`;
                    });
                  }}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-3 px-8 rounded-xl transition-all text-lg"
                >
                  Race Again
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          {raceState.status === 'FINISHED' ? (
            <RaceResults raceState={raceState} payouts={payouts} />
          ) : (
            <BettingPanel raceState={raceState} serverWallet={serverWallet} />
          )}

          {/* Share link */}
          <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
            <p className="text-sm text-gray-400 mb-2">Share this link to invite friends:</p>
            <div className="flex gap-2">
              <input
                readOnly
                value={typeof window !== 'undefined' ? window.location.href : ''}
                className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-300 font-mono"
              />
              <button
                onClick={() => navigator.clipboard.writeText(window.location.href)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white transition-colors"
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
