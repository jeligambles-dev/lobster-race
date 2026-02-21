'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSocket } from '@/providers/SocketProvider';
import { RoomInfo } from '@/lib/types';

export default function Lobby() {
  const { socket, connected } = useSocket();
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!socket) return;

    socket.emit('get_rooms', (response: { rooms: RoomInfo[] }) => {
      setRooms(response.rooms || []);
    });

    const interval = setInterval(() => {
      socket.emit('get_rooms', (response: { rooms: RoomInfo[] }) => {
        setRooms(response.rooms || []);
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [socket]);

  const createRoom = () => {
    if (!socket) return;
    setCreating(true);
    socket.emit('create_race', (response: { roomId: string }) => {
      setCreating(false);
      router.push(`/race/${response.roomId}`);
    });
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case 'BETTING_OPEN': return { text: 'Betting Open', color: 'text-green-400' };
      case 'COUNTDOWN': return { text: 'Starting...', color: 'text-yellow-400' };
      case 'RACING': return { text: 'Racing!', color: 'text-red-400' };
      default: return { text: status, color: 'text-gray-400' };
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white">Race Lobby</h2>
          <p className="text-gray-400 text-sm mt-1">
            {connected ? 'Connected to server' : 'Connecting...'}
          </p>
        </div>
        <button
          onClick={createRoom}
          disabled={creating || !connected}
          className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 disabled:opacity-50 text-white font-bold py-3 px-8 rounded-xl transition-all text-lg"
        >
          {creating ? 'Creating...' : 'Create Race'}
        </button>
      </div>

      {rooms.length === 0 ? (
        <div className="text-center py-16 bg-gray-800/30 rounded-2xl border border-gray-700">
          <div className="text-5xl mb-4">🦞</div>
          <p className="text-gray-400 text-lg">No active races</p>
          <p className="text-gray-500 text-sm mt-2">Create one and invite your friends!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rooms.map((room) => {
            const status = statusLabel(room.status);
            return (
              <button
                key={room.id}
                onClick={() => router.push(`/race/${room.id}`)}
                className="w-full bg-gray-800/50 hover:bg-gray-800 border border-gray-700 hover:border-gray-500 rounded-xl p-4 transition-all text-left"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-white font-bold">Race #{room.id}</span>
                    <div className="flex items-center gap-4 mt-1">
                      <span className="text-gray-400 text-sm">
                        {room.playerCount} player{room.playerCount !== 1 ? 's' : ''}
                      </span>
                      <span className="text-gray-400 text-sm">
                        Pool: {room.totalPool.toFixed(2)} SOL
                      </span>
                    </div>
                  </div>
                  <span className={`${status.color} font-semibold text-sm`}>
                    {status.text}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
